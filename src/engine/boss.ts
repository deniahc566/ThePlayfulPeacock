import { present, seated } from './house';
import { allowed, draw } from './decks';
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
}
export type BossMove = { type: 'order'; id: string } | { type: 'reshuffle' } | { type: 'done' } | { type: 'skip' };

function crown(seed: number, used: string[], turn: string, ctx: Ctx, deck: Prompt[]): Boss {
  const rng = new Rng(seed);
  const others = rng.shuffle(present(ctx.players).filter((p) => p.id !== turn));
  const numbers = Object.fromEntries(others.map((p, i) => [p.id, i + 1]));
  const targets = rng.shuffle(others).slice(0, 2).map((p) => p.id) as [string, string];
  const offers: string[] = [];
  let seen = used;
  const want = Math.min(3, allowed(deck, ctx.limits).length);
  while (offers.length < want) {
    const d = draw(deck, [...seen, ...offers], ctx.limits, rng);
    if (offers.includes(d.id)) break;
    offers.push(d.id);
    seen = d.used;
  }
  return { id: 'the-boss', seed: rng.seed, turn, phase: 'orders', offers, used: seen, numbers, targets };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[]): Boss => crown(seed, [], present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Boss, m: BossMove, ctx: Ctx, deck: Prompt[]): Outcome<Boss> {
  if (m.type === 'order') return s.phase === 'orders' && s.offers.includes(m.id) ? { state: { ...s, phase: 'reveal', orderId: m.id } } : { state: s };
  if (m.type === 'reshuffle') return s.phase === 'orders' ? { state: crown(s.seed, s.used, s.turn, ctx, deck) } : { state: s };
  const rng = new Rng(s.seed);
  const others = present(ctx.players).filter((p) => p.id !== s.turn);
  return { state: crown(rng.seed, s.used, others[rng.int(others.length)]!.id, ctx, deck), between: true };
}

export const reseat = (s: Boss, ctx: Ctx, deck: Prompt[]): Boss => {
  const here = present(ctx.players).map((p) => p.id);
  const same = here.length === Object.keys(s.numbers).length + 1 && here.every((id) => id === s.turn || id in s.numbers);
  return same ? s : crown(s.seed, s.used, seated(ctx.players, s.turn), ctx, deck);
};
