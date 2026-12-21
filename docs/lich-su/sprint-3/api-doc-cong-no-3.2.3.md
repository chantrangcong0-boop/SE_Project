# Sprint 3 · Kiểm thử và bàn giao 3.2.3

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

**Trần Thái Minh · 09/12/2026 · Người rà Trang Công Chấn**

Kết quả dưới đây áp dụng cho bản làm việc local trên nhánh `feature/s3-323-payment-read-thai-minh`, nền `f3fb2d8` của [PR migration #19](https://github.com/chantrangcong0-boop/SE_Project/pull/19). Nền này chứa `main` tại `4fde39d`. Bản làm việc có controller, truy vấn, test và tài liệu 3.2.3 chưa commit. Bước HTTP dùng bản sao có thêm matcher GET đề xuất trong [hợp đồng](../../sprint-3/payment-read-api.md#bàn-giao-và-kiểm-thử).

## Kết quả đã chạy

| Kiểm tra | Môi trường và lệnh thực tế | Kết quả |
| --- | --- | --- |
| Test riêng của 3.2.3 | Docker Temurin 25.0.5.1, trong `backend/` chạy `bash ./mvnw -B -Dtest=PaymentReadApiTest test` với H2 2.4.240, chế độ MySQL | **PASS**, 4 test, 0 lỗi. Bao phủ hợp đồng MVC, ba trạng thái, thứ tự thời điểm/ID, tách A101/A102, biên nhận cũ, kỳ/khoản trống, lỗi 400/401/403/404 và snapshot/API Sprint 2. |
| Toàn bộ backend | Cùng môi trường, trong `backend/` chạy `bash ./mvnw -B verify` | **PASS**, 87 test, 0 lỗi, 0 skip. Maven đóng gói JAR thành công. |
| HTTP trên MySQL thật có matcher đề xuất | Từ gốc repo, truyền script kiểm vào `python -B -X utf8 -`. Script chạy Docker MySQL 8.4.13, tạo hai tài khoản demo ngẫu nhiên, dùng tài khoản DB chỉ có SELECT và build bản sao backend đã thêm matcher. Bản script tái chạy trên máy hiện tại nằm ở `tmp/sprint-3-323/verify_payment_read_candidate.py`. | **PASS**. BQL và Kế toán nhận 200 trên cả ba route. Thiếu phiên nhận 401, giao dịch vắng nhận 404. Xem chi tiết bên dưới. |
| Hợp đồng và UML | Từ gốc repo, dùng Mermaid CLI qua `npm.cmd exec --yes --package=@mermaid-js/mermaid-cli -- mmdc` cho `sequence.mmd` và `class.mmd`. Kiểm XML của SVG, 7 khối JSON và link tương đối trong tài liệu bằng Python. | **PASS**. Hai bản SVG được xuất và có nội dung lớp/phương thức tương ứng. |

Ca HTTP với bản sao cho thấy A101 chưa thu, còn 190.000 đồng sau khoản 300.000 đồng và còn 0 sau khoản 190.000 đồng. Hai giao dịch trùng thời điểm vẫn xếp theo ID `21, 22`. A102 có giao dịch riêng `23`. Khi mở lại biên nhận `21`, số còn nợ tại lần thu đó vẫn là 190.000 đồng. Dữ liệu `receivables` và `receivable_payments` giữ nguyên qua các lần đọc. GET Sprint 2 vẫn trả trạng thái snapshot `UNPAID`.

## Điểm chờ tích hợp

- Chấn đối chiếu hợp đồng với Dương/Huấn, gắn ba matcher GET vào `SecurityConfig.java` và rà PR 3.2.3. Nhánh làm việc hiện tại dùng cấu hình từ PR #19, nên chính sách mặc định vẫn từ chối các route mới cho phiên hợp lệ.
- Hiển xác nhận phạm vi demo và nhóm chốt hợp đồng đọc/biên nhận theo [PR #18](https://github.com/chantrangcong0-boop/SE_Project/pull/18). Phép thử MySQL ở trên là bằng chứng của bản sao có matcher. CI và luồng UI trên bản ghép chưa được kiểm trong 3.2.3.
- Khi nộp, mở PR từ nhánh 3.2.3 vào nhánh migration trong lúc PR #19 còn mở, hoặc cập nhật nền và dùng `main` sau khi migration đã vào `main`. Gửi Chấn link PR và phần matcher, gửi Dương/Huấn hợp đồng JSON. Cập nhật trạng thái và link tại tab **Sprint 3**, dòng 20 và các bước 3.2.3.a–c ở dòng 59–61.
