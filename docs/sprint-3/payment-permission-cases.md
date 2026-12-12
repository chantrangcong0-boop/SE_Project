# Kiểm quyền và biên số tiền · 3.1.4

Phạm vi là API ghi thu của bản demo đã tích hợp. Đối chiếu [quy tắc](business-rules.md), [hợp đồng ghi](payment-api.md) và [ma trận truy vết](traceability.md).

| Mã | Cách kiểm | Kết quả cần thấy |
| --- | --- | --- |
| TC-S3-05 | POST ghi thu với phiên thiếu, đã thu hồi, BQL và Kế toán. | Thiếu/thu hồi 401, BQL 403, Kế toán hợp lệ 201. Sau các lỗi, đối chiếu nguyên trạng snapshot và giao dịch. |
| TC-S3-06 | Kế toán gửi trường tiền thiếu, null, rỗng, 0, âm, lẻ, sai kiểu hoặc quá giới hạn. | 400 và bảng thanh toán giữ nguyên. |
| TC-S3-02–04 | Ghi 300.000 đồng, thử 200.000 đồng, rồi ghi nốt 190.000 đồng. | 201 → 409 → 201. Ca xung đột giữ lại đúng giao dịch đầu. |
| TC-S3-07 | Gửi lại cùng mã của giao dịch đã ghi. | 409 và chỉ một giao dịch được lưu cho mã đó. |
| TC-S3-10 | BQL và Kế toán đọc công nợ, lịch sử và biên nhận. | Cả hai đọc được, phiên thiếu hoặc đã thu hồi nhận 401. |

- [PaymentWriteApiTest](../../backend/src/test/java/com/example/backend/billing/PaymentWriteApiTest.java) kiểm HTTP và dữ liệu với MockMvc/H2. Tại `backend/` chạy `.\mvnw.cmd -B -Dtest=PaymentWriteApiTest test`.
- [Bộ kiểm HTTP/MySQL](../../tests/api/sprint3_payments.py) chạy qua `bash scripts/smoke-image.sh ancu:ci payments-flow` với DB thử riêng. Kiểm đồng thời chạy bằng chế độ `payments-race`.
- [Báo cáo chạy lại](test-results.md) ghi kết quả và phạm vi của từng lớp.

<a id="ht3-06"></a>
## HT3.06 · Ma trận quyền chính thức và API tài khoản

