import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

export const CAVES = 3;
export const DANGERS = ['bat', 'snake', 'rock', 'flood'] as const;
export type Danger = (typeof DANGERS)[number];
export interface Lode { gold?: number; danger?: Danger }

export interface Mine {
  id: 'gold-mine';
  seed: number;
  /** Holds the phone in this cave. */
  turn: string;
  phase: 'walk' | 'caught' | 'out' | 'end';
  cave: number;
  /** Still face down, the next one first. */
  deck: Lode[];
  /** Turned over in this cave, the latest last. */
  path: Lode[];
  inside: string[];
  /** Showed a fist: out before the next card. */
  leaving: string[];
  /** What each person still inside carries. They have shared every card since the way in, so it is the same for all. */
  hand: number;
  /** What the last card added to that. */
  gain: number;
  /** Safe outside, over all caves. */
  bank: Record<string, number>;
  payers: string[];
}
export type MineMove = { type: 'leave'; player: string } | { type: 'flip' } | { type: 'settle' } | { type: 'skip' };

const seen = (s: Mine): Danger[] => s.path.flatMap((c) => c.danger ?? []);
/** Dangers met once in this cave. The next one of these ends it. */
export const met = (s: Mine): Danger[] => [...new Set(seen(s))];

function enter(ctx: Ctx, seed: number, turn: string, cave: number, bank: Record<string, number>): Mine {
  const rng = new Rng(seed);
  const inside = present(ctx.players).map((p) => p.id);
  // Every heap divides evenly while everybody is inside. Fewer people, bigger shares.
  const heap = (k: number): Lode => ({ gold: k * inside.length });
  const first = rng.shuffle([1, 2, 3]).slice(0, 2).map(heap);
  const rest = rng.shuffle([...[1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6].map(heap), ...DANGERS.flatMap((danger) => [{ danger }, { danger }, { danger }])]);
  const hand = first.reduce((sum, c) => sum + c.gold! / inside.length, 0);
  // The first two are always gold, so there is something to lose before anybody has to decide.
  return { id: 'gold-mine', seed: rng.seed, turn, phase: 'walk', cave, deck: rest, path: first, inside, leaving: [], hand, gain: 0, bank, payers: [] };
}
export const init = (ctx: Ctx, seed: number): Mine => enter(ctx, seed, present(ctx.players)[0]!.id, 1, {});

/** Nobody left inside. After the last cave the gold is counted there and then. */
const empty = (s: Mine) => (s.cave === CAVES ? 'end' : 'out');

export function move(s: Mine, m: MineMove, ctx: Ctx): Outcome<Mine> {
  switch (m.type) {
    case 'leave':
      if (s.phase !== 'walk' || !s.inside.includes(m.player)) return { state: s };
      return { state: { ...s, leaving: s.leaving.includes(m.player) ? s.leaving.filter((id) => id !== m.player) : [...s.leaving, m.player] } };
    case 'flip': {
      if (s.phase !== 'walk') return { state: s };
      const bank = { ...s.bank };
      for (const id of s.leaving) bank[id] = (bank[id] ?? 0) + s.hand;
      const inside = s.inside.filter((id) => !s.leaving.includes(id));
      const on: Mine = { ...s, bank, inside, leaving: [], gain: 0 };
      if (!inside.length) return { state: { ...on, phase: empty(s) } };
      const [card, ...deck] = s.deck;
      const path = [...s.path, card!];
      if (card!.gold) {
        const gain = Math.floor(card!.gold / inside.length);
        return { state: { ...on, deck, path, gain, hand: s.hand + gain } };
      }
      if (!seen(s).includes(card!.danger!)) return { state: { ...on, deck, path } };
      return { state: { ...on, deck, path, phase: 'caught', payers: inside } };
    }
    case 'settle':
    case 'skip': {
      if (s.phase === 'walk') {
        if (m.type === 'settle') return { state: s };
        // Everybody has had enough of this cave: they keep what they carry.
        const bank = { ...s.bank };
        for (const id of s.inside) bank[id] = (bank[id] ?? 0) + s.hand;
        return { state: { ...s, bank, inside: [], leaving: [], gain: 0, phase: empty(s) } };
      }
      if (s.phase === 'end') return { state: s };
      const paid = m.type === 'settle' && s.phase === 'caught' ? s.payers : [];
      if (s.cave === CAVES) return { state: { ...s, phase: 'end', payers: [] }, paid };
      return { state: enter(ctx, s.seed, after(ctx.players, s.turn), s.cave + 1, s.bank), paid, between: true };
    }
  }
}

/** Whoever leaves the table leaves the cave. Newcomers walk into the next one. */
export function reseat(s: Mine, ctx: Ctx): Mine {
  const here = present(ctx.players).map((p) => p.id);
  const stay = (ids: string[]) => ids.filter((id) => here.includes(id));
  const kept = { ...s, turn: seated(ctx.players, s.turn), inside: stay(s.inside), leaving: stay(s.leaving), payers: stay(s.payers) };
  return s.phase === 'walk' && !kept.inside.length ? { ...kept, phase: empty(s) } : kept;
}
