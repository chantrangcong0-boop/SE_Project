
# AN CƯ - Hệ thống quản lý chung cư

## 1. Giới thiệu

Dự án An Cư là hệ thống hỗ trợ quản lý chung cư.

Trong Sprint 1, nhóm xây dựng cấu trúc dự án, thiết lập cơ sở dữ liệu và kết nối Frontend - Backend - Database.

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
- MySQL Server
- Git

## 5. Thiết lập Database

Mở MySQL Workbench và chạy các file theo thứ tự:

1. database/01_schema.sql
2. database/05_sprint2_receivables.sql
3. database/07_account_active.sql
4. database/08_sprint3_payments.sql
5. database/10_ht3_completion.sql

Database sử dụng: an_cu_sprint1

Để chạy demo trên Windows, đặt `AN_CU_BQL_PASSWORD` và `AN_CU_ACCOUNTANT_PASSWORD` trong phiên PowerShell từ dữ liệu bạn tự đặt. Mỗi mật khẩu cần ít nhất 12 ký tự, tối đa 72 byte UTF-8. Sau khi build backend và cài npm dependencies, chạy `scripts/start-local.ps1 -DbUser root`. Script tạo DB riêng `an_cu_local_demo`, nạp dữ liệu mẫu và băm mật khẩu của hai tài khoản. [Chạy smoke test với Docker](docs/CI_CD.md#chạy-lại-trên-máy-có-docker)

Với DB hiện có, chọn đúng schema và áp dụng migration 07 một lần trước khi chạy bản backend mới. Hai tài khoản demo cũ cần đổi mật khẩu trước khi kích hoạt lại.

Với DB đã có schema Sprint 2, áp dụng migration 08 sau 05 và 07, rồi chạy migration 10. Với DB đã có 08, chạy trực tiếp 10 trên schema đã chọn. Chạy migration 10 bằng tài khoản quản trị MySQL 8.4 và có thể chạy lại nếu lượt trước bị ngắt.

Để dựng demo HT3 với 20 căn, dùng `scripts/start-local.ps1 -DbUser root -Ht3DemoData` trên DB demo hoặc `bash scripts/start-sprint3-demo.sh ancu:ci 18080 ht3` với Docker. [Thiết kế dữ liệu, quyền và fixture HT3](docs/sprint-3/data-design.md#ht3--migration-10)

## 6. Chạy Backend

Mở PowerShell trong thư mục backend.

Thiết lập JDK 25 nếu máy đang dùng phiên bản Java khác:

    $env:JAVA_HOME="C:\Program Files\Java\jdk-25.0.5.0.2"
    $env:Path="$env:JAVA_HOME\bin;$env:Path"

Khai báo tài khoản MySQL có quyền `SELECT` trên database và quyền `INSERT`, `UPDATE`, `DELETE` trên bảng `apartments`:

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
