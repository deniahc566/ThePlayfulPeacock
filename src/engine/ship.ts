import { after, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

/** Dice locked in order: 6 ship, 5 captain, 4 crew. The other two are cargo. */
export const CREW = [6, 5, 4] as const;
export const MAX_ROLLS = 3;

export interface Ship {
  id: 'ship-captain-crew';
  seed: number;
  turn: string;
  phase: 'roll' | 'done' | 'result';
  rolls: number;
  /** How many of ship, captain, crew are aboard (0-3). */
  aboard: number;
  /** Dice not locked, as they lie on the felt. Empty before the first roll. */
  loose: number[];
  /** Score per player this round. null = sat this round out. 0 = no full crew. */
  scores: Record<string, number | null>;
  payers: string[];
}
export type ShipMove = { type: 'roll' } | { type: 'stop' } | { type: 'next' } | { type: 'skip' } | { type: 'settle' };

const freshTurn = { phase: 'roll' as const, rolls: 0, aboard: 0, loose: [] };

export function init(ctx: Ctx, seed: number): Ship {
  return { id: 'ship-captain-crew', seed, turn: present(ctx.players)[0]!.id, ...freshTurn, scores: {}, payers: [] };
}

export const cargo = (s: Ship): number => (s.aboard === 3 ? s.loose.reduce((a, b) => a + b, 0) : 0);

/** Lock what this roll allows. A 5 cannot board before a 6, nor a 4 before a 5. */
export function board(aboard: number, dice: number[]): { aboard: number; loose: number[] } {
  const loose = [...dice];
  while (aboard < 3) {
    const i = loose.indexOf(CREW[aboard]!);
    if (i < 0) break;
    loose.splice(i, 1);
    aboard++;
  }
  return { aboard, loose };
}

function closeRound(s: Ship, ctx: Ctx): Ship {
  const played = present(ctx.players).filter((p) => typeof s.scores[p.id] === 'number');
  const scores = played.map((p) => s.scores[p.id] as number);
  const low = Math.min(...scores);
  const lowest = played.filter((p) => s.scores[p.id] === low).map((p) => p.id);
  // One player left, or the whole table level: nobody pays.
  const payers = played.length < 2 || lowest.length === played.length ? [] : lowest;
  return { ...s, phase: 'result', payers, turn: seated(ctx.players, s.turn) };
}

function advance(s: Ship, ctx: Ctx): Ship {
  const waiting = present(ctx.players).some((p) => !(p.id in s.scores));
  if (!waiting) return closeRound(s, ctx);
  return { ...s, ...freshTurn, turn: after(ctx.players, s.turn, Object.keys(s.scores)) };
}

export function move(s: Ship, m: ShipMove, ctx: Ctx): Outcome<Ship> {
  switch (m.type) {
    case 'roll': {
      if (s.phase !== 'roll' || s.rolls >= MAX_ROLLS) return { state: s };
      const rng = new Rng(s.seed);
      const dice = Array.from({ length: 5 - s.aboard }, () => rng.int(6) + 1);
      const next = { ...s, seed: rng.seed, rolls: s.rolls + 1, ...board(s.aboard, dice) };
      if (next.rolls === MAX_ROLLS) {
        next.phase = 'done';
        next.scores = { ...s.scores, [s.turn]: cargo(next) };
      }
      return { state: next };
    }
    case 'stop':
      if (s.phase !== 'roll' || s.aboard < 3) return { state: s };
      return { state: { ...s, phase: 'done', scores: { ...s.scores, [s.turn]: cargo(s) } } };
    case 'next':
      return s.phase === 'done' ? { state: advance(s, ctx) } : { state: s };
    case 'skip': {
      if (s.phase === 'result') return { state: newRound(s, ctx), between: true };
      return { state: advance({ ...s, scores: { ...s.scores, [s.turn]: null } }, ctx) };
    }
    case 'settle':
      return { state: newRound(s, ctx), paid: s.payers, between: true };
  }
}

const newRound = (s: Ship, ctx: Ctx): Ship => ({
  ...s, ...freshTurn, turn: after(ctx.players, s.turn), scores: {}, payers: [],
});

export function reseat(s: Ship, ctx: Ctx): Ship {
  const here = new Set(present(ctx.players).map((p) => p.id));
  if (s.phase === 'result') return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((id) => here.has(id)) };
  return here.has(s.turn) ? s : advance({ ...s, scores: { ...s.scores, [s.turn]: null } }, ctx);
}
