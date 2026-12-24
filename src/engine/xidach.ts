import { after, present, seated } from './house';
import { freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome } from './types';

export const STAND_ON = 16;
export const FULL_HAND = 5;

/** From best to worst: two aces, an ace and a ten, five small cards, points, over 21. */
export type Kind = 'aces' | 'natural' | 'five' | 'points' | 'bust';
const ORDER: Kind[] = ['bust', 'points', 'five', 'natural', 'aces'];
export interface Worth {
  kind: Kind;
  points: number;
}

export interface XiDach {
  id: 'xi-dach';
  seed: number;
  /** Whose cards are up. The dealer goes last. */
  turn: string;
  phase: 'play' | 'result';
  dealer: string;
  deck: Card[];
  /** Somebody who sat down in the middle of a round has no cards until the next one. */
  hands: Record<string, Card[]>;
  /** Sat this round out. */
  out: string[];
  payers: string[];
}
export type XiDachMove = { type: 'hit' } | { type: 'stand' } | { type: 'settle' } | { type: 'skip' };

/** Aces are 1, 10 or 11, whichever comes closest to 21 without going over. */
export function worth(hand: Card[]): Worth {
  const aces = hand.filter((c) => c.rank === 1).length;
  const least = hand.reduce((n, c) => n + Math.min(c.rank, 10), 0);
  let sums = [least];
  for (let i = 0; i < aces; i++) sums = sums.flatMap((n) => [n, n + 9, n + 10]);
  const points = Math.max(...sums.filter((n) => n <= 21), least > 21 ? least : 0);
  if (hand.length === 2 && aces === 2) return { kind: 'aces', points };
  if (hand.length === 2 && aces === 1 && hand.some((c) => c.rank >= 10)) return { kind: 'natural', points };
  if (hand.length === FULL_HAND && least < 21) return { kind: 'five', points };
  return { kind: least > 21 ? 'bust' : 'points', points };
}
/** Above zero: a wins. Two hands over 21 are level, and so are two of the same special hand. */
export function versus(a: Worth, b: Worth): number {
  const d = ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind);
  return d || (a.kind === 'points' ? a.points - b.points : 0);
}
const special = (w: Worth) => w.kind === 'aces' || w.kind === 'natural';
export const mayHit = (hand: Card[]): boolean => {
  const w = worth(hand);
  return hand.length < FULL_HAND && w.kind === 'points' && w.points < 21;
};
export const mayStand = (hand: Card[]): boolean => !mayHit(hand) || worth(hand).points >= STAND_ON;

/** Everyone still in, apart from the dealer. */
export const rivals = (s: XiDach): string[] => Object.keys(s.hands).filter((id) => id !== s.dealer && !s.out.includes(id));

function finish(s: XiDach): XiDach {
  const bank = worth(s.hands[s.dealer]!);
  const against = rivals(s).map((id) => ({ id, by: versus(worth(s.hands[id]!), bank) }));
  const payers = against.filter((x) => x.by < 0).map((x) => x.id);
  // However many beat the dealer, it is one sip.
  if (against.some((x) => x.by > 0)) payers.push(s.dealer);
  return { ...s, turn: s.dealer, phase: 'result', payers };
}

function deal(ctx: Ctx, seed: number, dealer?: string): XiDach {
  const rng = new Rng(seed);
  const here = present(ctx.players);
  const bank = dealer ?? here[rng.int(here.length)]!.id;
  const deck = freshDeck(rng);
  const hands = Object.fromEntries(here.map((p) => [p.id, deck.splice(0, 2)]));
  const s: XiDach = { id: 'xi-dach', seed: rng.seed, turn: after(ctx.players, bank), phase: 'play', dealer: bank, deck, hands, out: [], payers: [] };
  // The dealer turns over two aces, or an ace and a ten, straight away: nobody gets to draw.
  return special(worth(hands[bank]!)) ? finish(s) : s;
}
export const init = (ctx: Ctx, seed: number): XiDach => deal(ctx, seed);

/** The next hand to play, or the end of the round once the dealer has played. */
function onward(s: XiDach, ctx: Ctx): XiDach {
  if (s.turn === s.dealer) return finish(s);
  const noCards = ctx.players.filter((p) => !(p.id in s.hands)).map((p) => p.id);
  const turn = after(ctx.players, s.turn, noCards);
  // Nobody is left to play against.
  return turn === s.dealer && !rivals(s).length ? finish({ ...s, turn }) : { ...s, turn };
}

export function move(s: XiDach, m: XiDachMove, ctx: Ctx): Outcome<XiDach> {
  const hand = s.hands[s.turn] ?? [];
  switch (m.type) {
    case 'hit': {
      if (s.phase !== 'play' || !mayHit(hand)) return { state: s };
      const [card, ...deck] = s.deck;
      return { state: { ...s, deck, hands: { ...s.hands, [s.turn]: [...hand, card!] } } };
    }
    case 'stand':
      return s.phase === 'play' && mayStand(hand) ? { state: onward(s, ctx) } : { state: s };
    case 'settle':
    case 'skip': {
      const next = () => deal(ctx, s.seed, after(ctx.players, s.dealer));
      if (s.phase === 'result') return { state: next(), paid: m.type === 'settle' ? s.payers : [], between: true };
      if (m.type === 'settle') return { state: s };
      // A dealer who sits out takes the round with them.
      return s.turn === s.dealer ? { state: next(), between: true } : { state: onward({ ...s, out: [...s.out, s.turn] }, ctx) };
    }
  }
}

export function reseat(s: XiDach, ctx: Ctx): XiDach {
  const here = new Set(present(ctx.players).map((p) => p.id));
  if (s.phase === 'result') return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((id) => here.has(id)) };
  if (!here.has(s.dealer)) return deal(ctx, s.seed, seated(ctx.players, s.dealer));
  const hands = Object.fromEntries(Object.entries(s.hands).filter(([id]) => here.has(id)));
  const kept = { ...s, hands };
  return here.has(s.turn) ? kept : onward(kept, ctx);
}
