import type { GameId, Text } from '../engine/types';

export type Kit = 'phone' | 'cards' | 'dice' | 'cups' | 'hands';
export type Room = 'bar' | 'card-room' | 'back-room';
/** What the table is in the mood for: telling on each other, luck, bluffing or quick hands. How bold it gets is a separate question, see `wayOf`. */
export type Mood = 'talk' | 'luck' | 'bluff' | 'quick';
export interface GameInfo {
  slug: string;
  name: Text;
  /** The other name people look it up by. */
  called?: Partial<Text>;
  room: Room;
  mood: Mood;
  hook: Text;
  minPlayers: number;
  maxPlayers: number;
  minutes: number;
  spice: 1 | 2 | 3 | 4 | 5;
  drinkLevel: 0 | 1 | 2 | 3;
  play: 'one-phone' | 'many-phones' | 'rules-only';
  /** What the real thing is played with. Whether the phone can stand in for it is `play`. */
  kit: Kit;
  /** Other names people search for. */
  aka: string[];
  props: Text[];
  steps: Text[];
  /** One rule per card, for games that are a list. */
  table?: (Text & { on: string })[];
  rules: Text[];
  /** One round told from start to finish. */
  example?: Text;
  odds?: Text[];
  variants?: Text[];
  changed?: Text;
  sources: string[];
  /** Rules compared with a full source, or original to this site. */
  verified: boolean;
}
/** The day the rules were last compared with their sources. */
export const CHECKED = '2026-12-25';

const files = import.meta.glob('./games/*.json', { eager: true, import: 'default' }) as Record<string, GameInfo>;
const all = Object.values(files);

const PLAYABLE: GameId[] = [
  'number-bomb', 'two-letters', 'finger-of-fate', 'would-you-rather', 'never-have-i-ever', 'most-likely-to', 'the-informant', 'closing-time',
  'red-or-black', 'big-or-small', 'bau-cua', 'loto', 'ludo', 'gold-mine', 'house-dealer', 'ship-captain-crew',
  'horse-race', 'three-man', 'kings-cup', 'mia', 'liars-dice', 'xi-dach', 'pyramid', 'ride-the-bus', 'werewolf',
  'truth-or-drink', 'read-me', 'straight-face', 'on-a-scale', 'secret-mission', 'paranoia', 'never-after-dark', 'spin-the-bottle', 'secret-ballot', 'wheel-of-vice', 'the-boss', 'loaded-dice',
  'its-mutual', 'how-far', 'just-us-two', 'blindfold', 'strip-or-spill', 'green-light',
];
/** Games the phone can run, in the order they appear. */
export const games: GameInfo[] = PLAYABLE.map((id) => all.find((g) => g.slug === id)!);
export const everything: GameInfo[] = all;
/** The phone can run it, whether or not it can also be played with real cards or dice. */
export const onPhone = (g: GameInfo): boolean => g.play === 'one-phone';
export const gameById = (id: GameId): GameInfo => games.find((g) => g.slug === id)!;
