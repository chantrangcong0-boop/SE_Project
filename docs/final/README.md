# Hồ sơ cuối kỳ · An Cư

Mục lục bản nộp IT3180, theo [bản bàn giao ngày 14/12/2026](../sprint-3/vercel-deployment.md) tại `8574e65` trên `main`. Dự án làm theo 3 sprint; phần sau Sprint Review 3 là hoàn thiện và bàn giao.

| Thư mục nộp theo bộ môn | Nội dung trong repo |
| --- | --- |
| 01 · Tài liệu dự án | Ngoài repo: `Nhom-ky-nay/01 - Tai lieu du an` (đề xuất, Charter, WBS, rủi ro, backlog). Biên bản từng sprint: [Review 1](../sprint-1/sprint-review.md), [Review 2](../sprint-2/sprint-review.md), [Review 3](../sprint-3/sprint-review.md). |
| 02 · Phân tích yêu cầu | [SRS tổng hợp](SRS.md); chi tiết story, AC, BR, use case trong `docs/sprint-1..3`; [Decision Log](../sprint-3/decision-log.md). |
| 03 · Thiết kế | [SDD tổng hợp](SDD.md); UML trong [closeout/uml](../closeout/uml) và [sprint-3/uml](../sprint-3/uml); [wireframe](../closeout/wireframe-index.md); [design patterns](../closeout/design-patterns.md). |
| 04 · Lập trình | Mã nguồn `backend/`, `frontend/`; migration và seed `database/01`–`14`. |
| 05 · Kiểm thử | [Test Plan S3](../sprint-3/test-plan.md), [kết quả S3](../sprint-3/test-results.md), [ca BlueMoon](../sprint-3/bluemoon-test-cases.md), [ca tích hợp](../closeout/integration-cases.md), [hồi quy](../closeout/regression-checklist.md); hướng dẫn cài đặt ở [README](../../README.md) và [demo-runbook](../closeout/demo-runbook.md). |
| 06 · Kết quả | [Hướng dẫn sử dụng](huong-dan-su-dung.md), [kịch bản demo](../sprint-3/demo-script.md), [bàn giao](../sprint-3/handover.md), [đóng góp](../sprint-3/contributions.md), [triển khai online](../sprint-3/vercel-deployment.md). |

## Biên bản và sơ đồ bổ sung

| Tài liệu | Nội dung |
| --- | --- |
| [HT3.06 · Kiểm thử quản lý tài khoản](../sprint-3/HT3-06-verification.md) | Biên bản kiểm thử và bàn giao của Nguyễn Đức Huy, 12/12/2026. |
| [HT3.14 · Kiểm thử phương tiện và đổi mật khẩu](../sprint-3/HT3-14-verification.md) | Biên bản kiểm thử và bàn giao của Nguyễn Đức Huy, 13/12/2026. |
| [Activity Sprint 3](../sprint-3/uml/activity.mmd) ([draw.io](../sprint-3/uml/activity.drawio)) | Luồng ghi thu tiền từng phần. |
| [Use Case Sprint 3](../sprint-3/uml/use-case.mmd) ([draw.io](../sprint-3/uml/use-case.drawio)) | Tác nhân và ca sử dụng Sprint 3. |
| [Activity Sprint 1–2 (PDF)](../closeout/evidence/HT-02_activity.pdf), [Use Case Sprint 1–2 (PDF)](../closeout/evidence/HT-02_use-case.pdf) | Bản xuất của sơ đồ trong `closeout/uml`. |

## Số liệu chốt

Số liệu dưới đây ghi nhận tại `8128fbf`, trước bản bàn giao.

| Hạng mục | Giá trị |
| --- | --- |
| User story | 27 (Sprint 1: 11, Sprint 2: 5, Sprint 3: 11) và 7 quyết định mở rộng QĐ-03–QĐ-09 |
| Bảng dữ liệu | 18 |
| Endpoint nghiệp vụ | 53 |
| Trang giao diện | 11 |
| Test tự động | 307 backend, 112 frontend; CI trên `8128fbf` đạt |
| Pull Request đã merge | 54 |

## Việc còn mở

- Chưa có lượt E2E đủ ma trận trên 20 căn; kịch bản B1–B11 chưa có kết quả bấm tay.
- Chưa đo hiệu năng (mục tiêu ≤ 2 giây chưa được khẳng định).
