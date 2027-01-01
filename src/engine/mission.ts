import { mayPair, present, seated } from './house';
import { allowed, draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export interface Job {
  id: string;
  /** The person it has to be done to. A few missions are about the whole table. */
  target?: string;
}
/** Everybody is after somebody. The phone lies on the table until a mission is done, or found out. */
export interface Mission {
  id: 'secret-mission';
  seed: number;
  /** Whoever is meant to have the phone. */
  turn: string;
  phase: 'deal' | 'live' | 'own' | 'result';
  jobs: Record<string, Job>;
  /** People who still have to look at a mission of theirs. */
  todo: string[];
  used: string[];
  found?: boolean;
  payers: string[];
  /** Missions finished either way, which is what warms the deck up. */
  played: number;
}
export type MissionMove =
  | { type: 'seen' } | { type: 'swap' } | { type: 'mine'; player: string } | { type: 'shut' }
  | { type: 'report'; found: boolean } | { type: 'settle' } | { type: 'skip' };

const aimed = (c: Prompt) => c.en.includes('{p}');

/** A mission for `who` that nobody else at the table has. */
function assign(s: Mission, who: string, ctx: Ctx, deck: Prompt[]): Mission {
  const rng = new Rng(s.seed);
  const marks = present(ctx.players).filter((p) => mayPair(ctx, who, p.id)).map((p) => p.id);
  // Spread the attention: whoever has fewest people after them comes first.
  const after = (id: string) => Object.entries(s.jobs).filter(([k, j]) => k !== who && j.target === id).length;
  const least = Math.min(...marks.map(after));
  const open = marks.filter((id) => after(id) === least);
  const mine = marks.length ? deck : deck.filter((c) => !aimed(c));
  const taken = Object.values(s.jobs).map((j) => j.id);
  const free = mine.filter((c) => !taken.includes(c.id));
  const d = draw(allowed(free, ctx.limits).length ? free : mine, s.used, ctx.limits, rng, heatOf(s.played, ctx.players));
  const card = deck.find((c) => c.id === d.id)!;
  const job: Job = aimed(card) ? { id: d.id, target: open[rng.int(open.length)]! } : { id: d.id };
  return { ...s, seed: rng.seed, used: d.used, jobs: { ...s.jobs, [who]: job } };
}
/** The next person who has to look, or the table. */
const onward = (s: Mission): Mission => ({ ...s, payers: [], found: undefined, ...(s.todo.length ? { phase: 'deal' as const, turn: s.todo[0]! } : { phase: 'live' as const }) });

/** Everybody gets a new one. */
function deal(s: Mission, ctx: Ctx, deck: Prompt[]): Mission {
  const here = present(ctx.players).map((p) => p.id);
  let next: Mission = { ...s, jobs: {}, todo: here };
  for (const id of here) next = assign(next, id, ctx, deck);
  return onward(next);
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Mission =>
  deal({ id: 'secret-mission', seed, turn: '', phase: 'deal', jobs: {}, todo: [], used, payers: [], played: 0 }, ctx, deck);

export function move(s: Mission, m: MissionMove, ctx: Ctx, deck: Prompt[]): Outcome<Mission> {
  switch (m.type) {
    case 'seen': return s.phase === 'deal' ? { state: onward({ ...s, todo: s.todo.slice(1) }) } : { state: s };
    // Another mission costs nothing, before or after the first look.
    case 'swap': return s.phase === 'deal' || s.phase === 'own' ? { state: assign(s, s.turn, ctx, deck) } : { state: s };
    case 'mine': return s.phase === 'live' && s.jobs[m.player] ? { state: { ...s, phase: 'own', turn: m.player } } : { state: s };
    case 'shut': return s.phase === 'own' ? { state: { ...s, phase: 'live' } } : { state: s };
    case 'report': {
      if (s.phase !== 'own') return { state: s };
      const { target } = s.jobs[s.turn]!;
      const payers = m.found ? [s.turn] : target ? [target] : present(ctx.players).filter((p) => p.id !== s.turn).map((p) => p.id);
      return { state: { ...s, phase: 'result', found: m.found, payers } };
    }
    case 'settle':
    case 'skip': {
      if (s.phase === 'result') return { state: onward(assign({ ...s, played: s.played + 1, todo: [...s.todo.filter((id) => id !== s.turn), s.turn] }, s.turn, ctx, deck)), paid: m.type === 'settle' ? s.payers : [], between: true };
      // Somebody changed what they'd rather not have. New missions all round, so nobody can tell whose was in the way.
      return m.type === 'skip' ? { state: deal(s, ctx, deck) } : { state: s };
    }
  }
}

/** Somebody left or came back: only the missions that need it are dealt again, unless it is about a private wish. */
export const reseat = (s: Mission, ctx: Ctx, deck: Prompt[]): Mission => {
  const here = present(ctx.players).map((p) => p.id);
  const cards = allowed(deck, ctx.limits);
  const told = s.phase === 'result' && here.includes(s.turn) ? s.turn : undefined;
  const barred = (id: string) => {
    const j = s.jobs[id];
    return !!j && (!cards.some((c) => c.id === j.id) || (!!j.target && !mayPair(ctx, id, j.target)));
  };
  if (here.some((id) => id !== told && barred(id))) return deal(s, ctx, deck);
  const redo = here.filter((id) => id !== told && (!s.jobs[id] || (!!s.jobs[id].target && !here.includes(s.jobs[id].target))));
  if (!redo.length && Object.keys(s.jobs).every((id) => here.includes(id))) return s;
  let next: Mission = { ...s, jobs: Object.fromEntries(Object.entries(s.jobs).filter(([id]) => here.includes(id) && !redo.includes(id))) };
  for (const id of redo) next = assign(next, id, ctx, deck);
  next = { ...next, todo: here.filter((id) => redo.includes(id) || s.todo.includes(id)) };
  // What the table is looking at stays up. The new missions go round after it.
  if (told) return { ...next, payers: s.payers.filter((id) => here.includes(id)) };
  next = onward(next);
  return next.phase === 'live' ? { ...next, turn: seated(ctx.players, s.turn) } : next;
};
