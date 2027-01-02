# Kế hoạch và quyết định

Cập nhật: 02/01/2027.

## 1. Đã chốt với chủ dự án

| Việc | Chốt |
|---|---|
| Ngôn ngữ | Cả tiếng Anh và tiếng Việt. `/` là tiếng Anh, `/vi/` là tiếng Việt |
| Tên | The Playful Peacock |
| Art direction | Tường áp phích, xem `docs/design-system.md` |
| Hình chính | Con công neon sáng trên tường áp phích, chữ trên trang phải rõ ràng |
| Logo | Con công với đuôi là sáu lá bài |
| Nơi đặt trang | Cloudflare |
| Tên miền | theplayfulpeacock.app. Địa chỉ workers.dev cũ tự chuyển sang |

Mức cao nhất (chủ dự án chốt ngày 26/12/2026): sờ mó, hôn, cởi đồ tới đồ lót, chuyện phòng the thì ngụ ý. Còn dùng tạm: Web app trên điện thoại, không làm app iOS.

## 2. Danh sách trò

55 trò có nội dung hai thứ tiếng: 43 trò chơi được trên máy (✦) và 12 trò chỉ có luật. Trò bài và xí ngầu có ✦ thì chơi trên máy hay bằng đồ thật đều được. Nguồn từng trò ghi trong `src/data/games`.

| Mức | Trò |
|---|---|
| 1 Nhẹ nhàng (14) | Lô tô ✦, Hầm vàng ✦, Số bom ✦, Chọn một trong hai ✦, Đỏ hay đen ✦, Tài xỉu ✦, Hai chữ cái ✦, Chỉ trúng ai ✦, Hai thật một giả, 3-6-9, Đếm số bỏ bảy, Đếm đến 21, Đếm tranh, Nối từ |
| 2 Khởi động (13) | Cá ngựa ✦, Tôi chưa từng ✦, Ai dễ nhất ✦, Bầu cua ✦, Nhà cái ✦, Ship Captain Crew ✦, Kings Cup ✦, Đua ngựa ✦, Người số ba ✦, Xì dách ✦, 5-10-15, Năm ngón tay, Medusa |
| 3 Ganh đua (10) | Kẻ mạo danh ✦, Giờ đóng cửa ✦, Lên xe buýt ✦, Kim tự tháp ✦, Mia ✦, Xí ngầu nói dối ✦, Beer pong, Lật ly, Nảy đồng xu, Ma Sói ✦ |
| 4 Táo bạo (9) | Thật hay uống ✦, Đọc vị ✦, Xoay chai ✦, Mặt lạnh ✦, Tôi chưa từng bản khuya ✦, Mức mấy? ✦, Hoang tưởng ✦, Nhiệm vụ mật ✦, Phiếu kín ✦ |
| 5 Quậy tưng (9) | Vòng quay thói hư ✦, Ông trùm ✦, Xí ngầu bạo ✦, Trúng ý ✦, Tới đâu thì dừng ✦, Hai đứa mình ✦ (hai người, không uống), Bịt mắt đoán người ✦, Cởi hay khai ✦, Bật đèn xanh ✦ (hai người đang tìm hiểu, không uống) |

Trò nguyên bản hoặc biến tấu riêng: Nhà cái, Giờ đóng cửa, Phiếu kín, Vòng quay thói hư, Ông trùm, Xí ngầu bạo, Đọc vị, Mức mấy?, Nhiệm vụ mật, Trúng ý, Tới đâu thì dừng, Hai đứa mình, Bịt mắt đoán người, Cởi hay khai, Bật đèn xanh. Trang "Trò nhà vua" cũ đã gộp vào Ông trùm.

