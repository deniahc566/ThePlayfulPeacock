import { after, present, seated } from './house';
import { draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/** One person reads, the table reacts, someone taps the names of whoever pays. */
export interface Tap {
  id: 'never-have-i-ever' | 'most-likely-to' | 'never-after-dark';
  seed: number;
  turn: string;
  promptId: string;
  used: string[];
  payers: string[];
  /** Cards played and not skipped, which is what warms the Back Room deck up. */
  played: number;
}
export type TapMove = { type: 'payer'; player: string } | { type: 'settle' } | { type: 'skip' };

function read(id: Tap['id'], seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): Tap {
  const rng = new Rng(seed);
  const p = draw(deck, used, ctx.limits, rng, heatOf(played, ctx.players));
  return { id, seed: rng.seed, turn, promptId: p.id, used: p.used, payers: [], played };
}
export const init = (id: Tap['id'], ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Tap => read(id, seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Tap, m: TapMove, ctx: Ctx, deck: Prompt[]): Outcome<Tap> {
  if (m.type === 'payer') {
    const on = s.payers.includes(m.player);
    return { state: { ...s, payers: on ? s.payers.filter((x) => x !== m.player) : [...s.payers, m.player] } };
  }
  const state = read(s.id, s.seed, s.used, (s.played ?? 0) + (m.type === 'skip' ? 0 : 1), after(ctx.players, s.turn), ctx, deck);
  return { state, paid: m.type === 'settle' ? s.payers : [], between: true };
}

export const reseat = (s: Tap, ctx: Ctx): Tap => {
  const here = new Set(present(ctx.players).map((p) => p.id));
  return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((x) => here.has(x)) };
};
