import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

export const SYMBOLS = ['deer', 'gourd', 'rooster', 'fish', 'crab', 'shrimp'] as const;
export type Sym = (typeof SYMBOLS)[number];

export interface BauCua {
  id: 'bau-cua';
  seed: number;
  /** Holds the bowl this round and doesn't pick. */
  turn: string;
  phase: 'pick' | 'result';
  /** null = sat this round out. */
  picks: Record<string, Sym | null>;
  dice?: Sym[];
  payers: string[];
  /** Everyone found theirs, so the bowl pays. */
  sweep?: boolean;
}
export type BauCuaMove = { type: 'pick'; symbol: Sym } | { type: 'pass-pick' } | { type: 'lift' } | { type: 'settle' } | { type: 'skip' };

export const init = (ctx: Ctx, seed: number): BauCua => ({ id: 'bau-cua', seed, turn: present(ctx.players)[0]!.id, phase: 'pick', picks: {}, payers: [] });

/** Whose turn it is to pick, going round from the person with the bowl. undefined = everyone has. */
export function picking(s: BauCua, ctx: Ctx): string | undefined {
  if (s.phase !== 'pick') return undefined;
  const next = after(ctx.players, s.turn, [s.turn, ...Object.keys(s.picks)]);
  return next === s.turn || next in s.picks ? undefined : next;
}

const next = (s: BauCua, ctx: Ctx): BauCua => ({ ...s, turn: after(ctx.players, s.turn), phase: 'pick', picks: {}, dice: undefined, payers: [], sweep: false });

export function move(s: BauCua, m: BauCuaMove, ctx: Ctx): Outcome<BauCua> {
  switch (m.type) {
    case 'pick':
    case 'pass-pick': {
      const who = picking(s, ctx);
      if (!who) return { state: s };
      return { state: { ...s, picks: { ...s.picks, [who]: m.type === 'pick' ? m.symbol : null } } };
    }
    case 'lift': {
      if (s.phase !== 'pick' || picking(s, ctx)) return { state: s };
      const rng = new Rng(s.seed);
      const dice = [0, 0, 0].map(() => SYMBOLS[rng.int(6)]!);
      const picked = present(ctx.players).filter((p) => s.picks[p.id]).map((p) => p.id);
      const misses = picked.filter((id) => !dice.includes(s.picks[id]!));
      // The mirror of red or black: with two or more picks and no miss, the bowl pays. One pick is too few to call it a sweep.
      const sweep = picked.length >= 2 && misses.length === 0;
      return { state: { ...s, seed: rng.seed, phase: 'result', dice, payers: sweep ? [s.turn] : misses, sweep } };
    }
    case 'settle':
      return { state: next(s, ctx), paid: s.payers, between: true };
    case 'skip':
      return { state: next(s, ctx), between: true };
  }
}

export const reseat = (s: BauCua, ctx: Ctx): BauCua => {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  const picks = Object.fromEntries(Object.entries(s.picks).filter(([id]) => here.has(id) && id !== turn));
  return { ...s, turn, picks, payers: s.payers.filter((x) => here.has(x)) };
};
