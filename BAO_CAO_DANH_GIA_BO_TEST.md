# Báo cáo đánh giá và cải tiến bộ test — `ex10/app`

## 1. Mục tiêu & Quy tắc nghiệp vụ

- **Mục tiêu:** Đánh giá chất lượng bộ test bằng bằng chứng thực nghiệm (làm hỏng code / chạy tách lẻ), không đánh giá bằng số lượng test xanh.
- **Bối cảnh:** Dự án `ex10/app` ban đầu có **10 test** trong `app/tests/mixed.test.js`, chạy bằng `npm test` (`node --test`, Node `v26.13.1`) cho kết quả **10/10 xanh** (`pass 10`, `fail 0`, `duration_ms 351.111`).
- **Quy tắc nghiệp vụ áp dụng:**
  - Nguồn chuẩn đúng/sai: `app/docs/specs/weekly-booking.md`.
  - Mỗi test phải chạy được một mình và đứng vững khi đổi thứ tự.
  - Xóa/bỏ test phải có lý do và bằng chứng.

---

## 2. Bảng đánh giá 10 test ban đầu

| Mã | Test canh điều gì | Vấn đề | Kết luận | Bằng chứng thực chạy |
|---|---|---|---|---|
| **T01** | Đặt lịch đơn hợp lệ qua `POST /api/bookings` trả `201` và lưu bản ghi `status = 'booked'` trong DB | Không có lỗi nghiêm trọng (nên kiểm thêm `assert.ok(saved)` trước khi đọc `.status`) | **Giữ** | Khi bỏ lệnh `INSERT` nhưng vẫn trả `201`: **T01 ĐỎ**. Khi đổi mã trả về `201 → 200`: **T01 ĐỎ**. |
| **T02** | Đặt lịch đơn trả HTTP `201` | **Trùng & yếu hơn T01** | **Bỏ** | Khi bỏ lệnh `INSERT` nhưng vẫn trả `201`: **T02 vẫn XANH** (không kiểm DB). Khi đổi mã trả về `201 → 200`: cả T01 và T02 cùng đỏ → T01 đã bao trọn T02. |
| **T03** | Chặn đặt chồng một phần giờ (`09:30–10:30` đè `09:00–10:00`) cùng phòng/ngày → `409` | Chạy độc lập tốt; nên gom thêm trường hợp trùng khít từ T04 | **Giữ** *(nhận gộp T04)* | Khi bỏ kiểm trùng giờ (`clash = null`): **T03 ĐỎ**. Khi đổi SQL sang chỉ khớp chính xác giờ (`start_time = ? AND end_time = ?`): **T03 ĐỎ**, trong khi T04 vẫn XANH. |
| **T04** | Chặn đặt trùng đúng giờ (`09:00–10:00`) cùng phòng/ngày → `409` | **Trùng quy tắc với T03** | **Gộp vào T03** | Cùng đi qua nhánh `clashStmt`; chỉ là trường hợp con của T03. Gộp vào T03 vẫn giữ được kiểm tra trùng khít mà không lặp test. |
| **T05** | Từ chối giờ ngược (`11:00–10:00`) theo đặc tả §4.2 | **So lỏng** (`assert.ok(response.status >= 200)`) | **Sửa** | Khi bỏ điều kiện `endTime <= startTime` trong `server/index.js`: bộ cũ vẫn **10/10 XANH** (lọt lỗi hoàn toàn). |
| **T06** | Đang khẳng định `title: '   '` (chỉ dấu cách) vẫn được nhận và trả `201` | **Sai đặc tả** (§4.2 yêu cầu chặn khi thiếu `Nội dung`) | **Sửa** | `src/BookingForm.jsx` đã kiểm `!form.title.trim()`, nhưng `server/index.js` chỉ kiểm `!title` → T06 đang khóa cứng lỗi thiếu trim ở backend. |
| **T07** | Tạo lịch `'Chờ hủy'` làm dữ liệu chuẩn bị cho T08 | **Phụ thuộc test khác** (không canh hành vi nghiệp vụ mới) | **Bỏ** *(chuyển setup vào T08)* | Đứng riêng chỉ lặp lại thao tác đặt lịch của T01 và gây lỗi trực tiếp cho T08 khi chạy lẻ. |
| **T08** | Hủy lịch đơn (`scope: 'single'`) | **Phụ thuộc T07 + so lỏng** (chỉ kiểm `status === 200`) | **Sửa** | Chạy lẻ `node --test --test-name-pattern=T08` **lỗi `TypeError: Cannot read properties of undefined (reading 'id')`** tại `tests/mixed.test.js:50`. Khi bỏ lệnh `UPDATE` trong DB (vẫn trả `200`): **T08 vẫn XANH**. |
| **T09** | Hủy `scope: 'following'` từ buổi 2/3 giữ nguyên buổi 1 `'booked'`, buổi 2 & 3 chuyển `'cancelled'` | Không có lỗi nghiêm trọng (bổ sung kiểm `201` tạo và `200` hủy) | **Giữ** | Khi bỏ điều kiện `date >= ?` trong nhánh `following` (hủy luôn buổi 1): **T09 ĐỎ** (`pass 9, fail 1`). |
| **T10** | Từ chối số tuần lặp `weeks = 1` → `400` theo đặc tả §4.1 | Không có lỗi nghiêm trọng (bổ sung kiểm không tạo bản ghi) | **Giữ** | Khi đổi điều kiện `weeks < 2` thành `weeks < 1`: **T10 ĐỎ** (`pass 9, fail 1`). |

