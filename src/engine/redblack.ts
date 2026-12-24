import { after, present, seated } from './house';
import { colorOf, freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Color, Ctx, Outcome } from './types';

export interface RedBlack {
  id: 'red-or-black';
  seed: number;
  turn: string; // the dealer
  phase: 'call' | 'result';
  deck: Card[];
  calls: Record<string, Color>;
  card?: Card;
  payers: string[];
  /** Everyone who called was wrong, so the dealer pays instead. */
  sweep?: boolean;
}
export type RedBlackMove =
  | { type: 'call'; player: string; color: Color }
  | { type: 'flip' }
  | { type: 'settle' }
  | { type: 'skip' };

export function init(ctx: Ctx, seed: number): RedBlack {
  const rng = new Rng(seed);
  const deck = freshDeck(rng);
  return { id: 'red-or-black', seed: rng.seed, turn: present(ctx.players)[0]!.id, phase: 'call', deck, calls: {}, payers: [] };
}

const nextRound = (s: RedBlack, ctx: Ctx): RedBlack => ({
  ...s, turn: after(ctx.players, s.turn), phase: 'call', calls: {}, card: undefined, payers: [], sweep: false,
});

export function move(s: RedBlack, m: RedBlackMove, ctx: Ctx): Outcome<RedBlack> {
  switch (m.type) {
    case 'call': {
      if (s.phase !== 'call' || m.player === s.turn) return { state: s };
      const calls = { ...s.calls };
      if (calls[m.player] === m.color) delete calls[m.player];
      else calls[m.player] = m.color;
      return { state: { ...s, calls } };
    }
    case 'flip': {
      if (s.phase !== 'call') return { state: s };
      const rng = new Rng(s.seed);
      const deck = s.deck.length ? s.deck : freshDeck(rng);
      const [card, ...rest] = deck;
      const color = colorOf(card!);
      const callers = present(ctx.players).filter((p) => p.id !== s.turn && s.calls[p.id]);
      const wrong = callers.filter((p) => s.calls[p.id] !== color).map((p) => p.id);
      // With a single caller a "sweep" would mean the dealer pays every miss, so it needs two.
      const sweep = callers.length >= 2 && wrong.length === callers.length;
      return { state: { ...s, seed: rng.seed, phase: 'result', card, deck: rest, payers: sweep ? [s.turn] : wrong, sweep } };
    }
    case 'settle':
      return { state: nextRound(s, ctx), paid: s.payers, between: true };
    case 'skip':
      return { state: nextRound(s, ctx), between: true };
  }
}

export const reseat = (s: RedBlack, ctx: Ctx): RedBlack => {
  const turn = seated(ctx.players, s.turn);
  const { [turn]: _dealer, ...calls } = s.calls;
  return { ...s, turn, calls };
};
