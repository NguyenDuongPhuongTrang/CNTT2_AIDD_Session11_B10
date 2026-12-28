# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Thực hiện việc sửa bộ test cũ theo Phương án A (đã được chọn) và sửa 1 lỗi nhỏ ở backend do T06 làm lộ ra trong workspace `D:\AI_DRIVEN\SS11\ex10\app`. (Phạm vi: chỉ sửa 2 file `tests/mixed.test.js` và `server/index.js`; thêm `cleanTitle = typeof title === 'string' ? title.trim() : ''` trong `server/index.js`; giữ `T01, T03, T05, T06, T08, T09, T10`, bỏ `T02, T07`, gộp `T04 → T03`, sửa `T05, T06, T08` và siết `T01, T09, T10`; chạy `npm test` và chạy riêng từng test.) | Sửa đúng 2 file `app/server/index.js` và `app/tests/mixed.test.js`; `npm test` đạt `7/7 pass` (`duration_ms 268.5274`); cả 7 test (`T01, T03, T05, T06, T08, T09, T10`) đều pass khi chạy riêng với `node --test --test-name-pattern=<ID>`. | Đọc lại toàn bộ `app/tests/mixed.test.js` và `app/server/index.js#L100-L185`, chạy lại `node --test`, chạy độc lập từng test (lưu ở `evidence/test-isolated-after.txt`), và chạy đột biến 3 quy tắc `R1, R2, R3` (lưu ở `evidence/mutation-after.txt`). Chấp nhận bản sửa. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` (tại `app/`) | `tests 10, pass 10, fail 0` (`351.111ms`) | Không có (xanh giả ở `T05`, `T06`, `T08`) | Trước commit `687771d` |
| Đỏ (chạy riêng `T08` trước khi sửa) | `node --test --test-name-pattern=T08` | `tests 1, pass 0, fail 1` (`284.9053ms`) | `TypeError [Error]: Cannot read properties of undefined (reading 'id')` tại `tests/mixed.test.js:50:58` | Trước commit `687771d` |
| Xanh (sau khi sửa) | `node --test` (tại `app/`) | `tests 7, pass 7, fail 0` (`322.6527ms`) | Không có | `687771d` (`Bai10`) |
| Xanh (chạy riêng từng test mới) | `node --test --test-name-pattern=<T01\|T03\|T05\|T06\|T08\|T09\|T10>` | Mỗi lệnh: `tests 1, pass 1, fail 0` | Không có (`evidence/test-isolated-after.txt`) | `687771d` (`Bai10`) |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| **R1:** Bỏ `endTime <= startTime` trong `POST /api/bookings` (`app/server/index.js`) | Bộ cũ: **XANH** (`10/10`) · Bộ mới: **ĐỎ** (`T05` fail, `6/7`) | Đã sửa `T05` từ `status >= 200` sang kiểm `400` cho cả `11:00–10:00` và `10:00–10:00` + không tạo bản ghi; khôi phục `server/index.js`. |
| **R2:** Bỏ `UPDATE bookings SET status = 'cancelled' WHERE id = ?` ở nhánh `scope === 'single'` | Bộ cũ: **XANH** (`10/10`) · Bộ mới: **ĐỎ** (`T08` fail, `6/7`) | Đã sửa `T08` tự tạo lịch riêng, kiểm bản ghi còn tồn tại với `status === 'cancelled'` và đặt mới lại được (`201`); khôi phục `server/index.js`. |
| **R3:** Bỏ `date >= ?` ở nhánh `scope === 'following'` (hủy cả buổi trước) | Bộ cũ: **ĐỎ** (`T09` fail, `9/10`) · Bộ mới: **ĐỎ** (`T09` fail, `6/7`) | Giữ `T09` và bổ sung assert `201` (tạo) / `200` (hủy); khôi phục `server/index.js`. |
| **Kiểm trùng (`M0`, `M8`, `M7`):** Bỏ `INSERT` vẫn trả `201`; đổi `201→200`; đổi SQL trùng giờ sang khớp chính xác giờ | `M0`: `T01` ĐỎ, `T02` XANH · `M8`: cả `T01`/`T02` ĐỎ · `M7`: `T03` ĐỎ, `T04` XANH | Có đủ bằng chứng để bỏ `T02` và gộp `T04` vào `T03` mà không mất khả năng canh. |
| **Kiểm biên tuần (`M6`):** Đổi `weeks < 2` thành `weeks < 1` | `T10` **ĐỎ** (`9/10`) | Giữ `T10` và bổ sung kiểm không tạo bản ghi ngày `2099-05-04`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:** Trong quá trình chạy đột biến kiểm tra `R3` lần đầu, phép thay thế chuỗi `replaceAll` của script kiểm tra chỉ xóa `date >= ?` khỏi câu SQL mà chưa xóa tham số `existing.date`, khiến số placeholder bị lệch và làm `T10` đỏ ké theo `T09`.
- **Phát hiện bằng cách nào:** Đọc lại đầu ra `M5_following_cancel_all_dates` thấy cả `T09` lẫn `T10` cùng đỏ (bất thường vì `T10` không liên quan nhánh hủy).
- **Đã xử lý và kiểm lại ra sao:** Viết lại đột biến `M5_clean_following_cancel_all_dates` (bỏ cả `date >= ?` và tham số `existing.date` ở `.all()`/`.run()`); chạy lại thấy **chỉ riêng `T09` đỏ** (`pass 9, fail 1` trên bộ cũ; `pass 6, fail 1` trên bộ mới). Ngoài ra, ở lần giao subagent sửa code, không thấy lệch phạm vi (chỉ sửa đúng 2 file `app/tests/mixed.test.js` và `app/server/index.js`).

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `T01`: Gửi đặt lịch hợp lệ (`2099-03-02`, `'Kế hoạch tuần'`), mong trả `201` và bản ghi được lưu trong DB với `status = 'booked'`.
  - `T03`: Tạo 1 lịch `09:00–10:00` rồi gửi thêm lịch chồng giờ (`09:30–10:30`) và lịch trùng đúng giờ (`09:00–10:00`) cùng phòng/ngày; mong cả hai đều trả `409` và ngày đó vẫn chỉ có `1` bản ghi.
  - `T05`: Gửi giờ ngược (`11:00–10:00`) và giờ bằng nhau (`10:00–10:00`); mong cả hai trả `400` và không tạo bản ghi nào.
  - `T06`: Gửi `title: '   '` (chỉ có khoảng trắng); mong trả `400` và không tạo bản ghi nào (đúng đặc tả §4.2).
  - `T08`: Tự tạo 1 lịch riêng, gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`; mong trả `200`, bản ghi vẫn còn trong DB với `status = 'cancelled'`, và đặt lại cùng khung giờ thành công (`201`).
  - `T09`: Tự tạo chuỗi lặp 3 tuần, hủy buổi giữa (`series[1]`) với `{scope: 'following'}`; mong trả `200` và trạng thái 3 buổi là `['booked', 'cancelled', 'cancelled']`.
  - `T10`: Gửi lịch lặp với `weeks: 1`; mong trả `400` và không tạo bản ghi nào.
- **Bộ test còn chưa canh điều gì?**
  - Tạo chuỗi lặp hợp lệ (`createdCount`, khoảng cách đúng 7 ngày, chuyển tháng/năm `2026-12-28 → 2027-01-04`, chung `seriesId`).
  - Trùng một phần chuỗi lặp (`partialConflict`, `conflictDates`, `availableDates`, `skipConflicts: true`) và trùng toàn bộ chuỗi lặp (`409`).
  - Biên trên `weeks > 12`, số thực không nguyên (`2.5`), và ngày sai định dạng.
  - Endpoint `GET /api/rooms?date=...` có loại trừ buổi `cancelled` hay không, cũng như các tiêu chí giao diện (`DD/MM/YYYY`, màu `#b3121b`, card không `<table>`, modal xác nhận, tải lại trang).
