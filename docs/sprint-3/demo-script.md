# Kịch bản demo Sprint 3 · A101 thu từng phần

**3.3.4.a · Phụ trách Nguyễn Văn Huấn · Người rà Nguyễn Danh Tiến Nam · Soạn và cập nhật ngày 09/12/2026**

**Trạng thái: bản nháp. Chưa chạy và chưa kiểm trên bản Sprint 3.** Trên `main` mới có API ghi thu ([#23](https://github.com/chantrangcong0-boop/SE_Project/pull/23), hợp đồng v0 ở [payment-api.md](payment-api.md), còn chờ nhóm rà kỹ thuật). Bảng thanh toán (#19), API đọc (#21), form ghi thu (#22) và panel biên nhận (#26) chưa vào `main`, nên chưa có màn hình ghép để chạy kịch bản. Cột "Kết quả cần thấy" là kết quả mong đợi theo các tài liệu nguồn dưới đây, không phải kết quả đã quan sát. Việc kiểm trên URL demo và việc chụp ảnh thuộc 3.3.4.b và 3.3.4.c.

Nguồn: [tracker Sprint 3, dòng 3.3.4](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1649584033&range=A25:M25) · [payment-api.md](payment-api.md) (hợp đồng API ghi thu v0, đã vào `main`) · [PR #18](https://github.com/chantrangcong0-boop/SE_Project/pull/18) (quy tắc ghi thu và bảng A101, dự thảo) · [PR #21](https://github.com/chantrangcong0-boop/SE_Project/pull/21) (hợp đồng đọc công nợ và biên nhận, v0) · [PR #19](https://github.com/chantrangcong0-boop/SE_Project/pull/19) (bảng thanh toán và dữ liệu A101) · [PR #20](https://github.com/chantrangcong0-boop/SE_Project/pull/20) (demo local và Vercel) · [PR #22](https://github.com/chantrangcong0-boop/SE_Project/pull/22) (form ghi thu) · [PR #26](https://github.com/chantrangcong0-boop/SE_Project/pull/26) (panel lịch sử và biên nhận). Khi cập nhật, #23 đã merge; #18, #19, #20, #21, #22 và #26 còn mở.

## Chuẩn bị

1. **Bản chạy.** Lấy URL và cách nhận tài khoản từ Đoàn Công Minh (3.3.5). Công Minh đã soạn cách dựng bản local và phương án Vercel ở #20 (draft, chưa merge), chưa có URL. Chưa có URL thì chưa kiểm được kịch bản. Nếu chạy trên máy cá nhân, làm theo [runbook Sprint 1–2](../closeout/demo-runbook.md) và ghi rõ môi trường trong biên bản.
2. **Dữ liệu.** Dùng khoản A101, kỳ `2026-10`, phí `DEMO-AREA`: 70 m² × 7.000 đ/m² = **490.000 đ**, đã phát hành, chưa thu đồng nào. Không cộng phí `DEMO-FIXED` (120.000 đ) hay khoản A102 vào cùng khoản này.
3. **Hai cửa sổ trình duyệt riêng.** Cửa sổ thứ nhất đăng nhập `demo_ketoan` (Kế toán), cửa sổ thứ hai đăng nhập `demo_bql` (BQL). Phiên nằm trong bộ nhớ, tải lại trang thì phải đăng nhập lại.
4. **Mật khẩu.** Nhận qua kênh riêng. Không ghi vào repo, sheet, ảnh hay log.
5. **Mã commit.** Ghi mã commit của bản đang chạy trước khi thao tác. Hiển chốt bản ứng viên ở 3.3.3.

## Kịch bản chính

Ca chính theo tracker: 490.000 đ, thu 300.000 thì còn 190.000, thử 200.000 thì bị từ chối, thu 190.000 thì còn 0 và có 2 biên nhận.

| Bước | Vai trò | Thao tác và dữ liệu nhập | Lời dẫn | Kết quả cần thấy | Ảnh dự kiến |
| --- | --- | --- | --- | --- | --- |
| 1 | Kế toán | Mở **Khoản phải thu**, chọn kỳ `2026-10` và phí `DEMO-AREA`, tìm dòng A101. | "Khoản A101 của tháng 10 phải thu 490.000 đồng, chưa thu đồng nào." | Phải thu **490.000 đ**, đã thu **0 đ**, còn nợ **490.000 đ**, trạng thái chưa thanh toán (`UNPAID`). Chưa có dòng lịch sử hay biên nhận. | `3.3.4_A101_01` |
| 2 | Kế toán | Mở form ghi thu của A101, nhập **300000**, xác nhận. | "Cư dân đóng trước một phần. Form tự tạo mã yêu cầu cho lần thu này." | Đã thu **300.000 đ**, còn nợ **190.000 đ**, trạng thái thu một phần (`PARTIALLY_PAID`). Lịch sử có 1 dòng, có 1 biên nhận. | `3.3.4_A101_02` |
| 3 | Kế toán | Mở form, nhập **200000**, xác nhận. | "Số này lớn hơn số còn nợ 190.000 đồng nên hệ thống không cho ghi." | Form báo "Số tiền vượt số còn nợ. Nhập tối đa 190.000 đ." và không gửi gì lên máy chủ. Số liệu không đổi: đã thu 300.000 đ, còn nợ 190.000 đ, vẫn 1 giao dịch. | `3.3.4_A101_03` |
| 4 | Kế toán | Mở form, nhập **190000**, xác nhận. | "Thu nốt phần còn lại." | Đã thu **490.000 đ**, còn nợ **0 đ**, đã thanh toán đủ (`PAID`). Có 2 giao dịch, 2 biên nhận. | `3.3.4_A101_04` |
| 5 | Kế toán | Trong lịch sử, mở biên nhận lần 1 rồi biên nhận lần 2. | "Mỗi lần thu có một biên nhận riêng và giữ số liệu của đúng thời điểm thu." | Lần 1: thu 300.000 đ, còn nợ 190.000 đ. Lần 2: thu 190.000 đ, còn nợ 0 đ. Biên nhận lần 1 không đổi dù khoản đã thu đủ. | `3.3.4_A101_05`, `3.3.4_A101_06` |
| 6 | BQL | Ở cửa sổ BQL, mở cùng khoản A101. | "Ban quản lý chỉ xem, không ghi thu." | Thấy số dư, lịch sử và hai biên nhận. **Không có** nút ghi thu. | `3.3.4_A101_07` |

Quyền ghi thu do backend kiểm, không dựa vào nút bị ẩn trên giao diện. Theo hợp đồng v0, BQL gọi API ghi sẽ nhận 403, còn thiếu phiên hoặc phiên đã thu hồi nhận 401. Ca này thuộc việc kiểm quyền (3.1.4) và ca TC-S3-05 của Tiến Nam, không thao tác trong buổi demo.

## Ca kiểm thêm, không đưa vào buổi demo

| Ca | Kết quả dự kiến | Do ai kiểm |
| --- | --- | --- |
| Nhập rỗng, `0`, `-1`, `1,5` | Form báo lỗi và không gửi. Nếu gửi thẳng lên API: 400 `VALIDATION_ERROR`, không có lần thu mới, không tự làm tròn | Form: 3.1.3.a và 3.1.3.c. API: TC-S3-06 (Tiến Nam) |
| Bấm gửi lại cùng một lần thu | Sau lỗi mạng hoặc lỗi 5xx, gửi lại đúng số tiền thì form dùng lại cùng mã yêu cầu. Nếu lần trước đã ghi, API trả 409 `DUPLICATE_PAYMENT_REQUEST`; form khóa ô nhập, báo "đã được ghi trước đó" và chỉ cho đóng | Form: 3.1.3.c. API: TC-S3-07 (Tiến Nam) |
| Hai yêu cầu 300.000 đ khác mã gửi đồng thời | Một 201, một 409 `PAYMENT_EXCEEDS_BALANCE`, đã thu 300.000 đ | TC-S3-08 (Tiến Nam, MySQL thật) |
| Hủy hoặc sửa lần thu đã ghi | **Pending**, chưa có hành vi hay API ([Q-S3-01](https://github.com/chantrangcong0-boop/SE_Project/pull/18)). Không đưa vào demo | Chờ quyết định |

Kết quả của Tiến Nam lấy từ [sổ kết quả tích hợp ngày 09/12](https://github.com/chantrangcong0-boop/SE_Project/blob/fc9e899/docs/sprint-3/integration-results.md): bản ghép thử #19 + #21 + #22 + #23 chạy trên máy của Nam, nhánh chưa có PR hay CI. Tôi chưa chạy lại các ca này. Kết quả của form là lượt kiểm riêng trên Chrome với máy chủ giả, không phải trên trang thật.

## Chạy lại

Mỗi lần thu ghi vào cơ sở dữ liệu, nên một DB chỉ chạy được kịch bản một lần. Muốn chạy lại, dựng DB sạch bằng runner của 3.3.5. Không xóa giao dịch bằng tay.

## Chỗ chưa chốt

| Mục | Hiện trạng | Ảnh hưởng tới kịch bản |
| --- | --- | --- |
| Màn hình Sprint 3 | Form ghi thu có ở #22 nhưng chưa gắn trang: tiêu đề "Ghi nhận thu tiền", ô "Số tiền thu (đồng)", nút "Hủy" và "Xác nhận thu". Nút mở form trên dòng khoản, số dư trên bảng và panel biên nhận chưa vào `main`; tên và vị trí là dự kiến | Sửa lại theo giao diện thật sau khi 3.1.3.b ghép xong |
| Nơi hiện cảnh báo vượt nợ ở bước 3 | Form chặn trước khi gửi. Nếu số còn nợ vừa đổi vì người khác thu, API trả 409 `PAYMENT_EXCEEDS_BALANCE` và form báo chưa ghi khoản nào | Buổi demo chỉ chạy nhánh đầu |
| Hợp đồng API | `payment-api.md` v0 đã vào `main` nhưng ghi "chờ nhóm rà kỹ thuật". Hợp đồng đọc ở #21 còn là nháp | Lời dẫn không nêu mã lỗi cụ thể |
| Quy tắc và quyền | Bản nháp ở PR #18 vẫn Pending (Q-S3-01 đến 03). `payment-api.md` ghi người yêu cầu xác nhận Hiển đã duyệt phạm vi demo cho ghi thu từng phần và quyền demo | Không nói là quy tắc đã chốt |
| Mã commit demo | Chưa chốt | Điền sau khi Hiển chốt bản ứng viên |

## Việc còn lại

- [ ] Đối chiếu tên nút và thông báo với giao diện thật khi 3.1.3.b ghép xong.
- [ ] Chạy thử toàn bộ kịch bản trên URL hoặc DB của Công Minh, ghi ngày, mã commit, môi trường và kết quả thực tế.
- [ ] Chụp 7 ảnh dự kiến (3.3.4.b) trên đúng mã commit và bỏ thông tin tài khoản khỏi ảnh.
- [ ] Tiến Nam rà theo checklist 3.3.4.a.
