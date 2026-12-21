# Tài liệu hiện hành · An Cư 2.0

Thư mục này mô tả bản 2.0 trên `release/v2.0`, đối chiếu với code tại `b7e809b` ngày 21/12/2026.

| Tài liệu | Trả lời câu hỏi |
| --- | --- |
| [SRS.md](SRS.md) | Hệ thống phải làm gì, theo quy tắc nào? |
| [SDD.md](SDD.md) | Hệ thống được thiết kế thế nào? |
| [API.md](API.md) | Có những endpoint nào, ai được gọi, hợp đồng ở đâu? |
| [KIEM_THU.md](KIEM_THU.md) | Đã kiểm những gì, phần nào chưa? |
| [GIOI_HAN.md](GIOI_HAN.md) | Phần nào chưa làm hoặc còn lỗi? |
| [huong-dan-su-dung.md](huong-dan-su-dung.md) | Người dùng thao tác thế nào? |
| [design-patterns.md](design-patterns.md) | Mẫu thiết kế nào có thật trong code? |
| [uml/](uml) | Sơ đồ component, deployment, class, sequence, activity và use case. Phạm vi là Sprint 1–2; phần thu tiền ở [sprint-3/uml](../sprint-3/uml). |

## Số liệu

| Hạng mục | Giá trị |
| --- | --- |
| User story | 27 (Sprint 1: 11, Sprint 2: 5, Sprint 3: 11), cùng 7 quyết định mở rộng và 7 quyết định của bản 2.0 |
| Bảng dữ liệu | 18 |
| Endpoint nghiệp vụ | 53 |
| Trang giao diện | 11 |
| Test tự động | 348 backend, 167 frontend, [CI đạt](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/50743307261) |

## Đối chiếu với thư mục nộp của môn học

| Thư mục nộp | Nội dung trong repo |
| --- | --- |
| 01 · Tài liệu dự án | Đề xuất, Charter, WBS, rủi ro và backlog nằm ngoài repo, trong `Nhom-ky-nay/01 - Tai lieu du an`. Biên bản sprint: [Review 1](../sprint-1/sprint-review.md), [Review 2](../sprint-2/sprint-review.md), [Review 3](../sprint-3/sprint-review.md). |
| 02 · Phân tích yêu cầu | [SRS](SRS.md), [Decision Log](../sprint-3/decision-log.md), chi tiết trong [Sprint 1](../sprint-1/README.md), [Sprint 2](../sprint-2/README.md), [Sprint 3](../sprint-3/README.md) |
| 03 · Thiết kế | [SDD](SDD.md), [UML](uml), [wireframe Sprint 1–2](../lich-su/closeout-sprint-1-2/wireframe-index.md), [wireframe Sprint 3](../sprint-3/wireframe/wireframe.drawio), [design patterns](design-patterns.md) |
| 04 · Lập trình | [`backend/`](../../backend), [`frontend/`](../../frontend), [`database/`](../../database) |
| 05 · Kiểm thử | [Kiểm thử](KIEM_THU.md), [Test Plan](../sprint-3/test-plan.md), [kết quả Sprint 3](../sprint-3/test-results.md), [ca phần mở rộng](../sprint-3/bluemoon-test-cases.md) |
| 06 · Kết quả | [Hướng dẫn sử dụng](huong-dan-su-dung.md), [kịch bản demo](../sprint-3/demo-script.md), [bàn giao](../sprint-3/handover.md), [đóng góp](../sprint-3/contributions.md), [triển khai online](../van-hanh/trien-khai-online.md) |

Bản nộp 1.0 dùng tài liệu trên `main`. Biên bản kiểm thử cũ và bản PDF của sơ đồ nằm trong [Lịch sử](../lich-su/README.md).
