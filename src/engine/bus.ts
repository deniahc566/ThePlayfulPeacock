import { after, present, seated } from './house';
import { SUITS, colorOf, freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome, Suit } from './types';

export const QUESTIONS = 4;
export const TOWER = 15;
/** The ride stops here, wherever it has got to. */
export const MISSES = 3;

export type Guess = 'red' | 'black' | 'high' | 'low' | 'in' | 'out' | Suit;
/** The answers to each of the four questions. */
export const ANSWERS: Guess[][] = [['red', 'black'], ['high', 'low'], ['in', 'out'], SUITS];

export interface Bus {
  id: 'ride-the-bus';
  seed: number;
  turn: string;
  /**
   * guess: `turn` answers question `q`. shown: how that went. tower: a card of the pyramid is up, or none yet.
   * lay: `turn` puts a match down and gives a sip. stop: who rides, and why. ride: the four questions again.
   * rode: how the last answer went. end: off the bus.
   */
  phase: 'guess' | 'shown' | 'tower' | 'lay' | 'stop' | 'ride' | 'rode' | 'end';
  q: number;
  deck: Card[];
  hands: Record<string, Card[]>;
  card?: Card;
  right?: boolean;
  tower: Card[];
  /** The card of the pyramid that is up, -1 before the first. */
  at: number;
  /** Whoever laid a card on this one and still has a sip to give. One entry per card. */
  givers: string[];
  /** Somebody had a match for the card that is up. */
  laid?: boolean;
  /** Drawn by the people who held the most, when that was more than one. */
  tie?: Record<string, Card>;
  /** The cards of this run on the bus. A miss clears it. */
  run: Card[];
  misses: number;
  payers: string[];
}
export type BusMove = { type: 'answer-card'; pick: Guess } | { type: 'next-card' } | { type: 'board' } | { type: 'payer'; player: string } | { type: 'settle' } | { type: 'skip' };

const high = (c: Card) => (c.rank === 1 ? 14 : c.rank);

/** Aces are high. The same number again is neither higher nor lower, and it is outside, not in between. */
export function isRight(pick: Guess, card: Card, before: Card[]): boolean {
  const v = high(card);
  const [a, b] = before.map(high) as [number, number];
  switch (pick) {
    case 'red':
    case 'black':
      return colorOf(card) === pick;
    case 'high':
      return v > a;
    case 'low':
      return v < a;
    case 'in':
    case 'out':
      return (v > Math.min(a, b) && v < Math.max(a, b)) === (pick === 'in');
    default:
      return card.suit === pick;
  }
}

export function init(ctx: Ctx, seed: number): Bus {
  const rng = new Rng(seed);
  const here = present(ctx.players);
  const deck = freshDeck(rng);
  return {
    id: 'ride-the-bus', seed: rng.seed, turn: here[0]!.id, phase: 'guess', q: 0, tower: deck.splice(0, TOWER), at: -1, deck,
    hands: Object.fromEntries(here.map((p) => [p.id, []])), givers: [], run: [], misses: 0, payers: [],
  };
}

/** The top card. Once the deck is gone, everything nobody is holding goes back in. */
function draw(s: Bus, held: Card[]): Pick<Bus, 'seed' | 'deck'> & { card: Card } {
  if (s.deck.length) return { card: s.deck[0]!, deck: s.deck.slice(1), seed: s.seed };
  const rng = new Rng(s.seed);
  const [card, ...deck] = freshDeck(rng).filter((c) => !held.some((h) => h.rank === c.rank && h.suit === c.suit));
  return { card: card!, deck, seed: rng.seed };
}
const heldBy = (s: Bus) => [...Object.values(s.hands).flat(), ...s.run];
const clear = { card: undefined, right: undefined, payers: [] };

/** The next person who hasn't answered this question, the next question, or the pyramid. */
function onward(s: Bus, ctx: Ctx): Bus {
  const people = present(ctx.players).filter((p) => p.id in s.hands).map((p) => p.id);
  for (let q = s.q; q < QUESTIONS; q++) {
    const left = people.filter((id) => s.hands[id]!.length <= q);
    if (left.length) return { ...s, ...clear, phase: 'guess', q, turn: after(ctx.players, s.turn, ctx.players.filter((p) => !left.includes(p.id)).map((p) => p.id)) };
  }
  return { ...s, ...clear, phase: 'tower', turn: seated(ctx.players, people[0] ?? s.turn) };
}

/** Whoever holds the most rides. Level at the top: each draws, lowest rides, and if that is level too they draw again. */
function pickRider(s: Bus, ctx: Ctx): Bus {
  const people = present(ctx.players).filter((p) => p.id in s.hands).map((p) => p.id);
  if (!people.length) return { ...s, phase: 'end' };
  const most = Math.max(...people.map((id) => s.hands[id]!.length));
  let level = people.filter((id) => s.hands[id]!.length === most);
  let next: Bus = { ...s, ...clear, phase: 'stop', tie: undefined };
  while (level.length > 1) {
    const tie: Record<string, Card> = {};
    for (const id of level) {
      const { card, ...rest } = draw(next, [...heldBy(next), ...Object.values(tie)]);
      next = { ...next, ...rest };
      tie[id] = card;
    }
    const lowest = Math.min(...level.map((id) => high(tie[id]!)));
    level = level.filter((id) => high(tie[id]!) === lowest);
    next.tie = tie;
  }
  return { ...next, turn: level[0]! };
}

