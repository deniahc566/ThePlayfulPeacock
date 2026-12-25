import { after, present, seated } from './house';
import { SUITS, freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome, Suit } from './types';

/** Seven cards beside the aces. The first ace past the last of them wins, so eight steps. */
export const TRACK = 7;
export const FINISH = TRACK + 1;

export interface Horse {
  id: 'horse-race';
  seed: number;
  /** Turns the cards this race. */
  turn: string;
  phase: 'pick' | 'race' | 'won' | 'give';
  /** null = sat this race out. */
  bets: Record<string, Suit | null>;
  track: Card[];
  deck: Card[];
  at: Record<Suit, number>;
  card?: Card;
  /** The cards turn by themselves until somebody stops them. */
  running: boolean;
  winner?: Suit;
  /** Backers of the winner who still have a sip to give, first in line first. */
  givers: string[];
  payers: string[];
}
export type HorseMove =
  | { type: 'back'; suit: Suit }
  | { type: 'pass-pick' }
  | { type: 'run'; on: boolean }
  /** auto: the clock turned the card, not a finger. */
  | { type: 'step'; auto?: boolean }
  | { type: 'payer'; player: string }
  | { type: 'settle' }
  | { type: 'skip' };

const none = (): Record<Suit, number> => ({ spade: 0, heart: 0, diamond: 0, club: 0 });
/** A suit with five cards on the track has only seven left to run with, one short of the finish. */
export const fair = (track: Card[]): boolean => SUITS.every((s) => track.filter((c) => c.suit === s).length < 5);

function lineUp(seed: number, turn: string): Horse {
  const rng = new Rng(seed);
  let cards: Card[];
  do cards = freshDeck(rng).filter((c) => c.rank !== 1);
  while (!fair(cards.slice(0, TRACK)));
  return { id: 'horse-race', seed: rng.seed, turn, phase: 'pick', bets: {}, track: cards.slice(0, TRACK), deck: cards.slice(TRACK), at: none(), running: false, givers: [], payers: [] };
}
export const init = (ctx: Ctx, seed: number): Horse => lineUp(seed, present(ctx.players)[0]!.id);

/** Who backs a horse next. undefined = everyone has. */
export function picking(s: Horse, ctx: Ctx): string | undefined {
  if (s.phase !== 'pick') return undefined;
  if (!(s.turn in s.bets)) return s.turn;
  const next = after(ctx.players, s.turn, Object.keys(s.bets));
  return next in s.bets ? undefined : next;
}

export function move(s: Horse, m: HorseMove, ctx: Ctx): Outcome<Horse> {
  const next = (): Horse => lineUp(s.seed, after(ctx.players, s.turn));
  switch (m.type) {
    case 'back':
    case 'pass-pick': {
      const who = picking(s, ctx);
      return who ? { state: { ...s, bets: { ...s.bets, [who]: m.type === 'back' ? m.suit : null } } } : { state: s };
    }
    case 'run':
      if (s.phase === 'pick' && !picking(s, ctx)) return { state: { ...s, phase: 'race', running: m.on } };
      return s.phase === 'race' && s.running !== m.on ? { state: { ...s, running: m.on } } : { state: s };
    case 'step': {
      if (s.phase !== 'race') return { state: s };
      const [card, ...deck] = s.deck;
      const at = { ...s.at, [card!.suit]: s.at[card!.suit] + 1 };
      if (at[card!.suit] < FINISH) return { state: { ...s, card, deck, at } };
      const givers = present(ctx.players).filter((p) => s.bets[p.id] === card!.suit).map((p) => p.id);
      return { state: { ...s, card, deck, at, phase: 'won', running: false, winner: card!.suit, givers } };
    }
    case 'payer':
      if (s.phase !== 'give' || m.player === s.givers[0]) return { state: s };
      return { state: { ...s, payers: s.payers[0] === m.player ? [] : [m.player] } };
    case 'settle':
    case 'skip': {
      if (s.phase === 'won' && s.givers.length && m.type === 'settle') return { state: { ...s, phase: 'give' } };
      if (s.phase !== 'give') return { state: next(), between: true };
      const paid = m.type === 'settle' ? s.payers : [];
      const givers = s.givers.slice(1);
      return givers.length ? { state: { ...s, givers, payers: [] }, paid } : { state: next(), paid, between: true };
    }
  }
}

export function reseat(s: Horse, ctx: Ctx): Horse {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const givers = s.givers.filter((id) => here.has(id));
  const bets = Object.fromEntries(Object.entries(s.bets).filter(([id]) => here.has(id)));
  const kept = { ...s, turn: seated(ctx.players, s.turn), bets, givers, payers: s.payers.filter((id) => here.has(id)) };
  return s.phase === 'give' && !givers.length ? lineUp(s.seed, kept.turn) : kept;
}
