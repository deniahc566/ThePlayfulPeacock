import { onPhone, type GameInfo, type Kit, type Room } from '../data';
import type { Lang } from '../engine/types';

const en = {
  brand: 'The Playful Peacock', home: 'Home', games: 'Games', rules: 'House rules', skipTo: 'Skip to content',
  sign: 'A neon peacock in a red bow tie, with six playing cards for a tail, over a wall covered in game posters.',
  title: 'Drinking games to play free on one phone',
  h1: 'Drinking games for whoever’s at the table',
  sub: (n: number) => `${n} games for one phone, a deck of cards or bare hands. Free, no sign-up, and nobody has to drink.`,
  howMany: 'How many tonight?', fewer: 'One fewer', moreP: 'One more', deal: 'Deal us a game', another: 'Another', playThis: 'Play this',
  resume: 'You left a game running', resumeGo: (g: string) => `Back to ${g}`,
  all: (n: number) => `All ${n}`,
  rooms: {
    bar: { name: 'The Bar', plain: 'quick games', line: 'Short ones, while people are still arriving.' },
    'card-room': { name: 'Card Room', plain: 'cards and dice', line: 'The phone deals, rolls and keeps score.' },
    'back-room': { name: 'Back Room', plain: '18+', line: 'Everyone agrees in private before the door opens. One “not tonight” keeps it shut, and nobody finds out whose it was.' },
  } as Record<Room, { name: string; plain: string; line: string }>,
  backIn: 'Feeling brave?',
  backGo: (n: number) => `See the ${n} games inside`,
  kitAsk: 'What’s on the table?', kitLine: 'Pick what you have. Card and dice games play on the phone too.',
  kit: { phone: 'Just a phone', cards: 'Cards', dice: 'Dice', cups: 'Cups', hands: 'Bare hands' } as Record<Kit, string>,
  kitShort: { phone: 'On the phone', cards: 'Cards', dice: 'Dice', cups: 'Cups', hands: 'Bare hands' } as Record<Kit, string>,
  count: (n: number) => (n === 1 ? '1 game' : `${n} games`),
  rulesLine: 'What the phone says when three people lose the same round:',
  last: 'Last call', lastLine: 'A glass of water, the right coat, a ride home. Text each other when you’re in.', lastGo: 'Get everyone home',
  about: 'About', privacy: 'Privacy', agents: 'For AI assistants', adults: 'For adults of legal drinking age.', pages: 'Pages',
  howH: 'How a round goes',
  how: [
    ['Say who’s here', 'Type the names. Tick who’s driving and who’s off alcohol, and the phone will never hand them a drink.'],
    ['Pick a game', 'Or say how many you are and let the house deal you one.'],
    ['Pass the phone', 'It deals, rolls and keeps time. Whoever loses sees what they pay: one sip at most, and water counts.'],
  ],
  faqH: 'Good to know',
  faq: (n: number, phone: number) => [
    ['What is The Playful Peacock?', `The Playful Peacock is a free website with ${n} drinking games for adults. ${phone} of them run on a single phone that goes round the table. The other ${n - phone} come with full rules and need cards, dice, cups or nothing at all. Got a real deck or real dice? Every game that uses them has its rules written out as well.`],
    ['Can you play without drinking?', 'Yes, every game. Water counts as a sip, skipping is free, and anyone marked as driving or off alcohol is only ever given something alcohol-free.'],
    ['Do we have to install anything?', 'No. It opens in the browser and there is no account. After the first visit the games keep working without a signal.'],
    ['What does the site keep about us?', 'Names and settings stay on your phone. The site has no accounts, ads or tracking. Answers in the Back Room games are never saved.'],
  ],
  faqTwo: 'Which drinking games work for two people?', faqTwoA: (n: number) => `${n} of them:`,
  // catalogue
  catTitle: '39\u00a0posters, 39\u00a0games', catTag: 'All drinking games, by players, props and time', catLead: (n: number, phone: number) => `${n} drinking games. ${phone} play on your phone, the rest come with full rules.`, catDesc: 'Drinking games by number of players, props, time and level. Every one works without alcohol.',
  sixAnHour: 'No phone is counting here, so count for each other: after six sips in an hour, switch to water.',
  sixReal: 'With a real deck or real dice, no phone is counting. Count for each other: after six sips in an hour, switch to water.',
  noAlcohol: 'Every game here works without alcohol.',
  search: 'Search', searchPh: 'Game name', filters: 'Filters', show: (n: number) => (n === 0 ? 'Nothing fits' : n === 1 ? 'Show 1 game' : `Show ${n} games`), clear: 'Clear all', any: 'Any', done: 'Done',
  fPlayers: 'People at the table', fKit: 'You have', fTime: 'Time', fLevel: 'How bold', fSips: 'How much is drunk',
  upTo: (m: number) => `${m} min or less`, light: 'Hardly any', people: (n: number) => `${n} people`,
  drop: (x: string) => `Remove filter: ${x}`, none: 'Nothing fits all of that.', loosen: 'Drop one of these:',
  phone: 'Plays on your phone', phoneOr: { cards: 'On your phone, or with cards', dice: 'On your phone, or with dice', cups: 'On your phone, or with cups', hands: 'On your phone, or without' } as Record<Exclude<Kit, 'phone'>, string>,
  // game page
  play: 'Play now', steps: (g: string) => `How to play ${g}`, rulesH: (g: string) => `${g} rules`, checked: (d: string) => `Rules last checked ${d}.`, tableH: 'What each card means', differs: 'Where tables differ', changed: 'What we changed', sources: 'Sources',
  private: 'Everyone answers privately on the phone before this one starts.', more: 'If you like this',
  pageTitle: (g: string, play: boolean) => (play ? `${g} drinking game: play free on one phone` : `${g} rules: how to play the drinking game`),
  // set-up
  next: 'Next up', need: (n: number, g: string) => `${g} needs at least ${n} people.`, tooMany: (n: number, g: string) => `${g} takes ${n} people at most. Someone can sit this one out.`, start: 'Take your seats',
};
const vi: typeof en = {
  brand: 'The Playful Peacock', home: 'Trang chủ', games: 'Trò chơi', rules: 'Luật nhà', skipTo: 'Tới nội dung chính',
  sign: 'Con công neon đeo nơ đỏ, xòe sáu lá bài làm đuôi, sáng trên bức tường dán kín áp phích các trò chơi.',
  title: 'Trò chơi bàn nhậu miễn phí trên điện thoại',
  h1: 'Trò chơi bàn\u00a0nhậu, mấy\u00a0người cũng chơi được',
  sub: (n) => `${n} trò chơi bằng điện thoại, bộ bài hay tay không. Miễn phí, khỏi đăng ký, không ép uống.`,
  howMany: 'Tối nay có mấy người?', fewer: 'Bớt một người', moreP: 'Thêm một người', deal: 'Chọn giúp một trò', another: 'Trò khác', playThis: 'Chơi trò này',
  resume: 'Bạn còn một ván đang dở', resumeGo: (g) => `Chơi tiếp ${g}`,
  all: (n) => `Cả ${n} trò`,
  rooms: {
    bar: { name: 'Quầy bar', plain: 'trò nhanh', line: 'Trò nhanh, chơi trong lúc chờ người tới đủ.' },
    'card-room': { name: 'Phòng bài', plain: 'bài và xí ngầu', line: 'Quên mang bài cũng được, máy chia bài và đổ xí ngầu giúp.' },
    'back-room': { name: 'Phòng trong', plain: '18+', line: 'Từng người bấm đồng ý riêng trên máy. Có người không chịu thì cả bàn khỏi vào, máy không nói là ai.' },
  },
  backIn: 'Dám chơi lớn không?',
  backGo: (n) => `Xem ${n} trò bên trong`,
  kitAsk: 'Trên bàn có gì?', kitLine: 'Bàn có sẵn món nào thì chọn món đó. Thiếu bài hay xí ngầu thì chơi trên máy.',
  kit: { phone: 'Chỉ có điện thoại', cards: 'Bộ bài', dice: 'Xí ngầu', cups: 'Ly', hands: 'Tay không' },
  kitShort: { phone: 'Trên máy', cards: 'Bộ bài', dice: 'Xí ngầu', cups: 'Ly', hands: 'Tay không' },
  count: (n) => `${n} trò`,
  rulesLine: 'Ba người cùng thua một ván thì máy ghi như vầy:',
  last: 'Giờ về', lastLine: 'Uống ly nước, gọi xe, coi chừng mang nhầm dép. Tới nhà thì nhắn nhau một tiếng.', lastGo: 'Xem ai về bằng gì',
  about: 'Giới thiệu', privacy: 'Quyền riêng tư', agents: 'Dành cho trợ lý AI', adults: 'Dành cho người đủ tuổi uống hợp pháp.', pages: 'Các trang',
  howH: 'Một ván diễn ra thế nào',
  how: [
    ['Nhập tên cả bàn', 'Đánh dấu ai lái xe, ai không uống để máy không giao rượu bia cho họ.'],
    ['Chọn trò', 'Hoặc cho biết bàn có mấy người, để máy chọn giúp.'],
    ['Chuyền máy quanh bàn', 'Máy chia bài, đổ xí ngầu và canh giờ. Ai thua thì uống một ngụm, uống gì cũng được.'],
  ],
  faqH: 'Nên biết trước khi chơi',
  faq: (n, phone) => [
    ['The Playful Peacock là gì?', `The Playful Peacock là trang web miễn phí với ${n} trò chơi bàn nhậu cho người lớn. ${phone} trò chơi được ngay trên một chiếc điện thoại chuyền quanh bàn. ${n - phone} trò còn lại có luật đầy đủ, dùng bộ bài, xí ngầu, ly hoặc không cần gì. Bàn có sẵn bộ bài hay xí ngầu thật thì cứ đọc luật rồi chơi.`],
    ['Không uống thì có chơi được không?', 'Được, trò nào cũng chơi được. Bạn uống nước lọc thay rượu bia, hoặc bấm bỏ qua. Người lái xe và người không uống thì máy chỉ giao đồ không cồn.'],
    ['Có phải cài đặt gì không?', 'Không. Trang mở ngay trên trình duyệt, không cần tài khoản. Sau lần mở đầu tiên, mất mạng vẫn chơi tiếp được.'],
    ['Trang này lưu gì về chúng tôi?', 'Tên và cài đặt nằm lại trên điện thoại của bạn. Trang không có tài khoản, quảng cáo hay công cụ theo dõi. Câu trả lời trong Phòng trong không bao giờ được lưu.'],
  ],
  faqTwo: 'Hai người thì chơi được trò nào?', faqTwoA: (n) => `Có ${n} trò:`,
  catTitle: '39\u00a0tờ, 39\u00a0luật', catTag: 'Tất cả trò chơi bàn nhậu, lọc theo số người', catLead: (n, phone) => `Có ${n} trò chơi bàn nhậu, trong đó ${phone} trò chơi ngay trên máy và ${n - phone} trò chơi bằng tay, có sẵn luật.`, catDesc: 'Trò chơi bàn nhậu lọc theo số người, đồ có sẵn, thời gian và mức độ. Trò nào cũng chơi được không cần cồn.',
  sixAnHour: 'Trò này máy không đếm giúp, nên mọi người để ý nhau: quá sáu ngụm trong một giờ thì đổi sang nước lọc.',
  sixReal: 'Chơi bằng bài hay xí ngầu thật thì máy không đếm giúp. Mọi người để ý nhau: quá sáu ngụm trong một giờ thì đổi sang nước lọc.',
  noAlcohol: 'Trò nào ở đây cũng chơi được mà không cần cồn.',
  search: 'Tìm', searchPh: 'Tên trò', filters: 'Bộ lọc', show: (n) => (n === 0 ? 'Không có trò nào' : `Xem ${n} trò`), clear: 'Xóa hết', any: 'Tất cả', done: 'Xong',
  fPlayers: 'Số người', fKit: 'Bạn có sẵn', fTime: 'Thời gian', fLevel: 'Độ táo bạo', fSips: 'Mức uống',
  upTo: (m) => `Tối đa ${m} phút`, light: 'Rất ít', people: (n) => `${n} người`,
  drop: (x) => `Bỏ lọc: ${x}`, none: 'Không có trò nào khớp hết.', loosen: 'Bỏ bớt một điều kiện thử:',
  phone: 'Chơi trên máy', phoneOr: { cards: 'Trên máy hoặc bộ bài', dice: 'Trên máy hoặc xí ngầu', cups: 'Trên máy hoặc ly', hands: 'Trên máy hoặc tay không' },
  play: 'Chơi ngay', steps: (g) => `Cách chơi ${g}`, rulesH: (g) => `Luật chơi ${g}`, checked: (d) => `Xem lại luật lần cuối ${d}.`, tableH: 'Lá nào luật nấy', differs: 'Mỗi nơi một khác', changed: 'Chúng tôi đã đổi gì', sources: 'Nguồn',
  private: 'Trước khi chơi, mỗi người trả lời riêng trên máy.', more: 'Có thể bạn cũng thích',
  pageTitle: (g, play) => (play ? `${g}: trò chơi bàn nhậu trên một điện thoại` : `${g}: luật chơi trò bàn nhậu và các biến thể`),
  next: 'Sắp chơi', need: (n, g) => `${g} cần ít nhất ${n} người.`, tooMany: (n, g) => `${g} nhiều nhất ${n} người. Ai muốn nghỉ thì tạm rời bàn.`, start: 'Vào bàn',
};
export type SiteText = typeof en;
export const site: Record<Lang, SiteText> = { en, vi };

