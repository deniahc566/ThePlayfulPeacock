import { mayPair, present, seated } from './house';
import { agreed, draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export type BottleKind = 'truths' | 'dares';
export type BottleDecks = Record<BottleKind, Prompt[]>;

export interface Bottle {
  id: 'spin-the-bottle';
  seed: number;
  /** Whoever is spinning. The person it lands on spins next. */
  turn: string;
  phase: 'idle' | 'picked' | 'card';
  angle: number;
  target?: string;
  kind?: BottleKind;
  promptId?: string;
  /** How many sat round the bottle when it was spun. */
  seats?: number;
  used: Record<string, string[]>;
  /** Cards played and not skipped, which is what warms the deck up. */
  played: number;
}
export type BottleMove = { type: 'spin' } | { type: 'choose'; kind: BottleKind } | { type: 'done' } | { type: 'skip' };

export const init = (ctx: Ctx, seed: number, used: Bottle['used'] = {}): Bottle => ({ id: 'spin-the-bottle', seed, turn: present(ctx.players)[0]!.id, phase: 'idle', angle: 0, used, played: 0 });

export function move(s: Bottle, m: BottleMove, ctx: Ctx, decks: BottleDecks): Outcome<Bottle> {
  const people = present(ctx.players);
  if (m.type === 'spin') {
    if (s.phase !== 'idle') return { state: s };
    const rng = new Rng(s.seed);
    const others = people.filter((p) => p.id !== s.turn);
    const target = others[rng.int(others.length)]!.id;
    const slice = 360 / people.length;
    const seat = people.findIndex((p) => p.id === target) * slice;
    const angle = Math.ceil(s.angle / 360) * 360 + 360 * 3 + seat + (rng.next() - 0.5) * slice * 0.5;
    return { state: { ...s, seed: rng.seed, phase: 'picked', target, angle, seats: people.length } };
  }
  if (m.type === 'choose') {
    if (s.phase !== 'picked') return { state: s };
    const rng = new Rng(s.seed);
    // Some dares are about whoever spun. If one of the two asked not to be paired, those stay in the box.
    const pair = !s.target || mayPair(ctx, s.turn, s.target);
    const deck = decks[m.kind].filter((x) => (x.en.includes('{p}') ? pair && agreed(ctx, x, [s.turn, s.target!]) : agreed(ctx, x, [s.turn])));
    const d = draw(deck, s.used[m.kind] ?? [], ctx.limits, rng, heatOf(s.played, ctx.players));
    return { state: { ...s, seed: rng.seed, phase: 'card', kind: m.kind, promptId: d.id, used: { ...s.used, [m.kind]: d.used } } };
  }
  return { state: { ...s, played: s.played + (m.type === 'done' ? 1 : 0), turn: seated(ctx.players, s.target ?? s.turn), phase: 'idle', target: undefined, kind: undefined, promptId: undefined }, between: true };
}

export const reseat = (s: Bottle, ctx: Ctx): Bottle => {
  const turn = seated(ctx.players, s.turn);
  const here = present(ctx.players);
  // A changed circle would leave the bottle pointing at the wrong seat.
  const gone = s.target && (!here.some((p) => p.id === s.target) || (s.phase === 'picked' && s.seats !== here.length));
  return gone ? { ...s, turn, phase: 'idle', target: undefined, kind: undefined, promptId: undefined } : { ...s, turn };
};
