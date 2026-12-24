import { after, present, seated } from './house';
import { allowed } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

export interface LoadedDecks {
  deeds: Prompt[];
  spots: Prompt[];
}
/** Three dice: what, where, who. */
export interface Loaded {
  id: 'loaded-dice';
  seed: number;
  turn: string;
  phase: 'idle' | 'rolled';
  roll: number;
  deed?: string;
  spot?: string;
  whom?: string;
}
export type LoadedMove = { type: 'roll' } | { type: 'reroll' } | { type: 'done' } | { type: 'skip' };

export const init = (ctx: Ctx, seed: number): Loaded => ({ id: 'loaded-dice', seed, turn: present(ctx.players)[0]!.id, phase: 'idle', roll: 0 });

export function move(s: Loaded, m: LoadedMove, ctx: Ctx, decks: LoadedDecks): Outcome<Loaded> {
  if (m.type === 'roll' || m.type === 'reroll') {
    if (m.type === 'roll' && s.phase !== 'idle') return { state: s };
    const rng = new Rng(s.seed);
    const pick = (list: { id: string }[], last?: string) => {
      const rest = list.length > 1 ? list.filter((x) => x.id !== last) : list;
      return rest[rng.int(rest.length)]!.id;
    };
    const deed = pick(allowed(decks.deeds, ctx.limits), s.deed);
    const spot = pick(decks.spots, s.spot);
    const whom = pick(present(ctx.players).filter((p) => p.id !== s.turn), s.whom);
    return { state: { ...s, seed: rng.seed, phase: 'rolled', roll: s.roll + 1, deed, spot, whom } };
  }
  return { state: { ...s, phase: 'idle', turn: after(ctx.players, s.turn), deed: undefined, spot: undefined, whom: undefined }, between: true };
}

export const reseat = (s: Loaded, ctx: Ctx): Loaded => {
  const here = present(ctx.players).map((p) => p.id);
  const turn = seated(ctx.players, s.turn);
  if (turn === s.turn && (!s.whom || here.includes(s.whom))) return s;
  return { ...s, turn, phase: 'idle', deed: undefined, spot: undefined, whom: undefined };
};
