import type { GameId, Text } from '../engine/types';

export type Kit = 'phone' | 'cards' | 'dice' | 'cups' | 'hands';
export type Room = 'bar' | 'card-room' | 'back-room';
export interface GameInfo {
  slug: string;
  name: Text;
  room: Room;
  hook: Text;
  minPlayers: number;
  maxPlayers: number;
  minutes: number;
  spice: 1 | 2 | 3 | 4 | 5;
  drinkLevel: 0 | 1 | 2 | 3;
  play: 'one-phone' | 'many-phones' | 'rules-only';
  /** What has to be on the table. */
  kit: Kit;
  /** Other names people search for. */
  aka: string[];
  props: Text[];
  steps: Text[];
  /** One rule per card, for games that are a list. */
  table?: (Text & { on: string })[];
  rules: Text[];
  variants?: Text[];
  changed?: Text;
  sources: string[];
  /** Rules compared with a full source, or original to this site. */
  verified: boolean;
}
/** The day the rules were last compared with their sources. */
export const CHECKED = '2026-12-23';

const files = import.meta.glob('./games/*.json', { eager: true, import: 'default' }) as Record<string, GameInfo>;
const all = Object.values(files);

const PLAYABLE: GameId[] = [
  'number-bomb', 'would-you-rather', 'never-have-i-ever', 'most-likely-to', 'the-informant', 'closing-time',
  'red-or-black', 'big-or-small', 'bau-cua', 'house-dealer', 'ship-captain-crew',
  'truth-or-drink', 'paranoia', 'never-after-dark', 'spin-the-bottle', 'secret-ballot', 'wheel-of-vice', 'the-boss', 'loaded-dice',
];
/** Games the phone can run, in the order they appear. */
export const games: GameInfo[] = PLAYABLE.map((id) => all.find((g) => g.slug === id)!);
export const everything: GameInfo[] = all;
/** Games played with cards, dice, cups or nothing at all: rules only. */
export const rulebook: GameInfo[] = all.filter((g) => g.play === 'rules-only').sort((x, y) => x.spice - y.spice || x.name.en.localeCompare(y.name.en));
export const gameById = (id: GameId): GameInfo => games.find((g) => g.slug === id)!;
