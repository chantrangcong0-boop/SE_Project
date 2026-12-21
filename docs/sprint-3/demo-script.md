# Kịch bản demo Sprint 3 · A101 thu từng phần

**3.3.4.a · Phụ trách Nguyễn Văn Huấn · Người rà Nguyễn Danh Tiến Nam · Soạn 09/12/2026, cập nhật 10/12/2026**

**Trạng thái 11/12/2026.** Form, lịch sử và biên nhận đã ghép vào trang Khoản phải thu. Các bước 1–6 đã chạy trên backend và MySQL local ngày 10/12/2026 ([kết quả](../lich-su/sprint-3/form-ghi-thu-3.1.3.md), [ảnh](presentation-evidence.md)). Công Minh đã bàn giao [URL demo](https://ancu.vercel.app) với mốc `7a6183c`. Xem [biên bản](handover.md) để biết phần đã kiểm độc lập và cách nhận tài khoản.

Nguồn: [tracker Sprint 3, dòng 3.3.4](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1649584033&range=A25:M25) · [payment-api.md](payment-api.md) (API ghi thu v0) · [payment-read-api.md](payment-read-api.md) (API đọc công nợ và biên nhận) · [data-design.md](data-design.md) · [PR #18](https://github.com/chantrangcong0-boop/SE_Project/pull/18) (quy tắc ghi thu và bảng A101, dự thảo) · [PR #20](https://github.com/chantrangcong0-boop/SE_Project/pull/20) (demo local và Vercel, draft). Ngày 10/12, #19, #21 (qua #29), #22, #23, #26 và #28 đã vào `main`; #18, #20 và #25 còn draft.

**Bản 2.0 (D-05).** Lịch sử và biên nhận hiển thị giờ Việt Nam. Ảnh và các bước ghi nhận ở bản Sprint 3 bên dưới dùng UTC.

## Chuẩn bị

1. **Bản chạy.** Lấy cách nhận tài khoản từ Đoàn Công Minh (3.3.5). Khi diễn tập ghi tiền, dùng image đã kiểm và DB Docker mới để dành dữ liệu online cho người chấm.
2. **Dữ liệu.** Nạp bằng `scripts/provision-docker-demo.sh IMAGE MYSQL_CONTAINER payments` trên container trống. Khoản dùng là A101, kỳ `2026-10`, phí `DEMO-AREA`: 70 m² × 7.000 đ/m² = **490.000 đ**, đã phát hành, chưa thu đồng nào. Không cộng phí `DEMO-FIXED` (120.000 đ) hay khoản A102 vào cùng khoản này.
3. **Hai cửa sổ trình duyệt riêng.** Cửa sổ thứ nhất đăng nhập `demo_ketoan` (Kế toán), cửa sổ thứ hai đăng nhập `demo_bql` (BQL). Phiên nằm trong bộ nhớ, tải lại trang thì phải đăng nhập lại.
4. **Mật khẩu.** Nhận qua kênh riêng. Không ghi vào repo, sheet, ảnh hay log.
5. **Mã commit.** Ghi mã commit của bản đang chạy trước khi thao tác. Hiển chốt bản ứng viên ở 3.3.3.

## Kịch bản chính

Ca chính theo tracker: 490.000 đ, thu 300.000 thì còn 190.000, thử 200.000 thì bị từ chối, thu 190.000 thì còn 0 và có 2 biên nhận.

| Bước | Vai trò | Thao tác và dữ liệu nhập | Lời dẫn | Kết quả cần thấy | Ảnh dự kiến |
| --- | --- | --- | --- | --- | --- |
| 1 | Kế toán | Mở **Khoản phải thu**, chọn kỳ `2026-10`, tìm dòng A101 · `DEMO-AREA`, bấm **Lịch sử**. | "Khoản A101 của tháng 10 phải thu 490.000 đồng, chưa thu đồng nào." | Số phải thu **490.000 đ**, Đã thu **0 đ**, Còn nợ **490.000 đ**, "Chưa thanh toán". "Khoản này chưa có giao dịch thanh toán." | `3.3.4_A101_01` |
| 2 | Kế toán | Bấm **Ghi thu**, nhập **300000**, bấm **Xác nhận thu**. | "Cư dân đóng trước một phần. Form tự tạo mã yêu cầu cho lần thu này." | Thông báo "Đã ghi thu 300.000 đ…" kèm mã biên nhận. Đã thu **300.000 đ**, Còn nợ **190.000 đ**, "Thanh toán một phần". Lịch sử tự hiện 1 dòng. | `3.3.4_A101_02` |
| 3 | Kế toán | Bấm **Ghi thu**, nhập **200000**, bấm **Xác nhận thu**. Xem xong bấm **Hủy**. | "Số này lớn hơn số còn nợ 190.000 đồng nên hệ thống không cho ghi." | Form báo "Số tiền vượt số còn nợ. Nhập tối đa 190.000 đ." và không gửi gì lên máy chủ. Vẫn đã thu 300.000 đ, còn nợ 190.000 đ, 1 giao dịch. | `3.3.4_A101_03` |
| 4 | Kế toán | Bấm **Ghi thu**, nhập **190000**, bấm **Xác nhận thu**. | "Thu nốt phần còn lại." | Đã thu **490.000 đ**, Còn nợ **0 đ**, "Đã thanh toán đủ", không còn nút Ghi thu. Lịch sử có 2 dòng. | `3.3.4_A101_04` |
| 5 | Kế toán | Trong lịch sử, bấm **Xem biên nhận** ở dòng 1, **Đóng**, rồi dòng 2. | "Mỗi lần thu có một biên nhận riêng và giữ số liệu của đúng thời điểm thu." | Lần 1: tiền lần thu 300.000 đ, còn nợ sau lần này 190.000 đ. Lần 2: 190.000 đ, còn 0 đ. Biên nhận lần 1 không đổi dù khoản đã thu đủ. Thời điểm hiển thị theo UTC. | `3.3.4_A101_05`, `3.3.4_A101_06` |
| 6 | BQL | Ở cửa sổ BQL, mở cùng khoản A101, bấm **Lịch sử**. | "Ban quản lý chỉ xem, không ghi thu." | Thấy số dư, lịch sử và hai biên nhận. **Không có** nút Ghi thu. | `3.3.4_A101_07` |

Quyền ghi thu do backend kiểm, không dựa vào nút bị ẩn trên giao diện. Theo hợp đồng v0, BQL gọi API ghi sẽ nhận 403, còn thiếu phiên hoặc phiên đã thu hồi nhận 401. Ca này thuộc việc kiểm quyền (3.1.4) và ca TC-S3-05 của Tiến Nam, không thao tác trong buổi demo.

## Ca kiểm thêm, không đưa vào buổi demo

| Ca | Kết quả dự kiến | Do ai kiểm |
| --- | --- | --- |
| Nhập rỗng, `0`, `-1`, `1,5` | Form báo lỗi và không gửi. Nếu gửi thẳng lên API: 400 `VALIDATION_ERROR`, không có lần thu mới, không tự làm tròn | Form: 3.1.3.a và 3.1.3.c. API: TC-S3-06 (Tiến Nam) |
| Bấm gửi lại cùng một lần thu | Sau lỗi mạng hoặc lỗi 5xx, gửi lại đúng số tiền thì form dùng lại cùng mã yêu cầu. Nếu lần trước đã ghi, API trả 409 `DUPLICATE_PAYMENT_REQUEST`; form khóa ô nhập, báo "đã được ghi trước đó" và chỉ cho đóng | Đã kiểm trên backend local ở 3.1.3.c. API: TC-S3-07 (Tiến Nam) |
| Hai yêu cầu 300.000 đ khác mã gửi đồng thời | Một 201, một 409 `PAYMENT_EXCEEDS_BALANCE`, đã thu 300.000 đ | TC-S3-08 (Tiến Nam, MySQL thật) |
| Hủy lần thu đã ghi | Đã chốt ở [Q-S3-01](decision-log.md#q-s3-01): Kế toán bấm **Hủy lần thu** trong lịch sử, nhập lý do; lịch sử hiện "Đã hủy", số đã thu giảm. Xem bước B7 ở phần bổ sung | TC-BM-14 (Tiến Nam) |

Các ca TC-S3 là của Tiến Nam, xem [sổ kết quả tích hợp ngày 09/12](https://github.com/chantrangcong0-boop/SE_Project/blob/fc9e899/docs/sprint-3/integration-results.md); tôi không chạy lại các ca đó. Phần tôi đã kiểm nằm ở [verification-3.1.3.md](../lich-su/sprint-3/form-ghi-thu-3.1.3.md).

## Chạy lại

Mỗi lần thu ghi vào cơ sở dữ liệu, nên một DB chỉ chạy được kịch bản một lần. Muốn chạy lại, dựng DB sạch bằng runner của 3.3.5. Không xóa giao dịch bằng tay.

## Chỗ chưa chốt

| Mục | Hiện trạng | Ảnh hưởng tới kịch bản |
| --- | --- | --- |
| Chỗ mở lịch sử | Lịch sử mở ngay dưới bảng, tiêu đề ghi căn hộ và loại phí | Khi demo, cuộn xuống sau khi bấm Lịch sử |
| Nơi hiện cảnh báo vượt nợ ở bước 3 | Form chặn trước khi gửi. Nếu số còn nợ vừa đổi vì người khác thu, API trả 409 `PAYMENT_EXCEEDS_BALANCE` và form báo chưa ghi khoản nào | Buổi demo chỉ chạy nhánh đầu |
| Hợp đồng API | `payment-api.md` và `payment-read-api.md` đã vào `main` nhưng còn là v0/chờ nhóm rà | Lời dẫn không nêu mã lỗi cụ thể |
| Quy tắc và quyền | Bản nháp ở PR #18 vẫn Pending (Q-S3-01 đến 03). `payment-api.md` ghi người yêu cầu xác nhận Hiển đã duyệt phạm vi demo cho ghi thu từng phần và quyền demo | Không nói là quy tắc đã chốt |
| Mã commit demo | Chưa chốt | Điền sau khi Hiển chốt bản ứng viên |

## Việc còn lại

- [x] Đối chiếu tên nút và thông báo với giao diện thật (10/12).
- [ ] Chạy toàn bộ kịch bản trên URL của Công Minh, ghi vào [handover](handover.md).
- [x] Chụp 7 ảnh trên bản local (10/12). Chụp lại khi có SHA ứng viên.
- [ ] Tiến Nam rà theo checklist 3.3.4.a.

## Phần bổ sung · HT3.18

**Phụ trách Tạ Đức Hiển · Soạn 12/12/2026.** Chạy sau kịch bản chính, trên DB dựng với dữ liệu demo `ht3` (`scripts/start-local.ps1 -Ht3DemoData` hoặc chế độ `ht3` của `provision-docker-demo.sh`). Quyết định ở [QĐ-03 đến QĐ-09](decision-log.md#qd-03), API ở [bluemoon-api.md](bluemoon-api.md), ca kiểm ở [bluemoon-test-cases.md](bluemoon-test-cases.md). Cột "Kết quả cần thấy" là mong đợi; chỉ ghi đã chạy sau khi diễn tập thật.

| Bước | Vai trò | Thao tác | Kết quả cần thấy |
| --- | --- | --- | --- |
| B1 | BQL | **Căn hộ** → A101. Thêm cư dân, nhập giới tính, ngày sinh, CCCD 12 số, quan hệ "Con". | Thẻ cư dân hiện thông tin, CCCD chỉ hiện 4 số cuối. Mục **Lịch sử biến động nhân khẩu** có dòng "Chuyển đến". |
| B2 | BQL | Ở A101, mục **Tạm trú, tạm vắng** → **Khai báo mới**, loại Tạm vắng, lý do "Công tác". | Bảng hiện khai báo "Đang hiệu lực"; lịch sử có dòng "Đăng ký tạm vắng". |
| B3 | BQL | Mục **Phương tiện** → **Đăng ký xe**, xe máy biển `29X1-55555`. | Số xe đang gửi của A101 tăng 1. |
| B4 | BQL | **Kỳ thu** → tạo kỳ mới với phí GUI-XE-MAY và DIEN cho vài căn có xe. | Kỳ hiện đủ hai phí. |
| B5 | Kế toán | **Khoản phải thu** → chọn kỳ vừa tạo, phí GUI-XE-MAY → **Xem trước** → phát hành. | Mỗi căn = số xe máy × 70.000 đ; căn không có xe nằm trong mục "không phát sinh tiền". |
| B6 | Kế toán | Chọn phí DIEN, nhập chỉ số từng căn → **Lưu chỉ số** → **Xem trước** → phát hành. | Tiền = chỉ số × 3.500 đ, làm tròn đồng. Sau khi phát hành, ô chỉ số không sửa được. |
| B7 | Kế toán | Ghi thu một khoản, mở **Lịch sử** → **Hủy lần thu**, lý do "Ghi nhầm". Mở biên nhận → **In phiếu thu**. | Lịch sử hiện "Đã hủy", số đã thu giảm, biên nhận ghi **ĐÃ HỦY**. Bản in chỉ có nội dung biên nhận. |
| B8 | BQL rồi Kế toán | **Quỹ đóng góp**: BQL mở đợt mới; Kế toán ghi nhận 2 khoản; BQL **Kết thúc đợt**. | Tổng và số căn tăng đúng; sau khi kết thúc không còn form ghi nhận. |
| B9 | BQL | **Kỳ thu** → **Đóng kỳ** ở kỳ vừa dùng, xác nhận trong hộp thoại. | Kỳ chuyển "Đã đóng", không còn nút sửa phạm vi. |
| B10 | Cả hai | **Báo cáo** → **Thống kê**, bấm **Tải lại**. | Số nhân khẩu, tạm vắng, xe, tỷ lệ đã thu và tổng đóng góp khớp các bước trên. |
| B11 | Kế toán | Menu tài khoản ở góc trên → **Đổi mật khẩu**, nhập mật khẩu hiện tại, mật khẩu mới và nhập lại. | Báo đã đổi, phải đăng nhập lại bằng mật khẩu mới. Làm bước này cuối cùng và chỉ trên DB diễn tập. |
