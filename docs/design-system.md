# Design system: Tường áp phích

Hướng đã chốt ngày 24/12/2026. Mỗi trò là một tờ áp phích, và hình trên tờ đó chính là luật chơi: khoảng số khép dần quanh quả bom, câu nói dối bị in ngược, ba lối ra to bằng nhau. Đèn neon của con công chiếu xuống bức tường đó.

Hệ này nằm trong code, không có file thiết kế riêng. Sửa ở đúng một chỗ:

| Phần | File |
|---|---|
| Màu, chữ, nút, bảng trượt | `src/styles/base.css` |
| Mỗi trò in trên giấy nào | `src/posters/ink.ts` |
| 55 áp phích | `src/posters/art.tsx` |
| Cách xếp chữ khít khổ | `src/posters/type.tsx` |
| Màn chơi | `src/play/play.css`, `src/play/parts.tsx` |
| Các trang | `src/site/site.css`, `src/site/bits.tsx` |
| Cửa xác nhận tuổi | `src/door/door.css` |

## 1. Mực và giấy

Mỗi bề mặt là một tờ giấy, chọn bằng `data-paper`. Tờ giấy quyết định luôn mực chữ, mực nhấn, nút chính và nút phụ. Không gán màu lẻ cho từng nút.

| Giấy | Nền | Chữ | Nhấn | Nút chính | Nút phụ |
|---|---|---|---|---|---|
| `amber` | #EBA237 | #1B1420 | #1B1420 | son | đêm |
| `cream` | #EBE0C9 | #1B1420 | #C43520 | son | đêm |
| `sage` | #A9C9BB | #1B1420 | #0B635F | son | đêm |
| `rose` | #E6AB98 | #2E1026 | #4A1D3C | son | mận |
| `teal` | #0B635F | #FBF0DA | #EBA237 | hổ phách | đêm |
| `red` | #C43520 | #FBF0DA | #1B1420 | kem | đêm |
| `plum` | #4A1D3C | #F6E4D8 | #E6AB98 | kem | hồng |
| `night` | #1B1420 | #EBE0C9 | #EBA237 | hổ phách | kem |
| `street` | #17111B | #EBE0C9 | #EBA237 | son | kem |

- Chữ để đọc luôn dùng mực `--ink` của tờ giấy, đạt tương phản 4,5:1 trở lên. Mực nhấn `--key` chỉ dành cho chữ đậm từ 19px.
- Mỗi trò giữ một loại giấy ở mọi nơi: áp phích, trang luật, màn chơi, ảnh chia sẻ.
- Màu trong ly không đổi: hổ phách là có uống, xanh cổ vịt là không cồn, xanh lá nhạt là nước lọc. Trên giấy trùng màu thì đổi sang đêm hoặc kem.
- Giấy có hạt mịn (`--grain`), mực trên áp phích có chỗ mòn (`wear.webp`). Chữ để đọc thì không bao giờ bị mòn.

## 2. Chữ

| Font | Dùng cho |
|---|---|
| Big Shoulders Display 900 / 800 | Tên người, tên trò, tiêu đề, nút, câu hỏi khi chơi |
| Be Vietnam Pro 400 / 500 / 600 | Mọi thứ để đọc: luật, giải thích, nhãn nhập |
| Alfa Slab One | Chữ trên áp phích Hai thật một giả |
| Chonburi | Chỉ tên The Playful Peacock |

Mọi cỡ chữ và cỡ nút lấy từ một thang duy nhất ở đầu `src/styles/base.css`. Chỉ áp phích mới được tự đặt cỡ.

| Tên | Điện thoại | Máy tính | Dùng cho |
|---|---|---|---|
| `--hero` | 38 | 60 | Tiêu đề trang, mỗi trang một lần. Trang chủ và trang luật dùng nhỏ hơn một nấc |
| `--title` | 28 | 40 | Tiêu đề phần, tên người tới lượt |
| `--sub` | 21 | 25 | Tiêu đề nhỏ |
| `--say-l / m / s` | 40 / 35 / 30 | 52 / 44 / 36 | Câu cả bàn cần đọc khi chơi, câu dài thì chữ nhỏ hơn |
| `--result` | 76 | 116 | Một chữ kết quả: TÀI, ĐỎ, SẤP. Mỗi màn nhiều nhất một chữ |
| `--label` | 19 | 20 | Chữ trên nút |
| `--text` | 17 | 18 | Chữ để đọc |
| `--small` | 16 | 16 | Số người, thời gian, nguồn. Đây là cỡ nhỏ nhất, trừ dòng chân áp phích |

