# T7 HANDOVER — API quản lý căn hộ và cư dân

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

[API Sprint 1](../../sprint-1/apartment-api.md) · [Đường tích hợp](../../sprint-1/integration.md#s1-implementation) · [Ma trận truy vết](../../sprint-1/traceability.md)

## Trạng thái T7

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| T7.1 — Kết nối dữ liệu | Hoàn thành trong code; chưa xác minh MySQL thật tại workspace | JPA đọc bảng T4, không mock/hardcode dữ liệu nghiệp vụ. |
| T7.2 — API căn hộ | Hoàn thành | Danh sách, tìm đúng mã, chi tiết. |
| T7.3 — API cư dân | Hoàn thành | Chỉ trả cư dân có `apartment_id` khớp. |
| T7.4 — AuthN/AuthZ | Hoàn thành cho API đọc | Tái sử dụng opaque Bearer session T6; BQL và ACCOUNTANT đều được đọc. |
| T7.5 — Bàn giao | Hoàn thành có điều kiện | Có code, test, hợp đồng gọi API; cần chạy lại MySQL/JDK 25 chuẩn. |

BQL có thể thêm căn hộ, sửa diện tích và xóa căn hộ chưa có cư dân. Kế toán có quyền đọc. API cư dân hỗ trợ tra cứu.

## API đã triển khai

| Method | Endpoint | Chức năng |
| --- | --- | --- |
| GET | `/api/v1/apartments` | Liệt kê căn hộ, sắp xếp `code`, rồi `id`. |
| GET | `/api/v1/apartments?code=...` | Tìm toàn bộ mã sau `strip`; không phân biệt hoa/thường. |
| GET | `/api/v1/apartments/{apartmentId}` | Xem căn hộ theo ID. |
| GET | `/api/v1/apartments/{apartmentId}/residents` | Xem cư dân của một căn, sắp xếp ID cư dân. |
| POST | `/api/v1/apartments` | BQL gửi `{"code":"A109","areaM2":65.5}`. Thành công trả 201 và `Location`. Mã trùng trả 409 `DUPLICATE_APARTMENT_CODE`. |
| PATCH | `/api/v1/apartments/{apartmentId}` | BQL gửi `{"areaM2":71.5}`. Thành công trả 200 và hồ sơ đã lưu. Mã căn hộ được giữ cố định. |
| DELETE | `/api/v1/apartments/{apartmentId}` | BQL xác nhận xóa căn chưa có cư dân và chưa gắn với kỳ thu. Thành công trả 204. Căn đang có cư dân trả 409 `APARTMENT_HAS_RESIDENTS`. Căn gắn với kỳ thu trả 409 `APARTMENT_HAS_BILLING_TARGETS`. |

Responses thành công là JSON thuần, không bọc `data`, có `Cache-Control: no-store`.

## Request và response mẫu

Đăng nhập T6 lấy token:

```http
POST /api/v1/auth/login
Content-Type: application/json

{"username":"demo_bql","password":"<mật khẩu được cấp khi tạo demo>"}
```

Sau đó truyền `Authorization: Bearer <accessToken>`.

```http
GET /api/v1/apartments?code=%20a101%20
Authorization: Bearer <token>
```

```json
[{"id":101,"code":"A101","areaM2":70}]
```

```http
GET /api/v1/apartments/101
Authorization: Bearer <token>
```

```json
{"id":101,"code":"A101","areaM2":70}
```

```http
GET /api/v1/apartments/101/residents
Authorization: Bearer <token>
```

```json
[
  {"id":1001,"apartmentId":101,"fullName":"Cư dân mẫu A101-01"},
  {"id":1002,"apartmentId":101,"fullName":"Cư dân mẫu A101-02"}
]
```

`GET /api/v1/apartments/102/residents`, `code=A10` và `code=Z999` trả `200 []`.

## Status và lỗi

| Status | Khi nào | JSON code |
| --- | --- | --- |
| 200 | Đọc thành công, gồm danh sách rỗng hợp lệ | — |
| 400 | `code` rỗng/lặp/quá 32 ký tự; ID không phải số nguyên dương | `VALIDATION_ERROR` |
| 401 | Thiếu, sai hoặc hết hạn Bearer token | `UNAUTHENTICATED`; có `WWW-Authenticate: Bearer` |
| 403 | Role không có quyền (không áp dụng cho hai role đọc đã phê duyệt) | `FORBIDDEN` |
| 404 | `apartmentId` không tồn tại | `APARTMENT_NOT_FOUND` |
| 500 | Lỗi xử lý không mong đợi | `INTERNAL_ERROR` |

Ví dụ 404:

```json
{"code":"APARTMENT_NOT_FOUND","message":"Không tìm thấy căn hộ."}
```

## Cấu hình DB và chạy backend

> **Cài bản 2.0** theo [hướng dẫn chạy trên máy cá nhân](../../van-hanh/chay-local.md).
> Các bước dưới đây chỉ dành cho Sprint 1. Hai tệp 01 và 02 chưa đủ để đăng nhập
> bản 2.0. Cần chạy đủ migration và tạo hai tài khoản demo.

Không đặt credentials vào Git. Cần MySQL 8.0.16+ và DB demo mới:

```powershell
mysql --default-character-set=utf8mb4 -u <admin> -p < database\01_schema.sql
mysql --default-character-set=utf8mb4 -u <admin> -p < database\02_seed_demo.sql
```

Thiết lập `DB_URL`, `DB_USER`, `DB_PASSWORD`; URL mặc định là `jdbc:mysql://localhost:3306/an_cu_sprint1`. Với JDK 25:

```powershell
.\scripts\run-backend.ps1
```

Seed chuẩn tạo A101/101 với 2 cư dân, A102/102 với danh sách rỗng và B201/103 với 1 cư dân. ID 999 không tồn tại. Tài khoản mẫu được tạo riêng theo hướng dẫn chạy demo.

## Kiểm thử cURL/Postman

```powershell
$body = @{ username = 'demo_bql'; password = $env:AN_CU_BQL_PASSWORD } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post http://localhost:8080/api/v1/auth/login -ContentType 'application/json' -Body $body
$headers = @{ Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod http://localhost:8080/api/v1/apartments -Headers $headers
Invoke-RestMethod "http://localhost:8080/api/v1/apartments?code=a101" -Headers $headers
Invoke-RestMethod http://localhost:8080/api/v1/apartments/101 -Headers $headers
Invoke-RestMethod http://localhost:8080/api/v1/apartments/101/residents -Headers $headers
```

Lặp lại với `demo_ketoan` và biến `AN_CU_ACCOUNTANT_PASSWORD`. Thử thiếu header, token giả, A10, Z999, mã rỗng, 999, A102 và B201. [Cách tạo demo](../../van-hanh/chay-local.md#dựng-mysql-thủ-công)

## Kết quả đã chạy

- `.\mvnw.cmd '-Dmaven.compiler.release=21' verify` đạt trên JDK 21.0.11: compile, test, đóng gói Spring Boot JAR đều thành công. `backend/pom.xml` vẫn yêu cầu Java 25; đây là build tương thích tạm với release 21, không phải xác nhận build bằng JDK 25.
- `ApartmentApiTest`: **5/5** đạt trên H2/MockMvc. Cả BQL và ACCOUNTANT đều được thử trên danh sách, lọc mã `A101` (cả dạng trim/không phân biệt hoa thường), `A10`, `Z999`, chi tiết, và danh sách cư dân A101/A102/B201; ID 999 trả 404 ở chi tiết và cư dân.
- Full Maven suite: **58/58** đạt, không có failure/error/skip; các test chạy trên H2 (`jdbc:h2:mem:t6-tests`), không phải MySQL. JAR được tạo tại `backend/target/backend-0.0.1-SNAPSHOT.jar`.
- Lệnh `clean verify` không hoàn thành do Maven không xóa được `backend/target/classes/com/example/backend/apartment`; chạy tiếp `verify` không có `clean` đã biên dịch lại source thay đổi, chạy toàn bộ suite và đóng gói thành công. Nguyên nhân lỗi xóa chưa xác định.
- Chưa chạy HTTP/JPA integration T7 với MySQL thật. Environment hiện tại không có JDK 25, MySQL client/server hoặc database credentials. Bằng chứng MySQL 8.4.13 trong `docs/evidence/` là của kiểm thử T6 trước đó, không phải xác nhận T7.
- Không tìm thấy `openapi.json` hoặc tài liệu yêu cầu T2 trong workspace để đối chiếu trực tiếp. T4 được đối chiếu qua `database/01_schema.sql`, `database/02_seed_demo.sql`, `database/03_queries.sql` (US-04/05/06/09); schema và seed không bị sửa. Hợp đồng auth được đối chiếu với `docs/T6_AUTH_API.md`.

## File tạo/sửa

Tạo package `backend/src/main/java/com/example/backend/apartment/` gồm Entity, Repository, DTO, Service, Controller; tạo `backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java`; tạo tài liệu này.

Sửa `backend/src/test/java/com/example/backend/auth/AuthFlowTest.java`: fixture chỉ rõ tên cột để không phụ thuộc thứ tự Hibernate/H2 sau khi thêm Entity T7. Không sửa SecurityConfig, filter/token T6, schema hay seed.

## Hướng dẫn cho T8 và T9

T8 dùng `frontend/src/api/auth.js`, gắn Bearer token sau đăng nhập; 401 quay login, 403 báo thiếu quyền, 404 báo hồ sơ không tồn tại. `[]` cư dân nghĩa là căn có thật nhưng chưa có cư dân.

T9 chạy lại toàn bộ ca trên MySQL demo với BQL và ACCOUNTANT; kiểm JSON theo OpenAPI, `Cache-Control: no-store`, 401 có challenge Bearer và B201 không lẫn cư dân A101.

## Vấn đề/chờ xác nhận

1. Cần JDK 25, MySQL demo và application credentials để chạy/ghi nhận integration test T7 thật; kết quả hiện tại chỉ là H2.
2. Cần cung cấp OpenAPI và yêu cầu T2 chuẩn để hoàn tất đối chiếu hợp đồng/yêu cầu gốc; file không hiện diện trong workspace được kiểm tra.
3. API ghi US-07/08/10/11 vẫn chờ phạm vi T2; T7 không tự triển khai.
