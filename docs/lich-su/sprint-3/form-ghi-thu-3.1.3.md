# Sprint 3 · Kiểm thử và bàn giao 3.1.3

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

**Nguyễn Văn Huấn · 10/12/2026 · Người rà Nguyễn Danh Tiến Nam**

Phạm vi: form ghi thu (3.1.3.a), ghép form, lịch sử và biên nhận vào trang Khoản phải thu (3.1.3.b), kiểm frontend và trình duyệt (3.1.3.c). Kết quả dưới đây áp dụng cho mã tại commit `9bf7e2d`, nền `main` tại `c0f6fea` (đã có #28 và #26). Các lượt kiểm chạy trên bản làm việc ngay trước khi commit, mã không đổi sau đó. Đây chưa phải bản ứng viên do Hiển chốt.

## Giao diện sau khi ghép

- Mỗi khoản hiện số phải thu, đã thu, còn nợ và trạng thái.
- Cột **Thanh toán**: Kế toán có nút **Ghi thu** khi còn nợ; cả hai vai trò có nút **Lịch sử**.
- Lịch sử mở ngay dưới bảng; **Xem biên nhận** mở biên nhận của đúng lần thu.
- Sau khi ghi thu, sau lỗi chưa rõ kết quả hoặc 409, và khi bấm **Tải lại** của danh sách, số dư và lịch sử được đọc lại cùng nhau.

Có chỉnh nhỏ trên hai component của Dương (#26): bảng lịch sử dùng kiểu bảng chung và cuộn ngang được; thời điểm đổi từ chuỗi ISO thô sang `giờ:phút ngày/tháng/năm`, vẫn là UTC như nhãn cột.

## Kết quả đã chạy

| Kiểm tra | Môi trường và lệnh | Kết quả |
| --- | --- | --- |
| Lint | `frontend/`, `npm run lint -- --deny-warnings`, Node 22.15.0 | **PASS** |
| Test frontend | `frontend/`, `npm test` | **PASS**, 73 test, 0 lỗi |
| Build | `frontend/`, `npm run build` với `VITE_APARTMENT_DATA_SOURCE=api` | **PASS** |
| Image và smoke CI chạy local | `bash scripts/smoke-image.sh <image> browser` trên Docker, MySQL `mysql:8.4`, Chrome 158 | **PASS**: 8 test API Sprint 1 và kịch bản Chromium Sprint 2 |
| Luồng thu tiền trên trình duyệt | Image build từ mã trên, DB nạp bằng `scripts/provision-docker-demo.sh <image> <container> payments`, Chrome 158 headless | **PASS** 24/24 |

JAR trong image được đóng gói bằng JDK 25 với `-DskipTests`. Test backend không chạy ở lượt này vì nhánh không sửa backend.

Script điều khiển trình duyệt cho dòng cuối là script tạm, không nằm trong repo. Muốn kiểm lại bằng tay, làm theo [kịch bản demo](../../sprint-3/demo-script.md).

## 24 bước trên backend và MySQL thật

- A101 490.000 đ: thu 300.000 còn 190.000; nhập 200000 bị chặn tại form và không có request; thu 190.000 còn 0. Cơ sở dữ liệu có đúng hai lần thu `300000`, `190000`.
- Hai biên nhận khác mã; biên nhận lần 1 vẫn ghi còn nợ 190.000 đ sau khi khoản đã thu đủ.
- BQL thấy số dư, lịch sử và biên nhận, không có nút ghi thu. Gọi thẳng API ghi bằng phiên BQL nhận 403.
- Mất phản hồi sau khi máy chủ đã trả 201: bảng và lịch sử đọc lại được 50.000 đ; gửi lại dùng cùng `clientRequestId`, nhận 409 trùng, form khóa, chỉ có một lần thu.
- Người khác thu trước trong lúc form đang mở: nhận 409 vượt nợ, form và lịch sử hiện số mới, không ghi thêm.
- Đóng lịch sử trả focus về nút đã mở. Ở 1280px hai bảng không phải cuộn ngang. Ở 360px trang không cuộn ngang và biên nhận nằm gọn trong màn hình.

Hai ca mất phản hồi và vượt nợ dùng khoản `DEMO-FIXED` 120.000 đ phát hành thêm trong DB thử.

## Chưa kiểm

- Firefox, Safari, thiết bị di động thật, trình đọc màn hình.
- Hai yêu cầu ghi thu chạy đồng thời trên MySQL (TC-S3-08, Tiến Nam).
- Khoản thuộc kỳ đã đóng: quy tắc chưa chốt (Q-S2-04), giao diện không chặn riêng.
- Bản ứng viên và URL demo.
