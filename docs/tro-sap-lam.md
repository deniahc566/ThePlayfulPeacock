# Ba trò sắp làm cho Phòng trong

Cập nhật: 26/12/2026. Chủ dự án giao ba trò này cho một phiên riêng làm. Ý chính của từng trò là ý chủ dự án đã xem. Luật chi tiết, tên tiếng Anh, slug và câu mẫu bên dưới là đề xuất, chưa chơi thử, thấy chỗ nào dở thì đổi.

## Đọc trước khi làm

1. `CLAUDE.md`, nhất là Quy tắc nội dung. Ba trò đều nằm trong mức đã duyệt: sờ mó, hôn, cởi đồ, dừng ở đồ lót, không đụng chỗ kín. Muốn hơn thì hỏi chủ dự án.
2. Skill `.claude/skills/them-tro-viet-the`: cách viết thẻ, chấm câu, nối trò vào máy, kiểm tra.
3. `docs/design-system.md`, mục 6 (chuyển động) và mục 8 (áp phích).
4. PR 40 là mẫu gần nhất: ba trò, đủ máy chơi, thẻ, áp phích, chuyển động, bài thử.

Chủ dự án muốn ở mọi trò mới:

- Có chuyển động riêng, đúng với việc đang xảy ra trên bàn.
- Câu chữ qua ít nhất hai vòng chấm và sửa, không nghe như AI viết.
- Ngụ ý thì được, nhưng đọc một lần phải hiểu ngay.
- Xem trước rồi mới gộp vào main, vì gộp là lên trang thật.

## 1. Bịt mắt đoán người

Slug đề xuất `blindfold`, tiếng Anh "Guess Who". Từ 4 người, mức 5, kiểu Hên xui hoặc Nói xạo.

**Một câu:** một người bịt mắt, máy lẳng lặng chỉ một người tới chạm hoặc hôn, rồi người bịt mắt đoán đó là ai.

**Một lượt**

1. Đưa máy riêng cho người sắp bịt mắt. Họ chọn những ai được tới gần mình, ít nhất hai người, vì một người thì khỏi đoán. Không chọn đủ thì lượt qua người khác.
2. Họ bịt mắt hoặc nhắm mắt. Một người khác cầm máy.
3. Màn hình hiện tên người được chỉ và việc phải làm. Cả bàn đọc thầm, không ai nói.
4. Người được chỉ làm, hoặc bấm "Đổi người" mà không phải giải thích.
5. Người bịt mắt nói tên. Người cầm máy bấm tên đó, máy lật đáp án.
6. Đoán trúng thì người vừa chạm uống một ngụm. Đoán sai thì người bịt mắt uống một ngụm. Uống nước lọc cũng được.

**Phải giữ**

- Máy chỉ chỉ người được chọn ở bước 1, `mayPair` cho phép, và cả hai đã đánh dấu chịu điều ghi ở `needs` của thẻ (`agreed` trong `src/engine/decks.ts`).
- Lượt bị bỏ vì chọn không đủ người phải trông giống hệt lượt bấm bỏ qua. Không hiện danh sách đã chọn, và xóa nó khi hết lượt. Hoàn tác không quay lại được màn này (`sealed`).
- Người bịt mắt giơ tay là dừng ngay. Câu này nằm trên màn, không chỉ trong trang luật.
- Người bịt mắt không thấy trước việc sắp làm, nên màn chọn ở bước 1 phải nói rõ có thể là chạm, hôn, hay chỉ thổi nhẹ, theo đúng những gì họ đã đánh dấu.
- Máy không kêu lúc hiện tên, vì tiếng khác nhau là lộ.
- Không có thẻ cởi đồ người đang bịt mắt.

**Thẻ mẫu:** "Thổi nhẹ sau gáy." "Rê một ngón từ vai xuống cổ tay." "Hôn lên cổ, đếm tới ba." "Ghé sát tai, thở thôi, đừng nói."

**Chuyển động:** dải khăn che ngang tên, tới lúc lật đáp án mới tuột xuống. Trước đó trúng hay sai đều chạy y như nhau.

**Áp phích:** một gương mặt bịt khăn, nhiều bàn tay từ các phía đưa tới, chỉ một bàn tay khác màu.

## 2. Xí ngầu đụng chạm

**Đọc kỹ chỗ này trước.** Trang đã có Xí ngầu bạo (`loaded-dice`, máy chơi ở `src/engine/loaded.ts`), cũng đổ ra việc phải làm, chỗ nào và với ai. Làm một trò thứ hai như vậy là trùng, và skill dặn trò chỉ khác luật phụ thì đưa vào trò cũ.

