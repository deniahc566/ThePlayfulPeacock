import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

/** Numbers in a row. The first full row wins. */
export const ROW = 5;

export interface Loto {
  id: 'loto';
  seed: number;
  /** Reads the calls out for the whole round. */
  turn: string;
  phase: 'call' | 'drawn' | 'won';
  /** Five numbers each. No number stands in two rows. */
  rows: Record<string, number[]>;
  /** Still to come, the one being called first. Only numbers somebody has, so that every draw fills a square. */
  bag: number[];
  /** Out already, the latest last. */
  called: number[];
  winner?: string;
  payers: string[];
}
export type LotoMove = { type: 'ball' } | { type: 'settle' } | { type: 'skip' };

export const blanks = (s: Loto, id: string): number => (s.rows[id] ?? []).filter((n) => !s.called.includes(n)).length;
/** Whoever has this number. */
export const holder = (s: Loto, n?: number): string | undefined => Object.keys(s.rows).find((id) => s.rows[id]!.includes(n!));
/** One number short of a full row. */
export const close = (s: Loto): string[] => Object.keys(s.rows).filter((id) => blanks(s, id) === 1);

/** Five tens out of nine, one number from each, the way a real ticket is printed. 90 sits with the eighties. */
function deal(ctx: Ctx, seed: number, turn: string): Loto {
  const rng = new Rng(seed);
  const tens = Array.from({ length: 9 }, (_, d) => rng.shuffle(Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => Math.min(8, Math.floor(n / 10)) === d)));
  const rows = Object.fromEntries(present(ctx.players).map((p) => [p.id, rng.shuffle(tens.map((_, d) => d)).slice(0, ROW).sort((a, b) => a - b).map((d) => tens[d]!.pop()!)]));
  return { id: 'loto', seed: rng.seed, turn, phase: 'call', rows, bag: rng.shuffle(Object.values(rows).flat()), called: [], payers: [] };
}
export const init = (ctx: Ctx, seed: number): Loto => deal(ctx, seed, present(ctx.players)[0]!.id);

export function move(s: Loto, m: LotoMove, ctx: Ctx): Outcome<Loto> {
  switch (m.type) {
    case 'ball': {
      if (s.phase !== 'call') return { state: s };
      const [n, ...bag] = s.bag;
      const next: Loto = { ...s, bag, called: [...s.called, n!], phase: 'drawn' };
      const who = holder(next, n)!;
      if (blanks(next, who) > 0) return { state: next };
      const most = Math.max(...Object.keys(next.rows).map((id) => blanks(next, id)));
      return { state: { ...next, phase: 'won', winner: who, payers: Object.keys(next.rows).filter((id) => blanks(next, id) === most) } };
    }
    case 'settle':
    case 'skip':
      if (s.phase === 'drawn') return { state: { ...s, phase: 'call' } };
      // Nobody can make head or tail of this one: it goes to the bottom of the bag.
      if (s.phase === 'call') return m.type === 'skip' ? { state: { ...s, bag: [...s.bag.slice(1), s.bag[0]!] } } : { state: s };
      return { state: deal(ctx, s.seed, after(ctx.players, s.turn)), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

/** Somebody who leaves takes their row along. Somebody who sits down gets one in the next round. */
export function reseat(s: Loto, ctx: Ctx): Loto {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  const rows = Object.fromEntries(Object.entries(s.rows).filter(([id]) => here.has(id)));
  const left = Object.keys(rows).length;
  if (left === Object.keys(s.rows).length) return { ...s, turn };
  if (left < 2 || (s.phase === 'won' && !here.has(s.winner!))) return deal(ctx, s.seed, turn);
  const kept = new Set(Object.values(rows).flat());
  return { ...s, turn, rows, bag: s.bag.filter((n) => kept.has(n)), called: s.called.filter((n) => kept.has(n)), phase: s.phase === 'drawn' && !kept.has(s.called.at(-1)!) ? 'call' : s.phase, payers: s.payers.filter((id) => here.has(id)) };
}
