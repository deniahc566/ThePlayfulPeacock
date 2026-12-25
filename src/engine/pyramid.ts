import { after, present, seated } from './house';
import { freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome } from './types';

/** Rows from the bottom up. */
export const ROWS = [5, 4, 3, 2, 1];
export const TOWER = 15;
export const HAND = 4;

export interface Pyramid {
  id: 'pyramid';
  seed: number;
  turn: string;
  /**
   * look: `turn` sees their four cards, once. up: a card has been turned. claim: `by` says they have it, and picks who
   * pays. face: `to` takes it or calls. proof: the phone knows, and shows it. end: the top card is done.
   */
  phase: 'look' | 'up' | 'claim' | 'face' | 'proof' | 'end';
  tower: Card[];
  /** The card just turned. Everything before it lies face up. */
  at: number;
  /** Cards still hidden in front of each person. Proven ones leave. */
  hands: Record<string, Card[]>;
  /** Ranks each person has already had to show. */
  shown?: Record<string, number[]>;
  seen: string[];
  /** Who has already claimed this card. */
  claimed: string[];
  by?: string;
  to?: string;
  /** The card that proved it. Without one, it was a bluff. */
  proof?: Card;
  payers: string[];
}
export type PyramidMove =
  | { type: 'seen' }
  | { type: 'claim'; player: string }
  | { type: 'hand'; player: string }
  | { type: 'take' }
  | { type: 'call-bluff' }
  | { type: 'next-card' }
  | { type: 'settle' }
  | { type: 'skip' };

export function init(ctx: Ctx, seed: number): Pyramid {
  const rng = new Rng(seed);
  const deck = freshDeck(rng);
  const here = present(ctx.players);
  const tower = deck.splice(0, TOWER);
  const hands = Object.fromEntries(here.map((p) => [p.id, deck.splice(0, HAND).sort((a, b) => a.rank - b.rank)]));
  return { id: 'pyramid', seed: rng.seed, turn: here[0]!.id, phase: 'look', tower, at: 0, hands, seen: [], claimed: [], payers: [] };
}

const back = (s: Pyramid): Pyramid => ({ ...s, phase: 'up', by: undefined, to: undefined, proof: undefined, payers: [] });
/** Who may still say they have this card. */
export const claimants = (s: Pyramid, ctx: Ctx): string[] =>
  present(ctx.players).map((p) => p.id).filter((id) => s.hands[id]?.length && !s.claimed.includes(id));

/** The next person who hasn't seen their cards, or the first card of the pyramid once everyone has. */
function looked(s: Pyramid, ctx: Ctx): Pyramid {
  const left = present(ctx.players).filter((p) => p.id in s.hands && !s.seen.includes(p.id)).map((p) => p.id);
  if (!left.length) return { ...s, phase: 'up', turn: seated(ctx.players, s.seen[0] ?? s.turn) };
  return { ...s, turn: after(ctx.players, s.turn, ctx.players.filter((p) => !left.includes(p.id)).map((p) => p.id)) };
}

export function move(s: Pyramid, m: PyramidMove, ctx: Ctx): Outcome<Pyramid> {
  switch (m.type) {
    case 'seen':
      return s.phase === 'look' ? { state: looked({ ...s, seen: [...s.seen, s.turn] }, ctx) } : { state: s };
    case 'claim':
      return s.phase === 'up' && claimants(s, ctx).includes(m.player) ? { state: { ...s, phase: 'claim', by: m.player } } : { state: s };
    case 'hand':
      if (s.phase !== 'claim' || m.player === s.by) return { state: s };
      return { state: { ...s, phase: 'face', to: m.player, claimed: [...s.claimed, s.by!] } };
    case 'take':
      return s.phase === 'face' ? { state: back(s), paid: [s.to!] } : { state: s };
    case 'call-bluff': {
      if (s.phase !== 'face') return { state: s };
      const hand = s.hands[s.by!]!;
      const proof = hand.find((c) => c.rank === s.tower[s.at]!.rank);
      const hands = proof ? { ...s.hands, [s.by!]: hand.filter((c) => c !== proof) } : s.hands;
      const shown = proof ? { ...s.shown, [s.by!]: [...(s.shown?.[s.by!] ?? []), proof.rank] } : s.shown;
      return { state: { ...s, phase: 'proof', proof, hands, shown, payers: [proof ? s.to! : s.by!] } };
    }
    case 'next-card':
    case 'settle':
    case 'skip': {
      if (s.phase === 'up') {
        if (s.at + 1 >= TOWER) return { state: { ...s, phase: 'end' } };
        return { state: { ...s, at: s.at + 1, claimed: [], turn: after(ctx.players, s.turn) }, between: true };
      }
      if (s.phase === 'proof') return { state: back(s), paid: m.type === 'settle' ? s.payers : [] };
      // Changed their mind, or would rather not play this one.
      if (s.phase === 'claim' || (s.phase === 'face' && m.type === 'skip')) return { state: back(s) };
      // Not looking at your own cards is allowed. You can still claim.
      if (s.phase === 'look' && m.type === 'skip') return { state: looked({ ...s, seen: [...s.seen, s.turn] }, ctx) };
      return { state: s };
    }
  }
}

/** Cards leave with whoever they belong to. A claim falls once either side of it is gone. */
export function reseat(s: Pyramid, ctx: Ctx): Pyramid {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const hands = Object.fromEntries(Object.entries(s.hands).filter(([id]) => here.has(id)));
  const kept = { ...s, hands, payers: s.payers.filter((id) => here.has(id)) };
  if (s.phase === 'look') return here.has(s.turn) ? kept : looked(kept, ctx);
  const turn = seated(ctx.players, s.turn);
  if ((s.by && !here.has(s.by)) || (s.to && !here.has(s.to))) return { ...back(kept), turn };
  return { ...kept, turn };
}
