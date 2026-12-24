import { after, present, seated } from './house';
import { draw } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/**
 * Everyone answers yes or no in secret and bets on how many said yes.
 * Only the running total is kept, never who said what. The house adds a vote of its own,
 * chosen so the total is never "all" or "none": no result can give anybody away.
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
  /** Yes votes including the house's. */
  total?: number;
  payers: string[];
}
export type BallotMove = { type: 'ballot'; yes: boolean | null; bet: number | null } | { type: 'settle' } | { type: 'skip' };

function open(seed: number, used: string[], turn: string, ctx: Ctx, deck: Prompt[]): Ballot {
  const rng = new Rng(seed);
  const q = draw(deck, used, ctx.limits, rng);
  return { id: 'secret-ballot', seed: rng.seed, turn, phase: 'vote', questionId: q.id, used: q.used, voted: [], yes: 0, votes: 0, bets: {}, payers: [] };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[]): Ballot => open(seed, [], present(ctx.players)[0]!.id, ctx, deck);

export function houseVote(yes: number, votes: number, rng: Rng): 0 | 1 {
  if (yes === 0) return 1;
  if (yes === votes) return 0;
  return rng.next() < 0.5 ? 1 : 0;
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
    const total = next.yes + houseVote(next.yes, next.votes, rng);
    const off = present(ctx.players).filter((p) => p.id in next.bets).map((p) => [p.id, Math.abs(next.bets[p.id]! - total)] as const);
    const worst = Math.max(0, ...off.map(([, d]) => d));
    const far = off.filter(([, d]) => d === worst && d > 0).map(([id]) => id);
    return { state: { ...next, seed: rng.seed, turn: voted[0]!, phase: 'result', total, payers: far.length === off.length ? [] : far } };
  }
  return { state: open(s.seed, s.used, after(ctx.players, seated(ctx.players, s.voted[0] ?? s.turn)), ctx, deck), paid: m.type === 'settle' ? s.payers : [], between: true };
}

/** If the table changes mid-vote the count no longer means anything, so start a fresh question. */
export const reseat = (s: Ballot, ctx: Ctx, deck: Prompt[]): Ballot => {
  const here = present(ctx.players).map((p) => p.id);
  if (s.phase === 'result') return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((x) => here.includes(x)) };
  if (here.includes(s.turn) && s.voted.every((x) => here.includes(x))) return s;
  return open(s.seed, s.used, seated(ctx.players, s.turn), ctx, deck);
};
