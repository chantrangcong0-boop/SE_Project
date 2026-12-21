# Biên bản Sprint Review 3 · 11/12/2026

Phạm vi nghiệm thu kỹ thuật là ghi nhận thanh toán từng phần trên khoản đã phát hành, xem công nợ, lịch sử và hai biên nhận theo từng lần thu. [Phạm vi demo đã rà](demo-scope-review.md)

## Kết quả theo đầu việc

| Việc | Kết quả và minh chứng |
| --- | --- |
| 3.1.1 | Quy tắc, story, use case và Question Log đã đưa vào repo. Các chính sách còn mở giữ nguyên trong [Question Log](question-log.md). |
| 3.1.2 | Hợp đồng và API ghi đã merge PR #23; Strategy vào qua PR #24. [Hợp đồng](payment-api.md) |
| 3.1.3 | Form và trang Khoản phải thu đã ghép qua PR #22/#28/#30. [Kiểm giao diện](../lich-su/sprint-3/form-ghi-thu-3.1.3.md) |
| 3.1.4 | Có ma trận và ca kiểm quyền, biên tiền, dữ liệu giữ nguyên sau lỗi. [Bảng ca](payment-permission-cases.md) |
| 3.2.1 | ERD, migration 08 và fixture thử trong PR #19. [Thiết kế](data-design.md) |
| 3.2.2 | AC, hợp đồng biên nhận, wireframe và UML vào qua PR #25. [Tiêu chí](acceptance.md) |
| 3.2.3 | API đọc và Sequence/Class của Thái Minh vào main qua PR #29. [Hợp đồng đọc](payment-read-api.md) |
| 3.2.4 | Lịch sử và biên nhận đã vào qua PR #26 và ghép ở PR #30. |
| 3.3.1 | Test Plan và bảng truy vết của Tiến Nam đã vào PR #31. [Truy vết](traceability.md) |
| 3.3.2 | Đã chạy lại flow và đồng thời trên MySQL thử. [Kết quả cả ba lớp](test-results.md) |
| 3.3.3 | Gói kỹ thuật dùng bản demo online `7a6183c` theo báo cáo Công Minh, có [CI bản demo](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48514361319). [Đóng góp](contributions.md) |
| 3.3.4 | Có kịch bản, ảnh kiểm local và hồ sơ. Kiểm độc lập truy cập HTTPS đạt. Phần đăng nhập hai vai trò qua URL chờ nhận tài khoản riêng. [Biên bản](handover.md) |
| 3.3.5 | Setup local và Vercel/Railway đã bàn giao, cấu hình vào PR #20. [Báo cáo môi trường](../van-hanh/trien-khai-online.md) |

## Nghiệm thu A101 và phần còn mở

MySQL xác nhận số phải thu gốc **490.000 đồng** được giữ nguyên. Thu lần đầu **300.000 đồng** còn **190.000 đồng**. Thử **200.000 đồng** bị từ chối, thu nốt **190.000 đồng** và còn nợ **0 đồng**. Hai biên nhận có mã riêng và số dư tại lần ghi. [Báo cáo kiểm thử](test-results.md)

URL demo dành cho người chấm giữ A101 chưa thu. Dùng dữ liệu thử riêng khi chạy lại ca ghi. Quyền chính thức, định danh theo hộ, kỳ đóng và hủy/sửa/hoàn thu tiếp tục ghi ở Question Log.
