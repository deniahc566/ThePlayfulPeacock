import type { Card, LimitTag, Prompt, Suit } from './types';
import type { Rng } from './rng';

export const SUITS: Suit[] = ['spade', 'heart', 'diamond', 'club'];
export const freshDeck = (rng: Rng): Card[] =>
  rng.shuffle(SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ rank: i + 1, suit }))));

export const colorOf = (c: Card) => (c.suit === 'heart' || c.suit === 'diamond' ? 'red' : 'black');

export const allowed = (deck: Prompt[], limits: LimitTag[]): Prompt[] =>
  deck.filter((p) => !p.tags?.some((t) => limits.includes(t)));

/** Draw without repeats until the allowed deck runs out, then start it again. */
export function draw(deck: Prompt[], used: string[], limits: LimitTag[], rng: Rng): { id: string; used: string[] } {
  const pool = allowed(deck, limits);
  let left = pool.filter((p) => !used.includes(p.id));
  let seen = used;
  if (left.length === 0) {
    left = pool;
    seen = [];
  }
  const id = left[rng.int(left.length)]!.id;
  return { id, used: [...seen, id] };
}
