
# AN CƯ - Hệ thống quản lý chung cư

## 1. Giới thiệu

Dự án An Cư là hệ thống hỗ trợ quản lý chung cư.

Trong Sprint 1, nhóm xây dựng cấu trúc dự án, thiết lập cơ sở dữ liệu và kết nối Frontend - Backend - Database.

### Tài khoản test trên bản demo online

Đăng nhập để thử hai vai trò trên dữ liệu demo dùng chung. [Mở An Cư](https://ancu.vercel.app)

| Tài khoản | Mật khẩu | Vai trò |
| --- | --- | --- |
| `bql` | `123456` | Ban quản lý (`BQL`) |
| `ketoan` | `123456` | Kế toán (`ACCOUNTANT`) |

## 2. Công nghệ sử dụng

- Frontend: React + Vite
- Backend: Java + Spring Boot
- Database: MySQL
- Công cụ: VS Code, MySQL Workbench, Git, GitHub

## 3. Cấu trúc thư mục

```text
fullstack-project/
├── frontend/       # Giao diện React
├── backend/        # Spring Boot API
├── database/       # Các file SQL
└── README.md       # Hướng dẫn dự án
```

## 4. Yêu cầu cài đặt

- Node.js và npm
- Java JDK 25
- MySQL 8.4
- Git

## 5. Thiết lập Database

### Demo trên Windows

Chuẩn bị JDK 25, MySQL 8.4 cục bộ, JAR backend và phụ thuộc frontend. Đặt hai mật khẩu
demo khác nhau trong `AN_CU_BQL_PASSWORD` và `AN_CU_ACCOUNTANT_PASSWORD` ở phiên PowerShell hiện tại.
Mỗi mật khẩu có ít nhất 12 ký tự và tối đa 72 byte UTF-8. Từ gốc repo, chạy
`.\scripts\start-local.ps1 -DbUser root`. Script dùng tài khoản quản trị để chuẩn bị
DB riêng `an_cu_local_demo` và dùng tài khoản quyền giới hạn để chạy ứng dụng.
Thêm `-Ht3DemoData` để nạp bộ demo 20 căn. Xem [cách chạy smoke test với Docker](docs/CI_CD.md#chạy-lại-trên-máy-có-docker).

### Cài thủ công trên MySQL 8.4

1. Dùng MySQL Workbench với tài khoản quản trị trên DB local riêng. Chạy theo thứ tự
   [01](database/01_schema.sql) → [05](database/05_sprint2_receivables.sql)
   → [07](database/07_account_active.sql) → [08](database/08_sprint3_payments.sql)
   → [10](database/10_ht3_completion.sql) → [12](database/12_ht3_bluemoon_tables.sql)
   → [13](database/13_ht3_bluemoon_alter.sql) → [15](database/15_v2_resident_event_detail.sql)
   → [16](database/16_v2_vehicle_plate_key.sql) → [17](database/17_v2_row_version.sql).
   File 01 tạo `an_cu_sprint1`.
   Chọn đúng schema cho các migration tiếp theo. Với DB hiện có, chỉ áp migration còn thiếu.
   Chạy 07 một lần và đổi mật khẩu demo cũ trước khi kích hoạt lại.
2. Trên DB demo rỗng, nạp [seed 02](database/02_seed_demo.sql) để tạo cả hai vai trò
   và ba căn mẫu, rồi có thể nạp [seed 06](database/06_seed_sprint2_demo.sql) để thử thu phí.
   Nếu bỏ dữ liệu demo, tạo hai vai trò `BQL` và `ACCOUNTANT` trong bảng `roles`
   trước khi tạo tài khoản ứng dụng.
3. Tạo hai tài khoản demo qua `DemoAccountSql` bằng mật khẩu riêng của bước trên.
   Từ thư mục `backend`, sau khi chạy `.\mvnw.cmd -B verify`, sinh SQL bằng lệnh sau.
   Chạy phần SQL trả về trong Workbench trên schema demo mới có sẵn vai trò. Giữ SQL chứa
   hash trong máy, không chia sẻ hoặc ghi vào repo.

   ```powershell
   java '-Dloader.main=com.example.backend.auth.DemoAccountSql' -cp target/backend-0.0.1-SNAPSHOT.jar org.springframework.boot.loader.launch.PropertiesLauncher
   ```

4. Tạo một tài khoản MySQL riêng cho backend, ví dụ `an_cu_app` giới hạn ở máy local,
   và cấp quyền theo [ma trận quyền runtime](agent.team/rules/database.md#runtime-privileges).
   Dùng tài khoản quản trị cho DDL, seed và GRANT. Backend chỉ dùng tài khoản runtime.

   ```sql
   CREATE USER 'an_cu_app'@'localhost' IDENTIFIED BY RANDOM PASSWORD;
   GRANT SELECT ON an_cu_sprint1.* TO 'an_cu_app'@'localhost';
   GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.apartments TO 'an_cu_app'@'localhost';
   ```

   Lưu riêng mật khẩu do MySQL trả về. Dòng GRANT cuối là mẫu cho một bảng. Áp dụng
   cùng cú pháp cho mỗi bảng còn lại trong ma trận.

Xem [thứ tự seed 09, 11 và 14](agent.team/rules/database.md#scripts-and-order) nếu cần thêm dữ liệu HT3.

## 6. Chạy Backend

Mở PowerShell trong thư mục backend.

Thiết lập JDK 25 nếu máy đang dùng phiên bản Java khác:

    $env:JAVA_HOME="C:\Program Files\Java\jdk-25.0.5.0.2"
    $env:Path="$env:JAVA_HOME\bin;$env:Path"

Khai báo JDBC URL và tài khoản MySQL runtime đã cấp quyền ở mục 5:

    $env:DB_URL="jdbc:mysql://127.0.0.1:3306/an_cu_sprint1"
    $env:DB_USER="an_cu_app"

Nhập mật khẩu MySQL:

    $securePassword = Read-Host "Nhap mat khau MySQL" -AsSecureString
    $env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password

Chạy Backend:

    .\mvnw.cmd spring-boot:run

Backend chạy tại:

http://localhost:8080

## 7. Chạy Frontend

Mở Terminal thứ hai trong thư mục frontend.

Chạy:

    npm ci
    $env:VITE_APARTMENT_DATA_SOURCE = 'api'
    npm run dev

Frontend chạy tại:

http://localhost:5173

Xem [hướng dẫn chạy với MySQL và tài khoản demo](docs/LOCAL_RUN_T8.md), [mục lục Sprint 1](docs/sprint-1/README.md) và [cách chạy smoke test API](tests/api/README.md).

Các màn thu phí dùng API thật trong chế độ `api`. Xem [hướng dẫn tích hợp Sprint 2](docs/sprint-2/integration.md), [kịch bản demo](docs/sprint-2/demo-script.md) và [biên bản Sprint Review 2](docs/sprint-2/sprint-review.md).

GitHub Actions kiểm tra pull request và phát hành image Docker từ `main`. Xem [hướng dẫn CI/CD và triển khai](docs/CI_CD.md).

## 8. API thử nghiệm

Sau khi đăng nhập bằng [API đăng nhập](docs/T6_AUTH_API.md), dùng header
`Authorization: Bearer <accessToken>` cho các yêu cầu dưới đây.

Lấy danh sách căn hộ:

GET http://localhost:8080/api/v1/apartments

Lấy căn hộ theo ID:

GET http://localhost:8080/api/v1/apartments/101

## 9. Hồ sơ các sprint

- **Sprint 1** · Đăng nhập theo vai trò, quản lý căn hộ và tra cứu cư dân. [Mục lục](docs/sprint-1/README.md) · [Ma trận truy vết](docs/sprint-1/traceability.md) · [Kết quả kiểm thử](docs/sprint-1/test-results.md)
- **Sprint 2** · Cấu hình phí, kỳ thu và phát hành khoản phải thu. [Bối cảnh](docs/sprint-2/business-context.md) · [Ma trận truy vết](docs/sprint-2/traceability.md) · [Kết quả kiểm thử](docs/sprint-2/test-results.md)
- **Sprint 3** · Thu tiền từng phần, công nợ, biên nhận, báo cáo, nhân khẩu, phương tiện, quỹ đóng góp và thống kê. [Biên bản review](docs/sprint-3/sprint-review.md) · [Ma trận truy vết](docs/sprint-3/traceability.md) · [Kết quả kiểm thử](docs/sprint-3/test-results.md)
- **Hồ sơ cuối kỳ** · [Mục lục bản nộp](docs/final/README.md) · [SRS](docs/final/SRS.md) · [SDD](docs/final/SDD.md) · [Hướng dẫn sử dụng](docs/final/huong-dan-su-dung.md)

## 10. Lưu ý bảo mật

- Không đưa mật khẩu MySQL lên GitHub
- Không commit file .env chứa thông tin bí mật
- Mỗi thành viên cần cấu hình tài khoản MySQL trên máy riêng
