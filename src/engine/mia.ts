import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

/** Every score two dice can make, lowest first. 66 is the best of the doubles, and 21 beats everything. */
export const SCORES = [31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65, 11, 22, 33, 44, 55, 66, 21];
export const MIA = 21;
const beats = (a: number, b?: number): boolean => b === undefined || SCORES.indexOf(a) > SCORES.indexOf(b);
/** What can still be said over the last claim. */
export const higher = (said?: number): number[] => SCORES.filter((v) => beats(v, said));

export interface Mia {
  id: 'mia';
  seed: number;
  turn: string;
  /** claim: `turn` looks under the cup, alone. face: `turn` believes the last claim or doesn't. open: the cup is up. */
  phase: 'claim' | 'face' | 'open';
  /** The dice under the cup, as a score. */
  score: number;
  said?: number;
  /** Who said it. */
  by?: string;
  /** Took the last claim on trust, so the phone is already in the right hands. */
  kept?: boolean;
  /** Gave way to a Mia without looking, so the dice stay a secret. */
  folded?: boolean;
  /** The last claim went all the way round and nobody touched it, so these are new dice. */
  again?: boolean;
  payers: string[];
}
export type MiaMove =
  | { type: 'say'; value: number }
  | { type: 'trust' }
  | { type: 'doubt' }
  | { type: 'fold' }
  | { type: 'settle' }
  | { type: 'skip' };

function shake(seed: number) {
  const rng = new Rng(seed);
  const [a, b] = [rng.int(6) + 1, rng.int(6) + 1];
  return { score: Math.max(a, b) * 10 + Math.min(a, b), seed: rng.seed };
}
const round = (seed: number, turn: string): Mia => ({ id: 'mia', turn, phase: 'claim', payers: [], ...shake(seed) });
export const init = (ctx: Ctx, seed: number): Mia => round(seed, present(ctx.players)[0]!.id);

export function move(s: Mia, m: MiaMove, ctx: Ctx): Outcome<Mia> {
  switch (m.type) {
    case 'say':
      if (s.phase !== 'claim' || !higher(s.said).includes(m.value)) return { state: s };
      return { state: { ...s, phase: 'face', said: m.value, by: s.turn, turn: after(ctx.players, s.turn), again: undefined } };
    case 'trust':
      return s.phase === 'face' && s.said !== MIA ? { state: { ...s, ...shake(s.seed), phase: 'claim', kept: true } } : { state: s };
    case 'doubt':
      return s.phase === 'face' ? { state: { ...s, phase: 'open', payers: [beats(s.said!, s.score) ? s.by! : s.turn] } } : { state: s };
    case 'fold':
      return s.phase === 'face' && s.said === MIA ? { state: { ...s, phase: 'open', folded: true, payers: [s.turn] } } : { state: s };
    case 'settle':
    case 'skip': {
      if (s.phase === 'open') return { state: round(s.seed, seated(ctx.players, s.payers[0] ?? s.turn)), paid: m.type === 'settle' ? s.payers : [], between: true };
      if (m.type === 'settle') return { state: s };
      const turn = after(ctx.players, s.turn);
      // The cup has been all the way round and nobody wanted it, or nobody has said a thing: start over.
      if (turn === s.by || s.said === undefined) return { state: { ...round(s.seed, turn), ...(s.said !== undefined && { again: true }) }, between: true };
      // Out while holding the cup: the next person shakes it, and still has the same claim to beat.
      return { state: s.phase === 'claim' ? { ...s, ...shake(s.seed), turn, kept: false } : { ...s, turn } };
    }
  }
}

/** Whoever said it or has to answer it left: there is nothing to call any more. */
export function reseat(s: Mia, ctx: Ctx): Mia {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  if (s.phase === 'open') return { ...s, turn, payers: s.payers.filter((id) => here.has(id)) };
  return turn === s.turn && (!s.by || here.has(s.by)) ? s : round(s.seed, turn);
}
