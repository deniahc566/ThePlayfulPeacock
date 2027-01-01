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
  /** Whoever shouted the number first got one more square. Only until the next clue. */
  bonus?: { to: string; n: number };
  /** Clues read out tonight, the latest last. New rows are made from the others first. */
  heard: number[];
  winner?: string;
  payers: string[];
}
export type LotoMove = { type: 'ball' } | { type: 'bonus'; player: string } | { type: 'settle' } | { type: 'skip' };

export const blanks = (s: Loto, id: string): number => (s.rows[id] ?? []).filter((n) => !s.called.includes(n)).length;
/** Whoever has this number. */
export const holder = (s: Loto, n?: number): string | undefined => Object.keys(s.rows).find((id) => s.rows[id]!.includes(n!));
/** One number short of a full row. */
export const close = (s: Loto): string[] => Object.keys(s.rows).filter((id) => blanks(s, id) === 1);

/** Five tens out of nine, one number from each, the way a real ticket is printed. 90 sits with the eighties. */
function deal(ctx: Ctx, seed: number, turn: string, heard: number[] = []): Loto {
  const rng = new Rng(seed);
  const tens = Array.from({ length: 9 }, (_, d) => rng.shuffle(Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => Math.min(8, Math.floor(n / 10)) === d))
    // Taken from the end, so what was heard last comes up last.
    .sort((a, b) => heard.lastIndexOf(b) - heard.lastIndexOf(a)));
  const rows = Object.fromEntries(present(ctx.players).map((p) => [p.id, rng.shuffle(tens.map((_, d) => d)).slice(0, ROW).sort((a, b) => a - b).map((d) => tens[d]!.pop()!)]));
  return { id: 'loto', seed: rng.seed, turn, phase: 'call', rows, bag: rng.shuffle(Object.values(rows).flat()), called: [], heard, payers: [] };
}
/** A row that has just been filled ends the round. */
function check(s: Loto, who: string): Loto {
  if (blanks(s, who) > 0) return s;
  const ids = Object.keys(s.rows);
  const most = Math.max(...ids.map((id) => blanks(s, id)));
  return { ...s, phase: 'won', winner: who, payers: ids.filter((id) => blanks(s, id) === most) };
}
export const init = (ctx: Ctx, seed: number, heard: number[] = []): Loto => deal(ctx, seed, present(ctx.players)[0]!.id, heard);

export function move(s: Loto, m: LotoMove, ctx: Ctx): Outcome<Loto> {
  switch (m.type) {
    case 'ball': {
      if (s.phase !== 'call') return { state: s };
      const [n, ...bag] = s.bag;
      return { state: check({ ...s, bag, called: [...s.called, n!], heard: [...s.heard.filter((x) => x !== n), n!], phase: 'drawn', bonus: undefined }, holder(s, n)!) };
    }
    case 'bonus': {
      const n = s.bag.find((x) => s.rows[m.player]?.includes(x));
      if (s.phase !== 'drawn' || s.bonus || !n) return { state: s };
      // The number that was called stays last: it is still the one on the screen.
      return { state: check({ ...s, bag: s.bag.filter((x) => x !== n), called: [...s.called.slice(0, -1), n, s.called.at(-1)!], bonus: { to: m.player, n } }, m.player) };
    }
    case 'settle':
    case 'skip':
      if (s.phase === 'drawn') return { state: { ...s, phase: 'call', bonus: undefined } };
      // Nobody can make head or tail of this one: it goes to the bottom of the bag.
      if (s.phase === 'call') return m.type === 'skip' ? { state: { ...s, bag: [...s.bag.slice(1), s.bag[0]!] } } : { state: s };
      return { state: deal(ctx, s.seed, after(ctx.players, s.turn), s.heard), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

/** Somebody who leaves takes their row along. Somebody who sits down gets one in the next round. */
export function reseat(s: Loto, ctx: Ctx): Loto {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  const rows = Object.fromEntries(Object.entries(s.rows).filter(([id]) => here.has(id)));
  const left = Object.keys(rows).length;
  if (left === Object.keys(s.rows).length) return { ...s, turn };
  if (left < 2 || (s.phase === 'won' && !here.has(s.winner!))) return deal(ctx, s.seed, turn, s.heard);
  const kept = new Set(Object.values(rows).flat());
  return { ...s, turn, rows, bag: s.bag.filter((n) => kept.has(n)), called: s.called.filter((n) => kept.has(n)), phase: s.phase === 'drawn' && !kept.has(s.called.at(-1)!) ? 'call' : s.phase, payers: s.payers.filter((id) => here.has(id)), bonus: s.bonus && here.has(s.bonus.to) ? s.bonus : undefined };
}
