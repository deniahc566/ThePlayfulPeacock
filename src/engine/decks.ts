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

/** Cards this phone hasn't shown yet. Once all of them have been up, the third that was shown longest ago. */
export function rested<T extends { id: string }>(cards: T[], used: string[]): T[] {
  const unseen = cards.filter((c) => !used.includes(c.id));
  if (unseen.length) return unseen;
  return [...cards].sort((a, b) => used.lastIndexOf(a.id) - used.lastIndexOf(b.id)).slice(0, Math.ceil(cards.length / 3));
}
/** Shown just now: the last ones to come back. */
export const shown = (used: string[], ...ids: string[]): string[] => [...used.filter((id) => !ids.includes(id)), ...ids];
/** Dealt but passed over. They come back before anything that was played. */
export const passedOver = (used: string[], ids: string[]): string[] => [...ids, ...used.filter((id) => !ids.includes(id))];

/** One card, no bolder than the table is ready for. An opening lap would rather repeat an old card than skip ahead to a bold one. */
export function pick<T extends { id: string; heat?: Heat }>(cards: T[], used: string[], heat: Heat, rng: Rng): T {
  const warm = cards.filter((c) => (c.heat ?? 1) <= heat);
  const left = near(rested(warm.length ? warm : cards, used), heat, rng);
  return left[rng.int(left.length)]!;
}

/** Draw from what this table may see. `used` is every card shown so far, the latest last, also from earlier games. */
export function draw(deck: Prompt[], used: string[], limits: LimitTag[], rng: Rng, heat: Heat = 3): { id: string; used: string[] } {
  const { id } = pick(allowed(deck, limits), used, heat, rng);
  return { id, used: shown(used, id) };
}
