import { after, mayPair, present, seated } from './house';
import { agreed, draw, heatOf } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/**
 * Everyone says in secret who they would do it with, or nobody. Only two people who named each other are read out.
 * The names are thrown away the moment the last one is in, so a table without a match learns nothing about anybody.
 */
export interface Mutual {
  id: 'its-mutual';
  seed: number;
  turn: string;
  phase: 'pick' | 'result';
  cardId: string;
  used: string[];
  /** Who has had the phone, in order. */
  picked: string[];
  wants: Record<string, string>;
  pairs: [string, string][];
  payers: string[];
  /** Questions answered and not skipped, which is what warms the deck up. */
  played: number;
}
export type MutualMove = { type: 'want'; who: string | null } | { type: 'settle' } | { type: 'skip' };

/** A card that asks for a kiss, hands or clothes only comes up where two people ticked it beforehand, and only matches people who did. */
export function open(seed: number, used: string[], played: number, turn: string, ctx: Ctx, deck: Prompt[]): Mutual {
  const rng = new Rng(seed);
  const here = present(ctx.players).map((p) => p.id);
  const fits = deck.filter((c) => !c.needs || here.some((a) => here.some((b) => mayPair(ctx, a, b) && agreed(ctx, c, [a, b]))));
  const q = draw(fits, used, ctx.limits, rng, heatOf(played, ctx.players));
  return { id: 'its-mutual', seed: rng.seed, turn, phase: 'pick', cardId: q.id, used: q.used, picked: [], wants: {}, pairs: [], payers: [], played };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[], used: string[] = []): Mutual => open(seed, used, 0, present(ctx.players)[0]!.id, ctx, deck);

export function move(s: Mutual, m: MutualMove, ctx: Ctx, deck: Prompt[]): Outcome<Mutual> {
  if (m.type === 'want') {
    if (s.phase !== 'pick' || m.who === s.turn) return { state: s };
    const picked = [...s.picked, s.turn];
    const wants = m.who ? { ...s.wants, [s.turn]: m.who } : s.wants;
    const here = present(ctx.players).map((p) => p.id);
    if (here.some((id) => !picked.includes(id))) return { state: { ...s, picked, wants, turn: after(ctx.players, s.turn, picked) } };
    const card = deck.find((c) => c.id === s.cardId)!;
    const pairs = here.flatMap((a, i) => here.slice(i + 1).filter((b) => wants[a] === b && wants[b] === a && mayPair(ctx, a, b) && agreed(ctx, card, [a, b])).map((b): [string, string] => [a, b]));
    return { state: { ...s, picked, wants: {}, turn: picked[0]!, phase: 'result', pairs, payers: pairs.length ? here.filter((id) => !pairs.flat().includes(id)) : [] } };
  }
  if (m.type === 'settle' && s.phase !== 'result') return { state: s };
  return { state: open(s.seed, s.used, s.played + (s.phase === 'result' ? 1 : 0), after(ctx.players, seated(ctx.players, s.picked[0] ?? s.turn)), ctx, deck), paid: m.type === 'settle' ? s.payers : [], between: true };
}

/** If the table changes halfway, somebody may have named a person who has gone. Start a fresh question. */
export const reseat = (s: Mutual, ctx: Ctx, deck: Prompt[]): Mutual => {
  const here = present(ctx.players).map((p) => p.id);
  const known = [...s.picked, ...Object.values(s.wants), ...s.pairs.flat(), s.turn];
  if (known.every((id) => here.includes(id)) && s.pairs.every(([a, b]) => mayPair(ctx, a, b) && agreed(ctx, deck.find((c) => c.id === s.cardId)!, [a, b]))) return { ...s, payers: s.payers.filter((id) => here.includes(id)) };
  return open(s.seed, s.used, s.played, seated(ctx.players, s.turn), ctx, deck);
};
