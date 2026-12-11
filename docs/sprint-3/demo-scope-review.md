# Phạm vi demo Sprint 3 · Rà ngày 11/12/2026

Đối chiếu [PR #18](https://github.com/chantrangcong0-boop/SE_Project/pull/18), [PR #25](https://github.com/chantrangcong0-boop/SE_Project/pull/25), [API ghi](payment-api.md), [API đọc](payment-read-api.md) và [migration 08](../../database/08_sprint3_payments.sql). Hai PR tài liệu đã vào repo để nhóm dùng chung. Các điểm sau mô tả hành vi đã tích hợp trong phạm vi demo.

| Điểm rà | Phạm vi nghiệm thu demo |
| --- | --- |
| Quyền | Kế toán ghi và đọc. BQL đọc số dư, lịch sử và biên nhận. Phiên thiếu hoặc đã thu hồi nhận 401; BQL ghi nhận 403. |
| Định danh | Dùng ID của khoản đã phát hành. Tiền phải thu gốc và trạng thái cũ của bảng `receivables` giữ nguyên. |
| A101 | Kỳ 2026-10, phí DEMO-AREA, gốc 490.000 đồng. Thu 300.000 đồng, còn 190.000 đồng. Từ chối 200.000 đồng, sau đó thu 190.000 đồng và có hai biên nhận. |
| Gửi lại | Mã yêu cầu đã ghi trả 409 và giữ nguyên giao dịch. Mỗi lần thu hợp lệ có một mã biên nhận. |
| Biên nhận | Số ghi trên biên nhận giữ theo thời điểm giao dịch. Biên nhận đầu vẫn thể hiện còn 190.000 đồng sau khi thu đủ. |

Quyền nghiệp vụ chính thức, khóa theo hộ/căn, chính sách kỳ đã đóng và hủy/sửa/hoàn thu tiếp tục theo [Question Log](question-log.md). Nội dung này không thay thế quyết định của người có thẩm quyền về dữ liệu thật.
