import { after, present } from './house';
import { agreed, allowed, passedOver, rested, shown } from './decks';
import { Rng } from './rng';
import type { Ctx, Heat, Outcome, Prompt } from './types';

export interface GreenDecks { asks: Prompt[]; dares: Prompt[]; last: Prompt[] }
export type Kind = keyof GreenDecks;

/** A question, then something to do, and one last card about seeing each other again. */
export const ROUNDS: Kind[] = ['asks', 'dares', 'asks', 'dares', 'asks', 'dares', 'asks', 'dares', 'asks', 'last'];
/** How bold a card may be, by the number of cards played and not passed. */
export const HEATS: Heat[] = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];
/** How often a card that asks for a kiss, hands or clothes goes first, once both said yes to it. It's what they ticked the box for. */
const WANTED = 0.7;

/**
 * Two people pick in secret, one after the other. A question shows both answers. A dare has three levels and only the
 * lower one is shown, so whoever went higher is never found out. One pass and the light is red.
 */
export interface Green {
  id: 'green-light';
  seed: number;
  /** `place` asks once whether anybody else is around. */
  phase: 'place' | 'pick' | 'open' | 'end';
  /** Nobody else around, so cards that need that may come up. */
  home: boolean;
  round: number;
  /** Cards played and not passed, which is what warms the deck up. */
  played: number;
  cardId: string;
  used: string[];
  /** Who picks first on this card, and does it first. */
  first: string;
  turn: string;
  /** What the first one picked, kept only until the second one is done. */
  held?: number | null;
  /** Both answers to a question, the first one's first. */
  answers?: [number, number];
  /** How far a dare goes. */
  level?: number;
}
export type GreenMove = { type: 'place'; home: boolean } | { type: 'light'; n: number | null } | { type: 'done' } | { type: 'skip' };

const fits = (ctx: Ctx, deck: Prompt[], home: boolean) =>
  allowed(deck.filter((c) => (home || !c.home) && agreed(ctx, c, present(ctx.players).map((p) => p.id))), ctx.limits);

type Seat = Pick<Green, 'seed' | 'home' | 'round' | 'played' | 'used' | 'first'>;
function deal(s: Seat, ctx: Ctx, decks: GreenDecks): Green {
  const rng = new Rng(s.seed);
  const cards = fits(ctx, decks[ROUNDS[s.round]!], s.home);
  const heat = HEATS[Math.min(s.played, HEATS.length - 1)]!;
  // As bold as it gets for now. A couple who left a lot out may have nothing that bold, so they get the next milder thing.
  const top = Math.max(...cards.map((c) => c.heat ?? 1).filter((h) => h <= heat));
  const left = rested(Number.isFinite(top) ? cards.filter((c) => (c.heat ?? 1) === top) : cards, s.used);
  const asked = left.filter((c) => c.needs);
  const from = asked.length && rng.next() < WANTED ? asked : left;
  const { id } = from[rng.int(from.length)]!;
  return { id: 'green-light', seed: rng.seed, phase: 'pick', home: s.home, round: s.round, played: s.played, cardId: id, used: shown(s.used, id), first: s.first, turn: s.first };
}

/** Nothing is drawn until they have said whether they're alone, so a card never comes up and goes away again. */
export const init = (ctx: Ctx, seed: number, _decks: GreenDecks, used: string[] = []): Green => {
  const first = present(ctx.players)[0]!.id;
  return { id: 'green-light', seed, phase: 'place', home: false, round: 0, played: 0, cardId: '', used, first, turn: first };
};

/** Whoever picked last is holding the phone, so they start the next card. */
const next = (s: Green, done: boolean, ctx: Ctx, decks: GreenDecks): Green => {
  const at = { ...s, round: s.round + 1, played: s.played + (done ? 1 : 0), first: after(ctx.players, s.first) };
  if (at.round < ROUNDS.length) return deal(at, ctx, decks);
  const { held: _, ...rest } = s;
  return { ...rest, phase: 'end' };
};

export function move(s: Green, m: GreenMove, ctx: Ctx, decks: GreenDecks): Outcome<Green> {
  switch (m.type) {
    case 'place':
      return { state: s.phase === 'place' ? deal({ ...s, home: m.home }, ctx, decks) : s };
    case 'light': {
      if (s.phase !== 'pick') return { state: s };
      const kind = ROUNDS[s.round]!;
      const card = decks[kind].find((c) => c.id === s.cardId)!;
      if (m.n !== null && !(kind === 'asks' ? card.answers : card.levels)?.[m.n]) return { state: s };
      if (s.held === undefined) return { state: { ...s, held: m.n, turn: after(ctx.players, s.turn) } };
      const { held, ...rest } = s;
      const open: Green = { ...rest, phase: 'open' };
      if (held === null || m.n === null) return { state: open };
      return { state: kind === 'asks' ? { ...open, answers: [held, m.n] } : { ...open, level: Math.min(held, m.n) } };
    }
    case 'done':
      return { state: s.phase === 'open' ? next(s, s.answers !== undefined || s.level !== undefined, ctx, decks) : s };
    case 'skip':
      return { state: s.phase === 'pick' || s.phase === 'open' ? next(s, false, ctx, decks) : s };
  }
}

/** Somebody swapped out, or took back a yes: the same round again with a card that still suits both. */
export const reseat = (s: Green, ctx: Ctx, decks: GreenDecks): Green => {
  const here = present(ctx.players).map((p) => p.id);
  if (s.phase === 'end') return s;
  const seated = here.includes(s.first) && here.includes(s.turn);
  if (s.phase === 'place') return seated ? s : { ...s, first: here[0]!, turn: here[0]! };
  if (seated && fits(ctx, decks[ROUNDS[s.round]!], s.home).some((c) => c.id === s.cardId)) return s;
  return deal({ ...s, first: here.includes(s.first) ? s.first : here[0]!, used: passedOver(s.used, [s.cardId]) }, ctx, decks);
};
