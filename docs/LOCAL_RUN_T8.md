# Chạy local An Cư trên Windows

## Kết quả cuối trước khi xin duyệt commit

- PASS: UI ID999 hiện trạng thái không tìm thấy căn hộ và nút quay lại.
- PASS: UI tự quay login sau TTL kiểm thử 30 giây, có thông báo phiên hết hạn.
- PASS trong phạm vi quan sát: Chrome QA có --disable-extensions, console trang login chỉ có
  lời nhắc React DevTools; không thấy error/warning. Không suy rộng thành kiểm chứng mọi luồng.
- PASS: DevTools Responsive Width=375, login/header/search/card và chi tiết A101 với hai cư dân
  đã quan sát và thao tác; không thấy tràn ngang trong các vùng đã kiểm tra.
- NOT TESTED: thiết bị điện thoại vật lý.
- Backend đã về 8080/TTL1800; không tạo lại DB hoặc chạy lại seed trong các vòng QA bổ sung.
- 58 backend tests, 34 frontend tests, lint/build và 25 HTTP tests giữ kết quả PASS đã ghi nhận;
  đợt cuối chỉ cập nhật tài liệu/evidence, không sửa mã nguồn ứng dụng nên không chạy lại toàn bộ.

Các mục BLOCKED/console FAIL phía dưới là lịch sử trước vòng QA cuối, đã được xử lý/đối chiếu
theo phạm vi nêu trên. Bằng chứng JSON có mục finalReview để phân biệt.

## Kết quả xác minh ngày 17/11/2026

- PASS: Temurin JDK 25.0.5 tại JAVA_HOME cấp Machine.
- PASS: MySQL84 Running, MySQL client 8.4.13, TCP 127.0.0.1:3306 mở.
- PASS: Maven Wrapper verify bằng Java 25, 58 tests, 0 failures/errors, có executable JAR.
- PASS: frontend 34 tests, lint và API production build.
- PASS: sau khi nhập đúng tài khoản root qua hộp thoại kín, tạo DB mới bằng schema/seed chính thức.
- PASS: 4 bảng InnoDB, PK/FK/UNIQUE/CHECK đúng schema; 3 căn hộ, 3 cư dân, 2 tài khoản seed.
- PASS: tài khoản backend an_cu_t8_app chỉ SELECT trên an_cu_sprint1, không chạy backend bằng root.
- PASS: backend runtime kết nối MySQL thật; Tomcat cổng 8080; frontend API mode cổng 5173.
- PASS: 25/25 ca HTTP qua Vite -> backend -> MySQL, gồm login hai vai trò và lỗi 400/401/403/404.
- PASS trên Chrome desktop: validation thiếu trường, BQL login, danh sách, tìm A101,
  chi tiết đúng hai cư dân, quay lại giữ bộ lọc, xóa lọc, A102 chưa có cư dân, logout.
- PASS bổ sung: UI mất kết nối và retry sau khi phục hồi TCP, giữ nguyên phiên backend.
- PASS bổ sung: responsive ở cửa sổ Chrome 774px, zoom 200% (khoảng 380 CSS px), form,
  card căn hộ và thông tin/cư dân xếp dọc; không thay thế thử trên thiết bị vật lý.
- PASS bổ sung: TTL runtime 30 giây, token thật hết hạn -> server 401 và T8 session anonymous.
- BLOCKED: quan sát UI not-found ID999 và UI tự chuyển login khi hết phiên, vì Computer Use
  bị dừng khi không xác định được URL trình duyệt đủ tin cậy.
- Console: đọc thấy một runtime.lastError về receiving end không tồn tại; thông điệp thường
  liên quan extension. Chưa kết luận nguồn chính xác; chưa thấy lỗi React trong phần đã đọc.
  Không được mô tả console là hoàn toàn sạch.
- Sau QA đã khôi phục backend trực tiếp 8080, TTL 1800; tắt proxy QA; 25/25 HTTP test chạy lại PASS.
- Bằng chứng đã loại bỏ secrets: docs/evidence/t8-local-real-api-2026-11-17.json.

Không dùng kết quả H2 hoặc frontend unit test làm bằng chứng E2E.

## Môi trường terminal

Nếu terminal đã mở trước khi cài Java thì nó chưa nhận môi trường mới. Mở terminal mới hoặc:

```powershell
$env:JAVA_HOME = [Environment]::GetEnvironmentVariable("JAVA_HOME", "Machine")
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
```

Không thay đổi JAVA_HOME/PATH toàn hệ thống.

## Build và test

```powershell
cd C:\Projects\SE_Project\backend
.\mvnw.cmd -B verify
cd ..\frontend
npm.cmd run test
npm.cmd run lint
$env:VITE_APARTMENT_DATA_SOURCE = "api"
npm.cmd run build
```

Dependency hiện có đã dùng build/test thành công. Trên checkout mới chưa có node_modules,
dùng npm.cmd ci (theo lockfile). Maven cần quyền ghi cache .m2 của người dùng.
Chỉ cài thêm khi thiếu; không commit node_modules/target/dist.

## Chạy cả hệ thống

