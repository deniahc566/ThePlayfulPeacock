import { everything, type Mood } from './index';

/** Kinds of game, in the order they are offered. Which kind a game is stands in its own file. */
export const MOODS: Mood[] = ['talk', 'luck', 'bluff', 'quick', 'brave'];
/** Inside each kind, the easiest way in comes first. A game left out of this list goes last. */
const EASY = [
  'never-have-i-ever', 'most-likely-to', 'would-you-rather', 'two-truths', 'five-fingers',
  'big-or-small', 'red-or-black', 'bau-cua', 'number-bomb', 'horse-race', 'xi-dach', 'ship-captain-crew', 'three-man', 'house-dealer', 'kings-cup', 'ride-the-bus',
  'the-informant', 'mia', 'liars-dice', 'pyramid', 'werewolf',
  'closing-time', 'three-six-nine', 'word-chain', 'sevens', 'count-to-21', 'medusa', 'five-ten-fifteen', 'flip-cup', 'beer-pong', 'quarters',
  'truth-or-drink', 'spin-the-bottle', 'never-after-dark', 'paranoia', 'secret-ballot', 'wheel-of-vice', 'the-boss', 'loaded-dice',
];
const place = (slug: string) => (EASY.includes(slug) ? EASY.indexOf(slug) : EASY.length);
export const BY_MOOD = Object.fromEntries(
  MOODS.map((m) => [m, everything.filter((g) => g.mood === m).map((g) => g.slug).sort((a, b) => place(a) - place(b))]),
) as Record<Mood, string[]>;
/** Shown before anybody has said what they like: five different kinds, no preparation, three to twelve people. */
export const FIRST = ['number-bomb', 'bau-cua', 'most-likely-to', 'the-informant', 'closing-time'];
export const moodText = {
  vi: {
    ask: 'Đang muốn chơi kiểu nào?', any: 'Gợi ý', other: 'Trò khác', all: (n: number) => `Xem cả ${n} trò`, rulesOnly: 'chỉ có luật', onPhone: 'chơi trên máy',
    round: (n: number) => `Khoảng ${n} phút, `, bring: (x: string) => `cần ${x}.`, ready: 'khỏi chuẩn bị.', seeRules: 'Xem luật',
    talk: ['Khui chuyện'], luck: ['Hên xui'],
    bluff: ['Nói xạo'], quick: ['Lẹ tay lẹ miệng'], brave: ['Dám chơi lớn', 'Trò 18+, cả bàn đồng ý mới vào.'],
  },
  en: {
    ask: 'What are you in the mood for?', any: 'Start here', other: 'Others', all: (n: number) => `See all ${n}`, rulesOnly: 'rules only', onPhone: 'plays on the phone',
    round: (n: number) => `About ${n} minutes, `, bring: (x: string) => `bring ${x}.`, ready: 'no prep.', seeRules: 'Read the rules',
    talk: ['Spill secrets'], luck: ['Pure luck'],
    bluff: ['Bluffing'], quick: ['Quick hands'], brave: ['Feeling brave', '18+. The whole table has to agree.'],
  },
};
