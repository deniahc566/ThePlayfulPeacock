import type { Lang } from '../engine/types';

const missing = { d: 'Type the day you were born.', m: 'Choose the month.', y: 'Type the year with four digits, such as 1990.', country: 'Choose the country you’re in.' };
const en = {
  role: 'Drinking games, for adults only',
  ask: 'Evening. When were you born?',
  day: 'Day', month: 'Month', year: 'Year', country: 'Where are you tonight?', choose: 'Choose a country',
  open: 'Open the door',
  keep: 'This phone checks the date and forgets it. It only remembers that you were let in.', more: 'What this site keeps',
  problem: {
    d: { missing: missing.d, unreal: 'That day isn’t in that month. Check the date.', year: '' },
    m: { missing: missing.m, unreal: '', year: '' },
    y: { missing: missing.y, unreal: '', year: missing.y },
    country: { missing: missing.country, unreal: '', year: '' },
  },
  no: 'Not tonight.',
  noBody: 'You have to be old enough to drink where you are before we can let you in.',
  talk: 'Somewhere to read and talk about alcohol:',
  script: 'The door needs JavaScript to check your age. Turn it on and load the page again.',
  everyone: 'Everyone who sits down has to be of legal drinking age.',
};
const vi: typeof en = {
  role: 'Trò chơi bàn nhậu, chỉ dành cho người lớn',
  ask: 'Chào bạn. Bạn sinh ngày nào?',
  day: 'Ngày', month: 'Tháng', year: 'Năm', country: 'Tối nay bạn đang ở đâu?', choose: 'Chọn quốc gia',
  open: 'Mở cửa',
  keep: 'Máy kiểm tra ngày sinh rồi quên ngay. Máy chỉ nhớ là bạn đã được vào.', more: 'Trang này lưu những gì',
  problem: {
    d: { missing: 'Nhập ngày sinh của bạn.', unreal: 'Tháng đó không có ngày này. Xem lại giúp nhé.', year: '' },
    m: { missing: 'Chọn tháng sinh.', unreal: '', year: '' },
    y: { missing: 'Nhập năm sinh đủ bốn số, ví dụ 1990.', unreal: '', year: 'Nhập năm sinh đủ bốn số, ví dụ 1990.' },
    country: { missing: 'Chọn quốc gia bạn đang ở.', unreal: '', year: '' },
  },
  no: 'Hẹn bạn dịp khác.',
  noBody: 'Bạn cần đủ tuổi uống hợp pháp ở nơi mình đang ở thì chúng tôi mới mở cửa được.',
  talk: 'Nơi đọc và trao đổi về rượu bia (tiếng Anh):',
  script: 'Cửa cần JavaScript để kiểm tra tuổi. Hãy bật JavaScript rồi tải lại trang.',
  everyone: 'Ai ngồi vào bàn cũng phải đủ tuổi uống hợp pháp.',
};
export const words: Record<Lang, typeof en> = { en, vi };