Sau khi có tài khoản MySQL hợp lệ và các cổng 8080/5173 trống:

```powershell
cd C:\Projects\SE_Project
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\start-local.ps1 -DbUser root
```

ExecutionPolicy ở lệnh trên chỉ áp dụng cho tiến trình con, không thay đổi policy hệ thống.
Runner mở hộp thoại nhập kín credentials trên desktop; đây là tài khoản MySQL,
không phải demo_bql/demo_ketoan. Không gửi mật khẩu qua chat.

Root chỉ dùng provisioning. Không lưu mật khẩu root. Runner:

1. Kiểm tra credentials và schema hiện có.
2. Nếu DB chưa có: dùng 01_schema.sql rồi 02_seed_demo.sql chính thức.
3. Nếu đã có: giữ mọi dòng hiện tại; tạo bảng thiếu bằng schema chính thức và chỉ thêm dòng
   seed thiếu theo PK. Dừng nếu phát hiện xung đột unique ID, không UPDATE/DELETE/ALTER.
   Nếu cấu trúc không tương thích hoặc quyền thiếu, phải phối hợp người quản lý DB.
4. Không chạy lại seed toàn bộ trên DB đã có. 03_queries.sql là tài liệu truy vấn, không migration.
5. Tạo tài khoản MySQL an_cu_t8_app nếu chưa có. Password ngẫu nhiên được mã hóa
   DPAPI trong %LOCALAPPDATA%\AnCuLocal\mysql-app.credential.xml, ngoài Git; không ghi đè tài khoản cũ.
6. Cấp SELECT trên database và INSERT, UPDATE, DELETE trên bảng apartments cho an_cu_t8_app. Chạy JAR backend với ddl-auto=none và Vite API mode.
7. Chạy scripts/verify-local.mjs qua Vite proxy, không mock.

Tài khoản ứng dụng dùng quyền ghi trên bảng apartments. Các bước tạo schema và nạp seed dùng tài khoản quản trị.
Mật khẩu chỉ đi qua bộ nhớ/environment của tiến trình backend/MySQL client,
không xuất hiện trong command arguments hoặc file cấu hình.

Runner đã kiểm chứng thành công trên DB mới, startup và 25 ca HTTP thật.
Nhánh bổ sung từng phần cho DB đã có chưa thực thi trên dữ liệu thật ở phiên này.
File DPAPI chỉ giải mã được bằng cùng người dùng Windows; sandbox hạn chế có thể không giải mã được.

## Lỗi 1045

Xác nhận username/password trong MySQL Workbench với kết nối TCP localhost:3306.
Không nhầm mật khẩu ứng dụng với MySQL Server. Không reset mật khẩu, đổi GRANT,
hoặc tạo user root mới để thử vượt lỗi. Khi credentials hợp lệ, chạy lại runner.

## Kiểm thử HTTP độc lập

Sau khi hai dịch vụ chạy:

```powershell
node scripts\verify-local.mjs
```

Checker đọc credentials demo chính thức từ T7_HANDOVER.md vào memory, không in token/password.
Kiểm tra BQL/ACCOUNTANT, search/empty, A101, A102, B201, 999, 400/401/403 và logout frontend.
Ca PATCH chỉ thực hiện bằng ACCOUNTANT và phải bị chặn 403 trước nghiệp vụ; không ghi dữ liệu.
Nếu tài khoản demo đã được đổi mật khẩu trên DB, checker sẽ FAIL; không ghi đè tài khoản đó.
Checker không tự chứng minh trạng thái bộ lọc, layout hoặc bàn phím trên browser.

## Dịch vụ và log

Frontend: http://localhost:5173. Backend: http://127.0.0.1:8080.
Runner khởi chạy nền bằng Hidden và in thư mục TEMP AnCuLocal-* chứa log + process IDs.
Không có credentials trong file processes.json. Không commit các log/runtime files.
Khi cần dừng, xác nhận PID trong processes.json vẫn thuộc đúng instance trước khi dừng;
đóng backend/Vite do bạn chạy trước khi khởi động lại. Không dừng MySQL84 hoặc process không rõ nguồn gốc.

## Trước bàn giao T8

Nghiệm thu browser: login thật, hiển thị vai trò, tìm A101, hai cư dân,
A102 empty residents, ID999 not-found, quay lại giữ bộ lọc, logout, 401/403,
responsive 375/768/1440 và console không có lỗi. Nhãn ảnh phải phân biệt REAL API/MOCK.
Chỉ báo hoàn tất cho nhóm trưởng khi các ca thật đã PASS.

Checklist thủ công cho người review (các ca UI này đã được kiểm tra trong vòng QA cuối):

1. Mở http://localhost:5173/?apartmentId=999, login nếu cần: phải hiện không tìm thấy căn hộ.
2. Với phiên bình thường, đợi hết TTL 30 phút hoặc dùng instance QA TTL ngắn có kiểm soát:
   UI phải quay login, hiện thông báo hết phiên. Không sửa code T6 để làm phép thử.
3. Đối chiếu console trong profile Chrome sạch/không extension để phân loại runtime.lastError.
