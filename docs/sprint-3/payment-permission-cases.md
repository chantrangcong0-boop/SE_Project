# Kiểm quyền và biên số tiền · 3.1.4

Phạm vi là API ghi thu của bản demo đã tích hợp. Đối chiếu [quy tắc](business-rules.md), [hợp đồng ghi](payment-api.md) và [ma trận truy vết](traceability.md).

| Mã | Cách kiểm | Kết quả cần thấy |
| --- | --- | --- |
| TC-S3-05 | POST ghi thu với phiên thiếu, đã thu hồi, BQL và Kế toán. | Thiếu/thu hồi 401, BQL 403, Kế toán hợp lệ 201. Sau các lỗi, đối chiếu nguyên trạng snapshot và giao dịch. |
| TC-S3-06 | Kế toán gửi trường tiền thiếu, null, rỗng, 0, âm, lẻ, sai kiểu hoặc quá giới hạn. | 400 và bảng thanh toán giữ nguyên. |
| TC-S3-02–04 | Ghi 300.000 đồng, thử 200.000 đồng, rồi ghi nốt 190.000 đồng. | 201 → 409 → 201. Ca xung đột giữ lại đúng giao dịch đầu. |
| TC-S3-07 | Gửi lại cùng mã của giao dịch đã ghi. | 409 và chỉ một giao dịch được lưu cho mã đó. |
| TC-S3-10 | BQL và Kế toán đọc công nợ, lịch sử và biên nhận. | Cả hai đọc được, phiên thiếu hoặc đã thu hồi nhận 401. |

- [PaymentWriteApiTest](../../backend/src/test/java/com/example/backend/billing/PaymentWriteApiTest.java) kiểm HTTP và dữ liệu với MockMvc/H2. Tại `backend/` chạy `.\mvnw.cmd -B -Dtest=PaymentWriteApiTest test`.
- [Bộ kiểm HTTP/MySQL](../../tests/api/sprint3_payments.py) chạy qua `bash scripts/smoke-image.sh ancu:ci payments-flow` với DB thử riêng. Kiểm đồng thời chạy bằng chế độ `payments-race`.
- [Báo cáo chạy lại](test-results.md) ghi kết quả và phạm vi của từng lớp.
