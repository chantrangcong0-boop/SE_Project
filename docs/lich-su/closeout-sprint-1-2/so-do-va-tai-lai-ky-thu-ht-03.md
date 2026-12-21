# Bàn giao HT.03 và kết quả rà HT.06, HT.08

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Trần Thái Minh · 06/12/2026 · Sprint 1–2

## HT.03 · Sơ đồ phát hành và ca tải lại kỳ thu

**Chờ Trang Công Chấn rà** ở [Draft PR #10](https://github.com/chantrangcong0-boop/SE_Project/pull/10). Baseline đối chiếu trong bảng phân công là `1c86dc7`. Bản nguồn ứng dụng khi bắt đầu là `e806428c6a22d6218dc3cecaad03f85d5628ede6`. Hai ảnh dưới đây lấy từ lần chạy CI tại commit `5004a377deb7089385a9ca63b1351f6cf91439d2`. [CI run 47617992715](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/47617992715)

| Đầu ra | Vị trí |
| --- | --- |
| Sơ đồ thứ tự xem trước và phát hành | [Nguồn Mermaid](../../final/uml/sequence.mmd) · [PDF](../evidence/ht-03/HT-03_sequence.pdf) |
| Sơ đồ lớp xử lý khoản phải thu | [Nguồn Mermaid](../../final/uml/class.mmd) · [PDF](../evidence/ht-03/HT-03_class.pdf) |
| Ca hồi quy hai phiên BQL | [Kịch bản Chromium](../../../tests/api/sprint2-browser.mjs) |
| Phiên B thấy lỗi và nút **Đóng và tải lại** | [Ảnh trước khi tải lại](../evidence/ht-03/HT-03_scope-conflict.png) |
| Phiên B mở lại và thấy A101 đã được chọn | [Ảnh sau khi tải lại](../evidence/ht-03/HT-03_scope-reloaded.png) |

### Phiếu kiểm HT.03.2

- Tiền đề gồm MySQL 8.4 tạm, Chromium và dữ liệu giả. Hai phiên BQL cùng mở kỳ **2027-01**, phí **S2-UI**, phạm vi ban đầu **A101, A102**.
- Phiên A bỏ A102 rồi lưu. Phiên B bỏ A101 trong biểu mẫu cũ và bấm lưu. API trả `409 PERIOD_SCOPE_CHANGED`.
- Giao diện hiện “Phạm vi kỳ thu đã được cập nhật. Hãy tải lại trước khi sửa.” và thay **Lưu phạm vi** bằng **Đóng và tải lại**.
- Sau khi bấm nút và mở lại biểu mẫu, phạm vi đã lưu chỉ gồm A101. Sau khi tải lại danh sách, tiêu điểm bàn phím quay lại nút **Sửa phạm vi**. Ca TC-S2-14 trong cùng lần chạy xác nhận Kế toán không có nút sửa và API trả `403` khi thử ghi.
- Thông báo hiện hành đã chỉ được bước tiếp theo, nên đầu ra là ca hồi quy trình duyệt. Phần quyền sửa kỳ theo hành vi demo Sprint 2. [Question Log](../../sprint-2/question-log.md#q-s2-06)

| Lệnh hoặc thao tác | Môi trường | Kết quả |
| --- | --- | --- |
| `npm ci --prefer-offline` | `frontend/`, PowerShell, Node 24.16.0 | PASS |
| `npm test` | `frontend/` | PASS · 38/38 |
| `npm run lint -- --deny-warnings` | `frontend/` | PASS |
| `npm run build` với `VITE_APARTMENT_DATA_SOURCE=api` | `frontend/`, gói theo lockfile | PASS |
| Render Mermaid ra PDF | Mermaid 11.12.0, Chrome headless | PASS · 2 sơ đồ |
| `bash scripts/smoke-image.sh ancu:ci browser` | GitHub Actions, MySQL 8.4 tạm, Chromium | PASS · HT.03.2, TC-S2-14 và các ca Sprint 2 trong runner |

## HT.06 · Đã rà ảnh

Đã mở **7 ảnh chính và 1 ảnh gốc**. Ảnh 04 cho thấy A101 **490.000 đ** và tổng kỳ **927.500 đ**. Ảnh 05 thể hiện rõ hai số này và dữ liệu lúc phát hành gồm **70 m²**, **7.000 đ/m²**, thời điểm phát hành và tài khoản #2. Ảnh 06 thể hiện phát hành lặp bị từ chối, với hai khoản và tổng kỳ giữ nguyên. Ảnh 03 và 07 cho thấy khác biệt giữa Kế toán và BQL. Nút **Xóa căn hộ** của BQL ở ảnh 07 bị vô hiệu hóa do có cư dân. SHA được đối chiếu qua hồ sơ và nguồn CI. [Hồ sơ HT.06](presentation-evidence.md) · [Phản hồi trên PR #9](https://github.com/chantrangcong0-boop/SE_Project/pull/9#issuecomment-7452980514)

## HT.08 · Chuẩn bị đối chiếu, chờ tài liệu của Chấn

Chưa có PR HT.08 hoặc tệp `docs/closeout/design-patterns.md` trong bản GitHub đã kiểm. Các căn cứ dưới đây hỗ trợ rà khi Chấn gửi tài liệu.

| Mẫu | Căn cứ trong source |
| --- | --- |
| MVC | [ApartmentController](../../../backend/src/main/java/com/example/backend/apartment/ApartmentController.java) xử lý HTTP và gọi [ApartmentService](../../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java). [ApartmentDetailPage](../../../frontend/src/pages/ApartmentDetailPage.jsx) trình bày dữ liệu trên React. |
| Repository | [ApartmentRepository](../../../backend/src/main/java/com/example/backend/apartment/ApartmentRepository.java) và [ResidentRepository](../../../backend/src/main/java/com/example/backend/apartment/ResidentRepository.java) mở rộng `JpaRepository` và được service dùng để truy cập dữ liệu. |
| Singleton | `@Service` trên [ReceivableService](../../../backend/src/main/java/com/example/backend/billing/ReceivableService.java) dùng phạm vi bean singleton mặc định của Spring trong mỗi application context. |
| Strategy | [FeeCalculation.amount()](../../../backend/src/main/java/com/example/backend/billing/FeeCalculation.java) chọn `fixed` hoặc `per_m2` bằng `switch`. Chưa thấy các đối tượng chiến lược có thể hoán đổi trong phần tính phí này. |
| Observer | [authSession.js](../../../frontend/src/auth/authSession.js) quản lý listener qua `subscribe()` và gọi listener khi `publish()` đổi trạng thái. [App.jsx](../../../frontend/src/App.jsx) đăng ký qua `useSyncExternalStore`. |

## Cập nhật bảng phân công

| Ô | Nội dung |
| --- | --- |
| I7, I32:I34 | `Chờ review` |
| J7, J32:J34 | PR #10 và báo cáo này |
| J10 | Phản hồi đã rà ảnh trên PR #9 |
| J12 | Chờ Trang Công Chấn gửi PR HT.08 để đối chiếu bảng với source |
