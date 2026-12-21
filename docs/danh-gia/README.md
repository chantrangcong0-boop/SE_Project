# Mời người ngoài nhóm đánh giá An Cư 2.0

Hai người ngoài nhóm xem hệ thống theo hai góc khác nhau.

| Vai trò | Cần biết gì | Đọc file | Thời gian dự kiến |
| --- | --- | --- | --- |
| Người dùng | Dùng được máy tính và trình duyệt, không cần biết lập trình | [nguoi-dung.md](nguoi-dung.md) | Khoảng 45–60 phút |
| Kiểm thử viên | Biết kiểm thử phần mềm và dùng công cụ của trình duyệt | [kiem-thu-vien.md](kiem-thu-vien.md) | Khoảng 2–3 giờ |

## Thành viên nhóm chuẩn bị trước

1. **Chạy bản 2.0.** Dựng theo [Chạy local](../van-hanh/chay-local.md) từ nhánh `release/v2.0`, dùng tùy chọn `-Ht3DemoData` để có 20 căn mẫu. Bản online <https://ancu.vercel.app> vẫn là bản 1.0 (kiểm ngày 21/12/2026), không dùng để đánh giá bản 2.0.
2. **Ghi mã commit** đang chạy (`git rev-parse --short HEAD`) và đưa cho người đánh giá. Mỗi phản hồi cần kèm mã này.
3. **Đưa tài khoản** `demo_bql` và `demo_ketoan` cùng mật khẩu đã đặt lúc dựng, qua kênh riêng. Không ghi mật khẩu vào repo, issue hay ảnh chụp.
4. **Cho người dùng ngồi trên máy đã dựng sẵn.** Người dùng không phải cài đặt gì. Kiểm thử viên có thể tự dựng nếu muốn.
5. **Không giải thích trước cách làm.** Chỗ người đánh giá lúng túng chính là thứ cần ghi lại. Chỉ giúp khi họ kẹt quá 5 phút, và ghi lại là đã giúp.

Chỉ dùng dữ liệu giả lập. Không nhập tên, số điện thoại hay CCCD của người thật.

## Nhận và xử lý phản hồi

- Người đánh giá gửi lại bảng ở cuối file hướng dẫn của họ, hoặc mở [GitHub Issue](https://github.com/chantrangcong0-boop/SE_Project/issues). Repo và issue là công khai.
- Nhóm đối chiếu từng mục với [Giới hạn đã biết](../final/GIOI_HAN.md). Mục đã có thì ghi "đã biết" và mã việc. Mục mới thì xếp mức và giao việc.