Nguyễn Đức Huy · 12/12/2026 · Đối chiếu [ma trận đã chốt 11/12](business-rules.md#permission-matrix-final), [QĐ-02](decision-log.md#qd-02), [hợp đồng tài khoản](account-api.md). Phần 3.1.4 bên trên giữ lịch sử và ca biên số tiền đã có; HT3.06 mở rộng test quyền cho toàn bộ thao tác. Không làm lại test giao dịch/đồng thời do Chấn/Nam phụ trách.

Mỗi dòng dưới có **ba ca**: `NONE`, `BQL`, `ACCOUNTANT`, gọi HTTP qua filter chain thật tại [PermissionMatrixTest](../../backend/src/test/java/com/example/backend/security/PermissionMatrixTest.java). Khi 401/403, so sánh mọi hàng của các bảng fixture trước/sau, gồm tài khoản, căn/cư dân, cấu hình, snapshot khoản và giao dịch; không chỉ so số dòng.

### Route hiện có và route tài khoản trong PR HT3.06

| Mã route trong test | Method / route | Không phiên | BQL | Kế toán |
| --- | --- | --- | --- | --- |
| APARTMENT-LIST | GET `/api/v1/apartments` | 401 | 200 | 200 |
| APARTMENT-DETAIL | GET `/api/v1/apartments/101` | 401 | 200 | 200 |
| RESIDENT-LIST | GET `/api/v1/apartments/101/residents` | 401 | 200 | 200 |
| APARTMENT-CREATE | POST `/api/v1/apartments` | 401 | 201 | 403 |
| APARTMENT-UPDATE | PATCH `/api/v1/apartments/101` | 401 | 200 | 403 |
| APARTMENT-DELETE | DELETE `/api/v1/apartments/102` chưa được dùng | 401 | 204 | 403 |
| FEE-LIST | GET `/api/v1/billing/fees` | 401 | 200 | 200 |
| FEE-CREATE | POST `/api/v1/billing/fees` | 401 | 201 | 403 |
| FEE-UPDATE | PATCH `/api/v1/billing/fees/1` | 401 | 200 | 403 |
| RATE-LIST | GET `/api/v1/billing/fees/1/rates` | 401 | 200 | 200 |
| RATE-CREATE | POST `/api/v1/billing/fees/1/rates` | 401 | 201 | 403 |
| RATE-UPDATE | PATCH `/api/v1/billing/fees/1/rates/1`, giữ giá đã dùng | 401 | 200 | 403 |
| PERIOD-LIST | GET `/api/v1/billing/periods` | 401 | 200 | 200 |
| PERIOD-DETAIL | GET `/api/v1/billing/periods/2` | 401 | 200 | 200 |
| PERIOD-CREATE | POST `/api/v1/billing/periods` | 401 | 201 | 403 |
| PERIOD-SCOPE | PATCH `/api/v1/billing/periods/2/scope`, OPEN/chưa phát hành/version mới | 401 | 200 | 403 |
| RECEIVABLE-PREVIEW | POST `/api/v1/receivables/preview` | 401 | 200 | 200 |
| RECEIVABLE-ISSUE | POST `/api/v1/receivables/issue` | 401 | 201 | 201 |
| RECEIVABLE-LIST | GET `/api/v1/receivables?periodId=1` | 401 | 200 | 200 |
| BALANCE-READ | GET `/api/v1/receivables/balances?periodId=1` | 401 | 200 | 200 |
| PAYMENT-HISTORY | GET `/api/v1/receivables/11/payments` | 401 | 200 | 200 |
| PAYMENT-RECEIPT | GET `/api/v1/payments/21/receipt` | 401 | 200 | 200 |
| PAYMENT-WRITE | POST `/api/v1/receivables/11/payments`, tiền hợp lệ | 401 | 403 | 201 |
| USER-LIST | GET `/api/v1/users` | 401 | 200 | 403 |
| USER-CREATE | POST `/api/v1/users` | 401 | 201 | 403 |
| USER-LOCK | PATCH `/api/v1/users/2`, active=false | 401 | 200 | 403 |
| USER-UNLOCK | PATCH `/api/v1/users/2`, active=true | 401 | 200 | 403 |
| USER-PASSWORD | POST `/api/v1/users/2/password` | 401 | 200 | 403 |

**28 dòng × 3 trạng thái = 84 ca quyền có thể chạy** trên mốc nền + tính năng HT3.06. ID, mã kỳ và payload trong bảng là fixture tổng hợp, không phải dữ liệu môi trường dùng chung. Mã ca đầy đủ khi chạy là `MATRIX-{mã route}-{NONE|BQL|ACCOUNTANT}`; tên parameterized test hiển thị route và vai trò.

### Route còn chờ thành viên khác

| Mã route | Route dự kiến từ hướng dẫn nhóm | Không phiên | BQL | Kế toán | PR/đầu mối đang chờ |
| --- | --- | --- | --- | --- | --- |
| PAYMENT-VOID | POST `/api/v1/payments/21/void` | 401 | 403 | 200 | PR **HT3.03 · Phương thức thanh toán, hủy lần thu, đóng kỳ, làm tròn** — Chấn |
| PERIOD-CLOSE | POST `/api/v1/billing/periods/2/close` | 401 | 200 | 403 | PR HT3.03 — Chấn |
| REPORT-PERIOD | GET `/api/v1/reports/periods/1` | 401 | 200 | 200 | PR **HT3.04 · Báo cáo kỳ, CSV và công nợ theo căn** — Thái Minh |
| REPORT-CSV | GET `/api/v1/reports/periods/1/export.csv` | 401 | 200 | 200 | PR HT3.04 — Thái Minh |
| APARTMENT-BALANCE | GET `/api/v1/apartments/101/receivables` | 401 | 200 | 200 | PR HT3.04 — Thái Minh |
| RESIDENT-CREATE | POST `/api/v1/apartments/101/residents` | 401 | 201 | 403 | PR **HT3.05 · Quản lý cư dân và chủ hộ** — Dương |
| RESIDENT-UPDATE | PATCH `/api/v1/residents/1001` | 401 | 200 | 403 | PR HT3.05 — Dương |
| RESIDENT-MOVE-OUT | POST `/api/v1/residents/1001/move-out` | 401 | 200 | 403 | PR HT3.05 — Dương |

**8 dòng × 3 = 24 ca dự kiến chưa chạy.** Tại lúc đối chiếu mốc `5eb9010`, các PR triển khai HT3.03–05 chưa có số PR. Ba nhóm parameterized test dùng `@Disabled` có lý do và **tên PR** chờ trong annotation. Surefire có thể đếm mỗi nhóm bị tắt là một skipped test, không phải 24 PASS. Không tự đổi ma trận cho khớp phản hồi deny-all của route chưa triển khai.

Khi PR tương ứng merge: cập nhật theo contract thực tế; thêm fixture migration 10/bảng hủy/cư dân; mở `@Disabled`, kiểm lại từng HTTP và dữ liệu sau từ chối. Snapshot cần gồm thêm bảng mới như `payment_voids` khi nhóm đó được mở. Ghi số PR/SHA thực tế và kết quả mới trong bàn giao, không sửa log cũ.

Payload `PAYMENT-WRITE` đang bám API thật của mốc `5eb9010`, chưa có trường phương thức thanh toán. Khi HT3.03 merge phải thêm `paymentMethod: "CASH"` (hoặc giá trị hợp lệ theo contract mới) cho ca này; không sửa kỳ vọng quyền 403/201 để né validation mới.

### Ca nghiệp vụ tài khoản và biên dữ liệu

Các ca dưới chạy qua [UserAdminApiTest](../../backend/src/test/java/com/example/backend/auth/UserAdminApiTest.java), bổ sung cho ma trận vai trò:

| Nhóm | Bước và kết quả cần thấy |
| --- | --- |
| AC-S3-10.1 · Tạo | BQL tạo hai vai trò được; tài khoản mới đăng nhập được, hash khác plaintext và kiểm BCrypt đúng. Response chỉ có id/username/role/active; log không chứa mật khẩu/hash. |
| Trùng tên | 409 `DUPLICATE_USERNAME`, toàn bộ hàng tài khoản gốc không đổi. |
| AC-S3-10.2 · Khóa | Tạo hai session cho cùng người; khóa → cả hai bị xóa khỏi store, request tiếp theo 401; đăng nhập khi khóa thất bại. Mở khóa → token cũ vẫn 401, đăng nhập mới được. |
| Đặt lại mật khẩu | Token cũ bị thu hồi, mật khẩu cũ không đăng nhập được. Reset tài khoản đang khóa không tự mở khóa; mở khóa xong đăng nhập bằng mật khẩu mới. |
| AC-S3-10.3 · Tự khóa / sai vai trò | Tự khóa 409 giữ dữ liệu; Kế toán 403 theo ma trận, dữ liệu không đổi. |
| Tự reset | BQL reset mật khẩu chính mình được; token đang dùng bị thu hồi, phải đăng nhập lại. |
| JSON / trường / ID | Thiếu, null, sai kiểu, trường lạ/trùng, mật khẩu ngắn hoặc quá 72 byte UTF-8: 400; không đổi DB và không thu hồi session do request thất bại. ID không tồn tại 404. |
| Route ngoài hợp đồng | DELETE tài khoản, GET chi tiết đơn, POST sửa role vẫn bị deny-all, không đổi dữ liệu. |

### Lệnh và giới hạn

Tại `backend/`, dùng JDK 25:

```powershell
.\mvnw.cmd -B -Dtest=UserAdminApiTest,PermissionMatrixTest,AuthFlowTest,TokenStoreTest test
.\mvnw.cmd -B verify
```

Tại `frontend/`: `npm test`, `npm run lint -- --deny-warnings`, và build với `VITE_APARTMENT_DATA_SOURCE=api`. Test Node chứng minh client/validation, không thay kiểm trình duyệt. Test H2 dùng schema/fixture riêng, không chứng minh grant hoặc hành vi MySQL. Các lớp kiểm được báo kết quả riêng, không tính ca `@Disabled` là đạt.
