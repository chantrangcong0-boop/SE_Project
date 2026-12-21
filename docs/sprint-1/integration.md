# Tích hợp Sprint 1 · T4 đến T9

Đường dữ liệu chính là MySQL → Spring Boot → API có Bearer → React. [Thiết kế dữ liệu](data-design.md) · [Hợp đồng API](apartment-api.md) · [Bằng chứng theo TC](test-results.md)

<a id="s1-run"></a>

## Dựng và tái chạy

| Nhu cầu | Điểm bắt đầu | Điều kiện |
| --- | --- | --- |
| Trình bày trên máy Windows | [Hướng dẫn local T8](../lich-su/sprint-1/chay-local-t8.md) và [script start-local](../../scripts/start-local.ps1) | JDK 25, MySQL và Node/npm. Đặt mật khẩu demo trong môi trường của phiên chạy. API mode ở cổng Vite `5173` và backend mặc định `8080`. |
| Chạy đủ kiểm thử với MySQL mới | [Lệnh build và smoke Docker](../van-hanh/ci-cd.md#chạy-lại-trên-máy-có-docker) | Runner dùng DB tạm riêng, nạp 01/02/05/06/07 và tạo hai tài khoản demo. `bash scripts/smoke-image.sh ancu:ci` chạy tám ca HTTP Sprint 1 trước bộ API Sprint 2. |
| Kiểm tra trình duyệt với API thật | `bash scripts/smoke-image.sh ancu:ci browser` | Playwright và Chromium đã cài. Cùng runner chạy HTTP Sprint 1 trước [kịch bản browser](../../tests/api/sprint2-browser.mjs) có hồi quy căn hộ, phiên và dữ liệu lỗi. |
| Chạy riêng HTTP Sprint 1 | [tests/api/README.md](../../tests/api/README.md) | Dùng demo chuẩn ba căn hộ, có sẵn hai tài khoản. Đặt `AN_CU_API_URL` nếu URL khác mặc định. |

Chạy API mode để nghiệm thu dữ liệu thực. `VITE_APARTMENT_DATA_SOURCE=mock` phục vụ phát triển giao diện độc lập. API mode hiển thị lỗi nếu backend lỗi, không chuyển sang mock. [Factory nguồn dữ liệu](../../frontend/src/data/createApartmentDataSource.js) · [TC-S1-11](test-results.md#tc-s1-11)

<a id="s1-implementation"></a>

## Đường thực thi

| Tầng | Đầu ra và nơi triển khai | Truy ngược |
| --- | --- | --- |
| T4/T5 · dữ liệu | [Schema](../../database/01_schema.sql), [seed](../../database/02_seed_demo.sql), [truy vấn đối chứng](../../database/03_queries.sql). [Migration 07](../../database/07_account_active.sql) hỗ trợ phiên của bản hiện hành. | [Dữ liệu A101](data-design.md#s1-relations) |
| T6 · xác thực API | [AuthController](../../backend/src/main/java/com/example/backend/auth/AuthController.java) → [AuthService](../../backend/src/main/java/com/example/backend/auth/AuthService.java) → [TokenStore](../../backend/src/main/java/com/example/backend/security/TokenStore.java). Lần gọi sau qua [BearerTokenFilter](../../backend/src/main/java/com/example/backend/security/BearerTokenFilter.java) và [SecurityConfig](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java). | [UC-S1-01](use-cases.md#uc-s1-01) · [UC-S1-02](use-cases.md#uc-s1-02) · [UC-S1-03](use-cases.md#uc-s1-03) |
| T7 · hồ sơ | [ApartmentController](../../backend/src/main/java/com/example/backend/apartment/ApartmentController.java) → [ApartmentService](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java) → [ApartmentRepository](../../backend/src/main/java/com/example/backend/apartment/ApartmentRepository.java) và [ResidentRepository](../../backend/src/main/java/com/example/backend/apartment/ResidentRepository.java). | [Hợp đồng đọc](apartment-api.md#s1-api-read) · [Hợp đồng ghi](apartment-api.md#s1-api-write) |
| T8 · phiên trên web | [LoginPage](../../frontend/src/pages/LoginPage.jsx) → [authSession](../../frontend/src/auth/authSession.js) → [auth client](../../frontend/src/api/auth.js). [App](../../frontend/src/App.jsx) mở workspace, chọn một hồ sơ theo `?view=apartments&apartmentId=101` và quyết định hiển thị nút theo vai trò. | [TC-S1-01](test-results.md#tc-s1-01) · [TC-S1-02](test-results.md#tc-s1-02) · [TC-S1-03](test-results.md#tc-s1-03) |
| T8 · tra cứu | [ApartmentListPage](../../frontend/src/pages/ApartmentListPage.jsx) lọc trên danh sách đã tải. [WorkspaceSearch](../../frontend/src/components/WorkspaceSearch.jsx) gọi tìm toàn mã. [ApartmentDetailPage](../../frontend/src/pages/ApartmentDetailPage.jsx) đọc hồ sơ và cư dân qua [apartmentApiAdapter](../../frontend/src/api/apartmentApiAdapter.js). | [TC-S1-04](test-results.md#tc-s1-04) · [TC-S1-05](test-results.md#tc-s1-05) · [TC-S1-06](test-results.md#tc-s1-06) · [TC-S1-09](test-results.md#tc-s1-09) |
| T8 · biểu mẫu và lỗi | [ApartmentForm](../../frontend/src/components/ApartmentForm.jsx) tạo hoặc gửi diện tích, [errorPresentation](../../frontend/src/api/errorPresentation.js) trình bày lỗi API. | [TC-S1-07](test-results.md#tc-s1-07) · [TC-S1-08](test-results.md#tc-s1-08) · [TC-S1-11](test-results.md#tc-s1-11) |
| T9 · kiểm thử | [MockMvc/H2](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java), [HTTP/MySQL](../../tests/api/test_sprint1.py), [Chromium/MySQL](../../tests/api/sprint2-browser.mjs). | [Kết quả và giới hạn](test-results.md) · [Kịch bản demo](demo-script.md) |
