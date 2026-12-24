# Design system: Tường áp phích

Hướng đã chốt ngày 24/12/2026. Mỗi trò là một tờ áp phích, và hình trên tờ đó chính là luật chơi: khoảng số khép dần quanh quả bom, câu nói dối bị in ngược, ba lối ra to bằng nhau. Đèn neon của con công chiếu xuống bức tường đó.

Hệ này nằm trong code, không có file thiết kế riêng. Sửa ở đúng một chỗ:

| Phần | File |
|---|---|
| Màu, chữ, nút, bảng trượt | `src/styles/base.css` |
| Mỗi trò in trên giấy nào | `src/posters/ink.ts` |
| 39 áp phích | `src/posters/art.tsx` |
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

- Chữ để đọc luôn dùng mực `--ink` của tờ giấy, đạt tương phản 4,5:1 trở lên. Mực nhấn `--key` chỉ dành cho chữ từ 24px.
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

- Tiêu đề dùng `<Shout>`. Nó đo từng chữ cái rồi xếp dòng sao cho chữ to nhất có thể và khít bề ngang. `max` là cỡ tối đa, `box` là tỉ lệ cao trên rộng, số nhỏ thì ít dòng.
- Dùng dấu cách không ngắt khi hai chữ phải đi cùng nhau, ví dụ "bàn nhậu".
- Câu đọc to khi chơi dùng `<Say>`: câu ngắn thì chữ lớn, câu dài thì nhỏ dần, thấp nhất 29px.
- In hoa bằng CSS, dữ liệu vẫn viết thường. Tiêu đề tiếng Việt in hoa cần giãn dòng 1,12 để dấu hai tầng không chạm dòng trên.
- Câu dài để đọc không in hoa. Chữ thường không nhỏ hơn 16px, trừ dòng số người và thời gian dưới áp phích là 15px.

## 3. Hình khối

- Không bo góc, không đổ bóng, không viền mảnh trang trí. Ngăn cách bằng nét dày 3 đến 5px hoặc bằng đổi màu giấy.
- Hình tròn chỉ có khi chính vật đó tròn: mặt chai xoay, bánh xe, quả bom.
- Biểu tượng tự vẽ, một nét dày, nằm ở `src/posters/symbols.ts`. Không dùng bộ biểu tượng có sẵn, không dùng emoji.

## 4. Nút và ô bấm

- Nút là mảng màu đặc, sát mép dưới, tràn hết bề ngang. Khi chơi cao 88px trên điện thoại thường, 72px trên máy thấp.
- "Bỏ qua" luôn to bằng nút chính. Có ba lối ra thì ba nút xếp chồng, cao bằng nhau.
- Ô chọn: viền 3 đến 4px, chọn rồi thì đổ đầy mực. Không chỉ dựa vào màu, luôn có `aria-pressed` hoặc nút radio thật.
- Khi bấm, nút lún xuống 2px. Khi rê chuột, chữ có gạch chân dày.
- Vùng bấm nhỏ nhất 48px.

## 5. Bố cục

- Điện thoại: một tờ giấy một việc. Tên người tới lượt ở trên, câu lệnh to ở giữa, tên để chạm và nút ở dưới, trong tầm ngón cái.
- Máy tính, màn chơi và trang luật: áp phích treo bên trái, việc cần làm bên phải, cùng một loại giấy.
- Danh mục: áp phích xếp lưới, vài tờ dán to gấp đôi. Dưới mỗi tờ luôn có tên, câu tóm tắt, số người, thời gian. Hình gợi luật, chữ nói chắc.
- Bảng hiệu neon chỉ là cảnh. Trên máy tính, chữ của trang nằm ở phần tường tối bên trái, không đè lên đèn.

## 6. Chuyển động

- Tờ mới đóng xuống như con dấu: 0,18 giây, từ 103,5% về 100%. Không trượt, không mờ dần từ dưới lên.
- Cửa xác nhận tuổi: tờ áp phích bị giật khỏi tường.
- Xí ngầu, bánh xe, chai xoay có chuyển động riêng vì đó là trò chơi.
- Máy bật chế độ giảm chuyển động thì bỏ hết, kết quả hiện ngay.

## 7. Vẽ một áp phích mới

1. Khổ 900 x 1200. 90 đơn vị dưới cùng dành cho dòng số người và đồ cần có.
2. Tìm hình nào nói được luật mà không cần chữ. Chưa tìm ra thì chưa vẽ.
3. Một giấy, hai mực. Thêm mực thứ ba khi luật cần, như sáu ô bầu cua.
4. Vẽ trong `ART` ở `art.tsx`, chọn giấy ở `ink.ts`. Chữ trên hình đi qua `l('English', 'Tiếng Việt')` để có cả hai bản.
5. Chạy `npm run build` rồi `node scripts/art/share.cjs` để có ảnh chia sẻ.

Cảnh đêm ở trang chủ dựng bằng Blender, cách làm lại ghi ở đầu `scripts/art/wall/wall.py`.
