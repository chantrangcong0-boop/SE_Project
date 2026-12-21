# Chạy An Cư trên máy cá nhân

Cần Node.js 24 và npm, JDK 25, MySQL 8.4, Git. Lệnh dưới đây dùng PowerShell trên Windows.

## Cách nhanh trên Windows

1. Build backend và cài thư viện frontend từ gốc repo:

   ```powershell
   cd backend; .\mvnw.cmd -B verify; cd ..
   cd frontend; npm ci; cd ..
   ```

2. Đặt mật khẩu cho hai tài khoản demo trong phiên PowerShell hiện tại. Hai mật khẩu phải khác nhau, mỗi mật khẩu có ít nhất 12 ký tự và tối đa 72 byte UTF-8.

   ```powershell
   $env:AN_CU_BQL_PASSWORD = Read-Host 'Mật khẩu demo_bql'
   $env:AN_CU_ACCOUNTANT_PASSWORD = Read-Host 'Mật khẩu demo_ketoan'
   ```

3. Chạy script. Thêm `-Ht3DemoData` để nạp bộ demo 20 căn.

   ```powershell
   .\scripts\start-local.ps1 -DbUser root -Ht3DemoData
   ```

Script hỏi mật khẩu quản trị MySQL, dựng DB riêng `an_cu_local_demo`, rồi chạy ứng dụng bằng một tài khoản MySQL bị giới hạn quyền. Cổng 8080 và 5173 phải đang trống.

Mở <http://localhost:5173> và đăng nhập bằng `demo_bql` hoặc `demo_ketoan` với mật khẩu vừa đặt.

## Dựng MySQL thủ công

1. Dùng MySQL Workbench với tài khoản quản trị trên DB local riêng. Chạy theo thứ tự
   [01](../../database/01_schema.sql) → [05](../../database/05_sprint2_receivables.sql)
   → [07](../../database/07_account_active.sql) → [08](../../database/08_sprint3_payments.sql)
   → [10](../../database/10_ht3_completion.sql) → [12](../../database/12_ht3_bluemoon_tables.sql)
   → [13](../../database/13_ht3_bluemoon_alter.sql) → [15](../../database/15_v2_resident_event_detail.sql)
   → [16](../../database/16_v2_vehicle_plate_key.sql) → [17](../../database/17_v2_row_version.sql).
   File 01 tạo `an_cu_sprint1`. Chọn đúng schema cho các migration tiếp theo.
   Với DB hiện có, chỉ áp migration còn thiếu.
   Chạy 07 một lần và đổi mật khẩu demo cũ trước khi kích hoạt lại.
2. Trên DB demo rỗng, nạp [seed 02](../../database/02_seed_demo.sql) để tạo hai vai trò
   và ba căn mẫu, rồi có thể nạp [seed 06](../../database/06_seed_sprint2_demo.sql) để thử thu phí.
   Nếu bỏ dữ liệu demo, tạo hai vai trò `BQL` và `ACCOUNTANT` trong bảng `roles`
   trước khi tạo tài khoản ứng dụng.
   Dữ liệu Sprint 3 xem [thứ tự seed 09, 11 và 14](../../agent.team/rules/database.md#scripts-and-order).
3. Tạo hai tài khoản demo qua `DemoAccountSql`, dùng hai mật khẩu đã đặt ở trên.
   Từ thư mục `backend`, sau khi chạy `.\mvnw.cmd -B verify`, sinh SQL bằng lệnh sau
   rồi chạy phần SQL trả về trong Workbench. SQL này chứa hash mật khẩu, chỉ giữ trong máy.

   ```powershell
   java '-Dloader.main=com.example.backend.auth.DemoAccountSql' -cp target/backend-0.0.1-SNAPSHOT.jar org.springframework.boot.loader.launch.PropertiesLauncher
   ```

4. Tạo một tài khoản MySQL riêng cho backend, ví dụ `an_cu_app` giới hạn ở máy local,
   và cấp quyền theo [ma trận quyền runtime](../../agent.team/rules/database.md#runtime-privileges).
   Tài khoản quản trị chỉ dùng cho DDL, seed và GRANT.

   ```sql
   CREATE USER 'an_cu_app'@'localhost' IDENTIFIED BY RANDOM PASSWORD;
   GRANT SELECT ON an_cu_sprint1.* TO 'an_cu_app'@'localhost';
   GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.apartments TO 'an_cu_app'@'localhost';
   ```

   Lưu riêng mật khẩu do MySQL trả về. Dòng GRANT cuối là mẫu cho một bảng. Áp dụng
   cùng cú pháp cho mỗi bảng còn lại trong ma trận.

## Chạy backend

```powershell
cd backend
$env:DB_URL = 'jdbc:mysql://127.0.0.1:3306/an_cu_sprint1'
$env:DB_USER = 'an_cu_app'
$securePassword = Read-Host 'Nhập mật khẩu MySQL' -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $securePassword).Password
.\mvnw.cmd spring-boot:run
```

Backend chạy tại <http://localhost:8080>. Nếu máy đang dùng Java khác, đặt `JAVA_HOME` trỏ tới JDK 25 trong phiên này trước khi chạy.

## Chạy frontend

```powershell
cd frontend
npm ci
$env:VITE_APARTMENT_DATA_SOURCE = 'api'
npm run dev
```

Mở <http://localhost:5173>. Nếu không đặt `VITE_APARTMENT_DATA_SOURCE=api`, frontend chạy bằng dữ liệu mẫu: chỉ xem được căn hộ và không có màn thu phí.

## Chạy test

```powershell
cd backend; .\mvnw.cmd -B verify; cd ..
cd frontend; npm run lint -- --deny-warnings; npm test; npm run build; cd ..
```

Test với MySQL thật và trình duyệt cần Docker, xem [CI/CD](ci-cd.md#chạy-lại-trên-máy-có-docker).
