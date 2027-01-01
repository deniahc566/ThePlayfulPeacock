import { after, present, seated } from './house';
import { draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export interface Truth {
  id: 'truth-or-drink';
  seed: number;
  turn: string;
  questionId: string;
  used: string[];
  /** Cards played and not skipped, which is what warms the deck up. */
  played: number;
}
/** Three equal ways out. Skipping never costs a sip, and nothing about the answer is recorded. */
export type TruthMove = { type: 'answer' } | { type: 'sip' } | { type: 'skip' };

function ask(seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): Truth {
  const rng = new Rng(seed);
  const q = draw(deck, used, ctx.limits, rng, heatOf(played, ctx.players));
  return { id: 'truth-or-drink', seed: rng.seed, turn, questionId: q.id, used: q.used, played };
}

export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Truth =>
  ask(seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Truth, m: TruthMove, ctx: Ctx, deck: Prompt[]): Outcome<Truth> {
  const state = ask(s.seed, s.used, s.played + (m.type === 'skip' ? 0 : 1), after(ctx.players, s.turn), ctx, deck);
  return { state, paid: m.type === 'sip' ? [s.turn] : [], between: true };
}

export const reseat = (s: Truth, ctx: Ctx): Truth => ({ ...s, turn: seated(ctx.players, s.turn) });
