import { after, matched, present } from './house';
import { draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export const TEN = 10;
/** One off still counts. People don't agree on what a seven is, and that is the game. */
export const CLOSE = 1;

/** One person knows how strong it should be and says something that strong. Another names the number. */
export interface Scale {
  id: 'on-a-scale';
  seed: number;
  turn: string;
  guesser: string;
  phase: 'look' | 'guess' | 'result';
  topicId: string;
  number: number;
  /** Number on the dial, not said yet. */
  aim: number;
  used: string[];
  payers: string[];
  /** Topics played and not skipped, which is what warms the deck up. */
  played: number;
}
export type ScaleMove = { type: 'swap' } | { type: 'seen' } | { type: 'aim'; n: number } | { type: 'guess'; n: number } | { type: 'settle' } | { type: 'skip' };

function set(seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): Scale {
  const rng = new Rng(seed);
  const [who, guesser] = matched(ctx, turn, rng);
  const q = draw(deck, used, ctx.limits, rng, heatOf(played, ctx.players));
  const number = rng.int(TEN) + 1;
  return { id: 'on-a-scale', seed: rng.seed, turn: who, guesser, phase: 'look', topicId: q.id, number, aim: 5, used: q.used, payers: [], played };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Scale => set(seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Scale, m: ScaleMove, ctx: Ctx, deck: Prompt[]): Outcome<Scale> {
  switch (m.type) {
    case 'swap': return s.phase === 'look' ? { state: set(s.seed, s.used, s.played, s.turn, ctx, deck) } : { state: s };
    case 'seen': return s.phase === 'look' ? { state: { ...s, phase: 'guess' } } : { state: s };
    case 'aim': return s.phase === 'guess' ? { state: { ...s, aim: Math.min(TEN, Math.max(1, m.n)) } } : { state: s };
    case 'guess': {
      if (s.phase !== 'guess' || m.n < 1 || m.n > TEN) return { state: s };
      const off = Math.abs(m.n - s.number) > CLOSE;
      return { state: { ...s, phase: 'result', aim: m.n, payers: off ? [s.turn, s.guesser] : [] } };
    }
    case 'settle':
    case 'skip':
      return { state: set(s.seed, s.used, s.played + (s.phase === 'result' ? 1 : 0), after(ctx.players, s.turn), ctx, deck), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

export const reseat = (s: Scale, ctx: Ctx, deck: Prompt[]): Scale => {
  const here = present(ctx.players).map((p) => p.id);
  if (here.includes(s.turn) && here.includes(s.guesser)) return s;
  return set(s.seed, s.used, s.played, s.turn, ctx, deck);
};
