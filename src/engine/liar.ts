import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

export const DICE_EACH = 5;
export interface Bid {
  n: number;
  face: number;
}
export interface Liar {
  id: 'liars-dice';
  seed: number;
  turn: string;
  /** bid: `turn` sees their own five dice, alone, and raises or calls. open: every cup is up. */
  phase: 'bid' | 'open';
  /** Somebody who sat down in the middle of a round has no dice until the next one. */
  hands: Record<string, number[]>;
  bid?: Bid;
  by?: string;
  /** The last bid went all the way round and nobody touched it, so these are new dice. */
  again?: boolean;
  payers: string[];
}
export type LiarMove = { type: 'bid'; n: number; face: number } | { type: 'call-bluff' } | { type: 'settle' } | { type: 'skip' };

const players = (s: Liar) => Object.keys(s.hands);
export const onTable = (s: Liar): number => players(s).length * DICE_EACH;
/** Ones are wild: they count for whatever was bid. */
export const counts = (v: number, face: number): boolean => v === face || v === 1;
export const tally = (s: Liar, face: number): number => Object.values(s.hands).flat().filter((v) => counts(v, face)).length;
/** More dice of any face, or as many of a higher face. Never more than there are. */
export const raises = (s: Liar, b: Bid): boolean =>
  b.n >= 1 && b.n <= onTable(s) && b.face >= 1 && b.face <= 6 && (!s.bid || b.n > s.bid.n || (b.n === s.bid.n && b.face > s.bid.face));

function round(ctx: Ctx, seed: number, turn?: string): Liar {
  const rng = new Rng(seed);
  const here = present(ctx.players);
  const hands = Object.fromEntries(here.map((p) => [p.id, Array.from({ length: DICE_EACH }, () => rng.int(6) + 1).sort()]));
  return { id: 'liars-dice', turn: turn ?? here[rng.int(here.length)]!.id, phase: 'bid', hands, payers: [], seed: rng.seed };
}
export const init = (ctx: Ctx, seed: number): Liar => round(ctx, seed);

const next = (s: Liar, ctx: Ctx) => after(ctx.players, s.turn, ctx.players.filter((p) => !(p.id in s.hands)).map((p) => p.id));

export function move(s: Liar, m: LiarMove, ctx: Ctx): Outcome<Liar> {
  switch (m.type) {
    case 'bid':
      if (s.phase !== 'bid' || !raises(s, m)) return { state: s };
      return { state: { ...s, bid: { n: m.n, face: m.face }, by: s.turn, turn: next(s, ctx), again: undefined } };
    case 'call-bluff':
      if (s.phase !== 'bid' || !s.bid) return { state: s };
      return { state: { ...s, phase: 'open', payers: [tally(s, s.bid.face) >= s.bid.n ? s.turn : s.by!] } };
    case 'settle':
    case 'skip': {
      if (s.phase === 'open') return { state: round(ctx, s.seed, seated(ctx.players, s.payers[0] ?? s.turn)), paid: m.type === 'settle' ? s.payers : [], between: true };
      if (m.type === 'settle') return { state: s };
      const turn = next(s, ctx);
      // Nobody would raise or call, so the bid stands and costs nothing.
      return turn === s.by ? { state: { ...round(ctx, s.seed, turn), again: true }, between: true } : { state: { ...s, turn, again: undefined } };
    }
  }
}

/** Dice leave with whoever they belong to. If that was the bidder, or only one hand is left, shake again. */
export function reseat(s: Liar, ctx: Ctx): Liar {
  const here = new Set(present(ctx.players).map((p) => p.id));
  if (s.phase === 'open') return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((id) => here.has(id)) };
  const hands = Object.fromEntries(Object.entries(s.hands).filter(([id]) => here.has(id)));
  if (Object.keys(hands).length < 2 || (s.by && !here.has(s.by))) return round(ctx, s.seed, seated(ctx.players, s.turn));
  const turn = s.turn in hands ? s.turn : next({ ...s, hands }, ctx);
  return turn === s.by ? round(ctx, s.seed, turn) : { ...s, hands, turn };
}