Thẻ Phòng trong có ba độ nóng. Máy mở đầu bằng thẻ độ 1 và 2, hết một vòng bàn thì lên độ 3, thẻ bị bỏ qua thì không tính. Thẻ hiền (`spare`) chỉ ra khi bàn né nhiều chuyện quá. Thẻ sờ mó, hôn, cởi đồ ghi ở `needs`: từng người tự đánh dấu lúc cầm máy một mình, mặc định là không, và máy chỉ ghép những người cùng chịu (`agreed` trong `src/engine/decks.ts`). Muốn thêm trò hay viết thẻ, dùng skill `.claude/skills/them-tro-viet-the`.

## 3. Công nghệ

- Astro: trang luật thành HTML tĩnh, dễ lên Google.
- Preact và TypeScript: màn chơi chạy phía máy người dùng, gói nhẹ.
- Zod: kiểm dữ liệu trò chơi mỗi lần chạy test, sai schema là báo lỗi.
- Service worker tự viết: tải một lần rồi chơi được khi mất mạng. Chỉ lưu bản mới khi đã tải đủ và khớp nhau, và giữ file của hai bản trước cho trang đang mở. `scripts/check-update.cjs` thử lúc đang đổi bản.
- Không có máy chủ hay tài khoản. Mọi thư viện đều mã nguồn mở.
- Đếm lượt vào bằng Cloudflare Web Analytics, chủ dự án đồng ý ngày 25/12/2026. Không cookie, không gửi phần sau dấu “?”. Mã ở `src/site/count.ts`, chỉ chạy trên tên miền thật. Trong bảng Cloudflare phải chọn cách tự gắn mã, đừng để Cloudflare tự chèn. Đổi cách đếm thì sửa luôn trang Quyền riêng tư.

## Lựa chọn đã đưa vào màn chơi, đổi được

