import { after, present, seated } from './house';
import { draw } from './decks';
import { Rng } from './rng';
import type { Ctx, Outcome, Prompt } from './types';

/** Everyone but one person sees the word. Clues go round, then the table accuses. */
export interface Informant {
  id: 'the-informant';
  seed: number;
  /** While dealing: who is looking at the phone. After that: who gives the first clue. */
  turn: string;
  phase: 'deal' | 'talk' | 'caught' | 'result';
  wordId: string;
  used: string[];
  informant: string;
  seen: string[];
  /** Name the table is looking at, not accused yet. */
  suspect?: string;
  accused?: string;
  ending?: 'escaped' | 'caught' | 'guessed';
  payers: string[];
}
export type InformantMove =
  | { type: 'seen' }
  | { type: 'suspect'; player: string }
  | { type: 'accuse'; player: string }
  | { type: 'guessed'; right: boolean }
  | { type: 'settle' }
  | { type: 'skip' };

function deal(ctx: Ctx, seed: number, used: string[], turn: string, words: Prompt[]): Informant {
  const rng = new Rng(seed);
  const word = draw(words, used, [], rng);
  const people = present(ctx.players);
  const informant = people[rng.int(people.length)]!.id;
  return { id: 'the-informant', seed: rng.seed, turn, phase: 'deal', wordId: word.id, used: word.used, informant, seen: [], payers: [] };
}
export const init = (ctx: Ctx, seed: number, words: Prompt[], used: string[] = []): Informant => deal(ctx, seed, used, present(ctx.players)[0]!.id, words);

export function move(s: Informant, m: InformantMove, ctx: Ctx, words: Prompt[]): Outcome<Informant> {
  switch (m.type) {
    case 'seen': {
      if (s.phase !== 'deal') return { state: s };
      const seen = [...s.seen, s.turn];
      const done = present(ctx.players).every((p) => seen.includes(p.id));
      return { state: { ...s, seen, turn: done ? seen[0]! : after(ctx.players, s.turn, seen), phase: done ? 'talk' : 'deal' } };
    }
    case 'suspect':
      return s.phase === 'talk' ? { state: { ...s, suspect: s.suspect === m.player ? undefined : m.player } } : { state: s };
    case 'accuse': {
      if (s.phase !== 'talk') return { state: s };
      if (m.player === s.informant) return { state: { ...s, accused: m.player, phase: 'caught' } };
      const payers = present(ctx.players).filter((p) => p.id !== s.informant).map((p) => p.id);
      return { state: { ...s, accused: m.player, phase: 'result', ending: 'escaped', payers } };
    }
    case 'guessed':
      if (s.phase !== 'caught') return { state: s };
      return { state: { ...s, phase: 'result', ending: m.right ? 'guessed' : 'caught', payers: m.right ? [] : [s.informant] } };
    case 'settle':
    case 'skip':
      return { state: deal(ctx, s.seed, s.used, after(ctx.players, seated(ctx.players, s.seen[0] ?? s.turn)), words), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

/** Someone left or joined: the secret no longer fits the table, so deal a new word. */
export const reseat = (s: Informant, ctx: Ctx, words: Prompt[]): Informant => {
  const here = present(ctx.players).map((p) => p.id);
  if (s.phase === 'result') return { ...s, turn: seated(ctx.players, s.turn), payers: s.payers.filter((x) => here.includes(x)) };
  const same = here.includes(s.informant) && s.seen.every((x) => here.includes(x)) && (s.phase === 'deal' || here.every((x) => s.seen.includes(x)));
  return same ? { ...s, turn: seated(ctx.players, s.turn) } : deal(ctx, s.seed, s.used, seated(ctx.players, s.turn), words);
};