- Tiêu đề dùng `<Title size="hero | title | sub | result">`. Câu đọc khi chơi dùng `<Say>`.
- Mỗi màn chỉ một thứ lớn. Đang chơi thì đó là câu hỏi hoặc kết quả, còn tên, nút và chú thích đều lùi lại.
- Không kéo chữ cho đầy bề ngang màn hình. Muốn mạnh thì dùng màu giấy và nét đậm, không dùng cỡ.
- Dùng dấu cách không ngắt khi hai chữ phải đi cùng nhau, ví dụ "bàn nhậu".
- In hoa bằng CSS, dữ liệu vẫn viết thường. Tiêu đề tiếng Việt in hoa cần giãn dòng 1,2 để dấu hai tầng không chạm dòng trên. Chỗ nào cắt tên dài thì chừa thêm khoảng phía trên, nếu không dấu của Ấ, Ộ sẽ bị cắt theo.
- Câu dài để đọc không in hoa và không dùng Big Shoulders.

Câu đọc khi chơi giãn dòng 1,2 đến 1,3, câu càng dài càng rộng.

### Vì sao là những con số này

Bản đầu của hướng này kéo tiêu đề cho đầy màn hình, có chỗ 190px, nút cao 88px. Chủ dự án thấy chữ và nút nuốt hết màn hình, nên thang trên được chỉnh theo các nguồn sau (đọc ngày 24/12/2026):

