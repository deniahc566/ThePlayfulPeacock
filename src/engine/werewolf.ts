import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

export type WolfRole = 'wolf' | 'seer' | 'guard' | 'villager';
export type Extra = 'seer' | 'guard';
/** Who the narrator wakes, in this order, so the guard has chosen before the wolves do. */
const NIGHT: WolfRole[] = ['guard', 'wolf', 'seer'];

export interface Werewolf {
  id: 'werewolf';
  seed: number;
  /** While dealing: who is looking at their role. After that the narrator, who keeps the phone. */
  turn: string;
  /** host: who narrates, and which extra roles are in. dawn: who the wolves got. out: who the village sent away. */
  phase: 'host' | 'deal' | 'night' | 'dawn' | 'day' | 'out' | 'end';
  host?: string;
  /** The table's own choice. Without one, it goes by how many are playing. */
  extras?: Extra[];
  roles: Record<string, WolfRole>;
  seen: string[];
  /** Out of the game, in the order they went. */
  gone: string[];
  night: number;
  /** Who is awake, as a place in `awake`. */
  step: number;
  picks: Partial<Record<WolfRole, string>>;
  /** Picked by day, not sent away yet. */
  suspect?: string;
  /** Who went last, by night or by vote. Nobody, if the guard was right or the vote was level. */
  lost?: string;
  winner?: 'wolves' | 'village';
  payers: string[];
}
export type WerewolfMove =
  | { type: 'narrator'; player: string }
  | { type: 'extra'; role: Extra }
  | { type: 'deal-roles' }
  | { type: 'seen' }
  | { type: 'point'; player: string }
  | { type: 'wake-next' }
  | { type: 'vote-out' }
  | { type: 'settle' }
  | { type: 'skip' };

export const wolvesFor = (players: number): number => (players <= 8 ? 1 : players <= 14 ? 2 : 3);
/** Everyone but the narrator. */
export const cast = (s: Werewolf, ctx: Ctx): string[] => present(ctx.players).map((p) => p.id).filter((id) => id !== s.host);
/** What is in the pack: the table's choice, or a seer from eight players and a guard from ten. */
export function extrasOf(s: Werewolf, ctx: Ctx): Extra[] {
  const n = present(ctx.players).length - 1;
  return s.extras ?? [...(n >= 8 ? (['seer'] as const) : []), ...(n >= 10 ? (['guard'] as const) : [])];
}
export const alive = (s: Werewolf): string[] => Object.keys(s.roles).filter((id) => !s.gone.includes(id));
export const having = (s: Werewolf, role: WolfRole): string[] => alive(s).filter((id) => s.roles[id] === role);
/** Roles still in the game that do something at night. */
export const awake = (s: Werewolf): WolfRole[] => NIGHT.filter((r) => having(s, r).length);

export const init = (ctx: Ctx, seed: number): Werewolf => ({
  id: 'werewolf', seed, turn: present(ctx.players)[0]!.id, phase: 'host', roles: {}, seen: [], gone: [], night: 0, step: 0, picks: {}, payers: [],
});

function deal(s: Werewolf, ctx: Ctx): Werewolf {
  const rng = new Rng(s.seed);
  const people = cast(s, ctx);
  const wolves = wolvesFor(people.length);
  const pack: WolfRole[] = rng.shuffle(people.map((_, i) => (i < wolves ? 'wolf' : (extrasOf(s, ctx)[i - wolves] ?? 'villager'))));
  const roles = Object.fromEntries(people.map((id, i) => [id, pack[i]!]));
  return { ...s, seed: rng.seed, phase: 'deal', roles, seen: [], gone: [], night: 0, turn: after(ctx.players, s.host!) };
}

function winner(s: Werewolf): Werewolf['winner'] {
  const wolves = having(s, 'wolf').length;
  if (!wolves) return 'village';
  return wolves >= alive(s).length - wolves ? 'wolves' : undefined;
}
const nightfall = (s: Werewolf): Werewolf => ({ ...s, phase: 'night', night: s.night + 1, step: 0, picks: {}, suspect: undefined, lost: undefined, payers: [] });
/** After somebody has gone: a winner, or on to `next`. */
function onward(s: Werewolf, next: (s: Werewolf) => Werewolf): Werewolf {
  const won = winner(s);
  return won ? { ...s, phase: 'end', winner: won, payers: [] } : next({ ...s, payers: [] });
}
const toDay = (s: Werewolf): Werewolf => ({ ...s, phase: 'day', suspect: undefined });

