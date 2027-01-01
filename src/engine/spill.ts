import { after, present, seated } from './house';
import { draw, freshDeck, heatOf } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome, Prompt } from './types';

/** Three right in a row and the others drink to it. */
export const STREAK = 3;

/**
 * Higher or lower. A miss is settled alone with the phone: take one thing off, answer the question, or neither.
 * Taking something off is only ever offered to people who ticked it, and nobody else is told whether it was.
 */
export interface Spill {
  id: 'strip-or-spill';
  seed: number;
  turn: string;
  phase: 'guess' | 'right' | 'streak' | 'choose' | 'told';
  deck: Card[];
  card: Card;
  /** The card they had to beat. */
  before?: Card;
  high?: boolean;
  streak: number;
  /** What they would have to answer. Only they see it until they choose to. */
  questionId?: string;
  used: string[];
  did?: 'strip' | 'spill';
  /** Down to their underwear, so clothes don't come up again. Never shown to the table. */
  bare: string[];
  payers: string[];
  played: number;
}
export type SpillMove = { type: 'over'; high: boolean } | { type: 'more' } | { type: 'hand-on' } | { type: 'bare' } | { type: 'strip' } | { type: 'spill' } | { type: 'done' } | { type: 'settle' } | { type: 'skip' };

export const mayStrip = (s: Spill, ctx: Ctx): boolean => !!ctx.ok?.strip?.includes(s.turn) && !s.bare.includes(s.turn);

export function init(ctx: Ctx, seed: number, used: string[] = []): Spill {
  const rng = new Rng(seed);
  const [card, ...deck] = freshDeck(rng);
  return { id: 'strip-or-spill', seed: rng.seed, turn: present(ctx.players)[0]!.id, phase: 'guess', deck, card: card!, streak: 0, used, bare: [], payers: [], played: 0 };
}
/** The card on the table stays there for the next person. */
const pass = (s: Spill, turn: string): Spill => ({ ...s, turn, phase: 'guess', before: undefined, high: undefined, streak: 0, questionId: undefined, did: undefined, payers: [] });

export function move(s: Spill, m: SpillMove, ctx: Ctx, deck: Prompt[]): Outcome<Spill> {
  switch (m.type) {
    case 'over': {
      if (s.phase !== 'guess') return { state: s };
      const rng = new Rng(s.seed);
      const [card, ...rest] = s.deck.length ? s.deck : freshDeck(rng);
      const next = { ...s, deck: rest, card: card!, before: s.card, high: m.high };
      // The same number counts as right.
      if (card!.rank === s.card.rank || card!.rank > s.card.rank === m.high) {
        const streak = s.streak + 1;
        return { state: { ...next, seed: rng.seed, streak, phase: streak === STREAK ? 'streak' : 'right', payers: streak === STREAK ? present(ctx.players).map((p) => p.id).filter((id) => id !== s.turn) : [] } };
      }
      const q = draw(deck, s.used, ctx.limits, rng, heatOf(s.played, ctx.players));
      return { state: { ...next, seed: rng.seed, phase: 'choose', questionId: q.id, used: q.used } };
    }
    case 'more': return { state: s.phase === 'right' ? { ...s, phase: 'guess' } : s };
    case 'hand-on': return s.phase === 'right' ? { state: pass(s, after(ctx.players, s.turn)), between: true } : { state: s };
    case 'bare': return { state: s.phase === 'choose' ? { ...s, bare: s.bare.includes(s.turn) ? s.bare.filter((id) => id !== s.turn) : [...s.bare, s.turn] } : s };
    case 'strip': return { state: s.phase === 'choose' && mayStrip(s, ctx) ? { ...s, phase: 'told', did: 'strip' } : s };
    case 'spill': return { state: s.phase === 'choose' ? { ...s, phase: 'told', did: 'spill' } : s };
    case 'done': return s.phase === 'told' ? { state: { ...pass(s, after(ctx.players, s.turn)), played: s.played + 1 }, between: true } : { state: s };
    case 'settle': return s.phase === 'streak' ? { state: pass(s, after(ctx.players, s.turn)), paid: s.payers, between: true } : { state: s };
    case 'skip': return { state: pass(s, after(ctx.players, s.turn)), between: true };
  }
}

export const reseat = (s: Spill, ctx: Ctx, deck: Prompt[]): Spill => {
  const here = present(ctx.players).map((p) => p.id);
  const q = deck.find((c) => c.id === s.questionId);
  // A question somebody has just ruled out, or clothes somebody has just taken back their yes to.
  const stale = q?.tags?.some((t) => ctx.limits.includes(t)) || (s.did === 'strip' && !ctx.ok?.strip?.includes(s.turn));
  return here.includes(s.turn) && !stale ? { ...s, payers: s.payers.filter((id) => here.includes(id)) } : pass(s, seated(ctx.players, s.turn));
};
