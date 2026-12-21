# Tài liệu thiết kế phần mềm (SDD) · An Cư

Thiết kế của An Cư 2.0, đối chiếu với `aa75a8f` cộng các bản sửa R-01 đến R-08 ngày 21/12/2026. Yêu cầu tương ứng ở [SRS](SRS.md).

## 1. Kiến trúc tổng thể

Ứng dụng web 3 lớp. Trình duyệt chạy React, gọi REST JSON tới Spring Boot; Spring Boot đọc ghi MySQL qua JDBC.

```mermaid
flowchart LR
  U["Trình duyệt · React 19 + Vite"] -->|"HTTPS · Bearer token · /api/v1/*"| B["Spring Boot 4 · Java 25"]
  B -->|"JDBC · tài khoản ứng dụng có quyền giới hạn"| D[("MySQL 8.4")]
```

| Lớp | Công nghệ | Trách nhiệm |
| --- | --- | --- |
| Giao diện | React 19, Vite, CSS thuần | Màn hình theo vai trò, kiểm tra nhập liệu, hiển thị lỗi theo `code` từ API. |
| Dịch vụ | Spring Boot 4, Spring Security, JdbcTemplate | Xác thực, phân quyền, quy tắc nghiệp vụ, giao dịch. |
| Dữ liệu | MySQL 8.4 (H2 chế độ MySQL khi test) | Lưu trữ, khóa duy nhất, khóa ngoại, ràng buộc CHECK. |

