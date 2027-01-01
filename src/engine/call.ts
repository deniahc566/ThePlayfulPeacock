import { after, present, seated } from './house';
import { draw } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/** The phone lies in the middle and turns over one thing for everybody at once: two letters, or a number to count to. */
export interface Call {
  id: 'two-letters' | 'finger-of-fate';
  seed: number;
  /** Whoever turns it over. */
  turn: string;
  phase: 'ready' | 'open';
  promptId?: string;
  number?: number;
  used: string[];
  payers: string[];
}
export type CallMove = { type: 'turn-over' } | { type: 'payer'; player: string } | { type: 'settle' } | { type: 'skip' };

/** Long enough that nobody can work out where the count will end before it starts. */
export const STEPS = [5, 15] as const;

export const init = (id: Call['id'], ctx: Ctx, seed: number, used: string[] = []): Call => ({ id, seed, turn: present(ctx.players)[0]!.id, phase: 'ready', used, payers: [] });

export function move(s: Call, m: CallMove, ctx: Ctx, deck: Prompt[]): Outcome<Call> {
  if (m.type === 'turn-over') {
    if (s.phase !== 'ready') return { state: s };
    const rng = new Rng(s.seed);
    if (s.id === 'finger-of-fate') return { state: { ...s, phase: 'open', number: STEPS[0] + rng.int(STEPS[1] - STEPS[0] + 1), seed: rng.seed } };
    const q = draw(deck, s.used, [], rng);
    return { state: { ...s, phase: 'open', promptId: q.id, used: q.used, seed: rng.seed } };
  }
  if (m.type === 'payer') {
    if (s.phase !== 'open') return { state: s };
    // One round, one person: tapping somebody else moves the mark.
    return { state: { ...s, payers: s.payers.includes(m.player) ? [] : [m.player] } };
  }
  return { state: { ...s, phase: 'ready', promptId: undefined, number: undefined, payers: [], turn: after(ctx.players, s.turn) }, paid: m.type === 'settle' ? s.payers : [], between: true };
}

export const reseat = (s: Call, ctx: Ctx): Call => {
  const here = present(ctx.players).map((p) => p.id);
  const turn = seated(ctx.players, s.turn);
  // The count starts from whoever turned it over. Without them, count again.
  if (turn !== s.turn && s.id === 'finger-of-fate') return { ...s, turn, phase: 'ready', number: undefined, payers: [] };
  return { ...s, turn, payers: s.payers.filter((x) => here.includes(x)) };
};
