# Tài liệu hiện hành · An Cư 2.0

Thư mục này mô tả bản 2.0 trên `release/v2.0`, đối chiếu với code tại `aa75a8f` cộng các bản sửa R-01 đến R-08 ngày 21/12/2026.

| Tài liệu | Trả lời câu hỏi |
| --- | --- |
| [VISION.md](VISION.md) | An Cư làm cho ai, để giải quyết việc gì? |
| [BACKLOG.md](BACKLOG.md) | Mục tiêu ban đầu đã thành chức năng nào, còn lại gì? |
| [SRS.md](SRS.md) | Hệ thống phải làm gì, theo quy tắc nào? |
| [SDD.md](SDD.md) | Hệ thống được thiết kế thế nào? |
| [API.md](API.md) | Có những endpoint nào, ai được gọi, hợp đồng ở đâu? |
| [KIEM_THU.md](KIEM_THU.md) | Đã kiểm những gì, phần nào chưa? |
| [GIOI_HAN.md](GIOI_HAN.md) | Phần nào chưa làm hoặc còn lỗi? |
| [huong-dan-su-dung.md](huong-dan-su-dung.md) | Người dùng thao tác thế nào? |
| [design-patterns.md](design-patterns.md) | Mẫu thiết kế nào có thật trong code? |
| [uml/](uml/README.md) | Ai làm được gì, dữ liệu liên quan thế nào, mã nguồn chia ra sao? Sơ đồ use case, lớp nghiệp vụ và thành phần của bản 2.0. |

## Số liệu

| Hạng mục | Giá trị |
| --- | --- |
| User story | 27 (Sprint 1: 11, Sprint 2: 5, Sprint 3: 11), cùng 7 quyết định mở rộng, 12 quyết định của bản 2.0 |
| Bảng dữ liệu | 18 |
| Endpoint nghiệp vụ | 54 |
| Trang giao diện | 11 |
| Test tự động | 364 backend, 191 frontend, đạt khi chạy trên máy ngày 21/12/2026. [Lượt CI đã ghi nhận](KIEM_THU.md) là của bản trước đợt sửa R |

## Đối chiếu với thư mục nộp của môn học

| Thư mục nộp | Nội dung trong repo |
| --- | --- |
| 01 · Tài liệu dự án | [Product Vision](VISION.md), [Product Backlog](BACKLOG.md). Đề xuất, Charter, WBS, rủi ro và file Excel backlog gốc nằm ngoài repo, trong `Nhom-ky-nay/01 - Tai lieu du an`. Biên bản sprint: [Review 1](../sprint-1/sprint-review.md), [Review 2](../sprint-2/sprint-review.md), [Review 3](../sprint-3/sprint-review.md). |
| 02 · Phân tích yêu cầu | [SRS](SRS.md), [Decision Log](../sprint-3/decision-log.md), chi tiết trong [Sprint 1](../sprint-1/README.md), [Sprint 2](../sprint-2/README.md), [Sprint 3](../sprint-3/README.md) |
| 03 · Thiết kế | [SDD](SDD.md), [UML](uml/README.md), [wireframe Sprint 1–2](../lich-su/closeout-sprint-1-2/wireframe-index.md), [wireframe Sprint 3](../sprint-3/wireframe/wireframe.drawio), [design patterns](design-patterns.md) |
| 04 · Lập trình | [`backend/`](../../backend), [`frontend/`](../../frontend), [`database/`](../../database) |
| 05 · Kiểm thử | [Kiểm thử](KIEM_THU.md), [Test Plan](../sprint-3/test-plan.md), [kết quả Sprint 3](../sprint-3/test-results.md), [ca phần mở rộng](../sprint-3/bluemoon-test-cases.md) |
| 06 · Kết quả | [Hướng dẫn sử dụng](huong-dan-su-dung.md), [kịch bản demo](../sprint-3/demo-script.md), [bàn giao](../sprint-3/handover.md), [đóng góp](../sprint-3/contributions.md), [triển khai online](../van-hanh/trien-khai-online.md) |

Bản nộp 1.0 dùng tài liệu trên `main`. Biên bản kiểm thử cũ và bản PDF của sơ đồ nằm trong [Lịch sử](../lich-su/README.md).
