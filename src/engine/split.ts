import { after, present, seated } from './house';
import { draw } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export type Side = 'a' | 'b';

/** Everyone picks one of two sides, then the table finds out. */
export interface Split {
  id: 'would-you-rather' | 'big-or-small';
  seed: number;
  /** Reader, or the person shaking the dice. */
  turn: string;
  phase: 'call' | 'result';
  calls: Record<string, Side>;
  promptId?: string;
  used: string[];
  dice?: number[];
  /** Who was right (dice) or which side is smaller (question). none = nobody pays; triple = everyone toasts. */
  outcome?: Side | 'none' | 'triple';
  payers: string[];
}
export type SplitMove = { type: 'call'; player: string; side: Side } | { type: 'reveal' } | { type: 'roll' } | { type: 'settle' } | { type: 'skip' };

const isDice = (s: Pick<Split, 'id'>) => s.id === 'big-or-small';
/** The person shaking the dice doesn't bet. With a question, everybody answers. */
export const callers = (s: Split, ctx: Ctx) => present(ctx.players).filter((p) => !isDice(s) || p.id !== s.turn);

function open(id: Split['id'], seed: number, used: string[], turn: string, deck: Prompt[]): Split {
  const base = { id, turn, phase: 'call' as const, calls: {}, payers: [] };
  if (id === 'big-or-small') return { ...base, seed, used };
  const rng = new Rng(seed);
  const p = draw(deck, used, [], rng);
  return { ...base, seed: rng.seed, promptId: p.id, used: p.used };
}
export const init = (id: Split['id'], ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Split => open(id, seed, used, present(ctx.players)[0]!.id, deck);

/** 4-10 is small, 11-17 is big, three of a kind is neither. */
export function readDice(dice: number[]): Side | 'triple' {
  if (dice.every((d) => d === dice[0])) return 'triple';
  return dice.reduce((x, y) => x + y, 0) <= 10 ? 'a' : 'b';
}

export function move(s: Split, m: SplitMove, ctx: Ctx, deck: Prompt[]): Outcome<Split> {
  switch (m.type) {
    case 'call': {
      if (s.phase !== 'call' || !callers(s, ctx).some((p) => p.id === m.player)) return { state: s };
      const calls = { ...s.calls };
      if (calls[m.player] === m.side) delete calls[m.player];
      else calls[m.player] = m.side;
      return { state: { ...s, calls } };
    }
    case 'roll':
    case 'reveal': {
      if (s.phase !== 'call') return { state: s };
      const said = callers(s, ctx).filter((p) => s.calls[p.id]);
      if (isDice(s)) {
        const rng = new Rng(s.seed);
        const dice = [0, 0, 0].map(() => rng.int(6) + 1);
        const outcome = readDice(dice);
        const payers = outcome === 'triple' ? present(ctx.players) : said.filter((p) => s.calls[p.id] !== outcome);
        return { state: { ...s, seed: rng.seed, phase: 'result', dice, outcome, payers: payers.map((p) => p.id) } };
      }
      const a = said.filter((p) => s.calls[p.id] === 'a');
      const b = said.filter((p) => s.calls[p.id] === 'b');
      const level = a.length === b.length || !a.length || !b.length;
      const few = a.length < b.length ? a : b;
      return { state: { ...s, phase: 'result', outcome: level ? 'none' : few === a ? 'a' : 'b', payers: level ? [] : few.map((p) => p.id) } };
    }
    case 'settle':
    case 'skip':
      return { state: open(s.id, s.seed, s.used, after(ctx.players, s.turn), deck), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

export const reseat = (s: Split, ctx: Ctx): Split => {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  const calls = Object.fromEntries(Object.entries(s.calls).filter(([id]) => here.has(id) && !(isDice(s) && id === turn)));
  return { ...s, turn, calls, payers: s.payers.filter((x) => here.has(x)) };
};
