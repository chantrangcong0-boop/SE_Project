# Sprint 3 · Bàn giao demo và biên bản kiểm URL

**3.3.4.c · Nguyễn Văn Huấn · Người rà Nguyễn Danh Tiến Nam · Cập nhật 10/12/2026**

**Cập nhật 11/12/2026.** [Demo Vercel](https://ancu.vercel.app) đã được Công Minh bàn giao tại [PR #20](https://github.com/chantrangcong0-boop/SE_Project/pull/20). Theo [báo cáo triển khai](vercel-deployment.md), bản online là `7a6183c` và Công Minh đã kiểm đọc bằng hai vai trò. Kiểm tra độc lập từ môi trường làm việc xác nhận trang HTTPS trả 200 và API khi chưa đăng nhập trả 401. Hai tài khoản thử cần nhận qua kênh riêng để xác minh phần sau đăng nhập. Dữ liệu A101 online được giữ cho người chấm.

## Hồ sơ đã có

| Hồ sơ | Nội dung |
| --- | --- |
| [demo-script.md](demo-script.md) | Kịch bản nói và thao tác A101 |
| [presentation-evidence.md](presentation-evidence.md) | Danh mục 7 ảnh, mốc mã và môi trường chụp |
| [verification-3.1.3.md](verification-3.1.3.md) | Kết quả kiểm giao diện thu tiền trên backend và MySQL local |

Kiểm trên máy local không thay cho việc kiểm URL độc lập.

## Cần nhận trước khi kiểm

- [x] URL demo do Công Minh bàn giao.
- [x] Mã commit do Công Minh ghi trong báo cáo triển khai.
- [ ] Mật khẩu `demo_bql` và `demo_ketoan`, gửi qua kênh riêng. Không ghi vào repo, sheet, ảnh hay log.
- [ ] Xác nhận dữ liệu còn sạch: A101 kỳ `2026-10`, phí `DEMO-AREA`, 490.000 đ, chưa thu.

## Các bước kiểm

Dùng cửa sổ ẩn danh trên máy khác với máy dựng demo.

| # | Vai trò | Thao tác | Kết quả cần thấy | Kết quả thực tế |
| --- | --- | --- | --- | --- |
| 1 | Chưa đăng nhập | Kiểm tra HTTPS và gọi API ở phiên khách | Trang trả 200, API trả 401 | Đã xác minh 11/12/2026 |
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
| URL | [ancu.vercel.app](https://ancu.vercel.app) |
| SHA | `7a6183c` theo báo cáo triển khai của Công Minh |
| Trình duyệt, máy |  |
| Kết luận |  |

URL hoặc đăng nhập lỗi: ghi lỗi cụ thể, thời gian và SHA, chuyển Công Minh; sửa xong thì kiểm lại và ghi thêm một biên bản.

## Dữ liệu sạch cho người chấm

Mỗi lần thu ghi vào cơ sở dữ liệu, nên sau khi kiểm bước 2–5 phải dựng lại. Trên một container MySQL mới và trống:

```bash
bash scripts/provision-docker-demo.sh IMAGE MYSQL_CONTAINER payments
```

Script yêu cầu các biến `ANCU_DB_ROOT_PASSWORD`, `ANCU_DB_APP_PASSWORD`, `AN_CU_BQL_PASSWORD`, `AN_CU_ACCOUNTANT_PASSWORD` đặt trong môi trường của người chạy. Cách dựng lại cho URL công khai thuộc 3.3.5. Không xóa giao dịch bằng tay.
