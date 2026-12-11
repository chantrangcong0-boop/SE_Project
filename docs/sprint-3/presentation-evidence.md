# Sprint 3 · Danh mục ảnh demo A101

**3.3.4.b · Nguyễn Văn Huấn · Người rà Nguyễn Danh Tiến Nam · Chụp ngày 10/12/2026**

## Mốc và môi trường

- Mã nguồn: commit `9bf7e2d` (trên `main` tại `c0f6fea`). Ảnh chụp ngay trước khi commit, mã frontend không đổi sau đó. Bản ứng viên đang chạy ở URL demo là `7a6183c` (theo PR #20); hai mốc chỉ khác nhau trong `docs/`, nên ảnh đúng với mã ứng viên. Nếu Hiển chốt SHA khác hoặc giao diện đổi thì chụp lại.
- Môi trường local: image build từ mã trên, MySQL `mysql:8.4` trong Docker, DB mới nạp bằng `scripts/provision-docker-demo.sh ... payments`, Chrome 158 headless, cửa sổ rộng 1280px.
- Dữ liệu giả: A101, kỳ `2026-10`, phí `DEMO-AREA`, 490.000 đ, chưa thu.
- Ảnh không có mật khẩu hay token. Tên `demo_ketoan`, `demo_bql` là tài khoản demo.
- Thời điểm trong ảnh là giờ UTC.

## Danh mục

Tệp ảnh không đưa vào repo, lưu trong thư mục `sprint3-3.3.4` trên Drive nhóm.

| Tệp | Vai trò | Nội dung phải thấy |
| --- | --- | --- |
| `3.3.4_A101_01.png` | Kế toán | Trước khi thu: phải thu 490.000 đ, đã thu 0 đ, còn nợ 490.000 đ, Chưa thanh toán, lịch sử trống |
| `3.3.4_A101_02.png` | Kế toán | Sau khi thu 300.000 đ: còn nợ 190.000 đ, Thanh toán một phần, một dòng lịch sử, thông báo có mã biên nhận |
| `3.3.4_A101_03.png` | Kế toán | Nhập 200000: "Số tiền vượt số còn nợ. Nhập tối đa 190.000 đ." |
| `3.3.4_A101_04.png` | Kế toán | Sau khi thu 190.000 đ: còn nợ 0 đ, Đã thanh toán đủ, hai dòng lịch sử, không còn nút Ghi thu |
| `3.3.4_A101_05.png` | Kế toán | Biên nhận lần 1: thu 300.000 đ, còn nợ sau lần này 190.000 đ |
| `3.3.4_A101_06.png` | Kế toán | Biên nhận lần 2: thu 190.000 đ, còn nợ sau lần này 0 đ |
| `3.3.4_A101_07.png` | BQL | Tài khoản `demo_bql` · Ban quản lý: xem số dư và lịch sử, không có nút Ghi thu |

Bảy ảnh cùng một lượt chạy trên một DB. Mã biên nhận sinh ngẫu nhiên nên lượt chụp khác sẽ có mã khác.
