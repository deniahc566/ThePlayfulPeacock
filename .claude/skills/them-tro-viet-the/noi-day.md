# Nối một trò mới vào máy

Theo thứ tự này thì TypeScript tự chỉ ra chỗ còn thiếu. Trò gần giống nhất đang có là bản mẫu tốt nhất: đọc máy chơi và màn chơi của nó trước.

| Trò có | Xem mẫu |
|---|---|
| Rút thẻ, chạm người thua | `tap.ts`, `call.ts` |
| Chọn kín rồi cả bàn đoán | `readme.ts`, `split.ts` |
| Máy ghép hai người | `face.ts`, `scale.ts` |
| Mỗi người giữ một bí mật | `mission.ts`, `informant.ts` |

1. **Thẻ**: `src/data/decks/<bộ>.json`, rồi `src/data/decks.ts`.
2. **Máy chơi**: `src/engine/<trò>.ts`. Hàm thuần: `init`, `move`, `reseat`. Ngẫu nhiên chỉ lấy từ `Rng`. Rồi `types.ts` (`GameId`) và `session.ts` (`GameState`, `start`, `Move`, `step`, `hidden`, `sealed`, `reseat`).
3. **Màn chơi**: `src/play/games/<Trò>.tsx`, rồi `src/play/Table.tsx`: `switch`, màn kín vào chuỗi `secret`, và danh sách `hold` nếu số người uống hiện ra từ từ.
4. **Chữ**: `src/i18n/ui.ts`, hai khối `en` và `vi`.
5. **Tiếng**: `src/play/sound/cues.ts`.
6. **Trò**: `src/data/games/<slug>.json`, `PLAYABLE` và `CHECKED` trong `src/data/index.ts`, thứ tự gợi ý trong `src/data/mood.ts`.
7. **Áp phích**: `ART`, `PAPER`, và mảnh cho màn điện thoại trong `Scene.tsx`.
8. **Số đếm viết bằng chữ**: tìm số trò cũ trong `README.md`, `docs`, `src/i18n`, `scripts/check-behaviour.cjs`.

## Dễ quên

- **Bỏ qua và uống phải giống hệt nhau** với người ngoài: cùng tiếng, cùng màn kế tiếp. `tests/sound.test.ts` canh chỗ này.
- **Màn kín không để lộ gì**: mọi thẻ kín phát cùng một tiếng, không rung, và hoàn tác không quay lại được bí mật người khác đã xem (`sealed`).
- **Đổi ý riêng giữa ván**: máy chơi nhận một nước `skip` rồi `reseat`. Kết quả không được để lộ ai vừa đổi. Nhiệm vụ mật chia lại cho cả bàn vì lý do này.
- **Xin không ghép với ai**: dùng `matched`, `mayPair`, `anyPair` trong `house.ts`, và thêm trò vào `works` trong `Table.tsx` nếu nó bắt buộc phải có một cặp.
- **Trò Phòng trong không lưu xuống máy.** Đừng thêm chỗ lưu nào khác.
- **Thẻ bị bỏ qua không làm máy nóng lên**: `played` chỉ tăng khi thẻ được chơi.
