# Sprint 3 · Bàn giao demo và biên bản kiểm URL

**3.3.4.c · Nguyễn Văn Huấn · Người rà Nguyễn Danh Tiến Nam · Cập nhật 11/12/2026**

**Trạng thái: đã kiểm URL, đạt.** URL: <https://ancu.vercel.app> (Đoàn Công Minh, [PR #20](https://github.com/chantrangcong0-boop/SE_Project/pull/20)). Theo [báo cáo triển khai](../van-hanh/trien-khai-online.md), bản đang chạy là `7a6183c`. Phần ghi thu không chạy trên URL này mà trên DB thử.

## Hồ sơ đã có

| Hồ sơ | Nội dung |
| --- | --- |
| [demo-script.md](demo-script.md) | Kịch bản nói và thao tác A101 |
| [presentation-evidence.md](presentation-evidence.md) | Danh mục 7 ảnh, mốc mã và môi trường chụp |
| [verification-3.1.3.md](../lich-su/sprint-3/form-ghi-thu-3.1.3.md) | Kết quả kiểm giao diện thu tiền trên backend và MySQL local |

Kiểm trên máy local không thay cho việc kiểm URL độc lập.

## Cần nhận trước khi kiểm

- [x] URL demo (Công Minh).
- [x] Mã commit URL đang chạy: `7a6183c`, ghi trong [báo cáo triển khai](../van-hanh/trien-khai-online.md). Từ bên ngoài không đọc được mã này.
- [x] Mật khẩu `demo_bql` và `demo_ketoan`, giữ trong tệp `.env` không đưa vào Git. Không ghi vào repo, sheet, ảnh hay log.
- [x] Dữ liệu còn sạch: A101 kỳ `2026-10`, phí `DEMO-AREA`, 490.000 đ, chưa thu (thấy ở bước 2 và 6).

## Các bước kiểm

Dùng phiên trình duyệt mới trên máy khác với máy dựng demo. **Trên URL bàn giao chỉ đọc, không ghi thu:** A101 phải còn 490.000 đ và lịch sử trống cho người chấm ([runbook 3.3.5, mục 6](../lich-su/closeout-sprint-1-2/demo-runbook.md#6-sprint-3--môi-trường-demo-335)). Bước 3–5 chạy trên DB thử.

| # | Nơi chạy | Vai trò | Thao tác | Kết quả cần thấy | Kết quả thực tế |
| --- | --- | --- | --- | --- | --- |
| 1 | URL | Chưa đăng nhập | Mở URL | Trang đăng nhập, không lỗi tải | **Đạt** |
| 2 | URL | Kế toán | Đăng nhập, mở Khoản phải thu, kỳ `2026-10`, bấm Lịch sử | A101: 490.000 / 0 / 490.000 đ, lịch sử trống, có nút Ghi thu | **Đạt** |
| 3 | DB thử | Kế toán | Ghi thu 300000 | Còn nợ 190.000 đ, một biên nhận | Đạt trên local, mã `9bf7e2d` |
| 4 | DB thử | Kế toán | Thử 200000 | Bị chặn, số liệu không đổi | Đạt trên local, mã `9bf7e2d` |
| 5 | DB thử | Kế toán | Ghi thu 190000, mở hai biên nhận | Còn nợ 0 đ; biên nhận lần 1 vẫn còn 190.000 đ | Đạt trên local, mã `9bf7e2d` |
| 6 | URL | BQL | Đăng nhập, mở cùng khoản | Xem được số dư và lịch sử, không có nút Ghi thu | **Đạt** |
| 7 | URL | Cả hai | Đăng xuất | Về trang đăng nhập | **Đạt** |

`9bf7e2d` và `7a6183c` chỉ khác nhau trong `docs/`, nên mã ứng dụng ở bước 3–5 giống bản ứng viên.

## Kiểm thêm không cần đăng nhập

Chạy ngày 11/12/2026 lúc 09:57 (UTC+7).

- Chứng chỉ HTTPS hợp lệ; trang, JavaScript, CSS và favicon trả 200.
- HTTP chuyển 308 sang HTTPS. Lần thử đầu không kết nối được cổng 80, thử lại thì được.
- Khách gọi 5 API đọc và 1 yêu cầu ghi thu: cả 6 nhận 401 `UNAUTHENTICATED`.
- Tên miền cũ `ancu-s3.vercel.app` chuyển 308 sang URL mới.
- Gói giao diện đang phục vụ có phần lịch sử thu ("Lịch sử", "Đóng lịch sử", "Bảng lịch sử thanh toán").
- Mở trang đăng nhập, console trình duyệt không có thông báo nào.

## Kiểm có đăng nhập

Chạy ngày 11/12/2026 lúc 22:42 (UTC+7), mỗi vai trò một phiên trình duyệt riêng.

- Cả hai vai trò thấy A101: phải thu 490.000 đ, đã thu 0 đ, còn nợ 490.000 đ, Chưa thanh toán, lịch sử trống.
- Kế toán có nút Ghi thu (không bấm); BQL không có.
- Trong cả hai phiên, request `POST` chỉ có đăng nhập và đăng xuất, nên không ghi dữ liệu thu.
- Không có lỗi console.
- Ảnh màn hình giữ trên máy người kiểm, không đưa vào repo.

## Biên bản

| Mục | Giá trị |
| --- | --- |
| Người kiểm | Nguyễn Văn Huấn (máy của Huấn; thao tác tự động bằng Claude Code) |
| Ngày giờ | 11/12/2026, 09:57 và 22:42 (UTC+7) |
| URL | <https://ancu.vercel.app> |
| SHA | `7a6183c` theo báo cáo triển khai |
| Trình duyệt, máy | Chrome 158 headless và curl, Windows 11 |
| Kết luận | Đạt các bước chạy trên URL (1, 2, 6, 7). Bước 3–5 đạt trên DB thử với mã giống bản ứng viên. |

URL hoặc đăng nhập lỗi: ghi lỗi cụ thể, thời gian và SHA, chuyển Công Minh; sửa xong thì kiểm lại và ghi thêm một biên bản.

## Dữ liệu sạch cho người chấm

Giao dịch thu không hủy được trên ứng dụng. Muốn chạy bước 3–5, dùng DB thử trên một container MySQL mới và trống:

```bash
bash scripts/provision-docker-demo.sh IMAGE MYSQL_CONTAINER payments
```

Script yêu cầu các biến `ANCU_DB_ROOT_PASSWORD`, `ANCU_DB_APP_PASSWORD`, `AN_CU_BQL_PASSWORD`, `AN_CU_ACCOUNTANT_PASSWORD` đặt trong môi trường của người chạy. Dựng lại dữ liệu cho URL công khai thuộc 3.3.5. Không xóa giao dịch bằng tay.

Khi thuyết trình mà cần thao tác thu tiền thật, chạy trên bản local, hoặc thống nhất trước với Công Minh cách dựng lại dữ liệu online.
