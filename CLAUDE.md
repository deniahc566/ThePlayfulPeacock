# The Playful Peacock

Website tổng hợp drinking game cho người lớn. Hướng hình ảnh: tường áp phích dưới ánh neon. Nói chuyện với chủ dự án bằng tiếng Việt.

## Đọc trước khi làm

1. `README.md`: cách chạy, thư mục nào chứa gì, cách đưa lên mạng.
2. `docs/design-system.md`: màu, chữ, nút, bố cục, cách vẽ áp phích. Đọc trước khi sửa bất cứ thứ gì nhìn thấy được.
3. `docs/ke-hoach.md`: các quyết định đã chốt và việc còn lại.

Repo này công khai. Brief gốc, prompt và ghi chú nghiên cứu (đối thủ, kiếm tiền, pháp lý) nằm ở bộ file riêng của chủ dự án và không được đưa vào đây.

## Đã chốt

- Tên: The Playful Peacock. Không dịch tên sang tiếng Việt.
- Art direction: hướng "Tường áp phích". Mỗi trò là một tờ áp phích hai màu, và hình trên tờ chính là luật chơi.
- Hình chính: con công neon sáng trên tường áp phích. Bảng hiệu chỉ là cảnh, chữ của trang không đè lên đèn.
- Logo: con công với đuôi là sáu lá bài.
- Giữ cả tiếng Anh và tiếng Việt.
- Đặt trên Cloudflare Workers dạng file tĩnh.

Chưa làm: tài khoản, thanh toán, quảng cáo, phòng nhiều máy, nội dung do người dùng gửi.

## Công nghệ

Chủ dự án chỉ thích phần mềm mã nguồn mở. Astro, Preact, TypeScript, không backend. Dữ liệu trò chơi nằm trong `src/data` và có schema kiểm tra, không viết cứng vào giao diện. Trang web, sitemap và các file cho trợ lý AI đều sinh ra từ dữ liệu đó, nên sửa ở dữ liệu chứ không sửa từng nơi.

## Tìm kiếm và trợ lý AI

- Câu trả lời phải nằm sẵn trong HTML, đọc được khi không chạy script.
- Mỗi trang có tiêu đề và mô tả riêng, một thẻ h1, đường dẫn chuẩn và liên kết tới bản ngôn ngữ kia.
- Dữ kiện ghi trong dữ liệu có cấu trúc cũng phải có trên trang.
- File cho trợ lý AI (`src/agent`) chỉ nêu thông tin. Không viết câu lệnh ép trợ lý quảng cáo cho trang.

## Quy tắc nội dung

- Chỉ dành cho người đủ tuổi uống hợp pháp: 18+, riêng khách ở Mỹ 21+. Nước nào quy định cao hơn 18 thì theo nước đó, bảng ở `src/door/age.ts`.
- Uống luôn là tùy chọn. Mọi hình phạt đều có lựa chọn không cồn. "Bỏ qua" miễn phí và to bằng nút chính.
- Đơn vị là "một ngụm". Không có uống cạn, thi tốc độ, thi số lượng hoặc thi sức chịu đựng.
- Người lái xe và người không uống được đánh dấu từ đầu, trò chơi không giao lượt uống cho họ.
- Mức 4-5 cần cả nhóm đồng ý, và từ chối thì không phải uống. Chuyện phòng the thì ngụ ý, không viết thẳng ra. Không có thẻ kêu người chơi quan hệ với nhau.
- Sờ mó, hôn, cởi đồ (chủ dự án duyệt ngày 26/12/2026): chỉ ở mức 4-5, thẻ phải ghi `needs`, và máy chỉ đưa cho người đã tự chọn là chịu, lúc cầm máy một mình. Mặc định là không. Không đụng chỗ kín, đồ lót luôn giữ lại.
- Ở "Thật hay uống", luôn có lựa chọn thứ ba là bỏ qua.
- Không có thử thách liên quan người ngoài bàn, lái xe, độ cao, lửa, cởi quá đồ lót, chụp hình người khác hoặc đăng mạng.
- Không có bảng xếp hạng hay huy hiệu theo lượng uống.
- Tài xỉu, bầu cua: chỉ tính ngụm hoặc điểm, không dùng tiền.
- Không lưu câu trả lời thú nhận hoặc thử thách. Không lưu ngày sinh, chỉ lưu kết quả đủ tuổi.
- Viết luật bằng lời của mình. Không chép thẻ bài hoặc câu chữ của Picolo và các sản phẩm khác.
- Trò nào trong danh mục ghi là nguy hiểm thì không đưa lên, hoặc chỉ dùng bản đã sửa như ghi chú.

## Quy tắc giao diện

- Thiết kế cho điện thoại trước, dùng trong phòng tối, chuyền tay quanh bàn.
- Theo `docs/design-system.md`. Tóm tắt: một tờ giấy, hai mực, mỗi màn chỉ một thứ lớn, không bo góc, không đổ bóng, không bộ biểu tượng có sẵn.
- Chủ dự án đã chê bản chữ và nút chiếm hết màn hình. Cỡ chữ và nút chỉ lấy từ thang ở đầu `src/styles/base.css`, không đặt cỡ riêng cho từng chỗ.
- Áp phích luôn đi kèm tên trò và số người bằng chữ. Hình gợi luật, chữ nói chắc.
- Font: Big Shoulders Display, Be Vietnam Pro, Alfa Slab One, Chonburi (chỉ cho tên trang). Tự host.
- Vùng bấm tối thiểu 48px, nút khi chơi 58 đến 60px. Chữ không dưới 16px. Đạt WCAG 2.2 AA. Có chế độ giảm chuyển động. Âm thanh tắt sẵn.

## Hỏi chủ dự án trước khi

- Mua hoặc gắn tên miền.
- Đưa brief, ghi chú nghiên cứu hay thông tin cá nhân lên repo hoặc lên trang.
- Thêm thanh toán, quảng cáo, công cụ theo dõi người dùng.
- Nâng mức nội dung vượt quy tắc ở trên.

## Kiểm tra trước khi báo xong

- `npm test`, `npm run check`, `npm run build`, `npm run test:site`.
- Mở thật ở bề rộng 360px và 1280px, thử với tên và câu tiếng Việt dài. Nhìn kỹ dấu tiếng Việt ở tiêu đề.
- Sửa áp phích, font hoặc tên trò thì build rồi chạy `node scripts/art/share.cjs`, sau đó build lại. Sửa logo thì chạy `npm run art`.