---

## 3. Tổng hợp 4 nhóm vấn đề đã phát hiện

1. **Trùng nhau:**
   - `T02` trùng và yếu hơn `T01` (bỏ `INSERT` vẫn trả `201` → `T02` vẫn xanh, `T01` bắt được).
   - `T04` trùng quy tắc kiểm tra chồng giờ với `T03` (là trường hợp con; gộp vào `T03` giữ nguyên phạm vi canh).
2. **So lỏng:**
   - `T05` dùng `assert.ok(response.status >= 200)` — bỏ check `endTime <= startTime` vẫn **10/10 xanh**.
   - `T08` chỉ kiểm `response.status === 200` — bỏ câu lệnh `UPDATE` sang `'cancelled'` vẫn **10/10 xanh**.
3. **Sai đặc tả:**
   - `T06` mong đợi `title: '   '` trả `201`, trái với `docs/specs/weekly-booking.md` §4.2 (*"Thiếu `Nội dung`, `Từ >= Đến`, hoặc ngày không hợp lệ -> chặn ngay ở bước kiểm tra đầu vào"*). Đồng thời làm lộ lỗi thật ở `server/index.js` (thiếu `title.trim()`).
4. **Phụ thuộc test khác:**
   - `T07` chỉ tạo fixture `'Chờ hủy'` cho `T08`.
   - `T08` hỏng ngay khi chạy riêng (`node --test --test-name-pattern=T08` → exit code `1`, `TypeError`).

---

## 4. So sánh hai phương án & lựa chọn

| Tiêu chí | Phương án A: Sửa bộ cũ | Phương án B: Viết lại từ đặc tả |
|---|---|---|
| **Công sức** | **Thấp**: giữ `T01, T09, T10`; bỏ `T02, T07`; gộp `T04 → T03`; sửa `T05, T06, T08` trên sẵn hạ tầng `tests/support/app-server.js`. | **Cao**: phải viết lại từ đầu cho toàn bộ luồng API/UI theo `docs/specs/weekly-booking.md`. |
| **Rủi ro mất chỗ đang canh** | **Rất thấp**: đi từng test cũ, chỉ bỏ/gộp khi có bằng chứng trùng hoặc sai; giữ nguyên toàn bộ 4 test canh thật (`T01, T03, T09, T10`). | **Trung bình–Cao**: dễ bỏ sót các biên hoặc quy ước API hiện tại nếu không đối chiếu kỹ với từng test cũ. |
| **Độ bao phủ tính năng mới** | Chỉ làm sạch phạm vi 10 test cũ (các phần đặc tả còn thiếu sẽ bổ sung dần ở bước sau). | Bao phủ rộng hơn ngay từ đầu nhưng tốn thời gian kiểm chứng chéo với bộ cũ. |

