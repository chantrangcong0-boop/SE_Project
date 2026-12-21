# Hướng dẫn đánh giá cho kiểm thử viên

Mục tiêu là tìm lỗi mà nhóm chưa biết trong bản 2.0, nhất là lỗi về tiền, quyền và dữ liệu.

## 1. Chuẩn bị

- Bản cần kiểm: nhánh `release/v2.0`. Ghi mã commit vào mọi báo cáo.
- Dựng theo [Chạy local](../van-hanh/chay-local.md) với `-Ht3DemoData`, hoặc dùng máy nhóm đã dựng. Giao diện ở <http://localhost:5173>, API ở <http://localhost:8080/api/v1>.
- Chỉ kiểm trên bản local. Không kiểm phá hoại hoặc kiểm tải trên bản online.
- Đọc nhanh [SRS](../final/SRS.md), [mục lục API](../final/API.md) và [quyết định của bản 2.0](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) để biết hành vi đúng.
- **Kiểm xong mới đọc** [Giới hạn đã biết](../final/GIOI_HAN.md), để không bị định hướng. Lỗi trùng với trang đó vẫn nên ghi nếu bạn tìm được ca tái hiện khác.

Hành vi cố ý, không phải lỗi: tải lại trang thì mất phiên; phiên hết hạn sau 30 phút; đăng nhập quá 30 lần/phút từ một máy trả `429`; cư dân không có tài khoản; không có thanh toán online và không mở lại kỳ đã đóng.

## 2. Phạm vi nên kiểm

Các ca dưới là điểm xuất phát. Hãy tự nghĩ thêm ca biên.

### Tiền (ưu tiên cao nhất)

| # | Ca | Kết quả đúng |
| --- | --- | --- |
| T1 | A101 phải thu 490.000 đ: thu 300.000, thử thu 200.000, rồi thu 190.000 | Còn 190.000; lần 200.000 bị từ chối; còn 0 |
| T2 | Nhập `500.000`, rồi `1.5`, `30,5`, `500000.00`, số âm, 0, để trống | Chỉ số nguyên, hoặc dấu chấm nhóm đúng 3 chữ số, được nhận |
| T3 | Bấm xác nhận thu nhiều lần liên tiếp; ngắt mạng lúc đang gửi rồi gửi lại | Không ghi hai lần cùng một lần thu |
| T4 | Hai tài khoản Kế toán cùng thu hết một khoản ở hai trình duyệt | Không bao giờ thu vượt số phải thu |
| T5 | Hủy một lần thu, xem lại lịch sử, biên nhận, công nợ, báo cáo, thống kê | Số ở mọi nơi khớp nhau; biên nhận ghi **ĐÃ HỦY** |
| T6 | Mở biên nhận, hủy ở tab khác, rồi in bằng nút, Ctrl+P và menu trình duyệt | Không in ra phiếu cũ thiếu dấu hủy |
| T7 | Đổi đơn giá sau khi đã phát hành | Khoản đã phát hành giữ nguyên số cũ |

### Quyền và phiên

| # | Ca | Kết quả đúng |
| --- | --- | --- |
| Q1 | Gọi API không kèm token | `401` |
| Q2 | Dùng token Kế toán gọi API chỉ dành cho BQL, và token BQL gọi API ghi thu | `403`, dữ liệu không đổi |
| Q3 | Đăng xuất, đổi mật khẩu hoặc bị khóa, rồi dùng lại token cũ | `401` |
| Q4 | BQL tự khóa mình; hai BQL khóa nhau cùng lúc | Luôn còn ít nhất một BQL hoạt động |
| Q5 | Đọc cư dân qua API | CCCD chỉ trả 4 số cuối |

Lấy token bằng `POST /api/v1/auth/login` với `username` và `password`, rồi gửi header `Authorization: Bearer <accessToken>`.

### Dữ liệu và đồng thời

| # | Ca | Kết quả đúng |
| --- | --- | --- |
| D1 | Hai phiên cùng sửa một căn, một cư dân, một đơn giá hoặc phạm vi kỳ | Người lưu sau nhận `409 STALE_DATA`, nội dung đang nhập còn nguyên |
| D2 | Ngày chuyển đến, chuyển đi, đăng ký xe, thôi gửi sau hôm nay | Bị từ chối |
| D3 | Cư dân chuyển đi khi còn khai báo tạm trú/tạm vắng mở hoặc chưa bắt đầu | Khai báo kết thúc, lịch sử ghi nhất quán |
| D4 | Trùng CCCD, trùng biển số (khác dấu chấm, gạch), hai chủ hộ một căn | Bị từ chối |
| D5 | Dán chuỗi quá dài, nhiều khoảng trắng, ký tự đặc biệt vào mọi ô nhập | Báo lỗi rõ; không lặng lẽ cắt rồi lưu sai |

### Giao diện và luồng

- Độ rộng 375, 768, 1024 và 1280 px: không tràn, không che nút, không cắt số tiền hoặc tên.
- Chỉ dùng bàn phím: đi được hết luồng thu tiền, đóng được hộp thoại, thấy rõ đang chọn gì.
- Mạng chậm hoặc đứt (DevTools → Network): không báo thành công giả, không mất nội dung đang nhập.
- Bản in và PDF khổ A4, A5 dọc: đủ cột, đủ chữ.
- Chrome, Firefox và Safari hoặc Edge nếu có. Nhóm mới kiểm tự động trên Chromium.

## 3. Mức lỗi

| Mức | Nghĩa |
| --- | --- |
| P0 | Chặn demo, hỏng dữ liệu, sai tiền, lộ dữ liệu hoặc sai phân quyền |
| P1 | Chức năng chính chạy sai |
| P2 | Ca biên, thông báo sai, tài liệu lệch code |
| P3 | Lỗi nhỏ về giao diện hoặc hiển thị |

## 4. Mẫu báo lỗi

```text
Tiêu đề:
Mức (P0–P3):
Commit đang chạy:
Trình duyệt, hệ điều hành, độ rộng màn hình:
Vai trò đăng nhập:
Các bước tái hiện (từ lúc đăng nhập):
Kết quả thực tế:
Kết quả mong đợi (dựa vào đâu):
Tái hiện được mấy trên mấy lần:
Ảnh hoặc log:
```

Che token và mật khẩu trong ảnh, log trước khi gửi.

## 5. Tổng kết khi nộp

- Đã kiểm những ca nào ở mục 2: đạt, không đạt, chưa kiểm.
- Số lỗi theo mức.
- Ba rủi ro lớn nhất theo bạn.
- Đánh giá: dùng được cho demo hay chưa, và điều kiện kèm theo.
