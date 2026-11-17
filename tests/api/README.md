# Smoke test API Sprint 1

Bộ test T9 gọi API thật qua HTTP, dùng Python 3 và thư viện chuẩn. Trước khi chạy, khởi động Spring Boot với MySQL và nạp schema, seed demo theo [README dự án](../../README.md). Mật khẩu hai tài khoản mẫu nằm ở phần đăng nhập trong [bàn giao T7](../../T7_HANDOVER.md).

Chạy từ thư mục gốc của repo bằng PowerShell.

```powershell
$env:AN_CU_BQL_PASSWORD = Read-Host 'Mật khẩu demo_bql'
$env:AN_CU_ACCOUNTANT_PASSWORD = Read-Host 'Mật khẩu demo_ketoan'
python -B tests/api/test_sprint1.py
```

Backend mặc định ở `http://127.0.0.1:8080`. Đặt `AN_CU_API_URL` nếu backend demo chạy cổng khác. Lệnh trả mã lỗi nếu kiểm thử thất bại. Kết quả kiểm thử chỉ in tên ca và trạng thái.

| Tiêu chí T2 | Kiểm tra |
| --- | --- |
| AC-01.1–01.4 | Đăng nhập cả hai vai trò trong bước thiết lập. Sai mật khẩu trả 401, thiếu trường trả 400. |
| AC-02.1, AC-02.3–02.4 | API đọc yêu cầu đăng nhập, cả hai vai trò được xem. PATCH bằng Kế toán trả 403 và diện tích A101 giữ nguyên. |
| AC-04.1 | Seed cho cả hai vai trò đọc đúng A101, A102, B201. |
| AC-05.1–05.5 | Tìm A101 và mã đã chuẩn hóa. Mã rỗng trả 400, mã thiếu hoặc chỉ khớp một phần trả danh sách rỗng. |
| AC-06.1–06.2 | Chi tiết A101 có diện tích 70 m². ID 999 trả 404. |
| AC-09.1–09.3 | A101 có cư dân 1001 và 1002, A102 rỗng, B201 chỉ có 1003, căn thiếu trả 404. |

Ca PATCH kiểm tra hàng rào phân quyền của backend. API sửa căn hộ cho BQL còn là hạng mục có điều kiện. Bộ test Java với MockMvc và H2 nằm trong `backend/src/test`, chạy bằng `.\mvnw.cmd test` từ thư mục `backend`.
