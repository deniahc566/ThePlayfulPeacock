import { everything, games, type GameInfo, type Mood } from './index';

/** Kinds of game, in the order they are offered. Which kind a game is stands in its own file. */
export const MOODS: Mood[] = ['talk', 'luck', 'bluff', 'quick'];
/** Inside each kind, the easiest way in comes first. A game left out of this list goes last. */
const EASY = [
  'never-have-i-ever', 'most-likely-to', 'would-you-rather', 'two-truths', 'five-fingers',
  'big-or-small', 'red-or-black', 'bau-cua', 'loto', 'number-bomb', 'finger-of-fate', 'gold-mine', 'horse-race', 'xi-dach', 'ludo', 'ship-captain-crew', 'three-man', 'house-dealer', 'kings-cup', 'ride-the-bus',
  'the-informant', 'mia', 'liars-dice', 'pyramid', 'werewolf',
  'closing-time', 'two-letters', 'three-six-nine', 'word-chain', 'sevens', 'count-to-21', 'nunchi', 'medusa', 'five-ten-fifteen', 'flip-cup', 'beer-pong', 'quarters',
  'truth-or-drink', 'read-me', 'spin-the-bottle', 'straight-face', 'never-after-dark', 'its-mutual', 'on-a-scale', 'paranoia', 'secret-mission', 'secret-ballot', 'wheel-of-vice', 'the-boss', 'blindfold', 'how-far', 'loaded-dice', 'strip-or-spill', 'green-light', 'just-us-two',
];
const place = (slug: string) => (EASY.includes(slug) ? EASY.indexOf(slug) : EASY.length);
export const BY_MOOD = Object.fromEntries(
  MOODS.map((m) => [m, everything.filter((g) => g.mood === m).map((g) => g.slug).sort((a, b) => place(a) - place(b))]),
) as Record<Mood, string[]>;
/** The two ways in on the home page, and a filter of its own in the catalogue: it goes together with any kind of game. An easy night is levels 1-3; the brave way leads to the Back Room, which still asks everybody before a game starts. */
export type Way = 'easy' | 'brave';
export const WAYS: Way[] = ['easy', 'brave'];
export const wayOf = (g: GameInfo): Way => (g.spice >= 4 ? 'brave' : 'easy');
const phone = (slugs: string[]): GameInfo[] => slugs.flatMap((x) => games.find((g) => g.slug === x) ?? []);
const BEHIND: Record<Way, GameInfo[]> = { easy: games.filter((g) => wayOf(g) === 'easy'), brave: phone(EASY).filter((g) => wayOf(g) === 'brave') };
/** What that way in deals: only games that seat `n` people, once somebody has said how many they are. An easy night is then put in order by `order.ts`. */
export const behind = (way: Way, n?: number): GameInfo[] => BEHIND[way].filter((g) => !n || (n >= g.minPlayers && n <= g.maxPlayers));
export const moodText = {
  vi: {
    ask: 'Đang muốn chơi kiểu nào?', all: (n: number) => `Xem cả ${n} trò`, rulesOnly: 'chỉ có luật', onPhone: 'chơi trên máy',
    talk: 'Khui chuyện', luck: 'Hên xui', bluff: 'Nói xạo', quick: 'Lẹ tay lẹ miệng',
    easy: 'Nhẹ thôi', brave: 'Dám chơi lớn',
  },
  en: {
    ask: 'What are you in the mood for?', all: (n: number) => `See all ${n}`, rulesOnly: 'rules only', onPhone: 'plays on the phone',
    talk: 'Spill secrets', luck: 'Pure luck', bluff: 'Bluffing', quick: 'Quick hands',
    easy: 'Take it easy', brave: 'Feeling brave',
  },
};
