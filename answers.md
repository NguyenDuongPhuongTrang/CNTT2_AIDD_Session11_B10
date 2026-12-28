# Đáp án Bài 10 (`ex10/app`)

Tất cả bằng chứng đầu ra test được lưu trong thư mục `evidence/`.

## 1. Bảng đánh giá 10 test ban đầu (`app/tests/mixed.test.js`)

Baseline ban đầu: `npm test` chạy **10/10 xanh** (`pass 10`, `fail 0`, `duration_ms 351.111`). Nguồn chuẩn: `app/docs/specs/weekly-booking.md`.

| Mã | Canh điều gì | Vấn đề | Kết luận | Bằng chứng thực chạy |
|---|---|---|---|---|
| **T01** | Đặt lịch đơn hợp lệ qua `POST /api/bookings` trả `201` và lưu DB `status = 'booked'` | Không nghiêm trọng (bổ sung `assert.ok(saved)`) | **Giữ** | `M0` (bỏ `INSERT`, vẫn trả `201`): **T01 ĐỎ**. `M8` (đổi status `201 → 200`): **T01 ĐỎ**. (`evidence/mutation-before.txt`) |
| **T02** | Đặt lịch đơn trả `201` | **Trùng & yếu hơn T01** | **Bỏ** | `M0` (bỏ `INSERT`, vẫn trả `201`): **T02 vẫn XANH**. `M8`: cả T01 và T02 cùng đỏ → T01 đã bao trọn T02. |
| **T03** | Chặn đặt chồng một phần giờ (`09:30–10:30` đè `09:00–10:00`) → `409` | Chạy độc lập tốt; nhận gộp case trùng khít từ T04 | **Giữ** *(gộp T04)* | `M2` (bỏ check trùng giờ): **T03 ĐỎ**. `M7` (đổi sang chỉ khớp đúng giờ): **T03 ĐỎ**, T04 vẫn XANH. |
| **T04** | Chặn đặt trùng đúng giờ (`09:00–10:00`) → `409` | **Trùng quy tắc với T03** | **Gộp vào T03** | Cùng đi qua nhánh `clashStmt`; là trường hợp con của T03. Gộp vào T03 vẫn giữ case trùng đúng giờ mà không lặp test. |
| **T05** | Từ chối giờ ngược (`11:00–10:00`) theo đặc tả §4.2 | **So lỏng** (`assert.ok(response.status >= 200)`) | **Sửa** | `R1`/`M1` (bỏ điều kiện `endTime <= startTime`): bộ cũ vẫn **10/10 XANH**. (`evidence/mutation-before.txt`) |
| **T06** | Khẳng định `title: '   '` vẫn nhận và trả `201` | **Sai đặc tả** (§4.2 bắt chặn khi thiếu `Nội dung`) | **Sửa** | `src/BookingForm.jsx` kiểm `!form.title.trim()`, nhưng `server/index.js` ban đầu chỉ kiểm `!title` → khóa cứng lỗi backend. |
| **T07** | Tạo lịch `'Chờ hủy'` chuẩn bị dữ liệu cho T08 | **Phụ thuộc test khác** (không canh hành vi mới) | **Bỏ** *(đưa setup vào T08)* | Chỉ lặp lại thao tác đặt lịch của T01 và là nguyên nhân khiến T08 vỡ khi chạy lẻ. |
| **T08** | Hủy lịch đơn (`scope: 'single'`) | **Phụ thuộc T07 + so lỏng** (chỉ kiểm `status === 200`) | **Sửa** | `node --test --test-name-pattern=T08` lỗi `TypeError: Cannot read properties of undefined (reading 'id')` (`evidence/test-before-and-t08.txt`). `R2`/`M4` (bỏ `UPDATE`, vẫn trả `200`): bộ cũ vẫn **10/10 XANH**. |
| **T09** | Hủy `scope: 'following'` từ buổi 2/3 giữ nguyên buổi 1 `'booked'` | Không nghiêm trọng (bổ sung kiểm `201` và `200`) | **Giữ** | `R3`/`M5` (bỏ `date >= ?`, hủy luôn buổi 1): **T09 ĐỎ** (`pass 9, fail 1`). |
| **T10** | Từ chối `weeks = 1` → `400` theo đặc tả §4.1 | Không nghiêm trọng (bổ sung kiểm không tạo bản ghi) | **Giữ** | `M6` (đổi `weeks < 2` → `weeks < 1`): **T10 ĐỎ** (`pass 9, fail 1`). |

## 2. Phân loại đủ 4 vấn đề

- **Trùng nhau:** `T02` (trùng và yếu hơn `T01`), `T04` (tập con của `T03`).
- **So lỏng:** `T05` (`status >= 200`), `T08` (chỉ kiểm `status === 200`, không kiểm DB chuyển sang `cancelled`).
- **Sai đặc tả:** `T06` (mong đợi `title: '   '` trả `201`, trái đặc tả §4.2).
- **Phụ thuộc test khác:** `T07` → `T08` (`T08` vỡ khi chạy riêng hoặc đổi thứ tự).