| Chỗ | Đang làm | Sửa ở đâu |
|---|---|---|
| Giới hạn mỗi người | Quá 6 ngụm có cồn trong 1 giờ thì đổi sang nước lọc | `src/engine/house.ts` |
| Cả bàn nghỉ uống nước | Mỗi 20 phút, hoặc khi trung bình 3 ngụm mỗi người uống | `src/engine/house.ts` |
| Giờ đóng cửa | 18 đến 45 giây, chế độ chậm 45 đến 90 giây | `src/engine/closing.ts` |
| Tài xỉu | Ba viên giống nhau thì cả bàn nâng ly, kể cả người cầm xí ngầu. Sòng bài tính nhà cái thắng | `src/engine/split.ts` |
| Kẻ mạo danh | Bị bắt thì được đoán từ khóa một lần để thoát | `src/engine/informant.ts` |
| Đỏ hay đen | Cả bàn sai thì nhà cái trả thay. Nguồn không nói rõ trả thay hay trả thêm | `src/engine/redblack.ts` |
| Ship Captain Crew | Ít hàng nhất trả. Wikipedia ghi mọi người trừ người thắng đều uống | `src/engine/ship.ts` |
| Bầu cua | Từ hai người chọn trở lên mà ai cũng trúng thì người lắc uống | `src/engine/baucua.ts` |
| Thẻ đã ra thì để dành | Mỗi trò nhớ thẻ đã ra, kể cả khi chơi lại, tải lại trang hay đổi trò. Ra hết rồi thì lấy trong một phần ba số thẻ ra lâu nhất. Trò mức 1 đến 3 nhớ trên máy, Phòng trong chỉ nhớ tới khi đóng tab. Chỉ lưu số của thẻ, không lưu ai trúng hay trả lời gì | `draw` trong `src/engine/decks.ts`, `seen.v1` trong `src/play/store.ts` |
| Thẻ Phòng trong nóng dần | Mở đầu ở độ 2, hết một vòng bàn (3 tới 6 thẻ) thì lên độ 3, mười thẻ thì chừng bảy thẻ ở đúng độ đó, còn lại nhẹ hơn | `src/engine/decks.ts` |
| Mức mấy? | Lệch một vẫn tính là đúng, lệch hơn thì cả hai uống | `src/engine/scale.ts` |
| Nhiệm vụ mật | Có người đổi ý riêng thì cả bàn nhận nhiệm vụ mới, để không ai đoán được là ai | `src/engine/mission.ts` |
| Chỉ trúng ai | Máy ra số từ 5 tới 15 | `src/engine/call.ts` |
| Số bom | Khoảng mở ra ngẫu nhiên, còn một số thì hết ván, không ai bị ép chọn trúng bom | `src/engine/bomb.ts` |
| Đua ngựa | Mỗi giây tự lật một lá, bấm Dừng để lật tay. Chế độ chậm thì lật tay từ đầu | `src/play/games/HorseRace.tsx` |
| Người số ba | Tổng 7 là người ngồi sau trong danh sách, 11 là người ngồi trước. Mũ đổi ba lần thì hết ván | `src/engine/threeman.ts` |
| Kings Cup | Luật giữ nguyên tới lá cùng số tiếp theo, máy nhắc ai đang giữ. Lá Già thứ tư là hết | `src/engine/kings.ts` |
| Mia | Đôi 66 lớn nhất trong các đôi, chỉ thua 21. Gặp 21 thì chịu thua hoặc mở ly | `src/engine/mia.ts` |
| Xí ngầu nói dối | Mặt 1 luôn là quân tự do. Mỗi người chỉ thấy xí ngầu của mình khi tới lượt. Người nói trước ở ván đầu do máy chọn | `src/engine/liar.ts` |
| Xì dách | Nhà cái đầu tiên do máy chọn, sau đó chuyền theo bàn. Nhà cái cũng phải từ 16 mới được dằn, và trả nhiều nhất một ngụm mỗi ván | `src/engine/xidach.ts` |
| Kim tự tháp | Mỗi người được nói một lần cho mỗi lá. Bắt bài thì máy tự mở lá thật, nếu có | `src/engine/pyramid.ts` |
| Lên xe buýt | Đoán theo vòng, mỗi vòng một câu. Câu cao hay thấp mà trùng số là sai. Máy tự đặt lá trùng xuống | `src/engine/bus.ts` |
| Ma Sói | Máy chia vai và nhắc quản trò gọi ai dậy, quản trò vẫn là người. Có tiên tri từ 8 người chơi, bảo vệ từ 10, bàn đổi được | `src/engine/werewolf.ts` |
| Phiếu kín | Nhà cái bỏ thêm hai phiếu bí mật, nên không ai suy chắc được người khác bỏ gì | `src/engine/ballot.ts` |
| Trúng ý | Chỉ hai người chọn trúng nhau mới được đọc tên, người còn lại uống mừng. Chọn tên là chịu làm theo thẻ, nên thẻ nói trước sẽ phải làm gì. Đếm xong thì máy bỏ hết lựa chọn | `src/engine/mutual.ts` |
| Tới đâu thì dừng | Năm nấc, hai nấc cuối ưu tiên thẻ cả hai đã đánh dấu là chịu. Hai người trên thang không bao giờ phải uống. Bấm "Đủ rồi" thì không hoàn tác được | `src/engine/ladder.ts` |
| Hai đứa mình | Đúng hai người, mười hai thẻ thì hết, không uống và không có giờ nghỉ uống nước | `src/engine/duo.ts` |
| Bật đèn xanh | Đúng hai người, mười thẻ, không uống. Thẻ hỏi và thẻ thử thách xen nhau, thẻ cuối hỏi chuyện hẹn lần sau. Hai người chọn kín, máy chỉ mở mức thấp hơn rồi bỏ cả hai lựa chọn, nên không ai biết người kia chọn cao hơn. Có người bỏ qua thì đèn đỏ, và lượt đó không làm máy nóng lên. Máy hỏi trước có đang ở chỗ riêng không, thẻ nằm, ngồi đùi, luồn tay, cởi áo (`home`) chỉ ra khi có | `src/engine/green.ts` |
| Bịt mắt đoán người | Người bịt mắt chọn kín ít nhất hai người được tới gần. Trong đó có người đã xin đừng ghép thì máy chỉ gọi những người còn lại, không nói gì. Màn chọn nói trước có thể gặp gì, theo đúng thứ họ đã đánh dấu. Người được gọi bấm "Đổi người" thoải mái. Có đáp án thì máy bỏ danh sách đó | `src/engine/blindfold.ts` |
| Cởi hay khai | Đoán lá sau cao hay thấp, trùng số tính là trúng, trúng ba lần liền thì người khác uống. Trật thì chọn kín: cởi, khai hoặc bỏ qua. Nút "Cởi" chỉ hiện với người đã đánh dấu, người khác không biết ai có nút đó. Báo "chỉ còn đồ lót" thì máy chỉ hỏi thôi | `src/engine/spill.ts` |
| Xí ngầu bạo | Giữ một hoặc hai viên, đổ lại phần còn lại một lần. Rồi cả bàn đoán hai người đó làm hay không, đoán trật mới uống. Ai không đoán thì thôi. Bấm "Không làm" thì không hoàn tác được | `src/engine/loaded.ts` |
| Hỏi ai lái xe | Mỗi đêm một lần, sau 8 tiếng hỏi lại | `src/play/store.ts` |
| Hai lối vào ở trang chủ | "Tối nay nhẹ thôi" bày các trò mức 1 đến 3 chơi trên máy, trò hợp bàn nhất lên trước (dòng dưới). "Dám chơi lớn" chỉ bày mười tám trò Phòng trong, vào trò vẫn hỏi riêng từng người. "Trò khác" đi hết rồi mới lặp. Đã nhập tên thì chỉ bày trò hợp số người | `behind` trong `src/data/mood.ts` |
| Trò nào lên trước | Chỉ cho lối "Tối nay nhẹ thôi". Tính bốn thứ: học nhanh cỡ nào, ở nước đó quen cỡ nào, hợp mấy người, vừa chơi trò gì. Ba trò một lượt là ba kiểu khác nhau. Trò vừa chơi thì lùi về cuối. Tết ở Việt Nam thì Lô tô, Bầu cua, Cá ngựa, Xì dách lên trước. Nước đoán theo múi giờ của máy, không gửi và không lưu. Điểm quen và dễ của từng trò là phán đoán, chưa đo bằng lượt chơi thật | `src/data/order.ts`, điểm ở `src/data/order.json` |
| Lô tô | Mỗi người một hàng năm số, không ai trùng ai. Máy chỉ gọi số có trong hàng của bàn, nên ván chừng mười lăm tới hai mươi câu. Ai hô trúng trước được đóng thêm một ô, nên bàn đoán giỏi thì ván ngắn hơn. Câu đã nghe thì để dành cuối, ba ván đầu gần như không lặp | `src/engine/loto.ts` |
| Cá ngựa | Hai con ngựa, cả hai ra đường sẵn, một con về là thắng. Hết một vòng còn bốn ô cùng màu, vô đó rồi thì không ai đá được. Đá ngựa người ta thì mình uống, vì bắt người bị đá uống nữa là phạt hai lần | `src/engine/ludo.ts` |
| Hầm vàng | Ba hầm, hai lá đầu luôn là vàng. Ít vàng nhất không phải uống | `src/engine/mine.ts` |
| Lọc nhẹ hay chơi lớn | Ở danh mục, "Nhẹ thôi" (mức 1 đến 3) và "Dám chơi lớn" (mức 4, 5) là bộ lọc riêng, chọn chung được với kiểu chơi. Chủ dự án yêu cầu tách ra ngày 26/12/2026. Kiểu nào không có trò thì ô đó mờ đi. Link cũ `?mood=brave` vẫn chạy | `wayOf` trong `src/data/mood.ts`, `src/site/filter.ts` |
| Kiểu chơi | Khui chuyện, Hên xui, Nói xạo, Lẹ tay lẹ miệng. Trò Phòng trong cũng thuộc một trong bốn kiểu này. Mỗi trò một kiểu, ghi ở `mood` trong dữ liệu trò. Tên và cách chia là phán đoán, chưa thử với bàn thật | `src/data/games`, thứ tự ở `src/data/mood.ts` |
| Chia sẻ | Nút ở trang luật và ở bảng Luật & bàn, mã QR nằm sẵn cuối trang chủ. Mã dẫn tới trang luật, không vào chung ván. Địa chỉ trong mã luôn là tên miền thật, không gắn mã theo dõi. Vẽ mã bằng uqr (MIT) ngay trên máy, mất mạng vẫn hiện | `src/site/Share.tsx` |
| Phòng trong | Một người từ chối là không vào, máy không nói ai từ chối. Đồng ý một lần dùng cho các trò cùng mức hoặc nhẹ hơn, tới khi đóng tab. Giới hạn đổi được giữa chừng | `src/play/Consent.tsx` |
| Đừng ghép tôi với ai | Mỗi người chọn riêng, máy không ghép hai người đó và không nói ra | `src/engine/house.ts` |
| Số ngụm | Tính chung cả đêm, đổi trò không tính lại từ đầu, xóa sau 8 tiếng. Chỉ nằm trên máy | `src/play/store.ts` |
| Tiếng động, nhạc nền, rung | Ba công tắc riêng, đều tắt sẵn. Nút loa trên màn chơi bật tắt cả tiếng động lẫn nhạc trong một lần chạm. Trước đó nó chỉ bật tiếng động, chủ dự án tưởng trang không có nhạc (24/12/2026). Đã chọn riêng ở bảng Luật & bàn thì giữ theo lựa chọn đó. iPhone để im lặng thì trang cũng im | `src/play/sound/engine.ts` |
| Nhạc nền | Mười bản thu CC0 có sẵn, mỗi kiểu chơi hai bài thay phiên nhau. Chủ dự án không muốn nhạc tự sáng tác (24/12/2026). Mỗi bài chừng 2 MB, chỉ tải khi bật loa hoặc bật nhạc, nghe rồi thì lần sau không cần mạng | `src/assets/music`, `src/play/sound/band.ts` |
| Màn chỉ một người xem | Nửa giây đầu không nhận bấm, để bấm đúp không lật bài người sau | `src/play/parts.tsx` |