**Phương án được chọn:** **Phương án A — Sửa bộ test cũ có kiểm soát.**
- Giữ được 4 test tốt và harness SQLite tạm không đụng `server/data.db`.
- Không tốn công viết lại phần đang hoạt động đúng.
- Tuân thủ yêu cầu *"xóa test cần lý do"* và dễ chứng minh bộ mới không canh kém bộ cũ.

---

## 5. Triển khai theo phương án đã chọn & quyết định lỗi code

Đã giao subagent thực hiện đúng phạm vi 2 file:

### 5.1. Quyết định với lỗi do `T06` làm lộ ra (`server/index.js`)
- **Lỗi phát hiện:** `POST /api/bookings` chỉ kiểm `!title` nên nhận chuỗi chỉ có dấu cách (`'   '`) và trả `201`, trái với đặc tả §4.2 và lệch với frontend `src/BookingForm.jsx` (đã kiểm `!form.title.trim()` và trim trước khi gửi).
- **Quyết định:** **Sửa code ngay** (không chỉ ghi lại).
  - Thêm `const cleanTitle = typeof title === 'string' ? title.trim() : '';`.
  - Đổi kiểm tra `!title` → `!cleanTitle` và lưu `cleanTitle` ở cả nhánh lịch đơn lẫn lịch lặp.
- **Lý do:**
  1. Phạm vi sửa rất nhỏ và rõ ràng theo đặc tả §4.2.
  2. Frontend vốn đã trim `title` trước khi gửi nên rủi ro hồi quy gần bằng 0.
  3. Nếu chỉ ghi lại mà không sửa code thì `T06` (sau khi sửa đúng đặc tả) sẽ đỏ, khiến bộ test không dùng làm cổng kiểm tra xanh/đỏ được (hoặc phải `skip` rồi dễ bị bỏ quên).

### 5.2. Thay đổi trên `app/tests/mixed.test.js` (10 test → 7 test độc lập)
- **`T01` (Giữ):** đặt lịch hợp lệ `201`, thêm `assert.ok(saved)` và kiểm `saved.status === 'booked'`.
- **`T02` (Bỏ):** trùng và yếu hơn `T01`.
- **`T03` (Giữ + gộp `T04`):** tự tạo lịch gốc (`2099-03-11`, `09:00–10:00`, `201`), kiểm cả chồng giờ (`09:30–10:30` → `409`), trùng đúng giờ (`09:00–10:00` → `409`), và số bản ghi ngày đó vẫn chỉ là `1`.
- **`T05` (Sửa):** kiểm cả giờ ngược (`11:00–10:00` → `400`) và giờ bằng nhau (`10:00–10:00` → `400`), và kiểm không có bản ghi ngày `2099-03-13`.
- **`T06` (Sửa):** kiểm `title: '   '` trả `400` và không tạo bản ghi ngày `2099-03-14`.
- **`T07` (Bỏ):** chỉ là setup cho `T08`.
- **`T08` (Sửa):** tự tạo lịch riêng (`title: 'Chờ hủy'`, `2099-03-15`, `201`), hủy `single` (`200`), kiểm bản ghi vẫn còn trong DB với `status === 'cancelled'`, và kiểm đặt mới lại cùng khung giờ thành công (`201`).
- **`T09` (Giữ):** bổ sung kiểm `created.status === 201` và `cancelResponse.status === 200`, giữ `assert.deepEqual(statuses, ['booked', 'cancelled', 'cancelled'])`.
- **`T10` (Giữ):** kiểm `weeks = 1` trả `400` và không có bản ghi ngày `2099-05-04`.