const either = (a: number, b: number, word: string) => (a === b ? `${a}` : `${a} ${word} ${b}`);
/** One paragraph that answers on its own: what it is, for how many, how long, what to bring. */
export function summary(g: GameInfo, lang: Lang): string {
  const n = g.name[lang];
  const props = g.props.map((p) => p[lang]).join(', ');
  if (lang === 'vi')
    return [
      `${n} là trò chơi bàn nhậu cho ${either(g.minPlayers, g.maxPlayers, 'đến')} người, mỗi ván khoảng ${g.minutes} phút.`,
      g.kit === 'phone' ? 'Cả bàn chơi chung một chiếc điện thoại.' : onPhone(g) ? `Cả bàn chơi chung một chiếc điện thoại, hoặc dùng ${props}.` : props ? `Cần chuẩn bị ${props}.` : 'Không cần chuẩn bị gì.',
      g.aka.length ? `Tên khác hoặc trò gần giống: ${g.aka.join(', ')}.` : '',
      'Không uống rượu bia vẫn chơi được.',
    ].filter(Boolean).join(' ');
  return [
    `${n} is a drinking game for ${either(g.minPlayers, g.maxPlayers, 'to')} people that takes about ${g.minutes} minutes.`,
    g.kit === 'phone' ? 'The whole table shares one phone.' : onPhone(g) ? `The whole table shares one phone, or you can use ${props}.` : props ? `You need ${props}.` : 'You need nothing at all.',
    g.aka.length ? `Other names and close relatives: ${g.aka.join(', ')}.` : '',
    'It works just as well without alcohol.',
  ].filter(Boolean).join(' ');
}