**Đề xuất:** nâng cấp Xí ngầu bạo, giữ slug `loaded-dice`, không tăng số trò. Nếu chủ dự án vẫn muốn một trò riêng thì hỏi tên và chỗ khác trước khi làm.

Hai thứ nên thêm:

- **Giữ viên, đổ lại viên.** Sau lần đổ đầu, người đổ được giữ một hoặc hai viên và đổ lại phần còn lại đúng một lần. Vậy là có chuyện để tính: chỗ này ngon rồi, có liều đổi người không?
- **Cả bàn có việc.** Trước lần đổ lại, mấy người còn lại đoán hai người đó sẽ làm hay bỏ qua. Đoán sai thì uống một ngụm. Hai người trong câu không phải uống, làm hay không cũng vậy.

**Phải giữ**

- Viên "với ai" chỉ ra người mà `mayPair` cho phép. Đổi viên nào thì kiểm lại `needs` của cả câu mới, không chỉ của viên vừa đổi.
- Hai bộ mặt xí ngầu ở `src/data/decks/dice-deeds.json` và `dice-spots.json`. Thêm mặt mới thì đọc thử mọi cặp việc và chỗ, vì có cặp ghép lại thành câu vô nghĩa hoặc vượt mức.

**Mặt đang có:** hôn, thổi, cắn, rê môi, cào, vuốt và mười mấy việc khác, đi với mười ba chỗ trên người. Mặt mẫu để thêm: "sau tai", "bên trong cổ tay", "dọc xương sống".

**Chuyển động:** viên được giữ đứng yên, chỉ viên đổ lại lăn.

**Áp phích:** đang có sẵn. Chỉ sửa nếu luật mới làm hình cũ nói sai.

## 3. Cởi hay khai

Slug đề xuất `strip-or-spill`, tiếng Anh "Strip or Spill". Từ 3 người, mức 5, kiểu Hên xui hoặc Khui chuyện.

**Một câu:** đoán lá bài kế tiếp cao hay thấp, sai thì cởi một món hoặc khai một chuyện thầm kín.

**Một lượt**

1. Máy lật một lá. Người tới lượt đoán lá sau cao hơn hay thấp hơn.
2. Trúng thì được đoán tiếp hoặc chuyền máy. Trùng số thì coi như trúng.
3. Trúng ba lần liền thì mấy người còn lại uống mừng một ngụm.
4. Sai thì cầm máy một mình, chọn cởi, khai hoặc bỏ qua.
5. Máy đọc cho cả bàn: "Gia Huy cởi một món", hoặc câu hỏi mà Gia Huy phải trả lời. Bỏ qua thì qua người sau, không phải uống.

**Phải giữ**

- Nút "Cởi" chỉ hiện với người đã đánh dấu chịu cởi đồ. Vì vậy bước 4 phải là màn kín: cả bàn không được biết ai không có nút đó. Người chọn khai và người chỉ được khai phải trông giống hệt nhau, cùng tiếng, cùng màn kế tiếp.
- Đồ lót luôn giữ lại. Màn kín có nút "Tôi chỉ còn đồ lót", bấm rồi thì từ đó người này chỉ còn khai, và máy không nói ra.
- Tự cởi đồ của mình. Không ai cởi giùm, không ai chỉ định cởi món nào.
- Không đếm món đã cởi trên màn, không có bảng xếp hạng.
- Câu đã khai và số món đã cởi không lưu xuống máy.
- Ai muốn mặc lại lúc nào cũng được. Ghi trong luật.

**Câu hỏi mẫu:** "Lần gần nhất bạn thèm một người trong bàn này là lúc nào?" "Bạn thích được chạm vô chỗ nào nhất mà ít ai biết?" "Bạn từng nói dối ai để được ngủ lại?" Bộ thẻ cần ít nhất 40 câu, không trùng ý với Thật hay uống, Phiếu kín và Hoang tưởng (chạy `npm run decks`).

**Chuyển động:** lá bài lật như Đỏ hay đen. Khi có người cởi, một món rơi từ mép trên tờ áp phích xuống và nằm lại ở mép dưới tới hết lượt.

**Áp phích:** dây phơi có áo, vớ, thắt lưng, và một lá bài kẹp ở cuối dây.

## Thứ tự nên làm

1. Bịt mắt đoán người: khác hẳn các trò đang có, và máy làm được việc tay không làm được.
2. Cởi hay khai.
3. Nâng cấp Xí ngầu bạo.

Làm xong trò nào thì xóa mục đó ở đây và ghi vào `docs/ke-hoach.md`. Hết ba mục thì xóa luôn file này.
