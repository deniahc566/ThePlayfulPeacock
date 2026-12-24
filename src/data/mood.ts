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
/** Shown before anybody has said what they like: five different kinds, no preparation, three to twelve people. */
export const FIRST = ['number-bomb', 'bau-cua', 'most-likely-to', 'the-informant', 'closing-time'];
export const moodText = {
  vi: {
    ask: 'Đang muốn chơi kiểu nào?', any: 'Gợi ý', other: 'Trò khác', all: (n: number) => `Xem cả ${n} trò`, rulesOnly: 'chỉ có luật', onPhone: 'chơi trên máy',
    round: (n: number) => `Khoảng ${n} phút, `, bring: (x: string) => `cần ${x}.`, ready: 'khỏi chuẩn bị gì.', seeRules: 'Xem luật',
    talk: ['Khui chuyện', 'Hỏi nhau vài câu là biết ai giấu gì.'], luck: ['Hên xui', 'Khỏi nghĩ nhiều, trúng ai nấy chịu.'],
    bluff: ['Nói xạo', 'Giữ mặt tỉnh, đoán xem ai đang xạo.'], quick: ['Lẹ tay lẹ miệng', 'Chậm một nhịp là thua.'], brave: ['Dám chơi lớn', 'Trò 18+, cả bàn đồng ý mới vào.'],
  },
  en: {
    ask: 'What are you in the mood for?', any: 'Start here', other: 'Others', all: (n: number) => `See all ${n}`, rulesOnly: 'rules only', onPhone: 'plays on the phone',
    round: (n: number) => `About ${n} minutes, `, bring: (x: string) => `bring ${x}.`, ready: 'no prep.', seeRules: 'Read the rules',
    talk: ['Spill secrets', 'A few questions and the stories come out.'], luck: ['Pure luck', 'No thinking. Somebody loses.'],
    bluff: ['Bluffing', 'Keep a straight face and spot who isn’t.'], quick: ['Quick hands', 'One beat late and you lose.'], brave: ['Feeling brave', '18+. The whole table has to agree.'],
  },
};