export function move(s: Werewolf, m: WerewolfMove, ctx: Ctx): Outcome<Werewolf> {
  switch (m.type) {
    case 'narrator':
      return s.phase === 'host' && present(ctx.players).some((p) => p.id === m.player) ? { state: { ...s, host: s.host === m.player ? undefined : m.player } } : { state: s };
    case 'extra': {
      if (s.phase !== 'host') return { state: s };
      const now = extrasOf(s, ctx);
      return { state: { ...s, extras: now.includes(m.role) ? now.filter((r) => r !== m.role) : [...now, m.role] } };
    }
    case 'deal-roles':
      return s.phase === 'host' && s.host ? { state: deal(s, ctx) } : { state: s };
    case 'seen': {
      if (s.phase !== 'deal') return { state: s };
      const seen = [...s.seen, s.turn];
      const left = Object.keys(s.roles).filter((id) => !seen.includes(id));
      if (!left.length) return { state: nightfall({ ...s, seen, turn: s.host! }) };
      return { state: { ...s, seen, turn: after(ctx.players, s.turn, ctx.players.filter((p) => !left.includes(p.id)).map((p) => p.id)) } };
    }
    case 'point': {
      if (!alive(s).includes(m.player)) return { state: s };
      if (s.phase === 'day') return { state: { ...s, suspect: s.suspect === m.player ? undefined : m.player } };
      if (s.phase !== 'night') return { state: s };
      const role = awake(s)[s.step]!;
      // Wolves don't turn on each other, and a seer knows their own card.
      if (role !== 'guard' && s.roles[m.player] === role) return { state: s };
      // The seer gets one look, and has had it.
      if (role === 'seer' && s.picks.seer) return { state: s };
      return { state: { ...s, picks: { ...s.picks, [role]: s.picks[role] === m.player ? undefined : m.player } } };
    }
    case 'wake-next': {
      if (s.phase !== 'night') return { state: s };
      if (s.step + 1 < awake(s).length) return { state: { ...s, step: s.step + 1 } };
      const { wolf, guard } = s.picks;
      const lost = wolf !== guard ? wolf : undefined;
      return { state: { ...s, phase: 'dawn', lost, gone: lost ? [...s.gone, lost] : s.gone, payers: lost ? [lost] : [] } };
    }
    case 'vote-out':
      return s.phase === 'day' && s.suspect ? { state: { ...s, phase: 'out', lost: s.suspect, gone: [...s.gone, s.suspect], payers: [s.suspect] } } : { state: s };
    case 'settle':
    case 'skip': {
      const paid = m.type === 'settle' ? s.payers : [];
      if (s.phase === 'dawn') return { state: onward(s, toDay), paid };
      if (s.phase === 'out') return { state: onward(s, nightfall), paid, between: true };
      // A level vote sends nobody away.
      if (s.phase === 'day' && m.type === 'skip') return { state: nightfall(s), between: true };
      return { state: s };
    }
  }
}

/** Whoever leaves is out, for free. Without a narrator, or with a role lost before everyone has theirs, deal again. */
export function reseat(s: Werewolf, ctx: Ctx): Werewolf {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  if (s.host && !here.has(s.host)) return { ...init(ctx, s.seed), extras: s.extras };
  if (s.phase === 'host' || s.phase === 'end') return { ...s, turn };
  const left = alive(s).filter((id) => !here.has(id));
  if (!left.length) return s;
  if (s.phase === 'deal') return deal(s, ctx);
  const next: Werewolf = { ...s, gone: [...s.gone, ...left], payers: s.payers.filter((id) => here.has(id)), suspect: left.includes(s.suspect ?? '') ? undefined : s.suspect };
  if (winner(next)) return { ...next, phase: 'end', winner: winner(next), payers: [] };
  // A night that lost somebody starts over: the order of who wakes may have changed.
  return s.phase === 'night' ? { ...next, step: 0, picks: {} } : next;
}
