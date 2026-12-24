import { after, present, seated } from './house';
import { draw } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/** The phone whispers a "who" question. Only the name is said aloud, and a coin decides the rest. */
export interface Paranoia {
  id: 'paranoia';
  seed: number;
  turn: string;
  phase: 'read' | 'named' | 'result';
  questionId: string;
  used: string[];
  named?: string;
  /** true = heads, the question is read out. */
  told?: boolean;
}
export type ParanoiaMove = { type: 'name'; player: string } | { type: 'flip-coin' } | { type: 'done' } | { type: 'skip' };

function whisper(seed: number, used: string[], turn: string, ctx: Ctx, deck: Prompt[]): Paranoia {
  const rng = new Rng(seed);
  const q = draw(deck, used, ctx.limits, rng);
  return { id: 'paranoia', seed: rng.seed, turn, phase: 'read', questionId: q.id, used: q.used };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[]): Paranoia => whisper(seed, [], present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Paranoia, m: ParanoiaMove, ctx: Ctx, deck: Prompt[]): Outcome<Paranoia> {
  if (m.type === 'name') {
    if (s.phase !== 'read' || m.player === s.turn) return { state: s };
    return { state: { ...s, phase: 'named', named: m.player } };
  }
  if (m.type === 'flip-coin') {
    if (s.phase !== 'named') return { state: s };
    const rng = new Rng(s.seed);
    return { state: { ...s, told: rng.next() < 0.5, seed: rng.seed, phase: 'result' } };
  }
  return { state: whisper(s.seed, s.used, after(ctx.players, s.turn), ctx, deck), between: true };
}

export const reseat = (s: Paranoia, ctx: Ctx, deck: Prompt[]): Paranoia => {
  const here = (id?: string) => !id || present(ctx.players).some((p) => p.id === id);
  if (here(s.turn) && here(s.named)) return s;
  return whisper(s.seed, s.used, seated(ctx.players, s.turn), ctx, deck);
};
