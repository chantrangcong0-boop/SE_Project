# Design pattern trong mã An Cư

Tài liệu liệt kê các mẫu thiết kế **có thật trong code** trên `release/v2.0` tại
`b7e809b`, đối chiếu lại ngày 21/12/2026. Phạm vi gồm backend
Spring Boot (`backend/src/main/java/com/example/backend/`) và frontend React (`frontend/src/`). Mỗi mẫu ghi bốn ý:
là gì, ở đâu trong code, dùng để làm gì trong An Cư, và chỗ còn hạn chế.

Bản trước của tệp này (HT.08, Sprint 1–2) có 5 mẫu: MVC, Repository, Singleton, Strategy và Observer. Bản này đếm
lại trên mã cuối kỳ và thêm 6 mẫu.

## Tóm tắt

| # | Mẫu | Loại | Số chỗ | Hiểu đơn giản | Ở đâu trong code |
| --- | --- | --- | --- | --- | --- |
| 1 | [Layered Architecture](#1-layered-architecture) | Kiến trúc | 5 miền | Chia lớp: nhận request, xử lý luật, đọc/ghi DB | 14 controller và 14 service trong `apartment`, `auth`, `billing`, `donation`, `statistics` |
| 2 | [Repository](#2-repository) | Truy cập dữ liệu | 3 | Gom truy cập bảng vào một interface, service chỉ gọi hàm | `ApartmentRepository`, `ResidentRepository`, `AppUserRepository` |
| 3 | [DTO](#3-dto) | Truy cập dữ liệu | 66 | Khuôn dữ liệu vào/ra API | 66 Java `record` trong 28 tệp |
| 4 | [Dependency Injection](#4-dependency-injection) | Kiến trúc | 29 | Lớp khai báo cần gì, Spring đưa vào qua constructor | 29 lớp nhận service, repository hoặc `JdbcTemplate` |
| 5 | [Singleton](#5-singleton) | Khởi tạo | 2 | Một đối tượng dùng chung cả ứng dụng | `TokenStore`, `LoginAttemptLimiter` |
| 6 | [Strategy](#6-strategy) | Hành vi | 1 | Chọn công thức tính phí theo loại phí | `FeeCalculation.STRATEGIES` |
| 7 | [Chain of Responsibility](#7-chain-of-responsibility) | Hành vi | 1 | Request đi qua chuỗi bộ lọc, bộ nào cũng có thể chặn | Spring Security filter chain + `BearerTokenFilter` |
| 8 | [Template Method](#8-template-method) | Hành vi | 1 | Khung có sẵn, lớp con chỉ viết phần riêng | `BearerTokenFilter extends OncePerRequestFilter` |
| 9 | [Adapter](#9-adapter) | Cấu trúc | 2 | Hai nguồn dữ liệu cùng một giao diện | `apartmentApiAdapter`, `mockApartmentAdapter` |
| 10 | [Facade](#10-facade) | Cấu trúc | 10 | Một hàm gọn che việc gắn token, gọi `fetch`, đổi lỗi | `authSession.request` dùng ở 10 tệp frontend |
| 11 | [Observer](#11-observer) | Hành vi | 1 | Phiên đăng nhập đổi thì giao diện được báo | `authSession.subscribe` + `useSyncExternalStore` |

**Cách đếm.** Mỗi chỗ cài mẫu tính 1. Cột "Người viết" ở từng mục lấy người tạo tệp theo `git log --follow
--diff-filter=A`. Riêng Strategy lấy người viết dòng `CalculationStrategy` theo `git blame`, vì tệp được tạo trước
khi đổi sang Strategy. Tên git được quy về tên thành viên: `Andrewsan314`/`Ta Duc Hien` là Tạ Đức Hiển, `Chan`/`chan756`
là Trang Công Chấn, `mthaiminhvip2` là Trần Thái Minh, `heulwenD` là Lưu Thùy Dương, `TienNam` là Nguyễn Danh Tiến
Nam, `Azios`/`Azios1010` là Nguyễn Văn Huấn.

---

## 1. Layered Architecture

**Là gì.** Chia code thành các lớp xếp chồng, lớp trên chỉ gọi lớp ngay dưới. Mẫu này thay cho "MVC" trong file
mẫu: backend chỉ trả JSON, React dựng giao diện, nên không có View phía server.

**Trong An Cư.** Mỗi miền nghiệp vụ chia giống nhau:

```
*Controller   Nhận request, kiểm định dạng đầu vào, gọi service, trả JSON và mã HTTP.
*Service      Luật nghiệp vụ, mở transaction (@Transactional), ném ApiException khi vi phạm.
Repository / JdbcTemplate   Đọc/ghi MySQL.
```

| Miền | Controller | Service | Người viết |
| --- | --- | --- | --- |
| Căn hộ | [ApartmentController](../../backend/src/main/java/com/example/backend/apartment/ApartmentController.java#L25) | [ApartmentService](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java#L15) | Trần Thái Minh |
| Cư dân, tạm trú/vắng | [ResidentController](../../backend/src/main/java/com/example/backend/apartment/ResidentController.java#L20), [ResidentRecordController](../../backend/src/main/java/com/example/backend/apartment/ResidentRecordController.java#L25) | [ResidentService](../../backend/src/main/java/com/example/backend/apartment/ResidentService.java#L19), [ResidentRegistrationService](../../backend/src/main/java/com/example/backend/apartment/ResidentRegistrationService.java#L26) | Lưu Thùy Dương |
| Phương tiện | [VehicleController](../../backend/src/main/java/com/example/backend/apartment/VehicleController.java#L23) | [VehicleService](../../backend/src/main/java/com/example/backend/apartment/VehicleService.java#L23) | Nguyễn Đức Huy |
| Đăng nhập, tài khoản | [AuthController](../../backend/src/main/java/com/example/backend/auth/AuthController.java#L17), [UserAdminController](../../backend/src/main/java/com/example/backend/auth/UserAdminController.java#L19) | [AuthService](../../backend/src/main/java/com/example/backend/auth/AuthService.java#L15), [UserAdminService](../../backend/src/main/java/com/example/backend/auth/UserAdminService.java#L19) | Nguyễn Đức Huy |
| Loại phí, kỳ thu, phát hành | [BillingConfigController](../../backend/src/main/java/com/example/backend/billing/BillingConfigController.java#L30), [ReceivableController](../../backend/src/main/java/com/example/backend/billing/ReceivableController.java#L19) | [BillingConfigService](../../backend/src/main/java/com/example/backend/billing/BillingConfigService.java#L39), [ReceivableService](../../backend/src/main/java/com/example/backend/billing/ReceivableService.java#L28) | Tạ Đức Hiển |
| Ghi thu, hủy lần thu, chỉ số điện | [PaymentWriteController](../../backend/src/main/java/com/example/backend/billing/PaymentWriteController.java#L17), [UtilityReadingController](../../backend/src/main/java/com/example/backend/billing/UtilityReadingController.java#L17) | [PaymentWriteService](../../backend/src/main/java/com/example/backend/billing/PaymentWriteService.java#L18), [UtilityReadingService](../../backend/src/main/java/com/example/backend/billing/UtilityReadingService.java#L21) | Trang Công Chấn |
| Lịch sử thu, báo cáo | [PaymentReadController](../../backend/src/main/java/com/example/backend/billing/PaymentReadController.java#L15), [ReportController](../../backend/src/main/java/com/example/backend/billing/ReportController.java#L20) | [PaymentReadService](../../backend/src/main/java/com/example/backend/billing/PaymentReadService.java#L18), [ReportService](../../backend/src/main/java/com/example/backend/billing/ReportService.java#L19) | Trần Thái Minh |
| Quỹ đóng góp | [DonationController](../../backend/src/main/java/com/example/backend/donation/DonationController.java#L26) | [DonationService](../../backend/src/main/java/com/example/backend/donation/DonationService.java#L25) | Trang Công Chấn |
| Thống kê | [StatisticsController](../../backend/src/main/java/com/example/backend/statistics/StatisticsController.java#L8) | [StatisticsService](../../backend/src/main/java/com/example/backend/statistics/StatisticsService.java#L17) | Trần Thái Minh |

**Vì sao dùng.** Quy tắc nghiệp vụ (vượt nợ, kỳ đã đóng, một chủ hộ) nằm ở service nên test được bằng MockMvc mà
không cần giao diện. Controller mỏng, dễ đọc khi đối chiếu với tài liệu API.

**Hạn chế.**
- Lớp dữ liệu không đồng nhất: căn hộ, cư dân, tài khoản dùng JPA; thu phí, thanh toán, quỹ, phương tiện, thống kê
  dùng `JdbcTemplate` với SQL viết tay ngay trong service.
- Kiểm định dạng đầu vào nằm lẫn chỗ: có nơi ở controller (`PaymentWriteController`), có nơi ở service
  (`ResidentService`, `BillingConfigService`).

## 2. Repository

**Là gì.** Một interface gom các thao tác đọc/ghi của một bảng; service gọi hàm, không tự viết SQL.

**Trong An Cư.**

| Tệp | Bảng | Người viết |
| --- | --- | --- |
| [ApartmentRepository](../../backend/src/main/java/com/example/backend/apartment/ApartmentRepository.java#L9) | `apartments` | Trần Thái Minh |
| [ResidentRepository](../../backend/src/main/java/com/example/backend/apartment/ResidentRepository.java#L14) | `residents` | Trần Thái Minh |
| [AppUserRepository](../../backend/src/main/java/com/example/backend/auth/AppUserRepository.java#L11) | `app_users` | Nguyễn Đức Huy |

Cả ba kế thừa `JpaRepository`. Spring Data sinh truy vấn từ tên phương thức, ví dụ tìm căn theo mã.

**Hạn chế.** Chỉ 3 bảng có repository. Mười lăm bảng còn lại được service đọc/ghi trực tiếp bằng `JdbcTemplate`, nên
SQL của thu phí nằm rải trong `ReceivableService`, `PaymentWriteService`, `BillingConfigService`.

## 3. DTO

**Là gì.** Đối tượng chỉ chở dữ liệu giữa client và server, tách khỏi entity của database.

**Trong An Cư.** 66 Java `record` trong 28 tệp. Ví dụ:
- [ApartmentDto](../../backend/src/main/java/com/example/backend/apartment/ApartmentDto.java),
  [ResidentDto](../../backend/src/main/java/com/example/backend/apartment/ResidentDto.java): dữ liệu trả về, không lộ
  entity JPA.
- [LoginRequest](../../backend/src/main/java/com/example/backend/auth/LoginRequest.java),
  [LoginResponse](../../backend/src/main/java/com/example/backend/auth/LoginResponse.java),
  [UserDto](../../backend/src/main/java/com/example/backend/auth/UserDto.java): đăng nhập không bao giờ trả `password_hash`.
- `PaymentWriteController.Request(amountVndExact, clientRequestId, paymentMethod, note)`: tiền gửi dạng chuỗi số
  nguyên để không mất chính xác.
- [ErrorResponse](../../backend/src/main/java/com/example/backend/common/ErrorResponse.java): một khuôn lỗi chung
  `{ code, message, field }` cho mọi API.

Nhiều tệp nhất: `BillingConfigService` (13 record), `ReceivableService` (8).

**Hạn chế.** Record không tự kiểm ràng buộc (không dùng Bean Validation), nên mỗi controller/service tự viết đoạn
kiểm tra. Nhiều record khai báo lồng trong service thay vì gói riêng.

## 4. Dependency Injection

**Là gì.** Lớp không tự `new` thứ nó cần; nó khai báo trong constructor và container đưa vào.

**Trong An Cư.** 29 lớp nhận service, repository hoặc `JdbcTemplate` qua constructor với trường `private final`. Ví dụ `PaymentWriteController`
nhận `PaymentWriteService`; `ApartmentService` nhận `ApartmentRepository` và `ResidentRepository`;
[SecurityConfig](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java#L33) khai báo các
`@Bean` để Spring tạo và tiêm.

**Vì sao dùng.** Test thay được phụ thuộc: các lớp `*ApiTest` chạy cùng service thật trên H2, còn test đơn vị như
`FeeCalculationTest` gọi thẳng mà không cần Spring.

**Hạn chế.** Không dùng interface cho service, nên muốn thay một service bằng bản giả phải dựng lại context.

## 5. Singleton

**Là gì.** Chỉ có một đối tượng của lớp trong cả ứng dụng, mọi nơi dùng chung.

**Trong An Cư.** Mọi `@Service`, `@RestController`, `@Component` đều là singleton do Spring quản lý. Hai bean dưới đây
**cần** đúng một thể hiện vì giữ trạng thái chung:

| Bean | Giữ gì | Người viết |
| --- | --- | --- |
| [TokenStore](../../backend/src/main/java/com/example/backend/security/TokenStore.java#L21) | Phiên đăng nhập theo token; đăng xuất, khóa tài khoản, đặt lại mật khẩu đều thu hồi tại đây | Nguyễn Đức Huy |
| [LoginAttemptLimiter](../../backend/src/main/java/com/example/backend/auth/LoginAttemptLimiter.java#L12) | Số lần đăng nhập sai theo client, sinh lỗi `TOO_MANY_LOGIN_ATTEMPTS` | Tạ Đức Hiển |

**Hạn chế.** Đây là singleton của container, không phải GoF Singleton tự cài. Trạng thái nằm trong bộ nhớ một tiến
trình: khởi động lại thì mất phiên, chạy nhiều bản backend thì các bản không thấy phiên của nhau.

## 6. Strategy

**Là gì.** Một họ thuật toán cùng giao diện, chọn cái phù hợp lúc chạy thay vì viết `if/else` dài.

**Trong An Cư.** [FeeCalculation](../../backend/src/main/java/com/example/backend/billing/FeeCalculation.java#L12)
khai báo `CalculationStrategy` và bảng `STRATEGIES`. Loại phí `fixed` trả đơn giá (ví dụ 120.000 đ); `per_m2` nhân
diện tích với đơn giá (70 m² × 7.000 đ = 490.000 đ). Dòng 41 chọn strategy theo phương thức của loại phí. Người viết
phần Strategy: Trang Công Chấn (commit "refactor: select billing calculation strategies", 09/12/2026).

[FeeCalculationTest](../../backend/src/test/java/com/example/backend/billing/FeeCalculationTest.java) kiểm hai công
thức, đơn giá hoặc diện tích sai, phương thức thiếu và kết quả lẻ VNĐ.

**Hạn chế.** Ba phương thức tính theo số lượng (`per_unit`, `per_motor`, `per_car`) không nằm trong `STRATEGIES`. Chúng
đi nhánh riêng qua `usesQuantity` (dòng 23) và `quantityAmount`. Thêm một cách tính mới vẫn phải sửa
`ReceivableService`.

## 7. Chain of Responsibility

**Là gì.** Request đi qua một chuỗi bộ xử lý; mỗi bộ làm phần mình rồi chuyển tiếp hoặc dừng lại.

**Trong An Cư.** [SecurityConfig](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java#L130)
chèn `BearerTokenFilter` vào chuỗi filter của Spring Security, trước bộ lọc đăng nhập mặc định. Mỗi request đi qua:
`BearerTokenFilter` (đọc token, gắn người dùng) → kiểm quyền theo đường dẫn và vai trò → controller. Bước nào
từ chối thì chuỗi dừng, và `RestAuthenticationEntryPoint` hoặc `RestAccessDeniedHandler` trả 401/403 theo khuôn
`ErrorResponse`. Người viết: Nguyễn Đức Huy.

**Hạn chế.** Chuỗi là của Spring Security, nhóm chỉ thêm một mắt xích. Quyền khai báo tập trung trong một tệp
(33 lần `requestMatchers`), sửa nhầm thứ tự thì quy tắc sau bị che.

## 8. Template Method

**Là gì.** Lớp cha viết sẵn khung các bước, lớp con chỉ điền bước riêng.

**Trong An Cư.** [BearerTokenFilter](../../backend/src/main/java/com/example/backend/security/BearerTokenFilter.java#L20)
kế thừa `OncePerRequestFilter`. Lớp cha lo phần khung: bảo đảm filter chạy đúng một lần mỗi request, kể cả khi
request được chuyển tiếp nội bộ. Nhóm chỉ viết
[doFilterInternal](../../backend/src/main/java/com/example/backend/security/BearerTokenFilter.java#L38): tách header
`Authorization`, tra `TokenStore`, đặt người dùng vào `SecurityContext`. Người viết: Nguyễn Đức Huy.

**Hạn chế.** Chỉ có một chỗ, và khung là của Spring chứ không phải lớp cha do nhóm tự viết.

## 9. Adapter

**Là gì.** Bọc một nguồn dữ liệu để nó khớp giao diện mà phần còn lại của ứng dụng mong đợi.

**Trong An Cư.** Giao diện căn hộ gọi cùng các hàm `listApartments`, `searchApartments`, `getApartmentById`,
`getResidentsByApartmentId`. Có hai adapter đáp ứng giao diện này:

| Adapter | Nguồn | Người viết |
| --- | --- | --- |
| [createApartmentApiAdapter](../../frontend/src/api/apartmentApiAdapter.js#L116) | REST API thật, có token, đổi JSON thành dữ liệu hiển thị | Nguyễn Danh Tiến Nam |
| [createMockApartmentAdapter](../../frontend/src/mocks/mockApartmentAdapter.js#L33) | Dữ liệu mẫu từ SQL seed, giả lập độ trễ và hủy request | Nguyễn Danh Tiến Nam |

[createApartmentDataSource](../../frontend/src/data/createApartmentDataSource.js#L4) chọn adapter theo
`VITE_APARTMENT_DATA_SOURCE` (`mock` hoặc `api`). Nhờ vậy frontend demo được trước khi backend xong ở Sprint 1.

**Hạn chế.** Adapter mock chỉ có 4 hàm đọc. Các hàm ghi (tạo căn, thêm cư dân, chuyển đi) chỉ có ở adapter API, nên
chế độ `mock` không dùng được cho chức năng Sprint 3.

## 10. Facade

**Là gì.** Một giao diện gọn che một chuỗi bước phức tạp bên dưới.

**Trong An Cư.** [createAuthClient](../../frontend/src/api/auth.js#L24) có hàm `request` (dòng 38) gói cả việc chỉ cho
phép đường dẫn `/api/`, gắn token, gọi `fetch`, đọc JSON hoặc tệp CSV, và đổi lỗi HTTP thành `ApiError`. `authSession.request` bọc thêm bước
xử lý phiên hết hạn. 10 tệp gọi qua mặt tiền này thay vì tự `fetch`, gồm `billingApi`, `billingActionsApi`,
`paymentReadApi`, `reportApi`, `donationApi`, `vehicleApi`, `residentRecordsApi`, `statisticsApi`, `accountApi` và
`apartmentApiAdapter`. Người viết `auth.js`: Nguyễn Đức Huy (T6).

**Hạn chế.** Mỗi module API vẫn tự kiểm và chuyển dữ liệu trả về, nên đoạn kiểm kiểu bị lặp giữa các tệp.

## 11. Observer

**Là gì.** Bên phát giữ danh sách người nghe; khi trạng thái đổi thì báo cho tất cả.

**Trong An Cư.** [authSession](../../frontend/src/auth/authSession.js#L27) giữ `listeners` (một `Set`). `subscribe`
thêm người nghe và trả hàm gỡ; `publish` gọi lần lượt khi đăng nhập, đăng xuất hoặc phiên hết hạn.
[App.jsx](../../frontend/src/App.jsx#L211) đăng ký qua `useSyncExternalStore(authSession.subscribe,
authSession.getSnapshot)`, nên khi API trả 401 thì cả ứng dụng quay về màn đăng nhập. Người viết `authSession.js`:
Nguyễn Danh Tiến Nam. [authSession.test.js](../../frontend/src/auth/authSession.test.js) kiểm các chuyển trạng thái.

**Hạn chế.** Chỉ có một người nghe (`App.jsx`). Backend không có event bus: các sự kiện như phát hành hay ghi thu
không báo cho thành phần khác.

---

## Không xếp vào bảng

Các kỹ thuật dưới đây có trong code nhưng không phải design pattern GoF. Chúng là điểm mạnh về dữ liệu tiền tệ:

| Kỹ thuật | Ở đâu | Làm gì |
| --- | --- | --- |
| Khóa chống trùng (idempotency key) | `PaymentWriteService.record` | Cùng `clientRequestId` thì không ghi thu lần hai (`DUPLICATE_PAYMENT_REQUEST`) |
| Khóa lạc quan theo phiên bản | `RowVersion.check` ở căn hộ, cư dân, loại phí, đơn giá, phạm vi kỳ (`STALE_DATA`); `BillingConfigService` (`scopeVersion`), `ReceivableService` (`PREVIEW_CHANGED`), `ReportController` (`REPORT_CHANGED`) | Chặn ghi khi dữ liệu đã đổi sau lúc người dùng xem |
| Khóa bi quan | `SELECT … FOR UPDATE` trong 7 service và 3 repository | Hai người ghi thu cùng lúc không làm sai số dư |
| Chụp lại dữ liệu, không xóa cứng | Khoản phải thu, hủy lần thu, cư dân chuyển đi | Số đã phát hành không đổi khi sửa căn hộ; lịch sử được giữ |

Trạng thái thanh toán `UNPAID → PARTIALLY_PAID → PAID` không được tính là State Machine: trạng thái được suy ra từ số
tiền đã thu ([PaymentReadService](../../backend/src/main/java/com/example/backend/billing/PaymentReadService.java)),
không có lớp quản lý chuyển trạng thái.
