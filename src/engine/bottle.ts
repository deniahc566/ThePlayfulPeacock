import { present, seated } from './house';
import { draw } from './decks';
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
  used: Record<string, string[]>;
}
export type BottleMove = { type: 'spin' } | { type: 'choose'; kind: BottleKind } | { type: 'done' } | { type: 'skip' };

export const init = (ctx: Ctx, seed: number): Bottle => ({ id: 'spin-the-bottle', seed, turn: present(ctx.players)[0]!.id, phase: 'idle', angle: 0, used: {} });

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
    return { state: { ...s, seed: rng.seed, phase: 'picked', target, angle } };
  }
  if (m.type === 'choose') {
    if (s.phase !== 'picked') return { state: s };
    const rng = new Rng(s.seed);
    const d = draw(decks[m.kind], s.used[m.kind] ?? [], ctx.limits, rng);
    return { state: { ...s, seed: rng.seed, phase: 'card', kind: m.kind, promptId: d.id, used: { ...s.used, [m.kind]: d.used } } };
  }
  return { state: { ...s, turn: seated(ctx.players, s.target ?? s.turn), phase: 'idle', target: undefined, kind: undefined, promptId: undefined }, between: true };
}

export const reseat = (s: Bottle, ctx: Ctx): Bottle => {
  const turn = seated(ctx.players, s.turn);
  const gone = s.target && !present(ctx.players).some((p) => p.id === s.target);
  return gone ? { ...s, turn, phase: 'idle', target: undefined, kind: undefined, promptId: undefined } : { ...s, turn };
};
