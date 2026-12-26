import { after, mayPair, present, seated } from './house';
import { agreed, allowed, heatOf, near } from './decks';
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
  /** Throws both people said yes to, which is what warms the dice up. */
  played: number;
}
export type LoadedMove = { type: 'roll' } | { type: 'reroll' } | { type: 'done' } | { type: 'skip' };

const partners = (ctx: Ctx, id: string) => present(ctx.players).filter((p) => mayPair(ctx, id, p.id));
/** `id`, or the next person who has somebody they may be paired with. */
const roller = (ctx: Ctx, id: string): string => {
  let who = id;
  for (let i = 0; i < ctx.players.length; i++, who = after(ctx.players, who)) if (partners(ctx, who).length) return who;
  return id;
};
export const init = (ctx: Ctx, seed: number): Loaded => ({ id: 'loaded-dice', seed, turn: roller(ctx, present(ctx.players)[0]!.id), phase: 'idle', roll: 0, played: 0 });

export function move(s: Loaded, m: LoadedMove, ctx: Ctx, decks: LoadedDecks): Outcome<Loaded> {
  if (m.type === 'roll' || m.type === 'reroll') {
    if (m.type === 'roll' && s.phase !== 'idle') return { state: s };
    const rng = new Rng(s.seed);
    const pick = (list: { id: string }[], last?: string) => {
      const rest = list.length > 1 ? list.filter((x) => x.id !== last) : list;
      return rest[rng.int(rest.length)]!.id;
    };
    const mates = partners(ctx, s.turn);
    const heat = heatOf(s.played, ctx.players);
    const whom = pick(mates.length ? mates : present(ctx.players).filter((p) => p.id !== s.turn), s.whom);
    // What two people may be asked to do, and where, depends on what both of them said yes to.
    const both = (list: Prompt[]) => list.filter((x) => agreed(ctx, x, [s.turn, whom]));
    const deeds = mates.length ? decks.deeds : decks.deeds.filter((d) => !d.tags?.length);
    const deed = pick(near(allowed(both(deeds), ctx.limits), heat, rng), s.deed);
    const spot = pick(near(both(decks.spots), heat, rng), s.spot);
    return { state: { ...s, seed: rng.seed, phase: 'rolled', roll: s.roll + 1, deed, spot, whom } };
  }
  return { state: { ...s, played: s.played + (m.type === 'done' ? 1 : 0), phase: 'idle', turn: roller(ctx, after(ctx.players, s.turn)), deed: undefined, spot: undefined, whom: undefined }, between: true };
}

export const reseat = (s: Loaded, ctx: Ctx): Loaded => {
  const here = present(ctx.players).map((p) => p.id);
  const turn = s.phase === 'idle' ? roller(ctx, seated(ctx.players, s.turn)) : seated(ctx.players, s.turn);
  if (turn === s.turn && (!s.whom || here.includes(s.whom))) return s;
  return { ...s, turn, phase: 'idle', deed: undefined, spot: undefined, whom: undefined };
};
