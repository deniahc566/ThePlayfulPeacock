import { after, present, seated } from './house';
import { draw } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export interface Closing {
  id: 'closing-time';
  seed: number;
  round: number;
  turn: string;
  phase: 'ready' | 'live' | 'closed';
  topicId: string;
  used: string[];
  /** Position of closing time inside the allowed window, 0-1. The screen turns it into seconds. */
  fuse: number;
  /** Stepped out of this round, free of charge. */
  out: string[];
  payers: string[];
}
export type ClosingMove =
  | { type: 'open' }
  | { type: 'pass' }
  | { type: 'skip' }
  | { type: 'topic' }
  | { type: 'close' }
  | { type: 'settle' };

export const WINDOW = { normal: [18, 45], slow: [45, 90] } as const;
export const fuseMs = (fuse: number, slow: boolean) => {
  const [lo, hi] = slow ? WINDOW.slow : WINDOW.normal;
  return Math.round((lo + (hi - lo) * fuse) * 1000);
};

function setUp(s: Pick<Closing, 'seed' | 'used' | 'round'>, turn: string, topics: Prompt[]): Closing {
  const rng = new Rng(s.seed);
  const topic = draw(topics, s.used, [], rng);
  const fuse = rng.next();
  return {
    id: 'closing-time', seed: rng.seed, round: s.round + 1, turn, phase: 'ready',
    topicId: topic.id, used: topic.used, fuse, out: [], payers: [],
  };
}

export const init = (ctx: Ctx, seed: number, topics: Prompt[], used: string[] = []): Closing =>
  setUp({ seed, used, round: 0 }, present(ctx.players)[0]!.id, topics);

export function move(s: Closing, m: ClosingMove, ctx: Ctx, topics: Prompt[]): Outcome<Closing> {
  switch (m.type) {
    case 'open':
      return s.phase === 'ready' ? { state: { ...s, phase: 'live' } } : { state: s };
    case 'topic':
      return s.phase === 'ready' ? { state: { ...setUp(s, s.turn, topics), round: s.round } } : { state: s };
    case 'pass':
      return s.phase === 'live' ? { state: { ...s, turn: after(ctx.players, s.turn, s.out) } } : { state: s };
    case 'skip': {
      if (s.phase === 'closed') return { state: setUp(s, s.turn, topics), between: true };
      if (s.phase === 'ready') return { state: { ...s, turn: after(ctx.players, s.turn) } };
      const out = [...s.out, s.turn];
      const left = present(ctx.players).filter((p) => !out.includes(p.id));
      const turn = after(ctx.players, s.turn, out);
      // Nobody left to pass to: the bar shuts early and nobody pays.
      if (left.length < 2) return { state: { ...s, out, turn, phase: 'closed', payers: [] } };
      return { state: { ...s, out, turn } };
    }
    case 'close':
      return s.phase === 'live' ? { state: { ...s, phase: 'closed', payers: [s.turn] } } : { state: s };
    case 'settle':
      return { state: setUp(s, s.turn, topics), paid: s.payers, between: true };
  }
}

export function reseat(s: Closing, ctx: Ctx): Closing {
  const here = new Set(present(ctx.players).map((p) => p.id));
  if (here.has(s.turn)) return s;
  // Everyone still here had stepped out: the round is over, and nobody pays.
  if (s.phase === 'live' && [...here].every((id) => s.out.includes(id))) return { ...s, turn: seated(ctx.players, s.turn), phase: 'closed', payers: [] };
  const turn = s.phase === 'live' ? after(ctx.players, s.turn, s.out) : seated(ctx.players, s.turn);
  return { ...s, turn, payers: s.payers.filter((id) => here.has(id)) };
}