- Cỡ lớn nhất mặc định của Material 3 là 57, của iOS là 34, và 60 ở mức phóng to trợ năng cao nhất. Tiêu đề phần của Material, Apple và GOV.UK đều nằm trong khoảng 20 đến 32 trên điện thoại. [Material 3](https://developer.android.com/develop/ui/compose/designsystems/material3), [Apple](https://developer.apple.com/design/human-interface-guidelines/typography), [GOV.UK](https://design-system.service.gov.uk/get-started/new-type-scale/)
- GOV.UK giữ chữ nhỏ nhất ở 16 trên mọi màn hình.
- Thử nghiệm bấm bằng ngón cái cho thấy lỗi ngừng giảm ở nút cao khoảng 58 đến 60px, và khoảng 70px là cỡ lớn nhất còn đáng làm. Đây là một nghiên cứu năm 2006 với 20 người tỉnh táo, nên nút khi chơi không xuống dưới 58px. [Parhi, Karlson, Bederson](https://www.microsoft.com/en-us/research/wp-content/uploads/2006/01/parhi-mobileHCI06.pdf)
- IBM Carbon dùng bộ chữ nhỏ, cỡ cố định cho chỗ người ta thao tác, và chỉ cho chữ lớn ở trang mở đầu. [Carbon](https://carbondesignsystem.com/elements/typography/style-strategies/)

Chưa tìm được nghiên cứu nào về đọc ở tầm tay trong phòng tối, hay về dấu tiếng Việt chồng tầng. Cỡ câu hỏi khi chơi là phán đoán, cần thử trên bàn thật.

## 3. Hình khối

- Không bo góc, không đổ bóng, không viền mảnh trang trí. Ngăn cách bằng nét 2 đến 3px hoặc bằng đổi màu giấy.
- Hình tròn chỉ có khi chính vật đó tròn: mặt chai xoay, bánh xe, quả bom.
- Mã QR luôn là mực đêm trên nền sáng, chừa viền trống bốn ô, dù tờ giấy màu gì. Không chèn logo vào giữa, kẻo phòng tối khó quét. Tờ chia sẻ dùng đúng loại giấy của trò, địa chỉ viết bằng chữ ngay dưới mã.
- Biểu tượng tự vẽ, một nét dày, nằm ở `src/posters/symbols.ts`. Không dùng bộ biểu tượng có sẵn, không dùng emoji.

## 4. Nút và ô bấm

- Nút trên các trang cao 56px. Nút khi chơi cao 60px, trên máy thấp 58px. Nút nằm trong lề trang, cách nhau 8px.
- Nút chính đổ màu, nút còn lại chỉ có viền. "Bỏ qua" luôn to bằng nút chính. Có ba lối ra thì ba nút nằm cạnh nhau, rộng bằng nhau.
- Hàng nút dưới cùng của màn chơi không quá một phần mười chiều cao màn hình.
- Màn đầu trang chủ chỉ có bảng hiệu, một câu và hai lối vào bằng nhau: "Tối nay nhẹ thôi" (Take it easy tonight) nền vàng bên trái, "Dám chơi lớn" (Feeling brave) nền tím bên phải. Bộ lọc, số người và các kiểu chơi khác nằm ở danh mục, không đưa lên đây.
- Bấm một lối thì ba trò hiện ngay tại chỗ, một trò nổi hơn và có nút chơi. Nút quay lại của điện thoại đưa về hai lối vào.
- Cả hai nút "Vào chơi" phải nằm trong màn đầu trên máy 360 x 640.
- Ô chọn: viền 2px, chọn rồi thì đổ đầy mực. Không chỉ dựa vào màu, luôn có `aria-pressed` hoặc nút radio thật.
- Vùng bấm nhỏ nhất 48px.

## 5. Bố cục

- Màn chơi trên điện thoại: tên người tới lượt ở trên, câu chính ở giữa, tên để chạm và nút ở dưới, trong tầm ngón cái.
- Bàn 8 người trên máy 360 x 640 không phải cuộn ở Đỏ hay đen, Tài xỉu, Chọn một trong hai. Từ 6 người gọi thì tên xếp hai cột, hai ô bấm nằm dưới tên. Từ 5 người trả thì hàng tên thu lại một nấc.
- Tên dài trên nút được rút gọn từ họ và tên đệm, luôn giữ tên gọi và số phân biệt. Chỗ có một người thì viết đủ. Hai người không bao giờ hiện giống nhau.
- Ai trả gì ghi ngay trên nút tên, dưới tên. Các nút không đổi chỗ khi bấm.
- Màn riêng của một người không nhận bấm trong nửa giây đầu, Giờ đóng cửa là một giây.
- Trang luật trên điện thoại: áp phích thu nhỏ cạnh tên trò, để số người, nút chơi và các bước nằm ngay màn đầu.
- Trang luật: các bước chơi in ngược màu giấy, tràn hết bề ngang, vì đó là phần cả bàn cần đọc trước. Luật chi tiết ở dưới là danh sách kẻ nét như cũ.
- Màn chơi trên điện thoại không có chỗ treo áp phích, nên một mảnh của áp phích lấp khoảng trống mà chữ chừa lại (`Scene.tsx`, `.motif`). Mảnh này nhường chỗ cho chữ và nút, máy thấp hoặc bàn đông thì tự thu lại. Trên máy tính thì ẩn, vì áp phích đã treo bên trái.
- Đồ trang trí ly (`Garnish.tsx`): lát chanh là tối nay nhẹ thôi, cặp cherry là dám chơi lớn. Mỗi hình chỉ đi với một nghĩa đó. Không dùng mắt, môi hay ớt cho hai lối này, chủ dự án đã bỏ. Chanh và cherry cũng không đưa vào ô cửa.
- Ô cửa có đôi mắt người nhìn ra (`Slot.tsx`) chỉ dùng ở chỗ hỏi ai được vào: cửa xác nhận tuổi và lúc hỏi riêng từng người trước Phòng trong. Mí mắt sụp nửa chừng, liếc ngang, mi dài, đuôi mắt kéo lên, chân mày cong mảnh. Mắt nháy khi cả bàn đều vào, ô cửa đóng khi có người không vào được.
- Gạch đỏ trên chữ "chưa" ở Tôi chưa từng chỉ hiện khi đã có người nhận là từng.
- "Uống nước lọc cũng được" chỉ hiện khi có người phải trả.
- Máy tính: nội dung nằm trong 1200px, cột chữ không quá 640px. Áp phích treo bên trái, việc cần làm bên phải, cùng một loại giấy.
- Danh mục chia theo bốn kiểu chơi, mỗi kiểu hiện ba trò trước. Hai ô "Nhẹ thôi" và "Dám chơi lớn" đứng thành hàng riêng phía trên, chọn rồi thì đổ vàng hoặc hồng, theo màu hai lối vào ở trang chủ. Mở một kiểu hoặc tìm theo tên thì áp phích xếp lưới đều. Dưới mỗi tờ luôn có tên, câu tóm tắt, số người, thời gian. Hình gợi luật, chữ nói chắc.
- Con công trên bảng hiệu là logo phóng to: thân tôn sơn, đeo nơ đỏ, sáu lá bài làm đuôi, viền ống neon. Ánh sáng nào trong cảnh cũng phải có đèn thật chiếu ra, không có vệt sáng lơ lửng.
- Bảng hiệu neon chỉ là cảnh. Trên máy tính, chữ của trang nằm ở phần tường tối bên trái, không đè lên đèn. Trên điện thoại, chữ neon hiện trọn vẹn, câu tiêu đề và hai lối vào nằm ngay dưới.

## 6. Chuyển động

- Tờ mới đóng xuống như con dấu: 0,18 giây, từ 103,5% về 100%. Không trượt, không mờ dần từ dưới lên.
- Ô cửa: tấm chắn kéo ra, đôi mắt chớp hai cái rồi đứng yên. Trước Phòng trong chỉ chạy một lần cho cả phiên, lần đưa máy sau thì ô cửa mở sẵn và chỉ có chữ đóng xuống. Đủ tuổi thì tấm chắn đóng sập và cả cánh cửa mở vào trong, hết 1,15 giây.
- Đồ vật thì động, giấy thì không. Bài lật, xí ngầu ném, xu tung, bát và ly nhấc lên, bánh xe quay, chai xoay. Bay bao lâu ghi ở `src/play/motion.ts`, cả hình lẫn tiếng đều đọc từ đó nên luôn khớp nhau. Đổi số ở đó rồi chạy lại `scripts/sound/make.mjs` nếu là xu, bánh xe, chai, đèn hoặc con công.
- Vật chưa đáp thì tờ giấy chưa nói kết quả: chữ, tên người trả, nút và cả màu giấy đều đợi. Đáp rồi thì chữ đóng xuống, tên người trả chạy ra từng hàng.
- Vật riêng của từng trò lấy từ chính áp phích của trò đó, vẽ ở `src/play/things.tsx`, cách động ở phần "What moves" cuối `play.css`:
  - Đọc vị: tờ đáp án úp, lật lên. Mặt lạnh: cái miệng thẳng, ai cười thì cong lên.
  - Nhiệm vụ mật: lưỡi câu kéo lên, treo tên người mắc bẫy. Mức mấy: mũi tên rơi xuống chỗ đoán, các cột mọc dần tới số thật.
  - Hai chữ cái: hai thẻ úp cùng lật. Chỉ trúng ai: ngón này chỉ ngón kia rồi mới ra số.
  - Phiếu kín: phiếu rơi vào ô của người vừa bầu, lúc đếm thì hai phiếu của máy rơi theo. Kẻ mạo danh: miếng "???" bong khỏi tên.
  - Chọn một trong hai: phe ít người rớt khỏi thanh treo. Ma Sói: trăng lặn, mặt trời lên.
  - Thật hay uống: câu mới kéo lên. Ông trùm: chia ba lệnh. Hai trò này chữ đi cùng vật nên bấm được ngay, không phải đợi.
  - Trúng ý: hai vòng chạy lại gần nhau y như nhau, tới sát mới móc vào nhau hoặc dội ra. Tới đâu thì dừng: xong nấc nào thì nấc đó đầy mực, dừng lại thì mấy nấc còn lại rớt xuống. Hai đứa mình: chia hai thẻ.
  - Bật đèn xanh: mỗi người nửa bóng đèn, hai nửa luôn chạy vô y như nhau. Đụng nhau rồi mới biết: đèn xanh giữ sáng, hoặc tắt và đèn đỏ bật lên.
  - Bịt mắt đoán người: khăn che tên nằm yên một nhịp rồi mới tuột, trúng hay trật cũng y vậy. Lúc máy chỉ người thì không kêu, vì người bịt mắt đang nghe. Cởi hay khai: lật lá bài, ai chịu cởi thì một cái áo rơi xuống nằm ở mép dưới. Luôn là cái áo, cởi món gì là chuyện của họ. Xí ngầu bạo: viên được giữ đứng yên có viền, chỉ mấy viên kia lăn lại.
  - Ai dễ nhất: các mũi tên lao vào tên bị chỉ. Tôi chưa từng: nét gạch chạy qua chữ "chưa".
- Khi vật còn đang bay, hình không được làm lộ kết quả. Mức mấy chừa sẵn chỗ cho số hai chữ số, vẽ sẵn đủ mười cột rỗng.
- Hoàn tác hoặc mở lại ván đang chơi thì không ném lại, vật nằm sẵn đó. Màn kín của một người cũng vậy: xem thẻ xong quay ra thì phiếu không rơi lại.
- Vào trò: con công xòe sáu lá bài, 0,64 giây. Chạm một cái là qua. Chơi lại ván mới thì không xòe nữa.
- Số bom trúng thì con số đập xuống, tờ giấy giật một lần. Bom xịt chỉ rơi bẹp.
- Đóng cửa: đèn cúp, tối 0,9 giây, đèn bắt ở lần thứ hai. Không thứ gì nháy tới ba lần trong một giây.
- Lượt cả bàn nghỉ uống nước: cái ly đầy dần. Đây là thứ uống duy nhất được vẽ đang rót.
- Nút, ô chọn đứng riêng lún còn 97% khi bấm. Các ô dính liền một hàng thì đứng yên.
- Bảng menu và bộ lọc trên điện thoại kéo lên từ mép dưới, 0,26 giây. Trên máy tính thì đóng xuống giữa màn như tờ giấy.
- Bảng neon trang chủ bật sáng khi khách từ ngoài vào, đi lại trong trang thì nó sáng sẵn. Bấm một áp phích thì chính tờ đó được mang sang trang luật, và về chỗ cũ khi quay lại.
- Không thêm: hiện dần khi cuộn trang, số đếm nhảy, vật lơ lửng, chuyển động chỉ để cho vui mắt.
- Máy bật chế độ giảm chuyển động thì bỏ hết, kết quả hiện ngay, không phải đợi.

## 7. Âm thanh

- Tắt sẵn, và tắt thì không mất gì: tiếng nào cũng đi kèm thứ đã hiện trên màn hình. Nút loa luôn nằm ở hàng trên cùng của màn chơi, bấm một cái là có cả tiếng động lẫn nhạc, bấm nữa là im hết. Ai đã chọn riêng một thứ ở bảng Luật & bàn thì nút loa chỉ bật lại đúng thứ đó.
- Dùng tiếng của đồ thật trên bàn: giấy, bài, xí ngầu, ly, chai, chuông. Không dùng tiếng máy điện tử, tiếng thắng cược hay tiếng reo.
- "Uống rồi" và "Bỏ qua" kêu giống hệt nhau. Có test giữ luật này.
- Màn chỉ một người xem không được kêu khác đi theo bài hay vai họ cầm, và không rung. Ban đêm ở Ma Sói, quản trò chỉ ai cũng không có tiếng.
- Trò nào kêu gì nằm ở `src/play/sound/cues.ts`. Độ to từng tiếng nằm ở `scripts/sound/make.mjs`, cân theo dải mà loa điện thoại phát được.
- Nhạc nền là bản thu có sẵn, giấy phép CC0, kiểu nhạc quán nhỏ: jazz, bossa, funk. Không lời, không tự sáng tác, không nhạc điện tử dồn dập.
- Nhạc nhỏ hơn tiếng động, lùi xuống khi trên bàn có chuyện và im bặt lúc đóng cửa. Danh sách và nguồn ở `src/assets/music/CREDITS.md`, cách cân độ to ở `scripts/sound/music.mjs`.

## 8. Vẽ một áp phích mới

1. Khổ 900 x 1200. 90 đơn vị dưới cùng dành cho dòng số người và đồ cần có.
2. Tìm hình nào nói được luật mà không cần chữ. Chưa tìm ra thì chưa vẽ.
3. Một giấy, hai mực. Thêm mực thứ ba khi luật cần, như sáu ô bầu cua.
4. Vẽ trong `ART` ở `art.tsx`, chọn giấy ở `ink.ts`. Chữ trên hình đi qua `l('English', 'Tiếng Việt')` để có cả hai bản.
5. Chạy `npm run build` rồi `node scripts/art/share.cjs` để có ảnh chia sẻ.

Cảnh đêm ở trang chủ dựng bằng Blender, cách làm lại ghi ở đầu `scripts/art/wall/wall.py`. Ảnh cho điện thoại cắt ghép từ ảnh rộng bằng `scripts/art/wall/tall.py`.

## Lời hướng dẫn tiếng Việt

- Viết như đang chỉ bạn mình chơi. Chỉ nói phải làm gì, không thêm vế khéo miệng ở cuối câu.
- Việc máy tự lo thì không dặn. Một ý chỉ nói một lần trên mỗi trang.
- Nói "uống một ngụm", "mời một người uống". Không nói "trả một ngụm", "giao một ngụm".
- Câu dưới tên trò không nhắc lại ba bước chơi. Đừng để câu nào cũng kết bằng "thì uống".
- Quyền bỏ qua, người lái xe, giới hạn sáu ngụm và phần cấp cứu luôn phải còn trên trang.
