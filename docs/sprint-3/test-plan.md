# Kế hoạch kiểm thử thanh toán Sprint 3 · 3.3.1

Nguyễn Danh Tiến Nam phụ trách kiểm tích hợp. Hiển rà kế hoạch, Công Minh rà kết quả 3.3.2. Nguồn phân công là workbook *Nhập môn CNPM.xlsx*, sheet **Sprint 3** dòng 7, 22–25, 49–57 và **Sprint 3 - Hướng dẫn** dòng 55–63. Các mã AC dưới đây theo bản dự thảo của Huy. Khi Dương bàn giao 3.2.2, Nam đối chiếu lại mã, dữ liệu và kết quả mong đợi trước khi đề nghị nghiệm thu. [AC nguồn](https://github.com/chantrangcong0-boop/SE_Project/blob/bdd275a/docs/sprint-3/user-stories.md) · [Câu hỏi đang mở](https://github.com/chantrangcong0-boop/SE_Project/blob/bdd275a/docs/sprint-3/question-log.md)

## Chuẩn bị dữ liệu

- Dùng MySQL 8 riêng, migration 08 và fixture 09 của Công Minh. Chọn đúng khoản đã phát hành theo kỳ **2026-10**, phí **DEMO-AREA**, căn **A101**, sau đó dùng ID thật từ DB/API. Snapshot là 70 m² × 7.000 đ = **490.000 đ**. Trước mỗi kịch bản ghi, số giao dịch phải bằng 0. [Fixture mong đợi](../../tests/api/fixtures/sprint3-a101.json) · [Migration và seed](https://github.com/chantrangcong0-boop/SE_Project/pull/19)
- Kế toán và BQL dùng hai phiên riêng, với tài khoản demo cấp trên DB thử. Nam chạy UI, HTTP và đối chiếu MySQL. Huy kiểm quyền ở 3.1.4, Chấn kiểm giao dịch ở 3.1.2, Công Minh đối chiếu migration. Ghi log theo TC, SHA ứng viên, môi trường, mã HTTP, số dư và số dòng. Chỉ dùng dữ liệu giả.
- Ca chính dùng cùng một khoản qua từng bước. Ca song song bắt đầu trên **DB mới khác**. Số tiền API là chuỗi đồng nguyên theo contract v0. Kiểm cả hàng snapshot ban đầu, ID các giao dịch, số tiền, thời điểm, người ghi và biên nhận sau mỗi lần từ chối.

## Ca kiểm

| TC-S3 | Điều kiện, thao tác | Kết quả mong đợi | Lớp và chứng cứ | Actual ngày 09/12/2026 |
| --- | --- | --- | --- | --- |
| 01 | Nạp fixture mới, đăng nhập hai vai, chọn kỳ, phí và A101 | Gốc 490.000, DB có 0 giao dịch. Hai vai xem được khoản phát hành | HTTP, SQL, trình duyệt. Ghi mã khoản và số gốc | PASS — Chrome, HTTP và MySQL |
| 02 | Kế toán đối chiếu A101 trên form và gửi 300.000 | HTTP 201, đúng 1 giao dịch. Đã thu 300.000, còn 190.000, PARTIALLY_PAID | UI + API + MySQL trước/sau | PASS HTTP/MySQL. Chờ form trên trang thật |
| 03 | Khi còn 190.000, thử 200.000 trên form và gửi thẳng API. Sau khi trả đủ thử thêm 1 đ | UI báo vượt, API trả 409 theo draft. Đọc lại giữ nguyên hàng, số dư và lịch sử | Ảnh/log UI, HTTP và SQL sau từng lần từ chối | PASS logic form và hai HTTP 409, DB giữ nguyên |
| 04 | Dùng mã yêu cầu mới ghi nốt 190.000, tải lại danh sách và mở A101 | HTTP 201, tổng đã thu 490.000, còn 0, PAID. Đúng hai giao dịch, gốc vẫn 490.000 | UI, HTTP, SQL. Mở lại biên nhận đầu | PASS HTTP/MySQL, chờ thao tác trên trang thật |
| 05 | Gửi lệnh ghi hợp lệ khi thiếu phiên, sau đăng xuất và bằng BQL. Mở trang bằng BQL | 401 khi phiên thiếu/bị thu hồi, 403 với BQL. BQL chỉ xem. Không sinh giao dịch | API, UI, SQL. Huy đối chiếu bộ test quyền | PASS HTTP 401/403 và DB. Quyền hiển thị form còn chờ |
| 06 | A101 còn nợ. Thử tiền rỗng/thiếu trường, 0, âm, lẻ VNĐ và sai kiểu. Sau mỗi lần đọc lại | Form chặn đầu vào sai. HTTP 400 theo contract, không làm tròn, DB giữ nguyên | Form độc lập, HTTP, SQL | PASS form độc lập và HTTP 400, DB giữ nguyên |
| 07 | Sau lần ghi đầu, gửi lại cùng mã và cùng tiền. Gửi lại cùng mã với 1 đ khi khoản còn nợ | Theo draft, cả hai nhận 409, vẫn đúng giao dịch đầu và biên nhận cũ | HTTP, SQL. So cả nội dung hàng cũ | PASS 2 × 409 DUPLICATE_PAYMENT_REQUEST, còn 190.000 |
| 08 | Hai phiên Kế toán, hai mã khác nhau, cùng gửi 300.000 cho A101 mới qua điểm đồng bộ | Theo draft, một 201, một 409, đúng một giao dịch 300.000, còn 190.000 | HTTP đồng thời, MySQL thật và lịch sử sau khi cả hai kết thúc | PASS MySQL thật, một 201 và một 409 |
| 09 | Sau hai lần thu, lần lượt mở cả hai biên nhận bằng mỗi vai. Đối chiếu căn/kỳ/phí/ID/người ghi/thời điểm | Lịch sử tăng theo thời điểm rồi ID. Biên nhận đầu **300.000 / còn 190.000**, biên nhận sau **190.000 / còn 0**. Đọc lại giữ nội dung | UI, API, DB. Thử thêm khoản khác để phát hiện lẫn dữ liệu | PASS hai phiên HTTP, SQL và contract H2. Chờ panel UI |
| 10 | Gọi công nợ, lịch sử, biên nhận bằng hai vai và khi thiếu/hết phiên. Thử cả lịch sử trống | Phiên hợp lệ đọc 200, thiếu/hết phiên 401. Công nợ tách đúng khoản, lịch sử ban đầu rỗng | HTTP có filter thật. Đổi vai trên UI và đọc lại | PASS đọc hai vai, thiếu/thu hồi phiên 401. Chưa kiểm hết TTL tự nhiên |
| 11 | Khi có phiên, dùng ID khoản/giao dịch không tồn tại để ghi, đọc lịch sử và mở biên nhận | 404 theo draft, không có khoản hay giao dịch mới | API, MySQL | PASS ghi/đọc ID thiếu trả 404, fixture giữ nguyên |

## Trình tự nghiệm thu trên màn hình đã ghép

1. Đăng nhập Kế toán. Chọn kỳ 2026-10, phí DEMO-AREA và A101. Đối chiếu 490.000 đ với TC-S3-01.
2. Ghi 300.000 đ. Chờ kết quả, tải lại và mở lịch sử. Đối chiếu một dòng với API và DB. Nhập 200.000 đ, ghi nhận lỗi form. Gửi yêu cầu vượt qua API để kiểm cả lớp máy chủ. Đọc lại vẫn còn 190.000 đ.
3. Ghi 190.000 đ bằng thao tác mới. Sau khi tải lại, chọn từng dòng trong hai dòng lịch sử. Ghi mã biên nhận, tiền của lần thu, số còn nợ tại thời điểm đó. Chuyển sang phiên BQL, kiểm lại hai biên nhận và quyền chỉ đọc.
4. Dùng DB mới cho ca lặp/đồng thời khi cần chạy lại. Nếu một lần gửi mất kết nối, tra lịch sử và mã yêu cầu trước khi thử tiếp. Ghi SHA, TC, expected, actual, owner và link chạy lại vào [báo cáo](integration-results.md). [Ma trận BR → AC → TC](traceability.md)
