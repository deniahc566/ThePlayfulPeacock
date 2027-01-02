# Cách viết thẻ

## Một thẻ hay

- **Có thật và cụ thể.** Một cảnh, một món đồ, một giờ trong đêm. "Bạn từng tốn nhiều tiền nhất bao nhiêu để lấy le với một người?" kể ra được chuyện. "Bạn có lãng mạn không?" thì chỉ có "có" hoặc "không".
- **Về người đang ngồi đây.** Khoảng một nửa số thẻ hỏi về bàn này, tối nay, hoặc người bên cạnh.
- **Cả bàn có phần.** Đoán, chấm điểm, bỏ phiếu, làm chứng. Một người trả lời mà năm người ngồi chờ là thẻ yếu.
- **Một khúc quanh.** Đang nghe bình thường thì rẽ một cái. Hai khúc quanh là rối.
- **Dễ bắt đầu.** Người ngại vẫn có một nấc thấp để đáp: nói chữ cái đầu, gật hoặc lắc, kể tới đâu thì tới.
- **Ngắn.** Người đọc to một hơi là hết. Trần là 140 ký tự.

Câu trả lời của thẻ phải là chuyện của chính người trả lời. Câu ép khai bí mật của người khác, đoán xu hướng tính dục, chê ngoại hình, nhắc bệnh, tiền lương, mất mát thì bỏ.

## Thử nhanh từng thẻ

1. Tưởng tượng người ít nói nhất bàn rút trúng thẻ này. Họ đáp được gì?
2. Cả bàn cười vì chuyện, hay cười vì người đó khó xử?
3. Bản tiếng Việt có phải câu một người bạn thật sự nói lúc mười một giờ đêm không? Nghe như dịch thì viết lại từ đầu, đừng sửa chữ.

## Độ nóng `heat`

| `heat` | Là gì | Ví dụ |
|---|---|---|
| 1 | Vui, ai cũng đáp được, chưa ai đỏ mặt | Bị mẹ hỏi cung, ai khai trước? |
| 2 | Chạm tới tình cảm, hoặc tới một người trong bàn | Đi xe giường nằm đường dài, bạn muốn nằm cạnh ai? |
| 3 | Táo bạo nhất trang cho phép: gợi, không tả | Kể một buổi tối đi với bạn sẽ ra sao. Tới khúc hay nhất thì dừng. |

Chia khoảng 45 / 35 / 20 phần trăm. Máy mở đầu ở độ 2, hết một vòng bàn thì lên 3, và giữ nguyên mức khi có người bỏ qua (`src/engine/decks.ts`). Nóng dần là lựa chọn để bàn kịp quen, nghiên cứu chưa chứng minh nó vui hơn thứ tự khác.

## Nhãn `tags`

Nhãn cho phép từng người tắt riêng một loại chuyện trên máy, nên thiếu nhãn là hỏng lời hứa đó.

| Nhãn | Khi |
|---|---|
| `sex` | Chuyện phòng the, dù chỉ ngụ ý |
| `touch` | Có chạm vào nhau, kể cả nắm tay |
| `flirt` | Có thả thính, thích, hôn mà chưa phải chuyện cũ |
| `ex` | Người yêu, hẹn hò, người yêu cũ |
| `perform` | Phải diễn, hát, đứng lên trước cả bàn |
| `phone` | Đụng tới điện thoại của người chơi |

Thẻ tiếng Anh có chữ như kiss, date, ex, crush mà thiếu `ex` hoặc `flirt` thì `npm test` báo lỗi.

## Thẻ phải xin trước `needs`

`grope` (sờ mó, ngồi đùi), `kiss` (hôn, cắn, liếm, môi sát môi), `strip` (cởi đồ). Thẻ nào kêu làm mấy chuyện này thì phải ghi, và chỉ được nằm trong Vòng quay, Xoay chai, Ông trùm, Xí ngầu bạo, Trúng ý, Tới đâu thì dừng, Hai đứa mình, Bịt mắt đoán người, Bật đèn xanh, vì chỉ chín trò đó có kiểm người trong thẻ đã tự chọn là chịu chưa. Không đụng chỗ kín, đồ lót luôn giữ lại, và nói rõ điều đó trên thẻ cởi đồ. Chuyện phòng the thì ngụ ý, không viết thẳng ra. Đừng viết thẻ gắn chuyện phòng the với lúc say.

`spare: true` là thẻ hiền để dành, chỉ ra khi bàn né nhiều chuyện quá.

## Tiếng Việt

- "Người yêu cũ", "thả thính", "để ý", "lấy le", "hóng chuyện", "xạo": dùng khi hợp, một thẻ một từ là đủ.
- "Bạn", "họ", "người ta". Không đoán giới tính của ai.
- Thả thính cần dí dỏm trước, ngọt sau. Câu sến thì phải cố tình sến, như trong Mặt lạnh.
- Trò bắt phải uống mới được im và trò đụng chạm bị ép là hai thứ người Việt ghét nhất ở tiệc. Chữ trên thẻ luôn chừa đường từ chối: "người chịu chơi", "xin phép rồi".

## Khung chữ cố định

Vài bộ có khuôn riêng để máy ghép câu. Mở bộ đó ra xem ba thẻ trước khi viết: `never-dark` là phần sau của "Tôi chưa từng", `boss-orders` dùng `{a}` và `{b}`, thẻ nhắm vào một người dùng `{p}`, `read-me` và `scale-topics` có `picks`, `mutual-wishes` có `deed` là việc hai người làm khi chọn trúng nhau, `ladder-rungs` là từng nấc nên phải ngắn (dưới 60 ký tự), `couple-cards` gọi người kia là "người ta" ở bản Việt và `{p}` ở bản Anh, `blind-touches` là việc làm cho người bịt mắt (`{p}`), không có thẻ cởi đồ, `spill-questions` là câu hỏi cho chính người trả lời, `light-asks` có `answers` (ba hoặc bốn câu để chọn kín, `{a}` và `{b}` là tên hai người) và `then` là chuyện kể tiếp, `light-dares` có `levels` là ba mức của cùng một việc từ nhẹ tới bạo, `turns` khi từng người làm, `home` khi chỉ hợp lúc không có ai khác, `light-last` là thẻ cuối hỏi chuyện hẹn lần sau, `none` là câu nói khi có người bỏ qua.
