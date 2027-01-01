import { after, present, seated } from './house';
import { draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/**
 * Everyone answers yes or no in secret and bets on how many said yes.
 * Only the running total is kept, never who said what. The house adds two votes of its own, chosen so that
 * whoever knows their own answer still can't be sure of anybody else's, even when they alone disagreed.
 */
export interface Ballot {
  id: 'secret-ballot';
  seed: number;
  turn: string;
  phase: 'vote' | 'result';
  questionId: string;
  used: string[];
  voted: string[];
  yes: number;
  votes: number;
  bets: Record<string, number>;
  /** Yes votes including the house's two. */
  total?: number;
  payers: string[];
  /** Questions counted and not skipped, which is what warms the deck up. */
  played: number;
}
export type BallotMove = { type: 'ballot'; yes: boolean | null; bet: number | null } | { type: 'settle' } | { type: 'skip' };

function open(seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): Ballot {
  const rng = new Rng(seed);
  const q = draw(deck, used, ctx.limits, rng, heatOf(played, ctx.players));
  return { id: 'secret-ballot', seed: rng.seed, turn, phase: 'vote', questionId: q.id, used: q.used, voted: [], yes: 0, votes: 0, bets: {}, payers: [], played };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Ballot => open(seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export const HOUSE_VOTES = 2;
/** How many of the house's votes are a yes. The total stays between 2 and the number of people who voted. */
export function houseYes(yes: number, votes: number, rng: Rng): number {
  const fits = [0, 1, 2].filter((h) => yes + h >= Math.min(2, votes) && yes + h <= Math.max(1, votes));
  return fits[rng.int(fits.length)]!;
}

export function move(s: Ballot, m: BallotMove, ctx: Ctx, deck: Prompt[]): Outcome<Ballot> {
  if (m.type === 'ballot') {
    if (s.phase !== 'vote') return { state: s };
    const voted = [...s.voted, s.turn];
    const next: Ballot = {
      ...s, voted, yes: s.yes + (m.yes ? 1 : 0), votes: s.votes + (m.yes === null ? 0 : 1),
      bets: m.bet === null ? s.bets : { ...s.bets, [s.turn]: m.bet },
    };
    const waiting = present(ctx.players).some((p) => !voted.includes(p.id));
    if (waiting) return { state: { ...next, turn: after(ctx.players, s.turn, voted) } };
    const rng = new Rng(s.seed);
    const total = next.yes + houseYes(next.yes, next.votes, rng);
    const off = present(ctx.players).filter((p) => p.id in next.bets).map((p) => [p.id, Math.abs(next.bets[p.id]! - total)] as const);
    const worst = Math.max(0, ...off.map(([, d]) => d));
    const far = off.filter(([, d]) => d === worst && d > 0).map(([id]) => id);
    return { state: { ...next, seed: rng.seed, turn: voted[0]!, phase: 'result', total, payers: far.length === off.length ? [] : far } };
  }
  return { state: open(s.seed, s.used, s.played + (s.phase === 'result' ? 1 : 0), after(ctx.players, seated(ctx.players, s.voted[0] ?? s.turn)), ctx, deck), paid: m.type === 'settle' ? s.payers : [], between: true };
}

/** If the table changes mid-vote the count no longer means anything, so start a fresh question. */
export const reseat = (s: Ballot, ctx: Ctx, deck: Prompt[]): Ballot => {
  const here = present(ctx.players).map((p) => p.id);
  if (s.phase === 'result') return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((x) => here.includes(x)) };
  if (here.includes(s.turn) && s.voted.every((x) => here.includes(x))) return s;
  return open(s.seed, s.used, s.played, seated(ctx.players, s.turn), ctx, deck);
};
