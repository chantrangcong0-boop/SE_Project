# Smoke test API Sprint 1

Bộ test T9 gọi API thật qua HTTP, dùng Python 3 và thư viện chuẩn. Trước khi chạy, chuẩn bị Spring Boot, schema MySQL, ba căn hộ seed gốc và hai tài khoản theo [hướng dẫn tích hợp](../../docs/sprint-1/integration.md#s1-run). Dùng mật khẩu đã cấp khi dựng demo. [Đối chiếu tên ca với AC](../../docs/sprint-1/test-results.md) · [Ma trận truy vết](../../docs/sprint-1/traceability.md)

Chạy từ thư mục gốc của repo bằng PowerShell.

```powershell
$env:AN_CU_BQL_PASSWORD = Read-Host 'Mật khẩu demo_bql'
$env:AN_CU_ACCOUNTANT_PASSWORD = Read-Host 'Mật khẩu demo_ketoan'
python -B tests/api/test_sprint1.py
```

Backend mặc định ở `http://127.0.0.1:8080`. Chỉ đặt `AN_CU_API_URL` thành origin HTTP(S) của `127.0.0.1`, `localhost` hoặc `[::1]` với cổng tùy chọn (1–65535). Không thêm thông tin đăng nhập, đường dẫn, truy vấn hoặc fragment. Smoke Sprint 1 bỏ qua proxy và từ chối chuyển hướng. Lệnh trả mã lỗi nếu kiểm thử thất bại. Kết quả kiểm thử chỉ in tên ca và trạng thái.

| Tiêu chí T2 | Kiểm tra |
| --- | --- |
| AC-01.1–01.4 | Đăng nhập cả hai vai trò trong bước thiết lập. Sai mật khẩu trả 401, thiếu trường trả 400. |
| AC-02.1, AC-02.3–02.4 | API đọc yêu cầu đăng nhập, cả hai vai trò được xem. PATCH bằng Kế toán trả 403 và diện tích A101 giữ nguyên. |
| AC-04.1 | Seed cho cả hai vai trò đọc đúng A101, A102, B201. |
| AC-05.1–05.5 | Tìm A101 và mã đã chuẩn hóa. Mã rỗng trả 400, mã thiếu hoặc chỉ khớp một phần trả danh sách rỗng. |
| AC-06.1–06.2 | Chi tiết A101 có diện tích 70 m². ID 999 trả 404. |
| AC-09.1–09.3 | A101 có cư dân 1001 và 1002, A102 rỗng, B201 chỉ có 1003, căn thiếu trả 404. |

Ca PATCH kiểm tra quyền của Kế toán. Bộ test Java với MockMvc và H2 kiểm tra cả luồng BQL tạo, sửa và xóa căn hộ. Chạy bằng `.\mvnw.cmd test` từ thư mục `backend`.

## Nghiệm thu báo cáo Sprint 3

Dựng một bản chạy local phục vụ frontend chế độ API và backend cùng origin. Dùng MySQL 8.4 thử riêng với schema 01, migration 05/07/08/10/12/13, seed 02/06 và hai tài khoản demo. Hai kỳ `2026-10` và `2026-11` phải chưa phát hành. Runner tự phát hành, ghi thu và hủy dữ liệu thử, vì vậy dùng DB mới cho mỗi lượt.

Đặt `AN_CU_API_URL` trỏ tới origin loopback và `ANCU_DISPOSABLE_DEMO=1`. Cấp mật khẩu demo qua môi trường như ở trên. Runner dùng cùng Playwright/Chromium với bài kiểm A101. Có thể đặt `PLAYWRIGHT_MODULE`, `CHROMIUM_EXECUTABLE` và thư mục minh chứng `ANCU_SPRINT3_EVIDENCE`.

```powershell
node tests/api/sprint3-report-browser.mjs
```

[TC-S3-20–24 và kết quả](../../docs/sprint-3/test-results.md#ht308-report)
