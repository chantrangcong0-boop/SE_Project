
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
2. database/02_seed_demo.sql
3. database/03_queries.sql

Database sử dụng: an_cu_sprint1

Lưu ý: File 02_seed_demo.sql chỉ cần chạy một lần để tránh trùng dữ liệu.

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

Xem [hướng dẫn chạy với MySQL và tài khoản demo](docs/LOCAL_RUN_T8.md), [rà soát Sprint 1](docs/sprint-1/demo-readiness.md) và [cách chạy smoke test API](tests/api/README.md).

Để dùng danh mục phí, kỳ thu và khoản phải thu Sprint 2, chạy migration 05, seed demo 06 và cấp quyền ghi bảng phí cho tài khoản ứng dụng theo [hướng dẫn tích hợp Sprint 2](docs/sprint-2/integration.md). Các màn thu phí dùng API thật trong chế độ `api`.

GitHub Actions kiểm tra pull request và phát hành image Docker từ `main`. Xem [hướng dẫn CI/CD và triển khai](docs/CI_CD.md).

## 8. API thử nghiệm

Lấy danh sách căn hộ:

GET http://localhost:8080/api/test/apartments

Lấy căn hộ theo ID:

GET http://localhost:8080/api/test/apartments/101

## 9. Kết quả Sprint 1

- Thiết lập cấu trúc Frontend và Backend
- Tạo và nhập cơ sở dữ liệu MySQL
- Xây dựng API đọc danh sách căn hộ
- Kết nối React với Spring Boot
- Hiển thị dữ liệu căn hộ trên giao diện

## 10. Lưu ý bảo mật

- Không đưa mật khẩu MySQL lên GitHub
- Không commit file .env chứa thông tin bí mật
- Mỗi thành viên cần cấu hình tài khoản MySQL trên máy riêng