### 5.3. Kết quả chạy sau khi sửa
- `npm test`: **7/7 pass** (`pass 7`, `fail 0`, `duration_ms 268.5274`).
- Chạy riêng từng test bằng `node --test --test-name-pattern=<ID>`:
  - `T01`: pass 1 / fail 0 (`128.5ms`)
  - `T03`: pass 1 / fail 0 (`119.0ms`)
  - `T05`: pass 1 / fail 0 (`116.7ms`)
  - `T06`: pass 1 / fail 0 (`113.4ms`)
  - `T08`: pass 1 / fail 0 (`134.0ms`)
  - `T09`: pass 1 / fail 0 (`187.8ms`)
  - `T10`: pass 1 / fail 0 (`172.2ms`)

Mỗi test dùng một ngày riêng biệt và tự dựng dữ liệu riêng nên không phụ thuộc thứ tự chạy.

---

## 6. Chứng minh bộ mới không canh kém bộ cũ (3 quy tắc)

Từng quy tắc được làm hỏng tạm thời trên `app/server/index.js`, chạy `node --test`, sau đó khôi phục nguyên trạng file.

| Quy tắc bị làm hỏng | Cách đột biến `server/index.js` | Bộ cũ (10 test) | Bộ mới (7 test) |
|---|---|---|---|
| **R1. Chặn giờ ngược / bằng nhau** (§4.2) | Bỏ điều kiện `endTime <= startTime` trong `POST /api/bookings` | **10/10 XANH** *(lọt lỗi — `T05` so lỏng)* | **6/7 ĐỎ — `T05` bắt được** |
| **R2. Hủy lịch đơn phải đổi trạng thái DB** | Bỏ lệnh `UPDATE bookings SET status = 'cancelled' WHERE id = ?` (vẫn trả `200`) | **10/10 XANH** *(lọt lỗi — `T08` so lỏng)* | **6/7 ĐỎ — `T08` bắt được** |
| **R3. Hủy các buổi còn lại giữ buổi trước** (§3.3) | Bỏ điều kiện `date >= ?` trong nhánh `scope === 'following'` | **9/10 ĐỎ — `T09` bắt được** | **6/7 ĐỎ — `T09` bắt được** |

- Sau khi khôi phục nguyên trạng `app/server/index.js`, chạy lại `npm test` đạt **7/7 pass** (`pass 7`, `fail 0`, `duration_ms 375.0292`).
- **Kết luận:** Bộ test mới giảm từ 10 xuống 7 test nhưng không mất bất kỳ khả năng canh lỗi nào của bộ cũ (`R3`), chạy độc lập từng test (`T08` không còn gãy), và bắt thêm được 2 lỗi mà bộ cũ bỏ lọt (`R1`, `R2`) cùng 1 lỗi sai đặc tả (`T06`).

---

## 7. Khoảng trống đặc tả còn lại (ngoài phạm vi 10 test cũ)

Khi cần mở rộng độ bao phủ theo `app/docs/specs/weekly-booking.md`, có thể bổ sung thêm các test độc lập cho:
- Tạo chuỗi lặp không trùng (`createdCount`, khoảng cách 7 ngày, chuyển tháng/năm `2026-12-28 → 2027-01-04`, chung `seriesId`).
- Trùng một phần chuỗi lặp (`partialConflict: true`, `conflictDates`, `availableDates`, `skipConflicts: true`).
- Trùng toàn bộ chuỗi lặp (`409`, không tạo bản ghi).
- Ràng buộc `weeks > 12`, số thực không nguyên, và định dạng ngày không hợp lệ.
- `GET /api/rooms?date=...` loại trừ buổi `cancelled`, và các tiêu chí giao diện (`DD/MM/YYYY`, màu `#b3121b`, card không dùng `<table>`, modal xác nhận, tải lại trang).
