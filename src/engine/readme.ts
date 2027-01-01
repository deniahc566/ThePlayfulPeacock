import { after, present, seated } from './house';
import { draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Side } from './split';
import type { Ctx, Outcome, Prompt } from './types';

/** One person answers in secret, everybody else says what they think the answer was. */
export interface ReadMe {
  id: 'read-me';
  seed: number;
  /** Whoever is being read. */
  turn: string;
  phase: 'pick' | 'guess' | 'result';
  questionId: string;
  used: string[];
  answer?: Side;
  calls: Record<string, Side>;
  payers: string[];
  /** Questions answered and not skipped, which is what warms the deck up. */
  played: number;
}
export type ReadMeMove = { type: 'lock'; side: Side } | { type: 'swap' } | { type: 'call'; player: string; side: Side } | { type: 'reveal' } | { type: 'settle' } | { type: 'skip' };

export const readers = (s: ReadMe, ctx: Ctx) => present(ctx.players).filter((p) => p.id !== s.turn);

function ask(seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): ReadMe {
  const rng = new Rng(seed);
  const q = draw(deck, used, ctx.limits, rng, heatOf(played, ctx.players));
  return { id: 'read-me', seed: rng.seed, turn, phase: 'pick', questionId: q.id, used: q.used, calls: {}, payers: [], played };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): ReadMe => ask(seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export function move(s: ReadMe, m: ReadMeMove, ctx: Ctx, deck: Prompt[]): Outcome<ReadMe> {
  switch (m.type) {
    case 'lock': return s.phase === 'pick' ? { state: { ...s, phase: 'guess', answer: m.side } } : { state: s };
    case 'swap': return s.phase === 'pick' ? { state: ask(s.seed, s.used, s.played, s.turn, ctx, deck) } : { state: s };
    case 'call': {
      if (s.phase !== 'guess' || !readers(s, ctx).some((p) => p.id === m.player)) return { state: s };
      const calls = { ...s.calls };
      if (calls[m.player] === m.side) delete calls[m.player];
      else calls[m.player] = m.side;
      return { state: { ...s, calls } };
    }
    case 'reveal': {
      if (s.phase !== 'guess') return { state: s };
      const said = readers(s, ctx).filter((p) => s.calls[p.id]);
      const wrong = said.filter((p) => s.calls[p.id] !== s.answer);
      // Read by everybody who tried: the open book pays.
      const payers = !said.length ? [] : wrong.length ? wrong.map((p) => p.id) : [s.turn];
      return { state: { ...s, phase: 'result', payers } };
    }
    case 'settle':
    case 'skip':
      return { state: ask(s.seed, s.used, s.played + (s.phase === 'result' ? 1 : 0), after(ctx.players, s.turn), ctx, deck), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

/** Without the person being read there is nothing left to guess. */
export const reseat = (s: ReadMe, ctx: Ctx, deck: Prompt[]): ReadMe => {
  const here = present(ctx.players).map((p) => p.id);
  if (!here.includes(s.turn)) return ask(s.seed, s.used, s.played, seated(ctx.players, s.turn), ctx, deck);
  return { ...s, calls: Object.fromEntries(Object.entries(s.calls).filter(([id]) => here.includes(id))), payers: s.payers.filter((x) => here.includes(x)) };
};
