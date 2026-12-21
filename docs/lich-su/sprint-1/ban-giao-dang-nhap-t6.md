# Bàn giao T6 — Nguyễn Đức Huy

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Đã triển khai đăng nhập backend, phiên Bearer, kiểm quyền BQL/ACCOUNTANT, hướng dẫn và hàm gọi mẫu cho UI, kiểm thử và minh chứng hai tài khoản seed.

## Mở đầu từ đâu

1. Đọc [hợp đồng Auth cho Tiến Nam/Thái Minh](api-dang-nhap-t6.md).
2. Xem [kết quả kiểm thử và phạm vi nghiệm thu](kiem-thu-dang-nhap-t6.md).
3. Trên máy Huy đã có Java 25/MySQL portable và DB demo riêng, từ thư mục gốc chạy:

```powershell
.\scripts\run-backend.ps1 -PreparedDemo
```

Script dùng JDK portable khi JAVA_HOME chưa đặt, MySQL demo riêng ở cổng 13316 và backend cổng 8080. Không sửa Java/PATH toàn hệ thống. Nếu JAVA_HOME đang trỏ JDK khác, truyền -JavaHome đường dẫn JDK 25. Nhấn Ctrl+C để dừng backend. MySQL portable chạy nền để có thể khởi động backend lại.

Thông tin đăng nhập hai tài khoản ứng dụng lấy từ README.md trong An_Cu_Sprint1_T4.zip đã được nhóm cung cấp. Không nhầm với tài khoản kết nối MySQL. Script không in mật khẩu DB; thông tin DB demo nằm ngoài Git trong thư mục LocalAppData/AnCuT6Tools.

## Chạy trên máy thành viên khác

> **Cài bản 2.0** theo [hướng dẫn chạy trên máy cá nhân](../../van-hanh/chay-local.md).
> Các bước dưới đây chỉ dành cho Sprint 1. Hai tệp 01 và 02 chưa đủ để đăng nhập
> bản 2.0. Cần chạy đủ migration và tạo hai tài khoản demo.

Cần JDK 25, MySQL 8.0.16+ và Node phù hợp package frontend hiện có. Giữ nguyên Spring Boot 4.0.9 của skeleton.

Trên **DB demo mới**, dùng MySQL client nạp lần lượt:

```sql
SOURCE <duong-dan-repo>/database/01_schema.sql;
SOURCE <duong-dan-repo>/database/02_seed_demo.sql;
```

Seed dùng ID cố định và chỉ nạp một lần; không chạy lại trên DB đã có dữ liệu. T6 không sửa schema/seed của Công Minh. Đảm bảo datasource trỏ đúng an_cu_sprint1 và tài khoản DB có quyền SELECT cho Auth/API đọc. T7 cần quyền ghi khi nhóm bật nghiệp vụ ghi.

Trong PowerShell, đặt JAVA_HOME về JDK 25 và DB_URL/DB_USER/DB_PASSWORD qua môi trường. Có thể bỏ DB_URL nếu dùng localhost:3306/an_cu_sprint1. Không ghi bí mật vào application.properties hoặc commit. Chạy:

```powershell
.\scripts\run-backend.ps1
```

Script hỏi thông tin DB còn thiếu bằng ô nhập mật khẩu ẩn. Hoặc vào backend và chạy .\mvnw.cmd spring-boot:run với môi trường đã cấu hình. Nếu cần kiểm mapping DB sau khi có bảng, chạy với SPRING_JPA_HIBERNATE_DDL_AUTO=validate; mặc định vẫn none để không thay đổi chính sách schema của T5.

Frontend:

```powershell
cd frontend
npm ci
npm run dev
```

Giao diện App.jsx hiện là demo T5 và chưa có form đăng nhập của T8. Sau khi T6 bảo vệ API, request không có token của giao diện này nhận 401 là đúng. Tiến Nam dùng authClient và hợp đồng bàn giao để nối form; T6 không đánh dấu giao diện này đã hoàn thành.

## Chạy kiểm thử

Backend không cần MySQL khi chạy test: profile test dùng H2 và dữ liệu giả riêng; không sửa dữ liệu demo.

```powershell
cd backend
.\mvnw.cmd test
```

Frontend helper và kiểm tra build:

```powershell
cd frontend
node --test src/api/auth.test.js
npm run build
npm run lint
```

Kiểm tra HTTP với backend/MySQL đang chạy, từ thư mục gốc:

```powershell
python scripts/check_auth.py --report docs/evidence/t6-http-lan-chay-moi.json
```

Checker hỏi mật khẩu demo bằng ô nhập ẩn và tạo file minh chứng đã che token. File đích phải có tên mới. Mặc định dùng API tích hợp `/api/v1/apartments`. Có thể truyền `--base-url http://127.0.0.1:18080` nếu backend dùng cổng đó.

## Tệp mã nguồn chính

- auth/: AppUser, repository, DTO, AuthService, AuthController.
- security/: TokenStore, BearerTokenFilter, handler 401/403 và SecurityConfig.
- common/: lỗi JSON và cấu hình JSON nghiêm ngặt.
- frontend/src/api/auth.js: mẫu T6.3 để T8 nhập vào giao diện.
- scripts/check_auth.py: kiểm tra HTTP và tạo bằng chứng không lộ bí mật.

## Lựa chọn triển khai để nhóm ghi nhận

- Opaque Bearer token 1800 giây, phiên lưu trong bộ nhớ server; restart phải đăng nhập lại. Không đổi DB.
- Tài khoản/mật khẩu thiếu/rỗng/toàn khoảng trắng: 400, field cụ thể; thông tin sai: 401 INVALID_CREDENTIALS.
- Hai vai trò được đọc; chính sách ghi chỉ BQL, chỉ có hiệu lực nghiệp vụ khi T7 thêm controller sau quyết định phạm vi.
- API thử được bảo vệ thay vì mở công khai để giữ đường đọc DB phục vụ T5/T6.
- Không thêm đăng xuất, đăng ký, khôi phục mật khẩu hoặc tài khoản cư dân vào phạm vi bắt buộc.

Đây là các lựa chọn bám thiết kế T4 để triển khai T6; Q-01/Q-04 và phạm vi ghi trong Question Log cần được BA/nhóm ghi nhận. Không sửa các tài liệu T1/T2/T4 hoặc ghi rằng họ đã duyệt khi chưa có xác nhận.

## Người tiếp nhận

Tiến Nam nhận tài liệu/hàm gọi và xử lý form, vai trò, 401/403 trên UI. Thái Minh nhận quy tắc quyền để làm API /api/v1. Công Minh nhận kết quả xác thực seed/BCrypt. Chấn ghép code và hướng dẫn vào bản chung. Hiển dùng bảng test/minh chứng để kiểm lại trên commit tích hợp. Tài liệu đã sẵn sàng; việc gửi cho các thành viên do Huy thực hiện qua kênh nhóm.
