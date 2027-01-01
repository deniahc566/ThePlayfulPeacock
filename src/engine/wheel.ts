import { after, mayPair, present, seated } from './house';
import { agreed, draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export type Vice = 'truth' | 'dare' | 'toast' | 'water' | 'free';
/** Clockwise from twelve o'clock. */
export const SEGMENTS: Vice[] = ['dare', 'truth', 'toast', 'dare', 'water', 'truth', 'dare', 'free'];

export interface WheelDecks {
  truths: Prompt[];
  dares: Prompt[];
  toasts: Prompt[];
}
export interface Wheel {
  id: 'wheel-of-vice';
  seed: number;
  turn: string;
  phase: 'idle' | 'landed';
  /** Total degrees turned so far, so the next spin starts where the last one stopped. */
  angle: number;
  segment?: number;
  promptId?: string;
  /** Who a dare is done with, when it names somebody. */
  whom?: string;
  used: Record<string, string[]>;
  /** Spins played and not skipped, which is what warms the decks up. */
  played: number;
}
export type WheelMove = { type: 'spin' } | { type: 'done' } | { type: 'skip' };

const DECK: Partial<Record<Vice, keyof WheelDecks>> = { truth: 'truths', dare: 'dares', toast: 'toasts' };

export const init = (ctx: Ctx, seed: number, used: Wheel['used'] = {}): Wheel => ({
  id: 'wheel-of-vice', seed, turn: present(ctx.players)[0]!.id, phase: 'idle', angle: 0, used, played: 0,
});

export function move(s: Wheel, m: WheelMove, ctx: Ctx, decks: WheelDecks): Outcome<Wheel> {
  if (m.type === 'spin') {
    if (s.phase !== 'idle') return { state: s };
    const rng = new Rng(s.seed);
    const segment = rng.int(SEGMENTS.length);
    const slice = 360 / SEGMENTS.length;
    // Stop with the segment at the arrow, a little off its centre line.
    const rest = 360 - segment * slice + (rng.next() - 0.5) * slice * 0.6;
    const angle = Math.ceil(s.angle / 360) * 360 + 360 * 3 + rest;
    const deck = DECK[SEGMENTS[segment]!];
    const next: Wheel = { ...s, phase: 'landed', segment, angle, promptId: undefined, whom: undefined, used: { ...s.used } };
    if (deck) {
      const mates = (c: Prompt) => present(ctx.players).filter((p) => mayPair(ctx, s.turn, p.id) && agreed(ctx, c, [s.turn, p.id]));
      const fit = decks[deck].filter((c) => (c.en.includes('{p}') ? mates(c).length > 0 : agreed(ctx, c, [s.turn])));
      const d = draw(fit, s.used[deck] ?? [], ctx.limits, rng, heatOf(s.played, ctx.players));
      const card = fit.find((c) => c.id === d.id)!;
      const partners = mates(card);
      next.promptId = d.id;
      if (card.en.includes('{p}')) next.whom = partners[rng.int(partners.length)]!.id;
      next.used[deck] = d.used;
    }
    next.seed = rng.seed;
    return { state: next };
  }
  const toast = m.type === 'done' && s.phase === 'landed' && SEGMENTS[s.segment!] === 'toast';
  return {
    state: { ...s, played: s.played + (m.type === 'done' ? 1 : 0), phase: 'idle', segment: undefined, promptId: undefined, whom: undefined, turn: after(ctx.players, s.turn) },
    paid: toast ? present(ctx.players).map((p) => p.id) : [],
    between: true,
  };
}

export const reseat = (s: Wheel, ctx: Ctx): Wheel => {
  const turn = seated(ctx.players, s.turn);
  // Whoever the dare was with has left the table, or it is somebody else's turn now: spin again.
  const gone = s.whom && (turn !== s.turn || !present(ctx.players).some((p) => p.id === s.whom));
  return gone ? { ...s, turn, phase: 'idle', segment: undefined, promptId: undefined, whom: undefined } : { ...s, turn };
};
