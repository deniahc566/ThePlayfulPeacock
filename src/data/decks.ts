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
import readMe from './decks/read-me.json';
import lines2 from './decks/face-lines.json';
import ways from './decks/face-ways.json';
import missions from './decks/missions.json';
import scale from './decks/scale-topics.json';
import letters from './decks/letter-pairs.json';
import mutual from './decks/mutual-wishes.json';
import ladder from './decks/ladder-rungs.json';
import duo from './decks/couple-cards.json';
import blind from './decks/blind-touches.json';
import spill from './decks/spill-questions.json';
import lightAsks from './decks/light-asks.json';
import lightDares from './decks/light-dares.json';
import lightLast from './decks/light-last.json';
import calls from './decks/loto-calls.json';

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
  readMe,
  face: { lines: lines2, ways },
  missions,
  scale,
  letters,
  mutual,
  ladder,
  duo,
  blind,
  spill,
  light: { asks: lightAsks, dares: lightDares, last: lightLast },
  calls,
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
  readMe: Prompt[];
  face: Record<'lines' | 'ways', Prompt[]>;
  missions: Prompt[];
  scale: Prompt[];
  letters: Prompt[];
  mutual: Prompt[];
  ladder: Prompt[];
  duo: Prompt[];
  blind: Prompt[];
  spill: Prompt[];
  light: Record<'asks' | 'dares' | 'last', Prompt[]>;
  /** One clue for every number from 1 to 90. The number itself is left out at the end. */
  calls: Prompt[];
};

export const find = (deck: Prompt[], id?: string): Prompt | undefined => deck.find((p) => p.id === id);
