import { after, matched, present } from './house';
import { allowed, draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export interface FaceDecks {
  lines: Prompt[];
  ways: Prompt[];
}
/** Say this, in this way, to that person. Whoever smiles first pays. */
export interface Face {
  id: 'straight-face';
  seed: number;
  turn: string;
  target: string;
  lineId: string;
  wayId: string;
  used: { lines: string[]; ways: string[] };
  payers: string[];
  /** Lines said and not skipped, which is what warms the deck up. */
  played: number;
}
export type FaceMove = { type: 'payer'; player: string } | { type: 'settle' } | { type: 'skip' };

function pair(seed: number, used: Face['used'], played: number, turn: string, ctx: Ctx, decks: FaceDecks): Face {
  const rng = new Rng(seed);
  const [who, target] = matched(ctx, turn, rng);
  const line = draw(decks.lines, used.lines, ctx.limits, rng, heatOf(played, ctx.players));
  const way = draw(decks.ways, used.ways, ctx.limits, rng);
  return { id: 'straight-face', seed: rng.seed, turn: who, target, lineId: line.id, wayId: way.id, used: { lines: line.used, ways: way.used }, payers: [], played };
}
export const init = (ctx: Ctx, seed: number, decks: FaceDecks, used: Partial<Face['used']> = {}): Face => pair(seed, { lines: [], ways: [], ...used }, 0, present(ctx.players)[0]!.id, ctx, decks);

export function move(s: Face, m: FaceMove, ctx: Ctx, decks: FaceDecks): Outcome<Face> {
  if (m.type === 'payer') {
    if (m.player !== s.turn && m.player !== s.target) return { state: s };
    const on = s.payers.includes(m.player);
    return { state: { ...s, payers: on ? s.payers.filter((x) => x !== m.player) : [...s.payers, m.player] } };
  }
  return { state: pair(s.seed, s.used, s.played + (m.type === 'settle' ? 1 : 0), after(ctx.players, s.turn), ctx, decks), paid: m.type === 'settle' ? s.payers : [], between: true };
}

export const reseat = (s: Face, ctx: Ctx, decks: FaceDecks): Face => {
  const here = present(ctx.players).map((p) => p.id);
  const fine = here.includes(s.turn) && here.includes(s.target) && allowed(decks.lines, ctx.limits).some((c) => c.id === s.lineId) && allowed(decks.ways, ctx.limits).some((c) => c.id === s.wayId);
  return fine ? s : pair(s.seed, s.used, s.played, s.turn, ctx, decks);
};
