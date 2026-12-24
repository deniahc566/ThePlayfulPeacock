import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

export const TOP = 100;

export interface Bomb {
  id: 'number-bomb';
  seed: number;
  turn: string;
  phase: 'guess' | 'boom';
  secret: number;
  low: number;
  high: number;
  /** Number on the dial, not said yet. */
  aim: number;
  last?: { by: string; n: number };
  payers: string[];
}
export type BombMove = { type: 'aim'; n: number } | { type: 'guess'; n: number } | { type: 'settle' } | { type: 'skip' };

function hide(seed: number, turn: string): Bomb {
  const rng = new Rng(seed);
  // Never on the very edge, so the first guess can't be a free win.
  const secret = rng.int(TOP - 2) + 2;
  // The dial starts anywhere. Always starting in the middle would play the best move for everybody.
  const aim = rng.int(TOP) + 1;
  return { id: 'number-bomb', seed: rng.seed, turn, phase: 'guess', secret, low: 1, high: TOP, aim, payers: [] };
}
export const init = (ctx: Ctx, seed: number): Bomb => hide(seed, present(ctx.players)[0]!.id);

export function move(s: Bomb, m: BombMove, ctx: Ctx): Outcome<Bomb> {
  if (m.type === 'aim') return s.phase === 'guess' ? { state: { ...s, aim: Math.min(s.high, Math.max(s.low, m.n)) } } : { state: s };
  if (m.type === 'guess') {
    if (s.phase !== 'guess' || m.n < s.low || m.n > s.high) return { state: s };
    const last = { by: s.turn, n: m.n };
    if (m.n === s.secret) return { state: { ...s, phase: 'boom', last, payers: [s.turn] } };
    const low = m.n > s.secret ? s.low : m.n + 1;
    const high = m.n > s.secret ? m.n - 1 : s.high;
    const rng = new Rng(s.seed);
    return { state: { ...s, low, high, aim: low + rng.int(high - low + 1), seed: rng.seed, last, turn: after(ctx.players, s.turn) } };
  }
  // One number left and nobody has to say it: skipping ends the round, free, and the next person opens the next one.
  if (s.phase === 'guess' && m.type === 'skip' && s.low === s.high) return { state: { ...s, phase: 'boom', turn: after(ctx.players, s.turn), payers: [] } };
  // Skipping mid-round only passes the turn along. Whoever hit the number opens the next round.
  if (s.phase === 'guess') return { state: m.type === 'skip' ? { ...s, turn: after(ctx.players, s.turn) } : s };
  return { state: hide(s.seed, s.turn), paid: m.type === 'settle' ? s.payers : [], between: true };
}

export const reseat = (s: Bomb, ctx: Ctx): Bomb => {
  const turn = seated(ctx.players, s.turn);
  return { ...s, turn, payers: s.payers.filter((x) => x === turn) };
};
