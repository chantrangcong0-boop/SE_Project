# Kết quả kiểm thử Sprint 3 · A101

Ngày chạy 11/12/2026. Image local build từ mã ứng dụng Sprint 3 trên `c10524d`, nhánh kiểm thử ghép commit `fc9e899`. Dùng Windows, JDK 25, Node 24, Docker và MySQL 8.4.13 thử riêng. [Lượt kiểm gốc của Tiến Nam](integration-results.md) lưu lịch sử ngày 09/12.

| Phạm vi | Lệnh | Kết quả |
| --- | --- | --- |
| Backend/H2 | `.\mvnw.cmd -B verify` trong `backend/` | 93/93, gồm ca tiền null và phiên đã thu hồi. |
| Frontend | `npm test`, `npm run lint -- --deny-warnings`, `npm run build` trong `frontend/` | 73/73, lint và build API đạt. |
| TC-S3-01–07, 09–11 | `bash scripts/smoke-image.sh ancu:s3-closeout payments-flow` | Đạt. 300.000 → còn 190.000 → từ chối 200.000 → thu nốt 190.000. Hai biên nhận. 401/403/400/404/409 đúng hợp đồng. Dữ liệu giữ nguyên sau lỗi. |
| TC-S3-08 | `bash scripts/smoke-image.sh ancu:s3-closeout payments-race` | Đạt trên MySQL. Hai phiên gửi 300.000 với hai mã khác nhau. Một 201, một 409, số đã thu 300.000 và còn nợ 190.000. |
| Giao diện | `bash scripts/smoke-image.sh ancu:s3-closeout payments-browser` | Đạt trên Edge Chromium. Kế toán ghi hai lần; UI chặn tiền vượt nợ; BQL xem được hai biên nhận và không có nút ghi. Bộ chạy tạo ảnh theo từng bước. |

Các lệnh ghi thu chỉ chạy trên DB dùng một lần. Với URL dành cho người chấm, kết quả kiểm độc lập tại lượt này giới hạn ở trang HTTPS và phản hồi API của phiên khách. Xem [biên bản bàn giao](handover.md).