export function move(s: Bus, m: BusMove, ctx: Ctx): Outcome<Bus> {
  switch (m.type) {
    case 'answer-card': {
      if (!ANSWERS[s.q]?.includes(m.pick)) return { state: s };
      if (s.phase === 'guess') {
        const hand = s.hands[s.turn]!;
        const { card, ...rest } = draw(s, heldBy(s));
        const right = isRight(m.pick, card, hand);
        return { state: { ...s, ...rest, phase: 'shown', card, right, hands: { ...s.hands, [s.turn]: [...hand, card] }, payers: right ? [] : [s.turn] } };
      }
      if (s.phase === 'ride') {
        const { card, ...rest } = draw(s, heldBy(s));
        const right = isRight(m.pick, card, s.run);
        return { state: { ...s, ...rest, phase: 'rode', card, right, run: [...s.run, card], misses: s.misses + (right ? 0 : 1), payers: right ? [] : [s.turn] } };
      }
      return { state: s };
    }
    case 'next-card': {
      if (s.phase !== 'tower') return { state: s };
      if (s.at + 1 >= TOWER) return { state: pickRider(s, ctx), between: true };
      const at = s.at + 1;
      const { rank } = s.tower[at]!;
      const people = present(ctx.players).filter((p) => p.id in s.hands).map((p) => p.id);
      const givers = people.flatMap((id) => s.hands[id]!.filter((c) => c.rank === rank).map(() => id));
      const hands = Object.fromEntries(Object.entries(s.hands).map(([id, h]) => [id, h.filter((c) => c.rank !== rank)]));
      return { state: { ...s, at, givers, laid: givers.length > 0, hands, phase: givers.length ? 'lay' : 'tower', turn: givers[0] ?? s.turn }, between: !givers.length };
    }
    case 'board':
      return s.phase === 'stop' ? { state: { ...s, phase: 'ride', q: 0, run: [] } } : { state: s };
    case 'payer':
      // Only somebody with a sip to give has a name to pick, and it can't be their own.
      if ((s.phase !== 'lay' && !(s.phase === 'shown' && s.right)) || m.player === s.turn) return { state: s };
      return { state: { ...s, payers: s.payers[0] === m.player ? [] : [m.player] } };
    case 'settle':
    case 'skip': {
      const paid = m.type === 'settle' ? s.payers : [];
      switch (s.phase) {
        // Skipping the question costs nothing, but the card still comes: everyone needs four.
        case 'guess': {
          if (m.type === 'settle') return { state: s };
          const { card, ...rest } = draw(s, heldBy(s));
          return { state: onward({ ...s, ...rest, hands: { ...s.hands, [s.turn]: [...s.hands[s.turn]!, card] } }, ctx), between: true };
        }
        case 'shown':
          return { state: onward(s, ctx), paid, between: true };
        case 'lay': {
          const givers = s.givers.slice(1);
          return { state: { ...s, givers, payers: [], phase: givers.length ? 'lay' : 'tower', turn: givers[0] ?? s.turn }, paid, between: !givers.length };
        }
        case 'stop':
        case 'ride':
          return m.type === 'skip' ? { state: { ...s, phase: 'end' } } : { state: s };
        case 'rode': {
          const over = s.right ? s.q + 1 >= QUESTIONS : s.misses >= MISSES;
          if (over) return { state: { ...s, payers: [], phase: 'end' }, paid };
          return { state: { ...s, ...clear, phase: 'ride', q: s.right ? s.q + 1 : 0, run: s.right ? s.run : [] }, paid };
        }
        default:
          return { state: s };
      }
    }
  }
}

export function reseat(s: Bus, ctx: Ctx): Bus {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const hands = Object.fromEntries(Object.entries(s.hands).filter(([id]) => here.has(id)));
  const givers = s.givers.filter((id) => here.has(id));
  const kept: Bus = { ...s, hands, givers, payers: s.payers.filter((id) => here.has(id)) };
  // Everybody who was dealt in has left.
  if (!Object.keys(hands).length) return init(ctx, s.seed);
  if (s.phase === 'lay') return { ...kept, turn: givers[0] ?? seated(ctx.players, s.turn), payers: givers[0] === s.givers[0] ? kept.payers : [], phase: givers.length ? 'lay' : 'tower' };
  if (here.has(s.turn)) return kept;
  if (s.phase === 'guess' || s.phase === 'shown') return onward(kept, ctx);
  if (s.phase === 'stop') return pickRider(kept, ctx);
  return { ...kept, turn: seated(ctx.players, s.turn), phase: s.phase === 'tower' ? 'tower' : 'end' };
}
