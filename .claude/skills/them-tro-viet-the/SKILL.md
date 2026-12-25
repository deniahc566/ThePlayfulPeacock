---
name: them-tro-viet-the
description: Thêm trò chơi mới, hoặc viết và làm hay hơn thẻ câu hỏi, thử thách (nhất là Phòng trong, mức 4-5) cho The Playful Peacock. Dùng khi chủ dự án muốn thêm trò, tìm trò, đổi luật, viết thêm thẻ, chê câu nhạt, lặp, sượng, giống AI, hoặc muốn chấm điểm chữ trên trang.
---

# Thêm trò, viết thẻ

Ba nhánh. Chỉ chấm và sửa chữ thì làm bước 4, 7, 8. Viết thẻ thì làm bước 3, 4, 7, 8. Thêm trò thì làm đủ.

`CLAUDE.md` có quy tắc nội dung và quy tắc giao diện. Các bước dưới đây dựa trên đó và không nhắc lại. Tăng mức bạo vượt quy tắc thì hỏi chủ dự án trước.

## 1. Tìm trò

Tìm bằng tiếng của nơi trò ra đời (Hàn, Nhật, Trung, Việt), vì bài tiếng Anh hay chép sai luật. Mỗi trò cần: luật từ hai nguồn không chép nhau, số người, người chơi thích gì ở nó, nó làm ai khó chịu.

Ghi chú nghiên cứu, tên đối thủ và lời chê của người chơi để ngoài repo (repo công khai). Trong repo chỉ có đường dẫn luật ở `sources`.

Xong khi: mỗi trò định làm có hai nguồn mở được, hoặc được ghi rõ là trò nguyên bản dựa trên trò nào.

## 2. Chọn

Giữ trò qua đủ năm câu:

1. Cách chơi khác hẳn các trò đang có. Chỉ khác luật phụ thì thêm vào `variants` của trò cũ.
2. Một máy chuyền tay là đủ, và máy làm được việc mà tay không làm được: giấu, rút ngẫu nhiên, đếm, giữ bí mật.
3. Người đang không tới lượt vẫn có việc: đoán, chấm, cãi, canh.
4. Máy hoặc luật quyết ai uống. Trò cho người này chỉ định người kia uống thì một người dễ bị cả bàn dồn.
5. Bỏ qua được ở mọi màn mà ván vẫn chạy.

Xong khi: nói được mỗi trò bằng một câu "ai làm gì, ai thua", và câu đó không trùng trò nào trong `src/data/games`.

## 3. Viết thẻ

Đọc [viet-the.md](viet-the.md) trước khi viết thẻ đầu tiên. Viết hai thứ tiếng cùng lúc, mỗi bản tự nhiên theo tiếng của nó.

Bộ thẻ Phòng trong cần ít nhất 40 thẻ. Bàn bốn người bật hết giới hạn riêng vẫn phải còn hơn mười thẻ.

## 4. Đo bộ thẻ, chấm câu

```bash
npm run decks
npm run decks -- paranoia
```

Lệnh đầu đếm thẻ theo độ nóng, đếm thẻ còn lại khi bật hết giới hạn, và chỉ ra cặp thẻ giống nhau giữa mọi bộ. Lệnh sau in một bộ từ nhẹ tới bạo để đọc thành tiếng.

Xong khi: đọc hết danh sách cặp giống nhau và mỗi cặp hoặc đã thay một thẻ, hoặc chỉ giống chữ mà khác ý. Một bàn chơi ba trò bạo trong một đêm không nên gặp lại cùng một ý.

Rồi chấm từng câu theo [cham-cau.md](cham-cau.md), cả luật chơi lẫn chữ mới trên màn hình.

## 5. Dữ liệu, máy chơi, màn chơi

Trò chỉ có luật: một file trong `src/data/games`, rồi qua bước 6.

Trò chơi trên máy: đọc [noi-day.md](noi-day.md), trong đó có đủ các chỗ phải nối theo thứ tự.

## 6. Áp phích

Mục 8 của `docs/design-system.md`. Hình phải nói được luật khi che hết chữ. Chọn giấy khác các tờ đứng cạnh nó trong `EASY` (`src/data/mood.ts`).

Vẽ xong thì chụp cả hai bản tiếng, nhìn dấu của Ặ, Ậ, Ệ, Ộ ở dòng trên cùng.

## 7. Kiểm tra

Chạy đủ phần "Kiểm tra trước khi báo xong" trong `CLAUDE.md`. Đang sửa một trò thì chạy riêng nhóm của nó cho nhanh:

```bash
node scripts/check-behaviour.cjs 1/1 "read me"
```

Trò mới cần: bài thử máy chơi trong `tests/engine.test.ts` (ai uống, người xin không ghép, người rời bàn giữa ván), các nước đi trong `tests/night.ts`, và một nhóm trong `scripts/check-behaviour.cjs`.

Sau đó tự chơi hết một vòng ở 360px với năm tên dài kiểu "Nguyễn Hoàng Bảo Quyên", chụp từng màn rồi nhìn từng tấm.

Cuối cùng cho một agent chưa đọc code chơi thử trên trang đã build, đóng vai cả bàn, chỉ được dựa vào chữ trên màn. Ở mỗi màn nó trả lời: ai làm gì, bấm gì, ai uống, vì sao. Tự kiểm từng chỗ nó báo rồi mới sửa. Lần thử 46 trò ngày 24/12/2026 vấp nhiều nhất ở mấy chỗ này:

- Tên to nhất trên màn phải là người làm tiếp, kể cả ngay sau khi người trước vừa xong lượt.
- Kết quả đứng cạnh thứ nó được so với. "2, sai" không ai hiểu, "2, sai, hai lá đầu là 8 và A" thì hiểu.
- Chưa ai phải uống thì đừng hiện "Ai uống?".
- Phải chọn rồi mới đi tiếp được thì khóa nút chính tới khi chọn xong.
- Máy tự làm gì giúp cả bàn thì nói ra.
- Chữ rút gọn từ trang luật ("trong hay ngoài") phải giải thích lại ngay trên màn.
- Số trên nút phải đếm được trên hình. "Còn 1 ô tới đích" mà bàn cờ còn năm ô là cả bàn cãi nhau.
- Trò mà mỗi màu là một người thì đừng dùng màu đó cho việc khác.
- Một người chỉ có một kiểu tên rút gọn, giống nhau ở mọi màn (`src/play/names.ts`).

Xong khi: mọi lệnh qua, từng màn đã được nhìn ở 360px và 1280px, và người chơi thử không bị kẹt ở màn nào.

## 8. Đưa chủ dự án xem

Gửi áp phích, màn chơi, vài thẻ mỗi độ nóng, và nói thẳng phần nào là phỏng đoán chưa chơi thử với bàn thật. Chờ chủ dự án đồng ý rồi mới mở PR hoặc gộp.
