import { after, present, seated } from './house';
import { draw, freshDeck } from './decks';
import { Rng } from './rng';
import type { Card, Ctx, Outcome, Prompt } from './types';

export interface DealerDecks {
  categories: Prompt[];
  likely: Prompt[];
  rhymes: Prompt[];
  rules: Prompt[];
  kings: Prompt[];
  lines: Prompt[];
}

export interface Dealer {
  id: 'house-dealer';
  seed: number;
  turn: string;
  /** foul: somebody broke a standing rule between two cards. */
  phase: 'back' | 'card' | 'foul' | 'end';
  deck: Card[];
  card?: Card;
  /** Prompt drawn from a side deck for this card (category, rhyme, question, speech). */
  promptId?: string;
  /** Three house rules to choose from on a 5. */
  offers: string[];
  used: Record<string, string[]>;
  lineId: string;
  kings: number;
  rule?: { id: string; by: string };
  asker?: string;
  pair?: [string, string];
  payers: string[];
}
export type DealerMove =
  | { type: 'draw' }
  | { type: 'foul' }
  | { type: 'payer'; player: string }
  | { type: 'rule'; ruleId: string }
  | { type: 'partner'; player: string }
  | { type: 'settle' }
  | { type: 'skip' };

const SIDE: Record<number, keyof DealerDecks> = { 6: 'categories', 9: 'rhymes', 11: 'likely', 13: 'kings' };

export function init(ctx: Ctx, seed: number, decks: DealerDecks, used: Dealer['used'] = {}): Dealer {
  const rng = new Rng(seed);
  const deck = freshDeck(rng);
  const line = draw(decks.lines, used.lines ?? [], [], rng);
  return {
    id: 'house-dealer', seed: rng.seed, turn: present(ctx.players)[0]!.id, phase: 'back', deck,
    offers: [], used: { ...used, lines: line.used }, lineId: line.id, kings: 0, payers: [],
  };
}

/** Partners pay together. */
export function payersOf(s: Dealer, ctx: Ctx): string[] {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const out = new Set(s.payers);
  if (s.pair?.some((id) => out.has(id))) s.pair.forEach((id) => out.add(id));
  return [...out].filter((id) => here.has(id));
}

function nextTurn(s: Dealer, ctx: Ctx, decks: DealerDecks): Dealer {
  if (s.kings >= 4 || s.deck.length === 0) return { ...s, phase: 'end', card: undefined, payers: [] };
  const rng = new Rng(s.seed);
  const line = draw(decks.lines, s.used.lines ?? [], [], rng);
  return {
    ...s, seed: rng.seed, turn: after(ctx.players, s.turn), phase: 'back', card: undefined, promptId: undefined,
    offers: [], payers: [], used: { ...s.used, lines: line.used }, lineId: line.id,
  };
}

export function move(s: Dealer, m: DealerMove, ctx: Ctx, decks: DealerDecks): Outcome<Dealer> {
  switch (m.type) {
    case 'draw': {
      if (s.phase !== 'back') return { state: s };
      const rng = new Rng(s.seed);
      const [card, ...deck] = s.deck;
      const rank = card!.rank;
      const next: Dealer = { ...s, phase: 'card', card, deck, payers: [], used: { ...s.used } };
      if (rank === 13) next.kings = s.kings + 1;
      const side = SIDE[rank];
      if (side && !(rank === 13 && next.kings === 4)) {
        const d = draw(decks[side], s.used[side] ?? [], [], rng);
        next.promptId = d.id;
        next.used[side] = d.used;
      }
      if (rank === 5) {
        while (next.offers.length < 3) {
          const d = draw(decks.rules.filter((r) => r.id !== s.rule?.id && !next.offers.includes(r.id)), next.used.rules ?? [], [], rng);
          next.offers = [...next.offers, d.id];
          next.used.rules = d.used;
        }
      }
      if (rank === 3) next.payers = [s.turn];
      if (rank === 1 || (rank === 13 && next.kings === 4)) next.payers = present(ctx.players).map((p) => p.id);
      next.seed = rng.seed;
      return { state: next };
    }
    case 'foul':
      return s.phase === 'back' && (s.rule || s.asker) ? { state: { ...s, phase: 'foul', payers: [] } } : { state: s };
    case 'payer': {
      if (s.phase !== 'card' && s.phase !== 'foul') return { state: s };
      const on = s.payers.includes(m.player);
      return { state: { ...s, payers: on ? s.payers.filter((id) => id !== m.player) : [...s.payers, m.player] } };
    }
    case 'rule':
      return { state: { ...s, rule: { id: m.ruleId, by: s.turn } } };
    case 'partner':
      return { state: { ...s, pair: m.player === s.turn ? s.pair : [s.turn, m.player] } };
    case 'settle':
      if (s.phase === 'foul') return { state: { ...s, phase: 'back', payers: [] }, paid: payersOf(s, ctx) };
      return { state: nextTurn(s.card?.rank === 12 ? { ...s, asker: s.turn } : s, ctx, decks), paid: payersOf(s, ctx), between: true };
    case 'skip':
      if (s.phase === 'foul') return { state: { ...s, phase: 'back', payers: [] } };
      return { state: nextTurn(s, ctx, decks), between: true };
  }
}

export const reseat = (s: Dealer, ctx: Ctx): Dealer => ({ ...s, turn: seated(ctx.players, s.turn) });
