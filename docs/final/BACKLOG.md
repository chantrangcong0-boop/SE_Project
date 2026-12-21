# Product Backlog · An Cư

Backlog gốc có 5 epic và 14 story, lập ngày 25/10/2026 trong `AnCu_Backlog_va_KeHoach.xlsx` (ngoài repo). Qua ba sprint, nhóm tách thành 27 story nhỏ hơn. Trang này nối hai danh sách để thấy mỗi mục tiêu ban đầu đã thành chức năng nào.

Mã `US01` (không gạch nối) là story gốc. Mã `US-01`, `US-S2-01`, `US-S3-01` là story theo sprint. Cả 14 story gốc đều có mức ưu tiên **Must**.

## Story gốc và kết quả

| Mã | Ai | Muốn gì | Story theo sprint | Trạng thái |
| --- | --- | --- | --- | --- |
| **EP01** | | **Tài khoản và quyền truy cập** | | |
| US01 | BQL, Kế toán | Đăng nhập bằng tài khoản được cấp | US-01, US-03 | Xong |
| US02 | BQL | Quản lý tài khoản, giới hạn thao tác theo vai trò | US-02, US-S3-10 | Xong |
| **EP02** | | **Dữ liệu căn hộ và cư trú** | | |
| US03 | BQL | Tạo và cập nhật căn hộ cùng diện tích | US-04 đến US-08 | Xong |
| US04 | BQL | Quản lý hộ và cư dân theo căn | US-09, US-10, US-11, US-S3-09 | Xong, khác bản gốc [(1)](#khác-so-với-bản-gốc) |
| **EP03** | | **Danh mục phí và đợt thu** | | |
| US05 | BQL | Khai báo loại phí và đơn giá | US-S2-01, US-S2-02 | Xong |
| US06 | BQL | Lập kỳ thu mỗi tháng, chọn phí áp dụng | US-S2-03, US-S3-06 | Xong, khác bản gốc [(2)](#khác-so-với-bản-gốc) |
| US07 | BQL, Kế toán | Phát hành khoản phải thu, không trùng | US-S2-04, US-S2-05, US-S3-11 | Xong |
| **EP04** | | **Thu tiền và công nợ** | | |
| US08 | Kế toán | Ghi tiền mặt hoặc chuyển khoản đã nhận | US-S3-01, US-S3-05 | Xong |
| US09 | Kế toán | Thu một phần, không vượt số còn nợ | US-S3-01 | Xong |
| US10 | BQL, Kế toán | Xem phải thu, đã thu, còn nợ | US-S3-02, US-S3-03, US-S3-08 | Xong |
| **EP05** | | **Tra cứu, biên nhận và báo cáo** | | |
| US11 | BQL, Kế toán | Xem và in biên nhận từng lần thu | US-S3-04 | Xong |
| US12 | BQL, Kế toán | Tìm theo mã căn, kỳ; lọc trạng thái | US-05, US-S3-07 | Xong |
| US13 | BQL, Kế toán | Xem tổng hợp theo kỳ | US-S3-07 | Xong |
| US14 | BQL, Kế toán | Xuất CSV để lưu và đối soát | US-S3-07 | Xong |

"Xong" nghĩa là chức năng đã có trong code và có kiểm thử tự động. Mức nghiệm thu từng tiêu chí ở [Sprint 1](../sprint-1/user-stories.md), [Sprint 2](../sprint-2/acceptance.md) và [Sprint 3](../sprint-3/user-stories.md).

### Khác so với bản gốc

1. Không có bảng hộ gia đình riêng. Hộ được hiểu là các cư dân đang ở trong một căn, có tối đa một chủ hộ.
2. Bản gốc cho cả hai vai trò lập kỳ thu. Bản đã làm chỉ cho BQL lập kỳ; Kế toán vẫn được phát hành khoản phải thu.

## Thêm sau backlog gốc

| Mã | Chức năng | Trạng thái |
| --- | --- | --- |
| QĐ-03, QĐ-04 | Hồ sơ nhân khẩu, lịch sử biến động | Xong |
| QĐ-05 | Khai báo tạm trú, tạm vắng | Xong |
| QĐ-06 | Phương tiện và phí gửi xe | Xong |
| QĐ-07 | Phí điện, nước theo chỉ số | Xong |
| QĐ-08 | Quỹ đóng góp tự nguyện | Xong |
| QĐ-09 | Thống kê, tự đổi mật khẩu | Xong |
| QĐ-V2-01 đến QĐ-V2-08 | Quy tắc của bản 2.0 | Xong |
| QĐ-V2-09 đến QĐ-V2-12 | Quy tắc sau đợt rà soát hai vai trò | Đã có trong code, **đã được nhóm xác nhận** |

Nội dung từng quyết định: [Decision Log](../sprint-3/decision-log.md) và [CHANGELOG mục 3](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới).

## Còn lại

| Việc | Vì sao chưa xong |
| --- | --- |
| Đo thời gian phản hồi, mục tiêu 2 giây | Chưa chốt danh sách thao tác và cách đo |
| Nghiệm thu tay 18 ca phần mở rộng | [Cột kết quả trên trình duyệt](../sprint-3/bluemoon-test-cases.md) còn trống |
| Hủy khoản đóng góp ghi nhầm | [QĐ-08](../sprint-3/decision-log.md#qd-08) chủ động không làm ở bản này |
| Đưa bản 2.0 lên môi trường online | Bản đang chạy online vẫn là 1.0 |