Con số 6 ngụm, 20 phút và 3 ngụm là lựa chọn thiết kế, không lấy từ khuyến cáo y tế.

## Cổng xác nhận tuổi

- Nằm trên 132 trang có nội dung về trò chơi. Trang Quyền riêng tư và trang báo không tìm thấy thì để mở, để khách đọc được trang lưu gì trước khi nhập ngày sinh. Trang tải về đã đóng sẵn, chỉ ngày sinh đủ tuổi mới mở được. Tắt JavaScript thì cửa vẫn đóng.
- Hỏi ngày, tháng, năm sinh và quốc gia. Quốc gia đoán sẵn theo múi giờ của máy, khách sửa được.
- Tuổi tối thiểu: 18, hoặc cao hơn nếu nước đó quy định cao hơn. Ví dụ Hàn Quốc và Canada 19, Nhật và Thái Lan 20, Mỹ 21, Ấn Độ 25. Nước nào có nhiều mức thì lấy mức cao nhất. Nguồn: bảng của Wikipedia, đọc ngày 24/12/2026. Cần xem lại trước khi ra mắt.
- Nước cấm rượu hoàn toàn: tạm đặt 21. Luật sư nên cho ý kiến về các nước này.
- Chỉ lưu một chữ "open" trên máy. Không lưu ngày sinh, tuổi hay quốc gia, không gửi đi đâu.
- Bị từ chối thì khóa tới khi đóng tab, tải lại hay sang trang khác cũng không vào được. Người gõ nhầm năm sinh phải đóng tab mở lại.
- Đây là tự khai. Người cố tình nói dối vẫn vào được, giống phần lớn trang rượu bia. Nếu luật ở một nước đòi kiểm giấy tờ thì cách này không đủ.

