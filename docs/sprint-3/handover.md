# Sprint 3 · Bàn giao demo và biên bản kiểm URL

**3.3.4.c · Nguyễn Văn Huấn · Người rà Nguyễn Danh Tiến Nam · Cập nhật 10/12/2026**

**Trạng thái: chưa kiểm URL.** Chưa có URL demo: [PR #20](https://github.com/chantrangcong0-boop/SE_Project/pull/20) (3.3.5, Đoàn Công Minh) còn draft và ghi URL Vercel đang chờ nơi chạy Spring Boot/MySQL. Các ô kết quả bên dưới để trống cho tới khi kiểm thật.

## Hồ sơ đã có

| Hồ sơ | Nội dung |
| --- | --- |
| [demo-script.md](demo-script.md) | Kịch bản nói và thao tác A101 |
| [presentation-evidence.md](presentation-evidence.md) | Danh mục 7 ảnh, mốc mã và môi trường chụp |
| [verification-3.1.3.md](verification-3.1.3.md) | Kết quả kiểm giao diện thu tiền trên backend và MySQL local |

Kiểm trên máy local không thay cho việc kiểm URL độc lập.

## Cần nhận trước khi kiểm

- [ ] URL demo (Công Minh).
- [ ] Mã commit hoặc tag image mà URL đang chạy.
- [ ] Mật khẩu `demo_bql` và `demo_ketoan`, gửi qua kênh riêng. Không ghi vào repo, sheet, ảnh hay log.
- [ ] Xác nhận dữ liệu còn sạch: A101 kỳ `2026-10`, phí `DEMO-AREA`, 490.000 đ, chưa thu.

## Các bước kiểm

Dùng cửa sổ ẩn danh trên máy khác với máy dựng demo.

| # | Vai trò | Thao tác | Kết quả cần thấy | Kết quả thực tế |
| --- | --- | --- | --- | --- |
| 1 | Chưa đăng nhập | Mở URL | Trang đăng nhập, không lỗi tải |  |
| 2 | Kế toán | Đăng nhập, mở Khoản phải thu, kỳ `2026-10` | A101: 490.000 / 0 / 490.000 đ |  |
| 3 | Kế toán | Ghi thu 300000 | Còn nợ 190.000 đ, một biên nhận |  |
| 4 | Kế toán | Thử 200000 | Bị chặn, số liệu không đổi |  |
| 5 | Kế toán | Ghi thu 190000, mở hai biên nhận | Còn nợ 0 đ; biên nhận lần 1 vẫn còn 190.000 đ |  |
| 6 | BQL | Đăng nhập, mở cùng khoản | Thấy lịch sử và biên nhận, không có nút Ghi thu |  |
| 7 | Cả hai | Đăng xuất | Về trang đăng nhập |  |

## Biên bản

| Mục | Giá trị |
| --- | --- |
| Người kiểm |  |
| Ngày giờ |  |
| URL |  |
| SHA |  |
| Trình duyệt, máy |  |
| Kết luận |  |

URL hoặc đăng nhập lỗi: ghi lỗi cụ thể, thời gian và SHA, chuyển Công Minh; sửa xong thì kiểm lại và ghi thêm một biên bản.

## Dữ liệu sạch cho người chấm

Mỗi lần thu ghi vào cơ sở dữ liệu, nên sau khi kiểm bước 2–5 phải dựng lại. Trên một container MySQL mới và trống:

```bash
bash scripts/provision-docker-demo.sh IMAGE MYSQL_CONTAINER payments
```

Script yêu cầu các biến `ANCU_DB_ROOT_PASSWORD`, `ANCU_DB_APP_PASSWORD`, `AN_CU_BQL_PASSWORD`, `AN_CU_ACCOUNTANT_PASSWORD` đặt trong môi trường của người chạy. Cách dựng lại cho URL công khai thuộc 3.3.5. Không xóa giao dịch bằng tay.
