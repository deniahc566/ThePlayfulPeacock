import { after, mayPair, present, seated } from './house';
import { agreed, allowed, heatOf, pick, shown } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export interface LoadedDecks {
  deeds: Prompt[];
  spots: Prompt[];
}
export type Die = 'deed' | 'spot' | 'whom';
/** Three dice: what, where, who. One second throw, keeping any two of them. Then the table says whether they will. */
export interface Loaded {
  id: 'loaded-dice';
  seed: number;
  turn: string;
  phase: 'idle' | 'rolled' | 'bet' | 'result';
  roll: number;
  deed?: string;
  spot?: string;
  whom?: string;
  /** Dice left lying for the second throw. */
  held: Die[];
  /** The second throw has been taken. */
  again: boolean;
  /** Who says they will, and who says they won't. */
  calls: Record<string, boolean>;
  did?: boolean;
  payers: string[];
  /** What has come up before, the latest last. */
  used: { deeds: string[]; spots: string[] };
  /** Throws both people said yes to, which is what warms the dice up. */
  played: number;
}
export type LoadedMove = { type: 'roll' } | { type: 'keep'; die: Die } | { type: 'reroll' } | { type: 'lock' } | { type: 'side'; player: string; yes: boolean } | { type: 'done' } | { type: 'refuse' } | { type: 'settle' } | { type: 'skip' };

const partners = (ctx: Ctx, id: string) => present(ctx.players).filter((p) => mayPair(ctx, id, p.id));
/** `id`, or the next person who has somebody they may be paired with. */
const roller = (ctx: Ctx, id: string): string => {
  let who = id;
  for (let i = 0; i < ctx.players.length; i++, who = after(ctx.players, who)) if (partners(ctx, who).length) return who;
  return id;
};
const clean = { deed: undefined, spot: undefined, whom: undefined, held: [], again: false, calls: {}, did: undefined, payers: [] };
export const init = (ctx: Ctx, seed: number, used: Partial<Loaded['used']> = {}): Loaded => ({ ...clean, used: { deeds: [], spots: [], ...used }, id: 'loaded-dice', seed, turn: roller(ctx, present(ctx.players)[0]!.id), phase: 'idle', roll: 0, played: 0 });

/** Throw every die that isn't being kept. Whatever comes out, both of them said yes to all of it. */
function toss(s: Loaded, ctx: Ctx, decks: LoadedDecks): Loaded {
  const rng = new Rng(s.seed);
  const kept = (d: Die) => s.held.includes(d);
  const lies = [...decks.deeds.filter((x) => kept('deed') && x.id === s.deed), ...decks.spots.filter((x) => kept('spot') && x.id === s.spot)];
  const mates = partners(ctx, s.turn);
  const heat = heatOf(s.played, ctx.players);
  const crowd = (mates.length ? mates : present(ctx.players).filter((p) => p.id !== s.turn)).filter((p) => lies.every((x) => agreed(ctx, x, [s.turn, p.id])));
  const others = crowd.length > 1 ? crowd.filter((p) => p.id !== s.whom) : crowd;
  const whom = kept('whom') ? s.whom! : others[rng.int(others.length)]!.id;
  // What two people may be asked to do, and where, depends on what both of them said yes to.
  const both = (list: Prompt[]) => list.filter((x) => agreed(ctx, x, [s.turn, whom]));
  const deeds = mates.length ? decks.deeds : decks.deeds.filter((d) => !d.tags?.length);
  const deed = kept('deed') ? s.deed! : pick(allowed(both(deeds), ctx.limits), s.used.deeds, heat, rng).id;
  const spot = kept('spot') ? s.spot! : pick(both(decks.spots), s.used.spots, heat, rng).id;
  return { ...s, seed: rng.seed, phase: 'rolled', roll: s.roll + 1, deed, spot, whom, used: { deeds: shown(s.used.deeds, deed), spots: shown(s.used.spots, spot) } };
}

export function move(s: Loaded, m: LoadedMove, ctx: Ctx, decks: LoadedDecks): Outcome<Loaded> {
  const next = (played = s.played): Loaded => ({ ...s, ...clean, played, phase: 'idle', turn: roller(ctx, after(ctx.players, s.turn)) });
  switch (m.type) {
    case 'roll': return { state: s.phase === 'idle' ? toss(s, ctx, decks) : s };
    case 'keep':
      if (s.phase !== 'rolled' || s.again) return { state: s };
      return { state: { ...s, held: s.held.includes(m.die) ? s.held.filter((d) => d !== m.die) : [...s.held, m.die] } };
    case 'reroll': return { state: s.phase === 'rolled' && !s.again && s.held.length < 3 ? { ...toss(s, ctx, decks), again: true } : s };
    case 'lock': return { state: s.phase === 'rolled' ? { ...s, phase: 'bet' } : s };
    case 'side': {
      if (s.phase !== 'bet' || m.player === s.turn || m.player === s.whom) return { state: s };
      const calls = { ...s.calls };
      if (calls[m.player] === m.yes) delete calls[m.player];
      else calls[m.player] = m.yes;
      return { state: { ...s, calls } };
    }
    case 'done':
    case 'refuse': {
      if (s.phase !== 'bet') return { state: s };
      const did = m.type === 'done';
      const played = s.played + (did ? 1 : 0);
      // Nobody bet, so there is nothing to tell.
      if (!Object.keys(s.calls).length) return { state: next(played), between: true };
      return { state: { ...s, phase: 'result', did, played, payers: Object.keys(s.calls).filter((id) => s.calls[id] !== did) } };
    }
    case 'settle': return s.phase === 'result' ? { state: next(), paid: s.payers, between: true } : { state: s };
    case 'skip': return { state: next(), between: true };
  }
}

export const reseat = (s: Loaded, ctx: Ctx): Loaded => {
  const here = present(ctx.players).map((p) => p.id);
  const turn = s.phase === 'idle' ? roller(ctx, seated(ctx.players, s.turn)) : seated(ctx.players, s.turn);
  if (turn !== s.turn || (s.whom && !here.includes(s.whom))) return { ...s, ...clean, turn, phase: 'idle' };
  return { ...s, payers: s.payers.filter((id) => here.includes(id)), calls: Object.fromEntries(Object.entries(s.calls).filter(([id]) => here.includes(id))) };
};
