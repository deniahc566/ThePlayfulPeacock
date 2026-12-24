import type { Lang } from '../engine/types';

/** Words for the pages around the games: last call, about, privacy, not found. */
const en = {
  lastCall: {
    tag: 'Last call: getting everyone home', desc: 'Four things to do before anyone leaves the table, and a quick way to check that everybody has a way home.',
    h1: 'Last call', lead: 'The games are over. Four things before anyone picks up their coat.',
    list: [
      ['Pour everyone some water', 'Water won’t sober anybody up. Neither will coffee or a cold shower. Only time does.'],
      ['Nobody who drank drives', 'Not the short way, not on a scooter, not just this once. Call a car, share one, or take the sofa.'],
      ['Stay with whoever had too much', 'Don’t leave them to sleep it off alone. If you can’t wake them, call an ambulance.'],
      ['Text each other when you’re in', 'The night ends when the last person writes back.'],
    ],
    source: 'On what sobers people up:', sourceName: 'NIAAA, the US alcohol research institute',
    how: 'How is everyone getting home?', howLead: 'Tap one for each person. What you choose here isn’t saved.', empty: 'Add names at the coat check and they’ll be listed here.', toCoat: 'Add the names',
    had: 'Had a sip tonight, so the keys stay on the table.',
    ways: { gone: 'Already left', car: 'Taxi or ride', with: 'With our driver', walk: 'Walking', stay: 'Staying here', drive: 'Driving, hasn’t drunk' },
    left: (n: number) => (n === 1 ? 'One person still needs a way home.' : `${n} people still need a way home.`), done: 'Everyone’s sorted. Good night.',
  },
  about: {
    tag: 'About the site and how the rules are checked', desc: 'What The Playful Peacock is, where its drinking game rules come from, and what it leaves out on purpose.',
    h1: 'About The Playful Peacock', lead: (n: number, phone: number) => `A free website with ${n} drinking games for adults, in English and Vietnamese. ${phone} run on one phone that goes round the table. The rest are clear rules for cards, dice, cups or bare hands.`,
    parts: [
      ['Where the rules come from', ['Most of these games have no official rules, so each page lists the sources it was compared with. Where tables or countries play it differently, the page says so. Where we changed something, the page says what and why.', 'A few are our own take on an older idea, such as Closing Time and The House Dealer.']],
      ['What we leave out', ['No downing glasses, no races, no prize for drinking the most. One sip is the most a game ever asks for, and water always counts.', 'No dares about driving, heights, fire, nudity, strangers, or filming each other. The dice and card games with a betting past are played for sips or points, never for money.']],
      ['The Back Room', ['Bold games open only after everyone has agreed in private on the phone. One “not tonight” keeps the door shut, and the phone never says whose it was.']],
      ['What it’s built with', ['Open-source software throughout: Astro and Preact, with Big Shoulders, Be Vietnam Pro, Alfa Slab One and Chonburi for type. The 39 posters were drawn for this site, and each one is a picture of its game’s rule. Sounds are public-domain recordings by Kenney and from Freesound, or were made here. The background music is public-domain jazz, bossa and funk by Kevin MacLeod, Bryan Teoh and Maarten Schellekens.']],
    ],
    agentsH: 'For AI assistants', agentsP: 'Every rule page has a plain Markdown copy, and the whole catalogue is one JSON file. Start here:',
  },
  privacy: {
    tag: 'Privacy: what stays on your phone', desc: 'The Playful Peacock has no accounts, ads or tracking. What it remembers stays on your phone, and this page lists all of it.',
    h1: 'What this site keeps', lead: 'No accounts, no ads, no tracking. What the site remembers stays on your phone and is never sent to us.',
    onH: 'On your phone', on: [
      ['Names at the table', 'and whether each person is drinking, off alcohol or driving, so you don’t type them again.'],
      ['When you last sat down', 'so the coat check can ask again on another night who is driving.'],
      ['Sips taken tonight', 'who, when, and whether it had alcohol, so the limit of six an hour holds from game to game and nobody who drank is offered the keys. Never which game. Anything older than eight hours is thrown away the next time you play.'],
      ['Your settings', 'language, sound effects, background music, vibration and slower clocks.'],
      ['A round left running', 'for games at levels 1 to 3, so you can pick it up. The phone never writes down which Back Room game you played or what came up.'],
      ['Who has agreed to the Back Room', 'what the whole table leaves out, and which pairs to keep apart, so it isn’t asked again with every game. Never who asked for what. Kept until you close the tab.'],
      ['One word from the doorman', 'that you were let in. If you weren’t, that is kept until you close the tab.'],
      ['How often a page was loaded again', 'if part of it didn’t arrive, so it doesn’t keep trying forever. Kept until you close the tab.'],
    ],
    neverH: 'Never kept', never: ['Your date of birth, age or country. The phone checks them and forgets them.', 'Answers, dares, votes, or who said “not tonight”.'],
    clearH: 'Wiping it', clear: 'Clear this site’s data in your browser settings and all of it is gone.',
    hostH: 'The company that delivers the pages', host: 'The site is hosted by Cloudflare. Like any host, it handles your IP address and browser details to send you the pages and keep the service running. We don’t add any analytics of our own.',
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
      ['Ở lại với người uống quá', 'Đừng để họ ngủ một mình. Gọi mà không tỉnh thì gọi cấp cứu ngay.'],
      ['Tới nhà thì nhắn nhau', 'Chờ người cuối cùng nhắn lại rồi hãy đi ngủ.'],
    ],
    source: 'Về chuyện giải rượu:', sourceName: 'NIAAA, viện nghiên cứu về rượu của Mỹ (tiếng Anh)',
    how: 'Mọi người về bằng gì?', howLead: 'Chọn cho từng người. Trang không lưu lại.', empty: 'Nhập tên ở phòng gửi áo thì tên sẽ hiện ở đây.', toCoat: 'Nhập tên cả bàn',
    had: 'Tối nay đã uống, nên không lái xe về được.',
    ways: { gone: 'Về trước rồi', car: 'Gọi xe', with: 'Đi với người lái', walk: 'Đi bộ', stay: 'Ngủ lại', drive: 'Lái xe, không uống' },
    left: (n) => `Còn ${n} người chưa có cách về.`, done: 'Ai cũng có cách về rồi.',
  },
  about: {
    tag: 'Giới thiệu và cách kiểm luật chơi', desc: 'The Playful Peacock là gì, luật chơi lấy từ đâu, và những gì trang cố ý không đưa vào.',
    h1: 'Về The Playful Peacock', lead: (n, phone) => `Trang web miễn phí với ${n} trò chơi bàn nhậu cho người lớn, bằng tiếng Việt và tiếng Anh. ${phone} trò chơi trên một chiếc điện thoại chuyền quanh bàn. Các trò còn lại có sẵn luật để chơi bằng bài, xí ngầu, ly hoặc tay không.`,
    parts: [
      ['Luật chơi lấy từ đâu', ['Phần lớn các trò này không có luật chính thức, nên trang nào cũng ghi nguồn. Mỗi nơi chơi một kiểu thì có ghi. Chỗ nào khác bản gốc cũng có ghi.', 'Vài trò như Giờ đóng cửa và Nhà cái là bản riêng của trang, làm lại từ trò cũ.']],
      ['Những gì không có ở đây', ['Không uống cạn, không thi uống nhanh, không thưởng người uống nhiều. Thua thì uống một ngụm, nước lọc cũng được.', 'Không có thử thách về lái xe, độ cao, lửa, khỏa thân, người lạ hay quay phim nhau. Tài xỉu, bầu cua, xì dách ở đây không chơi ăn tiền.']],
      ['Phòng trong', ['Từng người bấm đồng ý riêng trên máy, cả bàn chịu thì mới vào. Có người không chịu thì máy không nói là ai.']],
      ['Trang làm bằng gì', ['Toàn bộ là phần mềm mã nguồn mở: Astro và Preact, chữ Big Shoulders, Be Vietnam Pro, Alfa Slab One và Chonburi. 39 tờ áp phích được vẽ riêng cho trang này. Tiếng động là bản thu thuộc phạm vi công cộng của Kenney và trên Freesound, một số làm riêng cho trang. Nhạc nền là jazz, bossa và funk thuộc phạm vi công cộng của Kevin MacLeod, Bryan Teoh và Maarten Schellekens.']],
    ],
    agentsH: 'Dành cho trợ lý AI', agentsP: 'Trang luật nào cũng có một bản Markdown, và toàn bộ danh mục nằm trong một file JSON. Bắt đầu ở đây:',
  },
  privacy: {
    tag: 'Quyền riêng tư: những gì nằm trên máy bạn', desc: 'The Playful Peacock không có tài khoản, quảng cáo hay công cụ theo dõi. Những gì trang nhớ đều nằm trên điện thoại của bạn, và trang này liệt kê hết.',
    h1: 'Trang này lưu những gì', lead: 'Không tài khoản, không quảng cáo, không theo dõi. Những gì trang nhớ đều nằm trên điện thoại của bạn và không gửi về cho chúng tôi.',
    onH: 'Trên điện thoại của bạn', on: [
      ['Tên những người trong bàn', 'và ai uống, ai không, ai lái xe, để lần sau khỏi nhập lại.'],
      ['Lần gần nhất bạn vào bàn', 'để tối khác phòng gửi áo hỏi lại ai lái xe.'],
      ['Những ngụm đã uống tối nay', 'của ai, lúc nào, có cồn hay không, để giới hạn sáu ngụm một giờ giữ nguyên khi đổi trò và người đã uống không được mời lái xe. Không ghi là trò nào. Ngụm nào quá tám tiếng thì lần chơi sau sẽ bị xóa.'],
      ['Cài đặt', 'ngôn ngữ, tiếng động, nhạc nền, rung và đồng hồ chậm.'],
      ['Ván đang chơi dở', 'với các trò mức 1 đến 3, để bạn chơi tiếp. Máy không bao giờ ghi lại bạn đã chơi trò nào trong Phòng trong hay đã ra câu gì.'],
      ['Ai đã đồng ý vào Phòng trong', 'những gì cả bàn bỏ ra, và cặp nào đừng ghép, để khỏi hỏi lại ở mỗi trò. Không ghi điều nào là của ai. Chỉ giữ tới khi bạn đóng tab.'],
      ['Một chữ của người gác cửa', 'rằng bạn đã được vào. Nếu không được vào thì điều đó chỉ giữ tới khi bạn đóng tab.'],
      ['Số lần trang phải tự tải lại', 'khi có phần chưa về tới máy, để không tải lại mãi. Chỉ giữ tới khi bạn đóng tab.'],
    ],
    neverH: 'Không bao giờ lưu', never: ['Ngày sinh, tuổi và quốc gia của bạn. Máy kiểm tra rồi quên ngay.', 'Câu trả lời, thử thách, phiếu bầu, hay ai đã bấm “Tôi không vào”.'],
    clearH: 'Muốn xóa hết', clear: 'Vào cài đặt trình duyệt, xóa dữ liệu của trang này là sạch.',
    hostH: 'Công ty chuyển trang đến máy bạn', host: 'Trang được đặt trên Cloudflare. Như mọi nơi cho thuê máy chủ, họ xử lý địa chỉ IP và thông tin trình duyệt để gửi trang cho bạn và giữ dịch vụ chạy. Chúng tôi không gắn thêm công cụ thống kê nào.',
  },
  missing: { tag: 'Không tìm thấy trang', h1: 'Ở đây không có trang nào', lead: 'Có thể địa chỉ gõ nhầm, hoặc trang đã chuyển chỗ.', games: 'Xem tất cả trò chơi', home: 'Về trang chủ' },
};
export const pages: Record<Lang, typeof en> = { en, vi };