## 3. So sánh hai phương án và lựa chọn

| Tiêu chí | Phương án A: Sửa bộ cũ | Phương án B: Viết lại từ đặc tả |
|---|---|---|
| **Công sức** | **Thấp**: giữ `T01, T09, T10`; bỏ `T02, T07`; gộp `T04 → T03`; sửa `T05, T06, T08` trên sẵn `tests/support/app-server.js`. | **Cao**: viết lại toàn bộ API/UI test từ đầu theo `docs/specs/weekly-booking.md`. |
| **Rủi ro mất chỗ đang canh** | **Rất thấp**: kiểm từng test cũ, giữ nguyên 4 test đang canh thật (`T01, T03, T09, T10`). | **Trung bình–Cao**: dễ bỏ sót biên hoặc quy ước API hiện tại nếu không đối chiếu lại từng test cũ. |
| **Độ bao phủ đặc tả mới** | Chỉ làm sạch 10 test cũ; các luồng chưa có bổ sung dần sau. | Bao phủ rộng hơn ngay từ đầu nhưng tốn thêm công đối chiếu. |

**Chọn:** **Phương án A (Sửa bộ cũ có kiểm soát)** — tận dụng 4 test tốt + harness SQLite tạm, giảm rủi ro hồi quy và tuân thủ nguyên tắc *"xóa test cần lý do"*.

## 4. Quyết định với lỗi code lộ ra từ `T06`

- **Lỗi:** `POST /api/bookings` trong `app/server/index.js` chỉ kiểm `!title`, không trim khoảng trắng → nhận `'   '` trả `201`, lệch với đặc tả §4.2 và `src/BookingForm.jsx`.
- **Quyết định:** **Sửa code ngay** (`cleanTitle = typeof title === 'string' ? title.trim() : ''`, kiểm `!cleanTitle`, lưu `cleanTitle` ở cả lịch đơn và lịch lặp).
- **Vì sao:** Thay đổi rất nhỏ, đặc tả §4.2 ghi rõ, frontend đã trim nên rủi ro hồi quy gần bằng 0; sửa ngay giúp `T06` xanh làm cổng kiểm soát chất lượng thay vì phải `skip` hoặc để đỏ kéo dài.

## 5. Chứng minh bộ mới không canh kém bộ cũ (3 quy tắc)

| Quy tắc bị làm hỏng | Cách đột biến `app/server/index.js` | Bộ cũ (10 test) | Bộ mới (7 test) |
|---|---|---|---|
| **R1. Chặn giờ ngược / bằng nhau** (§4.2) | Bỏ `endTime <= startTime` trong `POST /api/bookings` | **10/10 XANH** *(lọt lỗi — `T05` so lỏng)* | **6/7 ĐỎ — `T05` bắt được** |
| **R2. Hủy lịch đơn đổi trạng thái DB** | Bỏ `UPDATE bookings SET status = 'cancelled' WHERE id = ?` (vẫn trả `200`) | **10/10 XANH** *(lọt lỗi — `T08` so lỏng)* | **6/7 ĐỎ — `T08` bắt được** |
| **R3. Hủy các buổi còn lại giữ buổi trước** (§3.3) | Bỏ `date >= ?` trong nhánh `scope === 'following'` | **9/10 ĐỎ — `T09` bắt được** | **6/7 ĐỎ — `T09` bắt được** |

Chi tiết đầu ra thực chạy:
- Bộ cũ: `evidence/mutation-before.txt`
- Bộ mới: `evidence/mutation-after.txt`
- Toàn bộ bộ mới (`node --test`): `evidence/test-after.txt` (**7/7 pass**, `duration_ms 322.6527`)
- Chạy độc lập từng test mới (`T01, T03, T05, T06, T08, T09, T10`): `evidence/test-isolated-after.txt` (**7/7 test đều pass khi chạy một mình**)

## 6. Khoảng trống đặc tả còn lại

Các hành vi trong `app/docs/specs/weekly-booking.md` chưa có test tự động trong phạm vi 10 test cũ:
- Tạo chuỗi lặp không trùng (`createdCount`, khoảng cách 7 ngày, chuyển tháng/năm `2026-12-28 → 2027-01-04`, chung `seriesId`).
- Trùng một phần chuỗi lặp (`partialConflict`, `conflictDates`, `availableDates`, `skipConflicts: true`).
- Trùng toàn bộ chuỗi lặp (`409`, không tạo bản ghi).
- `weeks > 12`, số thực không nguyên, và ngày sai định dạng.
- `GET /api/rooms?date=...` loại trừ buổi `cancelled`, và các tiêu chí UI (`DD/MM/YYYY`, `#b3121b`, card không dùng `<table>`, modal xác nhận, tải lại trang).
