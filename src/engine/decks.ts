import type { Card, Ctx, Heat, LimitTag, Player, Prompt, Suit } from './types';
import type { Rng } from './rng';

export const SUITS: Suit[] = ['spade', 'heart', 'diamond', 'club'];
export const freshDeck = (rng: Rng): Card[] =>
  rng.shuffle(SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ rank: i + 1, suit }))));

export const colorOf = (c: Card) => (c.suit === 'heart' || c.suit === 'diamond' ? 'red' : 'black');

/** What this table may see. The tame cards only join in when so much was left out that the rest would soon repeat. */
export function allowed(deck: Prompt[], limits: LimitTag[]): Prompt[] {
  const left = deck.filter((p) => !p.tags?.some((t) => limits.includes(t)));
  const bold = left.filter((p) => !p.spare);
  return bold.length >= Math.min(12, deck.filter((p) => !p.spare).length / 2) ? bold : left;
}

/** Whether everybody a card would involve said yes to what it asks for. */
export const agreed = (ctx: Ctx, card: Pick<Prompt, 'needs'>, ids: string[]): boolean =>
  !card.needs?.some((n) => ids.some((id) => !ctx.ok?.[n]?.includes(id)));

/**
 * How bold the next card may be, from the cards this table has already played. It opens warm, and one time round
 * is enough for the boldest, six cards at a big table. A card somebody skipped doesn't count, so a table that hesitates stays where it is.
 */
export const heatOf = (played: number, players: Player[]): Heat => {
  const lap = Math.min(6, Math.max(3, players.filter((p) => !p.away).length));
  return Math.min(3, 2 + Math.floor(played / lap)) as Heat;
};

/**
 * The cards that fit how warm the table is. Seven in ten are as bold as it gets right now. The others may be any
 * milder one, because a climb without a breather makes the boldest questions feel bolder than they are.
 */
export function near<T extends { heat?: Heat }>(cards: T[], heat: Heat, rng: Rng): T[] {
  const of = (c: T) => c.heat ?? 1;
  const up = cards.filter((c) => of(c) <= heat);
  if (up.length) {
    const top = Math.max(...up.map(of));
    return rng.next() < 0.7 ? up.filter((c) => of(c) === top) : up;
  }
  const mildest = Math.min(...cards.map(of));
  return cards.filter((c) => of(c) === mildest);
}

/** Draw without repeats until the allowed deck runs out, then start it again. */
export function draw(deck: Prompt[], used: string[], limits: LimitTag[], rng: Rng, heat: Heat = 3): { id: string; used: string[] } {
  const pool = allowed(deck, limits);
  let left = pool.filter((p) => !used.includes(p.id));
  let seen = used;
  if (left.length === 0) {
    left = pool;
    seen = [];
  }
  left = near(left, heat, rng);
  const id = left[rng.int(left.length)]!.id;
  return { id, used: [...seen, id] };
}
