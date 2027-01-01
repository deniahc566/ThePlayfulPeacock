import { after, present, seated } from './house';
import { agreed, allowed, draw, heatOf, passedOver } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/** Cards done before the phone sends the two of them off on their own. */
export const LAST = 12;

/** Two people, turn about: pick one card out of two and do it. No drinking, no score. */
export interface Duo {
  id: 'just-us-two';
  seed: number;
  turn: string;
  phase: 'pick' | 'do' | 'end';
  offers: string[];
  cardId?: string;
  used: string[];
  /** Cards done and not skipped, which is what warms the deck up and ends the game. */
  played: number;
}
export type DuoMove = { type: 'card'; id: string } | { type: 'reshuffle' } | { type: 'done' } | { type: 'skip' };

const pool = (ctx: Ctx, deck: Prompt[]) => deck.filter((c) => agreed(ctx, c, present(ctx.players).map((p) => p.id)));

function deal(seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): Duo {
  const rng = new Rng(seed);
  const cards = pool(ctx, deck);
  const heat = heatOf(played, ctx.players);
  const a = draw(cards, used, ctx.limits, rng, heat);
  const b = draw(cards.filter((c) => c.id !== a.id), a.used, ctx.limits, rng, heat);
  return { id: 'just-us-two', seed: rng.seed, turn, phase: 'pick', offers: [a.id, b.id], used: b.used, played };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Duo => deal(seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Duo, m: DuoMove, ctx: Ctx, deck: Prompt[]): Outcome<Duo> {
  switch (m.type) {
    case 'card':
      // The one left behind goes back near the top, so it can come up again.
      return { state: s.phase === 'pick' && s.offers.includes(m.id) ? { ...s, phase: 'do', cardId: m.id, used: passedOver(s.used, s.offers.filter((id) => id !== m.id)) } : s };
    case 'reshuffle':
      return { state: s.phase === 'pick' ? deal(s.seed, s.used, s.played, s.turn, ctx, deck) : s };
    case 'done': {
      if (s.phase !== 'do') return { state: s };
      const played = s.played + 1;
      return { state: played >= LAST ? { ...s, phase: 'end', played } : deal(s.seed, s.used, played, after(ctx.players, s.turn), ctx, deck) };
    }
    case 'skip':
      return { state: s.phase === 'end' ? s : deal(s.seed, s.used, s.played, after(ctx.players, s.turn), ctx, deck) };
  }
}

export const reseat = (s: Duo, ctx: Ctx, deck: Prompt[]): Duo => {
  if (s.phase === 'end') return s;
  const cards = allowed(pool(ctx, deck), ctx.limits).map((c) => c.id);
  const here = present(ctx.players).some((p) => p.id === s.turn);
  return here && (s.cardId ? [s.cardId] : s.offers).every((id) => cards.includes(id)) ? s : deal(s.seed, s.used, s.played, seated(ctx.players, s.turn), ctx, deck);
};
