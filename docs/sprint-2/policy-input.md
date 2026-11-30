# Đầu vào nghiệp vụ Sprint 2

**Nguồn S2.** Tracker và tab hướng dẫn Sprint 2, đặc biệt các việc 2.1, 2.3, 2.5 và 2.7. Đây là nguồn của phạm vi, ca A101, khóa cần gắn đến căn hộ và yêu cầu chống trùng.

**Nguồn PA.** Hồ sơ đề xuất An Cư, `1. Phat hien yeu cau/03_Quy_tac_va_kich_ban_demo.md`, mục 1–4 và `2. Ke hoach du an/02_WBS_Lich_trinh_va_vai_tro.md`, mục 5.0. Cả hai có trong bộ tài liệu nhóm. Các quyết định đề xuất áp dụng để chạy demo được nêu rõ bên dưới.

**Nguồn S1.** [Business Context](../sprint-1/business-context.md), [schema](../../database/01_schema.sql) và [seed](../../database/02_seed_demo.sql) Sprint 1.

**Phân tích 2.1 ngày 30/11.** [Bảng của Nguyễn Đức Huy](https://docs.google.com/document/d/1RLEqkRaEo1HOREkGm90Ds92pP5I_OwuW/edit) ghi ca mẫu A101 có nguồn và các chính sách khác còn chờ. Phần cấu hình dùng ma trận demo BQL ghi và Kế toán đọc. Quyền phát hành chỉ mang trạng thái kiểm thử demo.

## 2.1.1 · Loại phí và đối tượng

| Loại phí | Đối tượng demo | Cách tính và đơn vị | Nguồn | Xác nhận |
| --- | --- | --- | --- | --- |
| Phí quản lý mẫu `DEMO-AREA` | A101 và A102 trong kỳ demo 2026-10 | `per_m2`, VNĐ/m² | S2 ca A101, PA BR06/BR09 | Ca A101 có nguồn. Danh sách và tên phí thật chờ Nguyễn Đức Huy làm rõ trong [Q-S2-01](question-log.md#q-s2-01). |
| Phí cố định mẫu `DEMO-FIXED` | A101 trong kỳ demo 2026-10 | `fixed`, VNĐ/căn | PA BR06/BR10 | 120.000 đ là dữ liệu tổng hợp của bản demo. Tên và đối tượng thật chờ [Q-S2-01](question-log.md#q-s2-01). |

Bản demo lưu mục tiêu rõ theo căn hộ, kỳ và phí. Kỳ 2026-10 và 2026-11 đều có thể đưa A101 vào danh sách, dưới hai kỳ khác nhau. Nguồn về phí một lần, phí định kỳ và phạm vi căn hộ thực tế nằm ở Q-S2-01 và Q-S2-05.

## 2.1.2 · Công thức và hiệu lực

| Cách tính | Dữ liệu đầu vào | Phép tính và ví dụ đối chiếu | Nguồn |
| --- | --- | --- | --- |
| Cố định | Giá hiệu lực 120.000 VNĐ/căn | A101 phải thu 120.000 VNĐ. Nếu cấu hình là 93.000 VNĐ/căn thì kết quả là 93.000 VNĐ, bất kể diện tích. | PA BR06/BR10 |
| Theo diện tích | `apartments.area_m2`, giá hiệu lực tính theo VNĐ/m² | A101 70 × 7.000 = 490.000 VNĐ. Nếu A102 62,50 × 4.000 thì kết quả là 250.000 VNĐ. | S2, S1, PA BR09/BR10 |

Demo lấy đơn giá theo ngày phát hành tại Việt Nam, từ đầu ngày hiệu lực đến trước ngày kết thúc hiệu lực. Thiếu giá hoặc có hai giá hiệu lực thì dừng phát hành. Số lẻ VNĐ xuất hiện ở lỗi xem trước của từng căn và chặn cả lần phát hành. [Q-S2-02](question-log.md#q-s2-02) và [Q-S2-03](question-log.md#q-s2-03) ghi quyết định cần xác nhận.

## 2.1.3 · Kỳ và căn hộ

Bản demo có một kỳ theo mã tháng, khoảng ngày gồm ngày đầu và loại trừ ngày đầu tháng tiếp theo. Phí và danh sách căn hộ được gán trực tiếp cho kỳ. Kỳ `OPEN` và phí đang hoạt động mới có thể phát hành. Kỳ `CLOSED` vẫn tra cứu được.

Ví dụ A101 có dòng `(2026-10, DEMO-AREA, A101)` nên được tính. B201 tồn tại trong hồ sơ Sprint 1 và vắng trong danh sách demo, nên không có dòng tính phí. Chính sách khóa/sửa kỳ, căn trống và thay đổi giữa kỳ nằm ở [Q-S2-04](question-log.md#q-s2-04) và [Q-S2-05](question-log.md#q-s2-05).

<a id="s2-permissions"></a>

## 2.1.4 · Quyền và phát hành lặp

| Hành động | BQL | Kế toán | Căn cứ hoặc câu hỏi |
| --- | --- | --- | --- |
| Xem danh mục, giá, kỳ và khoản phải thu | Cho phép | Cho phép | PA BR02 |
| Thay đổi danh mục/giá | Cho phép trong demo | Từ chối trong demo | Phân tích 2.1 của Huy và PA BR02/BR06. |
| Tạo kỳ | Cho phép trong demo | Từ chối trong demo | Màn tạo kỳ dùng cùng ma trận ghi cấu hình. Quyền chính thức chờ Q-S2-04/Q-S2-06. |
| Sửa phạm vi kỳ đang mở trước lần phát hành đầu tiên | Cho phép trong demo | Từ chối trong demo | Quyền chính thức chờ [Q-S2-04](question-log.md#q-s2-04) và [Q-S2-06](question-log.md#q-s2-06). |
| Đóng/mở lại kỳ, phê duyệt, hủy/phát hành lại sau hủy | Pending | Pending | [Q-S2-04](question-log.md#q-s2-04) · [Q-S2-06](question-log.md#q-s2-06) |
| Xem trước và phát hành | Cho phép trong demo | Cho phép trong demo | PA BR02/BR07 và [Q-S2-06](question-log.md#q-s2-06). |

Trong ca thử, phát hành lại cùng cặp kỳ–phí trả `409 ALREADY_ISSUED` và giữ nguyên các khoản gốc. Hai người gọi đồng thời có một lần thành công và một lần báo trùng. Cùng căn hộ và phí ở kỳ khác có thể tạo khoản mới. Bản demo dùng căn hộ thay cho hộ theo schema hiện tại và tracker. [Q-S2-07](question-log.md#q-s2-07) theo dõi việc xác nhận khóa nghiệp vụ.
