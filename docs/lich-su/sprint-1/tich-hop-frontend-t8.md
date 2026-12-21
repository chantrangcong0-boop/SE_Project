# T8.3 / T8.4 — Bàn giao tích hợp frontend

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

[Đường thực thi Sprint 1](../../sprint-1/integration.md#s1-implementation) · [Kiểm thử UI](../../sprint-1/test-results.md#tc-s1-11) · [Ma trận truy vết](../../sprint-1/traceability.md)

## Chốt kiểm thử trước review

UI not-found ID999 và tự chuyển login khi hết phiên đã PASS trên Chrome QA.
Console profile tắt extension không thấy error/warning ở mẫu trang login đã quan sát.
Viewport DevTools rộng chính xác 375px đã kiểm tra login, search/card và chi tiết A101/hai cư dân.
Chưa kiểm thử điện thoại vật lý. Xem finalReview trong docs/evidence/t8-local-real-api-2026-11-17.json.
Các hạn chế/BLOCKED trong phần lịch sử bên dưới phản ánh vòng kiểm thử trước, không phải trạng thái cuối.
Không thay đổi code hoặc chạy lại các suite đã PASS trong vòng cập nhật tài liệu này.

## Cập nhật xác minh local 17/11/2026

Đã có JDK 25.0.5 và MySQL 8.4.13. Backend Maven verify đạt 58 tests trên H2;
runtime kết nối MySQL thật với tài khoản SELECT. Frontend đạt 34 tests/lint/build.
25/25 kiểm tra HTTP qua Vite proxy với hai vai trò đã PASS.
Xem docs/LOCAL_RUN_T8.md và scripts/start-local.ps1 để chạy lại.
Các giới hạn môi trường trong phần lịch sử cuối tài liệu phản ánh lần khảo sát trước;
Chrome desktop cũng đã xác nhận login, tìm A101, chi tiết hai cư dân, quay lại giữ bộ lọc,
A102 chưa có cư dân và logout. Bổ sung: responsive khoảng 380 CSS px (zoom 200% trên
cửa sổ 774px), UI lỗi mất kết nối/retry đã kiểm tra thành công. Token hết hạn đã xác minh
qua HTTP thật và session state, nhưng quan sát UI hết phiên/ID999 bị chặn bởi Computer Use.
Console có một runtime.lastError nghi liên quan extension, chưa xác minh nguồn.

Nhánh triển khai: feature/t8-integration, baseline merge 36b8f5d.

## Chạy trên Windows

Mặc định MOCK để demo frontend độc lập, không đăng nhập giả:

```powershell
cd C:\Projects\SE_Project\frontend
$env:VITE_APARTMENT_DATA_SOURCE = "mock"
npm.cmd run dev
```

API mode yêu cầu backend thật:

```powershell
cd C:\Projects\SE_Project\frontend
$env:VITE_APARTMENT_DATA_SOURCE = "api"
npm.cmd run dev
```

Dừng Vite bằng Ctrl+C trước khi đổi mode. Dùng URL Vite in ra, mặc định http://localhost:5173.
Không ghi credentials vào biến VITE_*: mọi biến này có thể nằm trong bundle công khai.
Biến mode được Vite đọc lúc dev/build, không phải cấu hình runtime của bản đã build.
Để build bản API, đặt biến api trước khi chạy npm.cmd run build.

Kiểm tra:

```powershell
npm.cmd run test
npm.cmd run lint
npm.cmd run build
```

## Backend và database

Cần JDK 25, MySQL đang chạy và DB an_cu_sprint1 đã được nhóm chuẩn bị.
Không cần chạy lại schema/seed của một DB đã có. Báo cáo T8 không cho phép tự chạy SQL.
Nếu chưa có DB, nhờ T5/T4 chuẩn bị theo README gốc và database scripts.

Trong PowerShell riêng, tại repository:

```powershell
cd C:\Projects\SE_Project
# JAVA_HOME phải trỏ tới thư mục JDK 25 thực tế trên máy.
$env:JAVA_HOME = Read-Host "Đường dẫn JDK 25"
# Không chứa credentials trong URL; nhập credentials ở prompt của script.
$env:DB_URL = "jdbc:mysql://localhost:3306/an_cu_sprint1"
.\scripts\run-backend.ps1
```

Script T6 hỏi DB_USER/DB_PASSWORD bằng prompt (mật khẩu được nhập kín), chạy backend ở 127.0.0.1:8080.
Nếu Execution Policy chặn script, dùng cách chạy backend trực tiếp trong README theo chính sách máy;
không cần thay đổi Security/Authentication hoặc SQL. Frontend giữ proxy /api -> localhost:8080 của T6.

Nhận tài khoản ứng dụng qua kênh an toàn từ Huy/T5; nhập vào form login, không đưa vào source,
ảnh hoặc log. Mật khẩu đăng nhập ứng dụng khác mật khẩu kết nối MySQL.

## Contract đang dùng

Tái sử dụng nguyên trạng src/api/auth.js của T6:

- POST /api/v1/auth/login, body username/password.
- Response: accessToken, tokenType, expiresIn, user { id, username, role }.
- Token chỉ thuộc authClient trong memory. auth/authSession.js chỉ đồng bộ trạng thái UI.
- Tải lại trang cần login lại. Hết TTL hoặc 401 quay login. 403 giữ phiên, báo thiếu quyền.
- Logout dùng clearSession() của T6, chỉ quên phiên trình duyệt; không revoke token server.
- BQL và ACCOUNTANT cùng được đọc; frontend không thêm thao tác ghi.

Theo ApartmentController, DTO và T7_HANDOVER.md:

| GET | Response |
| --- | --- |
| /api/v1/apartments | Array<{id, code, areaM2}> |
| /api/v1/apartments?code=... | Array tương tự; exact match, trim và không phân biệt hoa/thường |
| /api/v1/apartments/{id} | Object {id, code, areaM2} |
| /api/v1/apartments/{id}/residents | Array<{id, apartmentId, fullName}> |

Không có envelope data. Mapper kiểm tra kiểu dữ liệu, ID và liên kết cư dân để tránh hiển thị nhầm.
404/APARTMENT_NOT_FOUND ở chi tiết ánh xạ thành null. [] cư dân giữ nguyên nghĩa căn hộ không có cư dân.
Lỗi 404 không phải apartment-specific không bị coi là hồ sơ không tồn tại.
400/401/403/404/500, lỗi kết nối và response sai có thông báo riêng; raw lỗi server không được render.
Không fallback từ API sang mock.

## Checklist nghiệm thu thật (chưa được xác minh tại môi trường triển khai T8)

1. API mode mở login, chưa có request căn hộ khi chưa xác thực.
2. Bỏ trống các trường: validation, focus đúng trường. Sai mật khẩu: 401, không vào dashboard.
3. Đăng nhập BQL rồi ACCOUNTANT: hiện username/vai trò đúng, có quyền đọc.
4. Danh sách từ backend; tìm "  a101  " -> A101; A10/Z999 -> empty; xóa lọc -> toàn bộ.
5. A101 -> 70 m², đúng hai cư dân theo seed. Quay lại vẫn giữ bộ lọc.
6. A102 -> thông tin tồn tại, chưa có cư dân.
7. ?apartmentId=999 -> login nếu cần rồi not-found.
8. Dừng backend khi đang ở dashboard, tìm lại -> lỗi dịch vụ, không hiển thị mock.
9. Khởi động backend lại -> token cũ 401, quay login; login lại thành công.
10. Logout -> không còn dashboard hoặc token gửi đi. Refresh -> login.
11. 403 thực tế trên GET không thể tạo bằng hai vai trò hợp lệ theo SecurityConfig.
    Ca 403 đã được kiểm thử bằng response giả lập ở frontend; không đổi backend/DB để ép lỗi.
12. Kiểm tra Tab/Enter, hiện/ẩn mật khẩu, focus và viewport 375/768/1024/1440.

Ảnh minh chứng MOCK ghi MOCK; ảnh API mode cần chạy backend/MySQL và ghi kết quả quan sát thật.
Badge REAL API chỉ cho biết chế độ cấu hình, không tự chứng minh backend hoạt động.

## Bằng chứng và giới hạn

- Baseline: 14/14 unit test; lint/build đạt.
- Sau tích hợp: 34/34 unit test đạt, lint sạch; build mặc định MOCK và build API đều đạt.
- API-mode Vite khởi động thành công; HTTP smoke test trả 200 cho HTML và module LoginPage,
  cấu hình module phục vụ xác nhận mode api. Đây không phải kiểm thử thao tác trình duyệt.
- Test tự động mới kiểm tra transport giả lập theo contract, không phải MySQL.
- Môi trường khảo sát không có java/javac/mysql trong PATH, không thấy cài đặt ở Program Files
  hoặc bộ công cụ AnCuT6Tools; 8080/3306/13316 đều đóng, DB credentials và JAVA_HOME chưa cấu hình.
- Chưa khởi động backend, chưa chạy migration/seed, chưa xác minh E2E hay browser UI thật.
- Cần T5 chuẩn bị môi trường chạy; Huy cung cấp account an toàn; Thái Minh phối hợp kiểm T7/MySQL;
  Công Minh xác nhận wireframe và ma trận quyền cuối cùng.
