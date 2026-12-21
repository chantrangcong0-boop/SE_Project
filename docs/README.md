# Tài liệu An Cư · Bắt đầu ở đây

An Cư là hệ thống web quản lý một chung cư, dùng cho hai vai trò: Ban quản lý (BQL) và Kế toán. Thư mục này chứa tài liệu của bản 2.0 trên nhánh `release/v2.0`. Bản 1.0 là commit `cf37e28` trên `main` và được giữ nguyên. Khác nhau giữa hai bản nằm trong [CHANGELOG](../CHANGELOG.md).

## Muốn biết gì thì đọc đâu

| Câu hỏi | Tài liệu |
| --- | --- |
| Vì sao có An Cư, làm cho ai? | [Product Vision](final/VISION.md) · [Product Backlog](final/BACKLOG.md) |
| Vai trò nào làm được việc gì? | [Sơ đồ use case](final/uml/README.md) |
| Hệ thống làm được gì, cho ai? | [SRS · Đặc tả yêu cầu](final/SRS.md) |
| Hệ thống được xây thế nào? | [SDD · Thiết kế](final/SDD.md) · [Design pattern](final/design-patterns.md) · [Sơ đồ UML](final/uml/README.md) |
| Có những API nào, ai được gọi? | [Mục lục API](final/API.md) |
| Đã kiểm thử những gì, kết quả ra sao? | [Kiểm thử](final/KIEM_THU.md) |
| Phần nào chưa làm hoặc còn lỗi? | [Giới hạn đã biết](final/GIOI_HAN.md) |
| Người dùng thao tác thế nào? | [Hướng dẫn sử dụng](final/huong-dan-su-dung.md) |
| Chạy trên máy mình thế nào? | [Chạy local](van-hanh/chay-local.md) |
| CI và triển khai hoạt động thế nào? | [CI/CD](van-hanh/ci-cd.md) · [Bản online](van-hanh/trien-khai-online.md) |
| Vì sao chọn quy tắc nghiệp vụ này? | [Decision Log](sprint-3/decision-log.md) · [Quyết định của bản 2.0](../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| Một yêu cầu được cài và kiểm ở đâu? | Truy vết [Sprint 1](sprint-1/traceability.md) · [Sprint 2](sprint-2/traceability.md) · [Sprint 3](sprint-3/traceability.md) |

## Thư mục nào còn hiệu lực

| Thư mục | Vai trò | Khi nội dung khác nhau |
| --- | --- | --- |
| [`final/`](final/README.md) | Bản tổng hợp hiện hành | Đọc trước tiên |
| [`van-hanh/`](van-hanh/README.md) | Cách chạy, CI/CD, triển khai | Đọc trước tiên |
| [`sprint-1/`](sprint-1/README.md), [`sprint-2/`](sprint-2/README.md), [`sprint-3/`](sprint-3/README.md) | Chi tiết yêu cầu, quy tắc, tiêu chí nghiệm thu, hợp đồng API theo từng sprint. Hợp đồng API ở đây được cập nhật theo bản 2.0. | `final/` và CHANGELOG được ưu tiên. Riêng kết quả kiểm thử và biên bản review ghi lại đúng thời điểm chạy. |
| [`lich-su/`](lich-su/README.md) | Biên bản bàn giao, minh chứng cũ | Chỉ để đối chiếu, không mô tả bản hiện tại |

Code là căn cứ cuối cùng cho hành vi đang chạy. Nếu tài liệu trong `final/` khác code thì đó là lỗi tài liệu.

## Thứ tự đọc gợi ý

1. [Product Vision](final/VISION.md) và [sơ đồ use case](final/uml/README.md) để biết ai dùng và làm được gì.
2. [SRS](final/SRS.md) để nắm phạm vi và quy tắc.
3. [SDD](final/SDD.md) để nắm kiến trúc, dữ liệu và luồng xử lý tiền.
4. [API](final/API.md) khi cần đối chiếu từng đường dẫn với code.
5. [Kiểm thử](final/KIEM_THU.md) và [Giới hạn đã biết](final/GIOI_HAN.md) trước khi đánh giá mức hoàn thiện.

## Cách đọc mã

| Mã | Nghĩa |
| --- | --- |
| `US-01`, `US-S2-01`, `US-S3-01` | User story của Sprint 1, 2, 3 |
| `AC-…`, `BR…`, `UC-…`, `TC-…` | Tiêu chí nghiệm thu, quy tắc nghiệp vụ, use case, ca kiểm thử |
| `Q-S2-…`, `Q-S3-…`, `QĐ-…` | Câu hỏi nghiệp vụ và quyết định trong [Decision Log](sprint-3/decision-log.md) |
| `QĐ-V2-…` | Quyết định thêm ở bản 2.0 |
| `A-…` đến `F-…`, `R-…` | Việc sửa của bản 2.0 trong [CHANGELOG](../CHANGELOG.md#5-chi-tiết-từng-thay-đổi) |
| `T6`, `HT.01`, `HT3.06`, `3.1.3` | Mã phân công trong bảng tiến độ của nhóm, chỉ còn ở tên file lịch sử |