## Trang Giờ về

Bốn việc trước khi tan cuộc, rồi chọn cho từng người về bằng gì. Chỉ người không uống ngụm có cồn nào trong đêm mới có lựa chọn tự lái, kể cả khi họ được đánh dấu lái xe. Không ai lái thì lựa chọn "Đi với người lái" cũng mất. Không lưu lại gì. Câu "chỉ có thời gian mới giải rượu" dẫn nguồn NIAAA.

## Cho Google và trợ lý AI

- Mỗi trang có địa chỉ chuẩn, liên kết hai ngôn ngữ, ảnh chia sẻ riêng và dữ liệu có cấu trúc. Có `sitemap.xml` và `robots.txt`.
- Trang “Vietnamese drinking games” (`/vietnamese-drinking-games/`, có bản tiếng Việt) gom bầu cua, tài xỉu, lô tô, xì dách, cá ngựa cho người tìm bằng tiếng Anh. Chữ ở mục `vietnam` trong `src/i18n/pages.ts`.
- Ba trang nữa, đều có hai tiếng: `/tet-games/` (trò ngày Tết, chọn theo số người), `/imposter-game/` (cùng trò với Kẻ mạo danh, thêm mẹo và từ khóa chơi bằng giấy), `/compare/` (bảng tất cả các trò, sinh từ dữ liệu). Chữ ở mục `tet`, `imposter`, `compare` trong `src/i18n/pages.ts`.
- Hai trang theo cụm từ người ta tìm: `/drinking-games-for-two/` (trò 2 người) và `/no-equipment-drinking-games/` (trò không cần dụng cụ). Chữ ở mục `two` và `hands`. Trang luật của trò nào có mặt trong các trang gom thì tự có liên kết “Xem thêm” trỏ về đó.
- Có trang mới lên trang thật thì chạy `node scripts/indexnow.mjs /dia-chi/ /vi/dia-chi/` để báo cho Bing. Google không dùng cách này, Google đọc `sitemap.xml`.
- Trò nào người ta hay tìm bằng tên khác thì ghi ở `called` trong dữ liệu, tên đó hiện dưới tên trò và trong tiêu đề trang. Bầu cua, tài xỉu, lô tô có thêm `example` và `odds`; đổi luật thì sửa cả hai, `tests/odds.test.ts` đếm lại xác suất.
- Trợ lý AI đọc được `llms.txt`, bản Markdown của từng trang luật, `api/games.json`, `openapi.json` và `SKILL.md`.
- Trình duyệt có trợ lý AI dùng được ba công cụ: tìm trò, đọc luật, mở trò. Viết theo bản nháp WebMCP tháng 12/2026. Bản nháp này còn đổi, phần đăng ký nằm gọn trong `src/agent/tools.ts`.
- Mọi bot đều được đọc trang, kể cả bot thu thập dữ liệu để huấn luyện AI. Muốn chặn loại này thì sửa `src/pages/robots.txt.ts`.

## Chưa kiểm được

- 49 trò đầu đã được trợ lý AI đóng vai người chơi chơi thử để tìm chỗ khó hiểu (24 và 25/12/2026), năm trò thêm ngày 26 và 27/12 cũng vậy. Chưa có bàn người thật nào chơi.
- Chưa thử trên điện thoại thật, chưa thử trong phòng tối với 4 đến 6 người.
- Tiếng động và rung chủ dự án đã nghe và duyệt ở trang nghe thử, chưa thử lúc chơi trên điện thoại thật. Nhạc nền mới được chọn và cân độ to bằng máy.
- Chưa thử trên Safari, mới chạy bằng Chromium.
- Chưa tra cứu nhãn hiệu cho tên The Playful Peacock. Mới tìm nhanh trên mạng và chưa thấy ai dùng đúng tên này.
- Bảng tuổi tối thiểu và quy định về nội dung rượu bia ở từng nước cần người có chuyên môn pháp lý xem.
