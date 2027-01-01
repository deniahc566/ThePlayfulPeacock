import { anyPair, mayPair, present, seated } from './house';
import { agreed, allowed, draw, heatOf, passedOver } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/** The boss gives an order to numbers. Only the phone knows whose numbers they are. */
export interface Boss {
  id: 'the-boss';
  seed: number;
  turn: string; // the boss
  phase: 'orders' | 'reveal';
  offers: string[];
  used: string[];
  /** Number worn by each person this round. The boss has none. */
  numbers: Record<string, number>;
  /** The two people an order would land on: [a, b]. */
  targets: [string, string];
  orderId?: string;
  /** Orders carried out, which is what warms the deck up. */
  played: number;
}
export type BossMove = { type: 'order'; id: string } | { type: 'reshuffle' } | { type: 'done' } | { type: 'skip' };

function crown(seed: number, used: string[], played: number, turn: string, ctx: Ctx, all: Prompt[]): Boss {
  const rng = new Rng(seed);
  const others = rng.shuffle(present(ctx.players).filter((p) => p.id !== turn));
  const numbers = Object.fromEntries(others.map((p, i) => [p.id, i + 1]));
  const ids = rng.shuffle(others).map((p) => p.id);
  const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b): [string, string] => [a, b]));
  const fine = pairs.filter(([a, b]) => mayPair(ctx, a, b));
  const targets = (fine.length ? fine : pairs)[rng.int((fine.length || pairs.length))]!;
  // Nobody left who may be paired: only orders that carry no label at all.
  const deck = (fine.length ? all : all.filter((o) => !o.tags?.length)).filter((o) => agreed(ctx, o, targets));
  const offers: string[] = [];
  let seen = used;
  const want = Math.min(3, allowed(deck, ctx.limits).length);
  while (offers.length < want) {
    // Three different orders, also when the deck runs out halfway and starts again.
    const d = draw(deck.filter((o) => !offers.includes(o.id)), seen, ctx.limits, rng, heatOf(played, ctx.players));
    offers.push(d.id);
    seen = d.used;
  }
  return { id: 'the-boss', seed: rng.seed, turn, phase: 'orders', offers, used: seen, numbers, targets, played };
}
/** People who can be the boss and still leave two others who may be paired. */
const bosses = (ctx: Ctx, not?: string) => {
  const here = present(ctx.players).filter((p) => p.id !== not);
  const fit = here.filter((p) => anyPair(ctx, p.id));
  return (fit.length ? fit : here).map((p) => p.id);
};
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Boss => crown(seed, used, 0, bosses(ctx)[0]!, ctx, deck);

export function move(s: Boss, m: BossMove, ctx: Ctx, deck: Prompt[]): Outcome<Boss> {
  if (m.type === 'order') return s.phase === 'orders' && s.offers.includes(m.id) ? { state: { ...s, phase: 'reveal', orderId: m.id, used: passedOver(s.used, s.offers.filter((id) => id !== m.id)) } } : { state: s };
  if (m.type === 'reshuffle') return s.phase === 'orders' ? { state: crown(s.seed, s.used, s.played, s.turn, ctx, deck) } : { state: s };
  const rng = new Rng(s.seed);
  const others = bosses(ctx, s.turn);
  return { state: crown(rng.seed, s.used, s.played + (m.type === 'done' ? 1 : 0), others[rng.int(others.length)]!, ctx, deck), between: true };
}

export const reseat = (s: Boss, ctx: Ctx, deck: Prompt[]): Boss => {
  const here = present(ctx.players).map((p) => p.id);
  const same = here.length === Object.keys(s.numbers).length + 1 && here.every((id) => id === s.turn || id in s.numbers);
  return same ? s : crown(s.seed, s.used, s.played, seated(ctx.players, s.turn), ctx, deck);
};
