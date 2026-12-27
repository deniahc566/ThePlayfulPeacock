import { after, mayPair, present, seated } from './house';
import { agreed, allowed, heatOf, near } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/**
 * One person shuts their eyes, having told the phone in secret who may come near them. The phone sends one of those
 * people over without a sound, and the person in the blindfold says who it was.
 */
export interface Blindfold {
  id: 'blindfold';
  seed: number;
  /** Who wears the blindfold. */
  turn: string;
  phase: 'pick' | 'ready' | 'touch' | 'guess' | 'result';
  /** Who may come near, until the answer is out. Never shown to anybody. */
  pool: string[];
  who?: string;
  cardId?: string;
  used: string[];
  guess?: string;
  payers: string[];
  played: number;
}
export type BlindfoldMove = { type: 'let'; ids: string[] } | { type: 'blind' } | { type: 'swap' } | { type: 'touched' } | { type: 'finger'; who: string } | { type: 'settle' } | { type: 'skip' };

const fresh = (s: Pick<Blindfold, 'seed' | 'used' | 'played'>, turn: string): Blindfold => ({ id: 'blindfold', seed: s.seed, turn, phase: 'pick', pool: [], used: s.used, payers: [], played: s.played });
export const init = (ctx: Ctx, seed: number): Blindfold => fresh({ seed, used: [], played: 0 }, present(ctx.players)[0]!.id);

/** Somebody from the list, other than the last one sent, and something both of them said yes to. */
function send(s: Blindfold, ctx: Ctx, deck: Prompt[]): Blindfold {
  const rng = new Rng(s.seed);
  const others = s.pool.filter((id) => id !== s.who);
  const who = others[rng.int(others.length)]!;
  const fits = allowed(deck.filter((c) => agreed(ctx, c, [s.turn, who])), ctx.limits);
  const unseen = fits.filter((c) => !s.used.includes(c.id));
  const left = near(unseen.length ? unseen : fits, heatOf(s.played, ctx.players), rng);
  const cardId = left[rng.int(left.length)]!.id;
  return { ...s, seed: rng.seed, phase: 'touch', who, cardId, used: unseen.length ? [...s.used, cardId] : [cardId] };
}

export function move(s: Blindfold, m: BlindfoldMove, ctx: Ctx, deck: Prompt[]): Outcome<Blindfold> {
  const on = () => fresh(s, after(ctx.players, s.turn));
  switch (m.type) {
    case 'let': {
      if (s.phase !== 'pick') return { state: s };
      const pool = present(ctx.players).map((p) => p.id).filter((id) => m.ids.includes(id) && mayPair(ctx, s.turn, id));
      // Somebody they ticked asked not to be paired with them. Saying so, or even stopping here, would give that away, so it goes on with whoever is left.
      return m.ids.length < 2 || !pool.length ? { state: on(), between: true } : { state: { ...s, phase: 'ready', pool } };
    }
    case 'blind': return { state: s.phase === 'ready' ? send(s, ctx, deck) : s };
    case 'swap':
      if (s.phase !== 'touch') return { state: s };
      return s.pool.length > 1 ? { state: send(s, ctx, deck) } : { state: on(), between: true };
    case 'touched': return { state: s.phase === 'touch' ? { ...s, phase: 'guess' } : s };
    case 'finger':
      if (s.phase !== 'guess' || m.who === s.turn) return { state: s };
      return { state: { ...s, phase: 'result', guess: m.who, pool: [], payers: [m.who === s.who ? s.who : s.turn], played: s.played + 1 } };
    case 'settle':
    case 'skip':
      if (m.type === 'settle' && s.phase !== 'result') return { state: s };
      return { state: on(), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

/** Anybody the turn depends on has to be here still, and still be up for it. */
export const reseat = (s: Blindfold, ctx: Ctx, deck: Prompt[]): Blindfold => {
  const here = present(ctx.players).map((p) => p.id);
  const card = deck.find((c) => c.id === s.cardId);
  const fine = here.includes(s.turn) && s.pool.every((id) => here.includes(id) && mayPair(ctx, s.turn, id))
    && (!s.who || (here.includes(s.who) && mayPair(ctx, s.turn, s.who) && !!card && agreed(ctx, card, [s.turn, s.who]) && !card.tags?.some((t) => ctx.limits.includes(t))));
  return fine ? { ...s, payers: s.payers.filter((id) => here.includes(id)) } : fresh(s, seated(ctx.players, s.turn));
};
