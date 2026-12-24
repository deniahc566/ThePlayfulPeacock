import { after, present, seated } from './house';
import { freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome } from './types';

export interface Kings {
  id: 'kings-cup';
  seed: number;
  turn: string;
  /** foul: somebody owes a sip between two cards, for a standing rule or for the thumb. */
  phase: 'back' | 'card' | 'foul' | 'end';
  deck: Card[];
  card?: Card;
  kings: number;
  /** Who put their thumb, rule or questions in force. Each lasts until the same card comes up again. */
  thumb?: string;
  rule?: string;
  asker?: string;
  pair?: [string, string];
  payers: string[];
}
export type KingsMove =
  | { type: 'draw' }
  | { type: 'foul' }
  | { type: 'payer'; player: string }
  | { type: 'partner'; player: string }
  | { type: 'settle' }
  | { type: 'skip' };

export function init(ctx: Ctx, seed: number): Kings {
  const rng = new Rng(seed);
  const deck = freshDeck(rng);
  return { id: 'kings-cup', seed: rng.seed, turn: present(ctx.players)[0]!.id, phase: 'back', deck, kings: 0, payers: [] };
}

export const standing = (s: Kings): boolean => !!(s.thumb || s.rule || s.asker);

/** Mates pay together. */
export function payersOf(s: Kings, ctx: Ctx): string[] {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const out = new Set(s.payers);
  if (s.pair?.some((id) => out.has(id))) s.pair.forEach((id) => out.add(id));
  return [...out].filter((id) => here.has(id));
}

const nextTurn = (s: Kings, ctx: Ctx): Kings =>
  s.kings >= 4 ? { ...s, phase: 'end', card: undefined, payers: [] } : { ...s, turn: after(ctx.players, s.turn), phase: 'back', card: undefined, payers: [] };

export function move(s: Kings, m: KingsMove, ctx: Ctx): Outcome<Kings> {
  switch (m.type) {
    case 'draw': {
      if (s.phase !== 'back') return { state: s };
      const [card, ...deck] = s.deck;
      const next: Kings = { ...s, phase: 'card', card, deck, payers: [] };
      const { rank } = card!;
      if (rank === 13) next.kings++;
      if (rank === 5) next.thumb = s.turn;
      if (rank === 8) next.pair = undefined;
      if (rank === 11) next.rule = s.turn;
      if (rank === 12) next.asker = s.turn;
      if (rank === 3) next.payers = [s.turn];
      if (rank === 1 || (rank === 13 && next.kings === 4)) next.payers = present(ctx.players).map((p) => p.id);
      return { state: next };
    }
    case 'foul':
      return s.phase === 'back' && standing(s) ? { state: { ...s, phase: 'foul', payers: [] } } : { state: s };
    case 'payer': {
      if (s.phase !== 'card' && s.phase !== 'foul') return { state: s };
      const on = s.payers.includes(m.player);
      return { state: { ...s, payers: on ? s.payers.filter((id) => id !== m.player) : [...s.payers, m.player] } };
    }
    case 'partner':
      return s.card?.rank === 8 && m.player !== s.turn ? { state: { ...s, pair: [s.turn, m.player] } } : { state: s };
    case 'settle':
    case 'skip': {
      const paid = m.type === 'settle' ? payersOf(s, ctx) : [];
      if (s.phase === 'foul') return { state: { ...s, phase: 'back', payers: [] }, paid };
      if (s.phase === 'end') return { state: s };
      return { state: nextTurn(s, ctx), paid, between: true };
    }
  }
}

export const reseat = (s: Kings, ctx: Ctx): Kings => {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const stay = (id?: string) => (id && here.has(id) ? id : undefined);
  return { ...s, turn: seated(ctx.players, s.turn), thumb: stay(s.thumb), rule: stay(s.rule), asker: stay(s.asker), pair: s.pair?.every((id) => here.has(id)) ? s.pair : undefined, payers: s.payers.filter((id) => here.has(id)) };
};
