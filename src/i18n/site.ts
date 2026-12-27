import { onPhone, type GameInfo, type Kit, type Room } from '../data';
import type { Lang } from '../engine/types';

const en = {
  brand: 'The Playful Peacock', home: 'Home', games: 'Games', rules: 'House rules', skipTo: 'Skip to content',
  sign: 'A neon peacock in a red bow tie, with six playing cards for a tail.',
  title: 'Free drinking games in your browser: one phone, no app',
  h1: 'Drinking games for whoever’s at the table',
  sub: (_n: number) => 'Free, no sign-up, nobody has to drink.',
  easy: 'Take it easy tonight', easyLine: (n: number) => `${n}\u00a0games anyone can play.`, braveLine: (n: number) => `${n}\u00a0games for close friends.`,
  letsPlay: 'Let’s play', back: 'Back', others: 'Others', seeAll: (n: number) => `See all ${n} games`,
  fewer: 'One fewer', moreP: 'One more', playThis: 'Play this',
  resume: 'You left a game running', resumeGo: (g: string) => `Back to ${g}`,
  all: (n: number) => `All ${n}`,
  rooms: {
    bar: { name: 'The Bar', plain: 'quick games', line: 'Short ones, while people are still arriving.' },
    'card-room': { name: 'Card Room', plain: 'cards and dice', line: 'The phone deals the cards and rolls the dice.' },
    'back-room': { name: 'Back Room', plain: 'bold games', line: 'You only get in if everyone says yes in private. If someone doesn’t, the phone won’t tell you who.' },
  } as Record<Room, { name: string; plain: string; line: string }>,
  kit: { phone: 'Just a phone', cards: 'Cards', dice: 'Dice', cups: 'Cups', hands: 'Bare hands' } as Record<Kit, string>,
  count: (n: number) => (n === 1 ? '1 game' : `${n} games`),
  rulesLine: 'What the phone says when three people lose the same round:',
  last: 'Last call', lastLine: 'Have a glass of water and sort out a lift home. Text each other when you’re in.', lastGo: 'Get everyone home',
  about: 'About', privacy: 'Privacy', agents: 'For AI assistants', adults: 'For adults of legal drinking age.', pages: 'Pages',
  howH: 'How a round goes',
  how: [
    ['Say who’s here', 'Type in the names. Tick anyone who’s driving or not drinking, and the phone will only ever give them something alcohol-free.'],
    ['Pick a game', 'Not sure? Let the phone pick one.'],
    ['Pass the phone', 'The phone runs the game. If you lose, it’s one sip at most, and water counts.'],
  ],
  faqH: 'Good to know',
  faq: (n: number, phone: number) => [
    ['What is The Playful Peacock?', `The Playful Peacock is a free website with ${n} drinking games for adults. You can play ${phone} of them on one phone that goes round the table. The other ${n - phone} come with full rules, and you play them with cards, dice, cups or just your hands. If you’ve got real cards or dice, there are written rules for using those too.`],
    ['Can you play without drinking?', 'Yes, every game. Water counts as a sip, skipping is free, and anyone marked as driving or off alcohol is only ever given something alcohol-free.'],
    ['Do we have to install anything?', 'No. It opens in the browser and there is no account. After the first visit the games keep working without a signal.'],
    ['What does the site keep about us?', 'Names and settings stay on your phone. The site has no accounts, ads or cookies. We count visits, without knowing who you are. Answers in the bold games are never saved.'],
  ],
  faqTwo: 'Which drinking games work for two people?', faqTwoA: (n: number) => `${n} of them:`,
  // catalogue
  catTitle: 'All 54 games', catTag: 'Drinking games by number of players, props and time', catLead: (n: number, phone: number) => `${n} drinking games. You can play ${phone} of them on your phone, and the rest come with full rules.`, catDesc: 'Find a drinking game by how many of you there are, what you’ve got and how long you have. They all work without alcohol.',
  sixAnHour: 'The phone isn’t counting this one, so keep an eye on each other. After six sips in an hour, switch to water.',
  sixReal: 'The phone can’t count when you’re using real cards or dice, so keep an eye on each other. After six sips in an hour, switch to water.',
  noAlcohol: 'Every game here works without alcohol.',
  search: 'Search', searchPh: 'Game name', filters: 'Filters', show: (n: number) => (n === 0 ? 'Nothing fits' : n === 1 ? 'Show 1 game' : `Show ${n} games`), clear: 'Clear all', any: 'Any', done: 'Done',
  fPlayers: 'People at the table', fKit: 'You have', fTime: 'Time', fLevel: 'How bold', fSips: 'How much you’ll drink',
  upTo: (m: number) => `${m} min or less`, light: 'Hardly any', people: (n: number) => `${n} people`,
  drop: (x: string) => `Remove filter: ${x}`, none: 'Nothing fits all of that.', loosen: 'Drop one of these:',
  phone: 'Plays on your phone', phoneOr: { cards: 'On your phone, or with cards', dice: 'On your phone, or with dice', cups: 'On your phone, or with cups', hands: 'On your phone, or without it' } as Record<Exclude<Kit, 'phone'>, string>,
  // game page
  play: 'Play now', steps: (g: string) => `How to play ${g}`, rulesH: (g: string) => `${g} rules`, checked: (d: string) => `Rules last checked ${d}.`, tableH: 'What each card means', differs: 'Other ways to play it', changed: 'What we changed', sources: 'Sources',
  private: 'Before this one starts, everyone tells the phone in private whether they’re in. If anyone isn’t, the game doesn’t start.', more: 'If you like this',
  exampleH: 'A round, for example', oddsH: 'What are the odds?', called: (x: string) => `Also called ${x}`, vietnam: 'Vietnamese games', tet: 'Games for Tết', two: 'Games for two', hands: 'No-equipment games', inLists: 'See also', imposter: 'Imposter game', compare: 'All games compared', rulesBtn: 'Rules',
  pageTitle: (g: string, play: boolean, called?: string) => (play ? `${g}${called ? ` (${called})` : ''} drinking game: free in your browser, no app` : `${g}${called ? ` (${called})` : ''} rules: how to play the drinking game`),
  // passing it on
  share: 'Share this game', closeShare: 'Close', scan: 'Scan this to see the rules.', scanPlaying: 'Anyone can scan this to read the rules. You still play on this phone.',
  sendLink: 'Send link', copyLink: 'Copy link', copied: 'Copied', copyFailed: 'This browser won’t copy it. Press and hold the address above.', codeLabel: (a: string) => `QR code for ${a}`,
  otherPhone: 'Open it on another phone', otherPhoneLine: 'Scan the code, or drop the link in the group chat.',
  // set-up
  next: 'Next up', need: (n: number, g: string) => `${g} needs at least ${n} people.`, tooMany: (n: number, g: string) => `${g} takes ${n} people at most. Someone can sit this one out.`, start: 'Take your seats',
};
const vi: typeof en = {
  brand: 'The Playful Peacock', home: 'Trang chủ', games: 'Trò chơi', rules: 'Nội quy quán', skipTo: 'Tới nội dung chính',
  sign: 'Con công neon đeo nơ đỏ, xòe sáu lá bài làm đuôi.',
  title: 'Trò chơi bàn nhậu miễn phí trên điện thoại',
  h1: 'Bàn\u00a0nhậu mình chơi\u00a0trò\u00a0gì\u00a0đây?',
  sub: (n) => `${n} trò. Miễn phí, khỏi đăng ký, không uống cũng chơi được.`,
  easy: 'Tối nay nhẹ\u00a0thôi', easyLine: (n) => `${n}\u00a0trò, ai chơi cũng được.`, braveLine: (n) => `${n}\u00a0trò cho đám bạn thân.`,
  letsPlay: 'Vào chơi', back: 'Quay lại', others: 'Trò khác', seeAll: (n) => `Xem cả ${n} trò`,
  fewer: 'Bớt một người', moreP: 'Thêm một người', playThis: 'Chơi trò này',
  resume: 'Bạn còn một ván đang dở', resumeGo: (g) => `Chơi tiếp ${g}`,
  all: (n) => `Cả ${n} trò`,
  rooms: {
    bar: { name: 'Quầy bar', plain: 'trò nhanh', line: 'Trò nhanh, ván nào cũng ngắn.' },
    'card-room': { name: 'Phòng bài', plain: 'bài và xí ngầu', line: 'Không có bài hay xí ngầu thì chơi trên máy.' },
    'back-room': { name: 'Phòng trong', plain: 'trò táo bạo', line: 'Cả bàn đồng ý mới vào. Có người không chịu thì máy không nói là ai.' },
  },
  kit: { phone: 'Chỉ có điện thoại', cards: 'Bộ bài', dice: 'Xí ngầu', cups: 'Ly', hands: 'Tay không' },
  count: (n) => `${n} trò`,
  rulesLine: 'Ba người cùng thua một ván thì máy ghi như vầy:',
  last: 'Giờ về', lastLine: 'Uống ly nước rồi gọi xe. Tới nhà thì nhắn nhau một tiếng.', lastGo: 'Xem ai về bằng gì',
  about: 'Giới thiệu', privacy: 'Quyền riêng tư', agents: 'Dành cho trợ lý AI', adults: 'Chỉ dành cho người đủ tuổi uống rượu bia.', pages: 'Các trang',
  howH: 'Cách chơi',
  how: [
    ['Nhập tên cả bàn', 'Ai lái xe, ai không uống thì đánh dấu luôn.'],
    ['Chọn trò', 'Chưa biết chơi gì thì chơi trò máy gợi ý.'],
    ['Chuyền máy quanh bàn', 'Ai thua thì uống một ngụm, nước lọc cũng được.'],
  ],
  faqH: 'Nên biết trước khi chơi',
  faq: (n, phone) => [
    ['The Playful Peacock là gì?', `The Playful Peacock là trang web miễn phí với ${n} trò chơi bàn nhậu cho người lớn. ${phone} trò chơi được trên một chiếc điện thoại, chuyền quanh bàn. ${n - phone} trò còn lại có sẵn luật để chơi bằng bài, xí ngầu, ly hoặc tay không.`],
    ['Không uống thì có chơi được không?', 'Được. Uống nước lọc hoặc bấm bỏ qua đều được. Người lái xe và người không uống thì chỉ có đồ không cồn.'],
    ['Có phải cài đặt gì không?', 'Không. Mở trang là chơi, không cần tài khoản. Mở một lần rồi thì mất mạng vẫn chơi được.'],
    ['Trang có lưu gì không?', 'Tên và cài đặt chỉ nằm trên điện thoại của bạn. Trang không có quảng cáo hay cookie, chỉ đếm lượt vào mà không biết bạn là ai. Câu trả lời ở mấy trò táo bạo thì không lưu.'],
  ],
  faqTwo: 'Hai người thì chơi được trò nào?', faqTwoA: (n) => `Có ${n} trò:`,
  catTitle: 'Tất\u00a0cả 54\u00a0trò', catTag: 'Tất cả trò chơi bàn nhậu, lọc theo số người', catLead: (n, phone) => `Có ${n} trò chơi bàn nhậu. ${phone} trò mở máy lên là chơi, ${n - phone} trò còn lại có sẵn luật, chơi bằng bài, xí ngầu, ly hoặc tay không.`, catDesc: 'Kiếm trò chơi bàn nhậu hợp với bàn mình: mấy người, có sẵn đồ gì, chơi bao lâu, nhẹ hay bạo. Không uống rượu bia cũng chơi được hết.',
  sixAnHour: 'Nhớ tự đếm ngụm. Ai uống tới sáu ngụm trong một giờ thì đổi sang nước lọc.',
  sixReal: 'Chơi bằng bài hay xí ngầu thật thì nhớ tự đếm ngụm. Ai uống tới sáu ngụm trong một giờ thì đổi sang nước lọc.',
  noAlcohol: 'Không uống rượu bia cũng chơi được hết.',
  search: 'Tìm', searchPh: 'Tên trò', filters: 'Bộ lọc', show: (n) => (n === 0 ? 'Không có trò nào' : `Xem ${n} trò`), clear: 'Xóa hết', any: 'Tất cả', done: 'Xong',
  fPlayers: 'Số người', fKit: 'Bạn có sẵn', fTime: 'Thời gian', fLevel: 'Độ táo bạo', fSips: 'Mức uống',
  upTo: (m) => `Tối đa ${m} phút`, light: 'Rất ít', people: (n) => `${n} người`,
  drop: (x) => `Bỏ lọc: ${x}`, none: 'Lọc vậy thì không còn trò nào.', loosen: 'Thử bỏ bớt một mục:',
  phone: 'Chơi trên máy', phoneOr: { cards: 'Chơi trên máy hoặc bằng bài', dice: 'Chơi trên máy hoặc bằng xí ngầu', cups: 'Chơi trên máy hoặc bằng ly', hands: 'Có máy hay không cũng chơi được' },
  play: 'Chơi ngay', steps: (g) => `Cách chơi ${g}`, rulesH: (g) => `Luật chơi ${g}`, checked: (d) => `Lần cuối coi lại luật: ${d}.`, tableH: 'Lá nào luật nấy', differs: 'Mỗi nơi chơi một kiểu', changed: 'Khác bản gốc chỗ nào', sources: 'Nguồn',
  private: 'Trước khi chơi, chuyền máy cho từng người tự bấm chơi hay không, người khác không thấy. Có người không chịu thì thôi trò này.', more: 'Có thể bạn cũng thích',
  exampleH: 'Ví dụ một ván', oddsH: 'Dễ trúng không?', called: (x) => `Còn gọi là ${x}`, vietnam: 'Trò chơi Việt Nam', tet: 'Trò chơi ngày Tết', two: 'Trò chơi 2 người', hands: 'Trò không cần dụng cụ', inLists: 'Xem thêm', imposter: 'Ai là gián điệp', compare: 'So sánh các trò', rulesBtn: 'Luật chơi',
  pageTitle: (g, play, called) => (play ? `${g}${called ? ` (${called})` : ''}: trò chơi bàn nhậu trên điện thoại` : `${g}${called ? ` (${called})` : ''}: cách chơi và luật chơi trên bàn nhậu`),
  share: 'Chia sẻ trò này', closeShare: 'Đóng', scan: 'Quét mã là ra luật trò này.', scanPlaying: 'Ai muốn coi luật thì lấy máy mình quét. Cả bàn vẫn chơi chung máy này.',
  sendLink: 'Gửi link', copyLink: 'Chép link', copied: 'Đã chép', copyFailed: 'Trình duyệt này không cho chép. Bấm giữ địa chỉ ở trên để chép nha.', codeLabel: (a) => `Mã QR mở ${a}`,
  otherPhone: 'Mở trên máy khác', otherPhoneLine: 'Quét mã này, hoặc gửi link vô nhóm.',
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
