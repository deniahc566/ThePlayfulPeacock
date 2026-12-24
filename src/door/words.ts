import type { Lang } from '../engine/types';

const missing = { d: 'Type the day you were born.', m: 'Choose the month.', y: 'Type the year with four digits, such as 1990.', country: 'Choose the country you’re in.' };
const en = {
  role: 'Drinking games, for adults only',
  ask: 'When were you born?',
  day: 'Day', month: 'Month', year: 'Year', country: 'Where are you tonight?', choose: 'Choose a country',
  open: 'Open the door',
  keep: 'This phone checks the date and forgets it. It only remembers that you were let in.', more: 'What this site keeps',
  problem: {
    d: { missing: missing.d, unreal: 'That month doesn’t have that many days. Check the date.', year: '' },
    m: { missing: missing.m, unreal: '', year: '' },
    y: { missing: missing.y, unreal: '', year: missing.y },
    country: { missing: missing.country, unreal: '', year: '' },
  },
  no: 'Not tonight.',
  noBody: 'You have to be old enough to drink where you are before we can let you in.',
  talk: 'If you want to read about alcohol or talk to someone about it:',
  script: 'We need JavaScript to check your age. Turn it on and load the page again.',
  everyone: 'Everyone who sits down has to be of legal drinking age.',
};
const vi: typeof en = {
  role: 'Trò chơi bàn nhậu cho người lớn',
  ask: 'Bạn sinh ngày nào?',
  day: 'Ngày', month: 'Tháng', year: 'Năm', country: 'Tối nay bạn đang ở nước nào?', choose: 'Chọn quốc gia',
  open: 'Mở cửa',
  keep: 'Trang không lưu ngày sinh, chỉ nhớ là bạn đã được vào.', more: 'Trang này lưu những gì',
  problem: {
    d: { missing: 'Nhập ngày sinh của bạn.', unreal: 'Tháng đó không có ngày này. Bạn coi lại nha.', year: '' },
    m: { missing: 'Chọn tháng sinh.', unreal: '', year: '' },
    y: { missing: 'Nhập năm sinh đủ bốn số, ví dụ 1990.', unreal: '', year: 'Nhập năm sinh đủ bốn số, ví dụ 1990.' },
    country: { missing: 'Chọn quốc gia bạn đang ở.', unreal: '', year: '' },
  },
  no: 'Hẹn bạn dịp khác.',
  noBody: 'Phải đủ tuổi uống rượu bia theo luật nước bạn đang ở thì mới vào được.',
  talk: 'Muốn đọc thêm về rượu bia, hay đang lo chuyện uống của mình mà cần người nói chuyện thì vào đây (tiếng Anh):',
  script: 'Trang cần JavaScript để kiểm tra tuổi. Bật lên rồi tải lại trang nha.',
  everyone: 'Ai ngồi vào bàn cũng phải đủ tuổi uống rượu bia.',
};
export const words: Record<Lang, typeof en> = { en, vi };
