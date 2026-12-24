// Every question, dare and order. Kept apart from the game list so the site's pages don't have to load it.
import type { Prompt } from '../engine/types';
import categories from './decks/dealer-categories.json';
import likely from './decks/dealer-likely.json';
import rhymes from './decks/dealer-rhymes.json';
import kings from './decks/dealer-kings.json';
import lines from './decks/dealer-lines.json';
import rules from './decks/house-rules.json';
import topics from './decks/closing-topics.json';
import questions from './decks/truth-questions.json';
import truths from './decks/wheel-truths.json';
import dares from './decks/wheel-dares.json';
import toasts from './decks/wheel-toasts.json';
import likely2 from './decks/likely.json';
import never from './decks/never.json';
import rather from './decks/rather.json';
import words from './decks/words.json';
import ballot from './decks/ballot-questions.json';
import boss from './decks/boss-orders.json';
import bottleDares from './decks/bottle-dares.json';
import bottleTruths from './decks/bottle-truths.json';
import deeds from './decks/dice-deeds.json';
import spots from './decks/dice-spots.json';
import neverDark from './decks/never-dark.json';
import paranoia from './decks/paranoia-questions.json';

export const decks = {
  dealer: { categories, likely, rhymes, kings, lines, rules },
  topics,
  questions,
  wheel: { truths, dares, toasts },
  never,
  likely: likely2,
  rather,
  words,
  paranoia,
  neverDark,
  bottle: { truths: bottleTruths, dares: bottleDares },
  ballot,
  boss,
  dice: { deeds, spots },
} as unknown as {
  dealer: Record<'categories' | 'likely' | 'rhymes' | 'kings' | 'lines' | 'rules', Prompt[]>;
  topics: Prompt[];
  questions: Prompt[];
  wheel: Record<'truths' | 'dares' | 'toasts', Prompt[]>;
  never: Prompt[];
  likely: Prompt[];
  rather: Prompt[];
  words: Prompt[];
  paranoia: Prompt[];
  neverDark: Prompt[];
  bottle: Record<'truths' | 'dares', Prompt[]>;
  ballot: Prompt[];
  boss: Prompt[];
  dice: Record<'deeds' | 'spots', Prompt[]>;
};

export const find = (deck: Prompt[], id?: string): Prompt | undefined => deck.find((p) => p.id === id);
