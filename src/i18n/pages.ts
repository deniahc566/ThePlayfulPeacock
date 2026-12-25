import type { Lang } from '../engine/types';

/** Words for the pages around the games: last call, about, privacy, not found. */
const en = {
  lastCall: {
    tag: 'Last call: getting everyone home', desc: 'Four things to do before you call it a night, and a quick way to check that everybody has a way home.',
    h1: 'Last call', lead: 'The games are over. Do these four things before you call it a night.',
    list: [
      ['Pour everyone some water', 'Water won’t sober anybody up. Neither will coffee or a cold shower. Only time does.'],
      ['Nobody drives if they’ve had a drink', 'That goes for short trips and scooters too. Get a taxi, share a lift or sleep on the sofa.'],
      ['Stay with whoever had too much', 'Don’t leave them to sleep it off alone. If you can’t wake them, call an ambulance.'],
      ['Text each other when you’re in', 'Don’t go to bed until everyone’s replied.'],
    ],
    source: 'More on sobering up:', sourceName: 'NIAAA, the US alcohol research institute',
    how: 'How is everyone getting home?', howLead: 'Tap one for each person. What you choose here isn’t saved.', empty: 'Add names at the coat check and they’ll show up here.', toCoat: 'Add the names',
    had: 'Had a sip tonight, so no driving.',
    ways: { gone: 'Already left', car: 'Taxi or a lift', with: 'With our driver', walk: 'Walking', stay: 'Staying here', drive: 'Driving, hasn’t drunk' },
    left: (n: number) => (n === 1 ? 'One person still needs a way home.' : `${n} people still need a way home.`), done: 'Everyone’s sorted. Good night.',
  },
  about: {
    tag: 'About the site and how the rules are checked', desc: 'What The Playful Peacock is, where its drinking game rules come from, and what it leaves out on purpose.',
    h1: 'About The Playful Peacock', lead: (n: number, phone: number) => `A free website with ${n} drinking games for adults, in English and Vietnamese. ${phone} run on one phone that goes round the table. The rest are clear rules for cards, dice, cups or bare hands.`,
    parts: [
      ['Where the rules come from', ['There are no official rules for most of these games, so each page lists the sources we compared. If people play it differently somewhere else, or we changed something, the page tells you.', 'A few, like Closing Time and The House Dealer, are our own take on an older idea.']],
      ['What we leave out', ['You won’t find any games here about downing drinks, drinking fast or drinking the most. It’s never more than one sip, and water always counts.', 'There are no dares about driving, heights, fire, nudity, strangers or filming each other. Some of the dice and card games are usually played for money, but here it’s only sips or points.']],
      ['The Back Room', ['The bolder games only open once everyone has said yes in private on the phone. If anyone says “not tonight”, they stay shut, and the phone won’t say who it was.']],
      ['What it’s built with', ['It’s all open-source software: Astro and Preact, with Big Shoulders, Be Vietnam Pro, Alfa Slab One and Chonburi for the fonts. The 49 posters were drawn for this site, and each one shows you how its game works. The sounds are public-domain recordings by Kenney and from Freesound, or ones we made ourselves. The background music is public-domain jazz, bossa and funk by Kevin MacLeod, Bryan Teoh and Maarten Schellekens.']],
    ],
    agentsH: 'For AI assistants', agentsP: 'Every rule page has a plain Markdown copy, and the whole catalogue is one JSON file. Start here:',
  },
  privacy: {
    tag: 'Privacy: what stays on your phone', desc: 'The Playful Peacock has no accounts, ads or cookies. What it remembers stays on your phone, and this page lists all of it, along with what we count.',
    h1: 'What this site keeps', lead: 'No accounts, no ads, no cookies. What the site remembers stays on your phone and is never sent to us. We do count visits, without knowing who you are.',
    onH: 'On your phone', on: [
      ['Names at the table', 'and whether each person is drinking, off alcohol or driving, so you don’t type them again.'],
      ['When you last sat down', 'so that next time the phone can check again who’s driving.'],
      ['Sips taken tonight', 'who had one, when, and whether there was alcohol in it. That way the limit of six an hour carries over between games, and nobody who’s been drinking gets put down as driving. It doesn’t say which game it was. Anything older than eight hours is deleted the next time you play.'],
      ['Your settings', 'language, sound effects, background music, vibration and slower clocks.'],
      ['Games you played tonight', 'at levels 1 to 3, so the home page can offer something else next. The list doesn’t say who played, and after eight hours it no longer counts. Back Room games are never on it.'],
      ['A game you didn’t finish', 'so you can carry on with it. That’s only for games at levels 1 to 3. The phone never saves which Back Room game you played, or any of the questions and dares you got.'],
      ['Who has agreed to the Back Room', 'along with what the table is leaving out and who not to pair up, so you aren’t asked again for every game. It doesn’t say who asked for what, and it’s gone when you close the tab.'],
      ['Whether you were let in', 'so you don’t have to give your age every time. If you weren’t let in, that’s only kept until you close the tab.'],
      ['How many times a page had to reload', 'because part of it was missing, so it doesn’t keep trying forever. That’s gone when you close the tab.'],
    ],
    neverH: 'Never kept', never: ['Your date of birth, your age, or the country you pick at the door. The phone checks them and forgets them. The home page also guesses the country from your phone’s clock to pick which games to show first, then forgets it.', 'Answers, dares, votes, or who said “not tonight”.'],
    clearH: 'Wiping it', clear: 'Clear this site’s data in your browser settings and all of it is gone.',
    countH: 'What we count', count: ['How many visits each page gets, so we know what’s worth working on. Cloudflare Web Analytics does the counting. It gets the page you opened, the page you came from, how fast it loaded, your country, and what kind of phone and browser you have. If you open a game’s rules, that counts as a visit to that page.', 'It doesn’t use cookies, and Cloudflare says it doesn’t store your IP address. Names, sips and answers are never sent.'],
    hostH: 'Who hosts the site', host: 'The site is hosted by Cloudflare. Like any host, it handles your IP address and browser details to send you the pages and keep the service running.',
  },
  missing: { tag: 'Page not found', h1: 'There’s no page here', lead: 'The address may be mistyped, or the page has moved.', games: 'See all the games', home: 'Go to the home page' },
};
const vi: typeof en = {
  lastCall: {
    tag: 'Giờ về: để cả bàn về nhà an toàn', desc: 'Bốn việc nên làm trước khi tan cuộc, và chỗ để ghi ai về bằng gì.',
    h1: 'Giờ về', lead: 'Bốn việc nên làm trước khi tan cuộc.',
    list: [
      ['Rót cho mỗi người một ly nước', 'Uống nước cho đỡ mệt, chứ không tỉnh rượu. Cà phê hay tắm nước lạnh cũng vậy, chỉ có chờ thôi.'],
      ['Đã uống thì không lái xe', 'Ở Việt Nam, luật cấm lái xe khi trong người có cồn, dù chỉ một ngụm. Gọi xe, đi chung, hoặc ngủ lại.'],
      ['Có người say quá thì ở lại canh', 'Đừng để người đó ngủ một mình. Kêu không dậy thì gọi cấp cứu ngay.'],
      ['Tới nhà thì nhắn nhau', 'Chờ người cuối cùng nhắn lại rồi hãy đi ngủ.'],
    ],
    source: 'Về chuyện giải rượu:', sourceName: 'NIAAA, viện nghiên cứu về rượu của Mỹ (tiếng Anh)',
    how: 'Mọi người về bằng gì?', howLead: 'Chọn cho từng người. Trang không lưu lại.', empty: 'Chưa có tên ai. Nhập tên cả bàn trước đã.', toCoat: 'Nhập tên cả bàn',
    had: 'Tối nay có uống rồi, đừng lái xe.',
    ways: { gone: 'Về trước rồi', car: 'Gọi xe', with: 'Đi chung với người lái xe', walk: 'Đi bộ', stay: 'Ngủ lại', drive: 'Lái xe, không uống' },
    left: (n) => `Còn ${n} người chưa biết về bằng gì.`, done: 'Ai cũng biết mình về bằng gì rồi.',
  },
  about: {
    tag: 'Giới thiệu trang, luật chơi lấy từ đâu', desc: 'The Playful Peacock là gì, luật chơi lấy từ đâu, và những gì trang cố ý không đưa vào.',
    h1: 'Về The Playful Peacock', lead: (n, phone) => `Trang web miễn phí với ${n} trò chơi bàn nhậu cho người lớn, bằng tiếng Việt và tiếng Anh. ${phone} trò chơi trên một chiếc điện thoại chuyền quanh bàn. Các trò còn lại có sẵn luật để chơi bằng bài, xí ngầu, ly hoặc tay không.`,
    parts: [
      ['Luật chơi lấy từ đâu', ['Mấy trò này phần lớn không có luật chính thức, nên trò nào cũng ghi rõ lấy từ đâu. Nơi khác chơi sao, ở đây sửa chỗ nào so với bản gốc, mở trang của trò đó là thấy hết.', 'Vài trò như Giờ đóng cửa và Nhà cái là bản riêng của trang, làm lại từ trò cũ.']],
      ['Những gì không có ở đây', ['Không uống cạn, không thi uống nhanh, không thưởng người uống nhiều. Thua thì uống một ngụm, nước lọc cũng được.', 'Ở đây không có thử thách nào dính tới lái xe, leo cao, lửa, khỏa thân, người lạ hay quay phim nhau. Tài xỉu, bầu cua, xì dách cũng không chơi ăn tiền.']],
      ['Phòng trong', ['Từng người bấm đồng ý riêng trên máy, cả bàn chịu thì mới vào. Có người không chịu thì máy không nói là ai.']],
      ['Trang làm bằng gì', ['Trang làm hoàn toàn bằng phần mềm mã nguồn mở: Astro và Preact, chữ Big Shoulders, Be Vietnam Pro, Alfa Slab One và Chonburi. 49 tờ áp phích vẽ riêng cho trang này. Tiếng động lấy của Kenney và trên Freesound, loại ai xài cũng được, thêm vài tiếng tự làm. Nhạc nền là jazz, bossa và funk của Kevin MacLeod, Bryan Teoh và Maarten Schellekens, cũng là loại ai xài cũng được.']],
    ],
    agentsH: 'Dành cho trợ lý AI', agentsP: 'Trang luật nào cũng có một bản Markdown, và toàn bộ danh mục nằm trong một file JSON. Bắt đầu ở đây:',
  },
  privacy: {
    tag: 'Quyền riêng tư: những gì nằm trên máy bạn', desc: 'The Playful Peacock không có tài khoản, quảng cáo hay cookie. Những gì trang nhớ đều nằm trên điện thoại của bạn. Ở đây liệt kê hết, kể cả những gì chúng tôi đếm.',
    h1: 'Trang này lưu những gì', lead: 'Không tài khoản, không quảng cáo, không cookie. Những gì trang nhớ đều nằm trên điện thoại của bạn và không gửi về cho chúng tôi. Chúng tôi chỉ đếm lượt vào, không biết bạn là ai.',
    onH: 'Trên điện thoại của bạn', on: [
      ['Tên những người trong bàn', 'và ai uống, ai không, ai lái xe, để lần sau khỏi nhập lại.'],
      ['Lần gần nhất bạn vào bàn', 'để tối khác máy hỏi lại ai lái xe.'],
      ['Những ngụm đã uống tối nay', 'của ai, lúc nào, có cồn hay không. Nhờ vậy đổi trò rồi máy vẫn biết ai uống tới sáu ngụm trong một giờ để đổi sang nước lọc, và ai uống rồi thì máy không cho ghi là lái xe nữa. Máy không ghi là trò nào. Ngụm nào quá tám tiếng thì lần chơi sau máy xóa.'],
      ['Cài đặt', 'ngôn ngữ, tiếng động, nhạc nền, rung và nút “Cho thêm giờ”.'],
      ['Những trò đã chơi tối nay', 'chỉ trò mức 1 đến 3, để trang chủ bày trò khác cho đỡ trùng. Máy không ghi ai chơi, và sau tám tiếng thì không tính nữa. Trò trong Phòng trong không bao giờ có trong này.'],
      ['Ván đang chơi dở', 'nếu là trò mức 1 đến 3, để bạn chơi tiếp. Còn Phòng trong thì máy không ghi lại chơi trò nào, ra câu gì.'],
      ['Ai đã đồng ý vào Phòng trong', 'mấy chuyện cả bàn dặn né, và ai đừng ghép với ai, để qua trò khác khỏi hỏi lại. Máy không ghi ai dặn chuyện gì. Đóng tab là mất.'],
      ['Bạn đã được vào hay chưa', 'để lần sau khỏi hỏi lại ngày sinh. Nếu không được vào thì máy chỉ nhớ tới khi bạn đóng tab.'],
      ['Số lần trang phải tự tải lại', 'khi có phần tải chưa xong, để trang khỏi tải lại hoài. Đóng tab là mất.'],
    ],
    neverH: 'Không bao giờ lưu', never: ['Ngày sinh, tuổi và quốc gia bạn chọn ở cửa. Máy kiểm tra rồi quên ngay. Trang chủ cũng đoán bạn ở nước nào theo giờ của máy để chọn trò bày trước, rồi quên luôn.', 'Câu trả lời, thử thách, phiếu bầu, hay ai đã bấm “Tôi không vào”.'],
    clearH: 'Muốn xóa hết', clear: 'Vào cài đặt trình duyệt, xóa dữ liệu của trang này là sạch.',
    countH: 'Chúng tôi đếm gì', count: ['Mỗi trang có bao nhiêu lượt vào, để biết nên làm thêm chỗ nào. Việc đếm do Cloudflare Web Analytics lo. Công cụ này nhận được: bạn mở trang nào, từ trang nào tới, trang tải nhanh hay chậm, bạn ở nước nào, dùng loại điện thoại và trình duyệt gì. Mở trang luật của một trò cũng tính là một lượt vào trang đó.', 'Công cụ này không dùng cookie, và Cloudflare cho biết họ không lưu địa chỉ IP của bạn. Tên, số ngụm và câu trả lời thì không bao giờ gửi đi.'],
    hostH: 'Trang đặt ở đâu', host: 'Trang đặt trên Cloudflare. Chỗ cho thuê máy chủ nào cũng vậy, họ phải biết địa chỉ IP và thông tin trình duyệt của bạn thì mới gửi trang tới và giữ cho trang chạy được.',
  },
  missing: { tag: 'Không tìm thấy trang', h1: 'Ở đây không có trang nào', lead: 'Có thể địa chỉ gõ nhầm, hoặc trang đã chuyển chỗ.', games: 'Xem tất cả trò chơi', home: 'Về trang chủ' },
};
export const pages: Record<Lang, typeof en> = { en, vi };
