/** What the table is in the mood for. The first three of each are the easiest way in. */
export const MOODS = ['talk', 'luck', 'bluff', 'quick', 'brave'] as const;
export type Mood = (typeof MOODS)[number];
export const BY_MOOD: Record<Mood, string[]> = {
  talk: ['never-have-i-ever', 'most-likely-to', 'would-you-rather', 'two-truths', 'five-fingers'],
  luck: ['big-or-small', 'red-or-black', 'bau-cua', 'number-bomb', 'horse-race', 'xi-dach', 'ship-captain-crew', 'three-man', 'house-dealer', 'kings-cup', 'ride-the-bus'],
  bluff: ['the-informant', 'mia', 'liars-dice', 'pyramid', 'werewolf'],
  quick: ['closing-time', 'three-six-nine', 'word-chain', 'sevens', 'count-to-21', 'medusa', 'five-ten-fifteen', 'flip-cup', 'beer-pong', 'quarters'],
  brave: ['truth-or-drink', 'spin-the-bottle', 'never-after-dark', 'paranoia', 'secret-ballot', 'wheel-of-vice', 'the-boss', 'loaded-dice'],
};
export const moodText = {
  vi: {
    ask: 'Đang muốn chơi kiểu nào?', other: 'Ba trò khác', all: (n: number) => `Xem cả ${n} trò`, back: 'Đổi kiểu', whole: 'Xem hết 39 trò',
    talk: ['Khui chuyện', 'Hỏi nhau vài câu là biết ai giấu gì.'], luck: ['Hên xui', 'Khỏi nghĩ nhiều, trúng ai nấy chịu.'],
    bluff: ['Nói xạo', 'Giữ mặt tỉnh, đoán xem ai đang xạo.'], quick: ['Lẹ tay lẹ miệng', 'Chậm một nhịp là thua.'], brave: ['Dám chơi lớn', 'Trò 18+, cả bàn đồng ý mới vào.'],
  },
  en: {
    ask: 'What are you in the mood for?', other: 'Three others', all: (n: number) => `See all ${n}`, back: 'Change mood', whole: 'See all 39 games',
    talk: ['Spill secrets', 'A few questions and the stories come out.'], luck: ['Pure luck', 'No thinking. Somebody loses.'],
    bluff: ['Bluffing', 'Keep a straight face and spot who isn’t.'], quick: ['Quick hands', 'One beat late and you lose.'], brave: ['Feeling brave', '18+. The whole table has to agree.'],
  },
};