Sơ đồ chi tiết: [Component](uml/README.md#3-thành-phần--mã-nguồn-chia-ra-sao), [Deployment](uml/deployment.mmd).

## 2. Thiết kế backend

### 2.1. Gói mã

Mỗi gói theo chiều nghiệp vụ, bên trong chia Controller → Service → Repository (MVC phía máy chủ).

| Gói | Thành phần chính | Nội dung |
| --- | --- | --- |
| `security` | `SecurityConfig`, `BearerTokenFilter`, `TokenStore` | Phân quyền từng endpoint, mặc định `denyAll`; đọc Bearer; cấp và thu hồi token. |
| `auth` | `AuthController`, `AuthService`, `UserAdminController`, `LoginAttemptLimiter` | Đăng nhập, đăng xuất, đổi mật khẩu, quản trị tài khoản, giới hạn số lần đăng nhập. |
| `apartment` | `ApartmentController`, `ResidentController`, `ResidentRecordController`, `VehicleController` và các Service | Căn hộ, cư dân, chủ hộ, tạm trú/tạm vắng, lịch sử biến động (`ResidentEventLog`), phương tiện. |
| `billing` | `BillingConfigController`, `ReceivableController`, `UtilityReadingController`, `PaymentWriteController`, `PaymentReadController`, `ReportController`, `FeeCalculation` | Danh mục phí, đơn giá, kỳ thu, chỉ số, phát hành, ghi thu, hủy, công nợ, biên nhận, báo cáo, CSV. |
| `donation` | `DonationController`, `DonationService` | Đợt đóng góp và khoản đóng góp. |
| `statistics` | `StatisticsController`, `StatisticsService` | Số liệu tổng hợp cho trang Thống kê. |
| `common` | `ApiException`, `GlobalExceptionHandler`, `ErrorResponse` | Định dạng lỗi chung `{ code, message, field }`. |

### 2.2. Xác thực và phiên

- Mật khẩu băm BCrypt trong `app_users.password_hash`.
- Đăng nhập thành công cấp token ngẫu nhiên (`SecureRandom`). `TokenStore` chỉ giữ SHA-256 của token trong bộ nhớ, kèm hạn dùng (mặc định 1.800 giây) và phiên bản tài khoản.
- Đổi mật khẩu, đặt lại mật khẩu hoặc khóa tài khoản cập nhật `session_changed_at`; mọi token cũ của tài khoản đó bị từ chối.
- Khóa tài khoản kiểm số BQL còn hoạt động trong cùng giao dịch, nên không thể khóa mất BQL cuối cùng (`409 LAST_ACTIVE_BQL`).
- Đăng nhập bị giới hạn theo hai mức trong một phút: 30 lần cho một tài khoản tại một địa chỉ mạng, 120 lần cho cả địa chỉ. Một người nhập sai nhiều lần không khóa ngay những người dùng chung mạng.
- Phiên nằm trong bộ nhớ nên khởi động lại máy chủ thì mọi người phải đăng nhập lại.

### 2.3. Tính phí

`FeeCalculation` có hai nhánh:

| Cách tính | Công thức | Cài đặt |
| --- | --- | --- |
| `fixed` | Đơn giá | Strategy trong bảng `STRATEGIES`. |
| `per_m2` | Diện tích × đơn giá, làm tròn HALF_UP về đồng | Strategy trong bảng `STRATEGIES`. |
| `per_unit` | Chỉ số tiêu thụ trong kỳ × đơn giá, làm tròn HALF_UP | `quantityAmount`; số lượng lấy từ `utility_readings`. |
| `per_motor`, `per_car` | Số xe đang gửi tại ngày phát hành × đơn giá | `quantityAmount`; số lượng đếm từ `vehicles`. |

Căn có số lượng 0 được bỏ qua và hiện trong mục "không phát sinh tiền" khi xem trước.

### 2.4. Phát hành khoản phải thu

1. Xem trước (`POST /receivables/preview`): đọc phạm vi kỳ–phí, chọn đơn giá hiệu lực tại ngày phát hành, tính từng căn, trả danh sách và `previewKey`. Không ghi dữ liệu.
2. Phát hành (`POST /receivables/issue`): trong một giao dịch, khóa kỳ, loại phí và cặp kỳ–phí bằng `SELECT … FOR UPDATE`, rồi tính lại và kiểm điều kiện phát hành. Giao diện gửi `previewKey` từ bản xem trước để API đối chiếu. API vẫn hỗ trợ client cũ chỉ gửi hai ID. Ghi toàn bộ khoản với snapshot đơn giá, diện tích hoặc số lượng. Lỗi ở bất kỳ căn nào thì không ghi khoản nào.
3. Khóa duy nhất `receivables(billing_period_id, fee_type_id, apartment_id)` chặn phát hành trùng, kể cả khi hai yêu cầu đến cùng lúc; bên thua nhận `409`.

Sơ đồ: [Sequence](../sprint-3/uml/sequence.svg), [Activity](uml/activity.mmd), [Class](../sprint-3/uml/class.svg).

### 2.5. Ghi thu và hủy lần thu

1. Kế toán gửi `POST /receivables/{id}/payments` với `amountVndExact`, `paymentMethod`, `clientRequestId`, `note`.
2. Service dùng `FOR UPDATE OF pf` để khóa dòng `billing_period_fees` của cặp kỳ–phí. Các lần ghi và hủy cùng cặp dùng chung khóa. Sau khi lấy khóa, service tính số còn nợ = số gốc − tổng lần thu chưa hủy.
3. Từ chối nếu số tiền ≤ 0, vượt số còn nợ hoặc khoản không tồn tại. Nếu `clientRequestId` đã dùng cho khoản này thì trả `409 DUPLICATE_PAYMENT_REQUEST`.
4. Ghi `receivable_payments` với mã biên nhận và `paid_after_vnd`. Trạng thái công nợ `UNPAID`, `PARTIALLY_PAID` hoặc `PAID` được tính từ các lần thu chưa hủy. Snapshot `receivables.status` giữ nguyên `UNPAID`.
5. Hủy (`POST /payments/{id}/void`): ghi `payment_voids` với lý do, người và thời điểm hủy; không sửa dòng gốc; trạng thái khoản tính lại.
6. Nếu mất phản hồi, giao diện giữ `clientRequestId` theo người dùng, kể cả khi phải đăng nhập lại. Gửi lại cùng mã không ghi lần hai.

Hợp đồng chi tiết: [payment-api](../sprint-3/payment-api.md), [payment-read-api](../sprint-3/payment-read-api.md), [receipt-contract](../sprint-3/receipt-contract.md).

### 2.6. Hai người cùng sửa

Bốn bảng `apartments`, `residents`, `fee_types`, `billing_periods` có cột `version`. Client gửi lại phiên bản đã đọc. Service khóa dòng, so phiên bản bằng `RowVersion.check`, rồi mới ghi. Nếu lệch thì trả `409 STALE_DATA` và không ghi gì. Đơn giá dùng phiên bản của loại phí.

Các luồng khác có cách kiểm riêng:

| Luồng | Cách kiểm | Mã lỗi |
| --- | --- | --- |
| Phát hành khoản | `previewKey` của bản xem trước | `PREVIEW_CHANGED` |
| Đóng kỳ | Danh sách phí chưa phát hành mà người dùng đã xem | `PERIOD_CLOSE_PREVIEW_CHANGED` |
| Bỏ căn đã có chỉ số khỏi kỳ | Số chỉ số sẽ xóa mà người dùng đã xác nhận | `READING_REMOVAL_CONFIRMATION_REQUIRED` |

### 2.7. Mẫu thiết kế

| Mẫu | Vị trí |
| --- | --- |
| Layered Architecture | Controller → Service → Repository/`JdbcTemplate` ở 5 miền backend; React dựng phần hiển thị. |
| Repository | `ApartmentRepository`, `ResidentRepository`, `AppUserRepository` bọc truy vấn JPA. |
| DTO | 66 Java `record` cho request/response, gồm khuôn lỗi `ErrorResponse`. |
| Dependency Injection | 29 lớp nhận phụ thuộc qua constructor do Spring tiêm. |
| Singleton | Bean Spring; `TokenStore`, `LoginAttemptLimiter` giữ trạng thái chung. |
| Strategy | `FeeCalculation.STRATEGIES` cho `fixed` và `per_m2`. |
| Chain of Responsibility | Spring Security filter chain có `BearerTokenFilter`. |
| Template Method | `BearerTokenFilter` kế thừa `OncePerRequestFilter`, chỉ viết `doFilterInternal`. |
| Adapter | `apartmentApiAdapter` và `mockApartmentAdapter` cùng giao diện, chọn theo cấu hình. |
| Facade | `authSession.request` che việc gắn token, gọi `fetch`, đổi lỗi cho 10 tệp frontend. |
| Observer | `frontend/src/auth/authSession.js`: `App.jsx` đăng ký nghe thay đổi phiên. |

Bằng chứng từng mẫu: [design-patterns](design-patterns.md).

## 3. Thiết kế frontend

| Thư mục | Nội dung |
| --- | --- |
| `src/pages` | 11 trang: `LoginPage`, `OverviewPage`, `ApartmentListPage`, `ApartmentDetailPage`, `BillingConfigPage`, `BillingPeriodsPage`, `ReceivablesPage`, `ReportsPage`, `DonationsPage`, `StatisticsPage`, `AccountsPage`. |
| `src/components` | Thành phần dùng lại: bảng và form căn hộ, `ResidentList`, `ResidentRecords`, `VehicleList`, `UtilityReadingsPanel`, `ReceivableReport`, `ApartmentDebt`, `ChangePasswordPanel`, thư mục `payment/` (`PaymentFormDialog`, `PaymentHistoryPanel`, `ReceiptModal`). |
| `src/api` | Một module cho mỗi nhóm API, chuyển JSON thành dữ liệu hiển thị; tiền dùng `BigInt`. Mỗi module có file test `node --test`. |
| `src/auth` | Lưu phiên và phát sự kiện đăng nhập/đăng xuất. |

Menu chia nhóm: Không gian làm việc (Tổng quan), Hồ sơ (Căn hộ), Thu phí (Danh mục phí, Kỳ thu, Khoản phải thu, Quỹ đóng góp), Báo cáo (Báo cáo kỳ thu, Thống kê), Quản trị (Tài khoản, chỉ BQL). Nút ghi dữ liệu chỉ hiện với vai trò có quyền; máy chủ vẫn kiểm lại.

## 4. Thiết kế dữ liệu

Sơ đồ lớp nghiệp vụ: [UML mục 2](uml/README.md#2-lớp-nghiệp-vụ--dữ-liệu-liên-quan-thế-nào).

18 bảng, tạo bằng migration 01, 05, 07, 08, 10, 12, 13, 15, 16, 17 trong [database](../../database). Các file 02, 06, 09, 11, 14 chỉ nạp dữ liệu demo. Migration 15–17 thuộc bản 2.0: nới cột chi tiết biến động, thêm khóa biển số chuẩn hóa và thêm cột `version`.

```mermaid
erDiagram
  roles ||--o{ app_users : "role_code"
  apartments ||--o{ residents : "có"
  residents ||--o{ resident_registrations : "có"
  residents ||--o{ resident_events : "có"
  apartments ||--o{ resident_events : "có"
  apartments ||--o{ vehicles : "có"
  fee_types ||--o{ fee_rates : "có"
  billing_periods ||--o{ billing_period_fees : "có"
  fee_types ||--o{ billing_period_fees : "có"
  billing_period_fees ||--o{ billing_targets : "có"
  apartments ||--o{ billing_targets : "có"
  billing_targets ||--o| receivables : "một khoản mỗi căn–kỳ–phí"
  billing_targets ||--o| utility_readings : "chỉ số per_unit"
  fee_rates ||--o{ receivables : "đơn giá áp dụng"
  receivables ||--o{ receivable_payments : "có"
  receivable_payments ||--o| payment_voids : "hủy"
  donation_campaigns ||--o{ donations : "có"
  apartments ||--o{ donations : "có"
  app_users ||--o{ receivable_payments : "recorded_by"
```

| Nhóm | Bảng | Ràng buộc chính |
| --- | --- | --- |
| Tài khoản | `roles`, `app_users` | `username` duy nhất; `active`, `session_changed_at` cho khóa và thu hồi phiên. |
| Hồ sơ | `apartments`, `residents`, `resident_registrations`, `resident_events`, `vehicles` | Mã căn duy nhất; CCCD duy nhất trong cư dân đang ở; tối đa một chủ hộ đang ở mỗi căn; biển số duy nhất trong xe đang gửi theo khóa chuẩn hóa `active_plate_key`; `resident_events` chỉ thêm; `apartments` và `residents` có `version`. |
| Cấu hình thu | `fee_types`, `fee_rates`, `billing_periods`, `billing_period_fees`, `billing_targets`, `utility_readings` | Một đơn giá mỗi loại phí cho mỗi ngày hiệu lực; kỳ có `status` và người, thời điểm đóng; `fee_types` và `billing_periods` có `version`. |
| Phải thu và thanh toán | `receivables`, `receivable_payments`, `payment_voids` | Khóa duy nhất căn–kỳ–phí; `receipt_code` duy nhất; `(receivable_id, client_request_id)` duy nhất; snapshot đơn giá, diện tích, số lượng. |
| Quỹ | `donation_campaigns`, `donations` | `(campaign_id, client_request_id)` duy nhất. |

Tiền lưu theo đồng Việt Nam dưới dạng `DECIMAL` với scale 0. Đơn giá dùng `DECIMAL(12,0)`. Số tiền từng khoản phải thu, lần thu và tổng tại thời điểm ghi thu dùng `DECIMAL(18,0)`. Thời điểm lưu UTC (`*_at_utc`). Ngày nghiệp vụ (`starts_on`, `moved_in_on`…) theo giờ Việt Nam. Xem từ điển dữ liệu [S1](../sprint-1/data-design.md), [S2](../sprint-2/data-design.md) và [S3](../sprint-3/data-design.md).

Tài khoản MySQL của ứng dụng chỉ có `SELECT` và các quyền ghi cần thiết trên từng bảng; không có quyền `DROP` hay `ALTER`. Script cấp quyền: `scripts/provision-docker-demo.sh`, `scripts/start-local.ps1`.

## 5. Thiết kế API

54 endpoint nghiệp vụ dưới `/api/v1`. Danh sách từng endpoint kèm quyền ở [mục lục API](API.md).

Quy ước thiết kế:

- Quyền khai báo tập trung trong `SecurityConfig`. Đường dẫn không khai báo bị `denyAll`.
- Tiền truyền bằng chuỗi số nguyên (`…VndExact`) để JavaScript không làm tròn.
- Mọi lỗi dùng chung khuôn `{ code, message, field }`.
- Trường lạ hoặc sai kiểu bị từ chối với `400`.

Hợp đồng chi tiết theo nhóm: [apartment-api](../sprint-1/apartment-api.md), [receivables-api](../sprint-2/receivables-api.md), [payment-api](../sprint-3/payment-api.md), [payment-read-api](../sprint-3/payment-read-api.md), [report-api](../sprint-3/report-api.md), [resident-api](../sprint-3/resident-api.md), [account-api](../sprint-3/account-api.md), [bluemoon-api](../sprint-3/bluemoon-api.md).

## 6. Giao diện người dùng

Use case bản 2.0: [UML mục 1](uml/README.md#1-use-case--ai-làm-được-gì). Wireframe và Use Case theo sprint: [wireframe-index](../lich-su/closeout-sprint-1-2/wireframe-index.md), [wireframe Sprint 3](../sprint-3/wireframe/wireframe.drawio), [use-case Sprint 3](../sprint-3/uml/use-case.mmd). Ảnh giao diện thật: [presentation-evidence](../lich-su/closeout-sprint-1-2/presentation-evidence.md), `docs/sprint-3/evidence`.

## 7. Triển khai

| Môi trường | Cách dựng |
| --- | --- |
| Máy cá nhân | MySQL 8.4 + `scripts/start-local.ps1`, frontend `npm run dev`. Xem [hướng dẫn chạy local](../van-hanh/chay-local.md). |
| CI | GitHub Actions trên PR và push vào `main`, `release/**`: build và test backend, lint/test/build frontend, build image Docker rồi chạy smoke `api`, `browser`, `payments-flow`, `payments-race`, `payments-browser`, `residents-browser` với MySQL thật. Chỉ `main` đẩy image lên GHCR. Xem [CI/CD](../van-hanh/ci-cd.md). |
| Online | Frontend trên Vercel, backend Spring Boot và MySQL trên Railway; Vercel chuyển `/api/v1/*` sang Railway qua HTTPS. Bản ghi nhận gần nhất là v1. Xem [Triển khai online](../van-hanh/trien-khai-online.md). |

## 8. Kiểm thử

| Lớp | Công cụ | Kết quả chạy trên máy ngày 21/12/2026 |
| --- | --- | --- |
| Backend | JUnit, MockMvc, H2 chế độ MySQL | 364/364 đạt |
| Frontend | `node --test` | 191/191 đạt |
| Tích hợp | Python và Node gọi API thật trên MySQL; Chromium cho luồng giao diện | Đạt |

Chi tiết và phần chưa được kiểm: [Kiểm thử](KIEM_THU.md). Hồ sơ theo sprint: [test-plan S3](../sprint-3/test-plan.md), [test-results S3](../sprint-3/test-results.md), [regression-checklist](../lich-su/closeout-sprint-1-2/regression-checklist.md), [bluemoon-test-cases](../sprint-3/bluemoon-test-cases.md).
