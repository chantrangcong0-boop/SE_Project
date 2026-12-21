# Sprint 3 · Hợp đồng API ghi thu · 3.1.2.a

**Hợp đồng v0 của bản triển khai demo, chờ nhóm rà kỹ thuật.** Nguồn là hai
sheet Sprint 3, mục 3.1.2.a và mẫu 3.1.2.
Đã đối chiếu dự thảo quy tắc 3.1.1 (`bdd275a`), migration 08 (`f3fb2d8`),
API đọc (`023a396`) và form (`9ae1b20`). Huy rà quy tắc, Dương và Thái Minh
đối chiếu tên trường. Người yêu cầu xác nhận trong trao đổi ngày 09/12/2026
rằng phạm vi demo đã được Hiển duyệt. Xác nhận này áp dụng cho ghi thu từng
phần trên khoản đã phát hành và quyền demo.

## HT3 · bổ sung

Theo [quyết định Sprint 3](decision-log.md), HT3.03 cần migration 10 của HT3.02.
Ví dụ ghi thu bên dưới đã bổ sung phương thức bắt buộc. Client cũ thiếu trường
này nhận 400. Cả ba API trả 401 nếu thiếu phiên hợp lệ và 403 nếu sai vai trò.

### Hủy lần thu

Chỉ ACCOUNTANT gọi `POST /api/v1/payments/{paymentId}/void`.

```json
{"reason":"Ghi nhầm căn"}
```

HTTP 200 trả số dư hiện tại sau khi loại lần thu đã hủy.

```json
{"paymentId":1,"voided":true,"voidedAt":"2026-12-12T08:00:00Z","voidedBy":2,"paidVndExact":"0","remainingVndExact":"490000"}
```

Lý do thiếu, trống hoặc vượt 65.535 byte UTF-8 (cột TEXT) trả 400, ID không dương trả 400 (`field` là `paymentId`), không tìm thấy trả 404 `PAYMENT_NOT_FOUND`,
hủy lại trả 409 `PAYMENT_ALREADY_VOIDED`. Giữ nguyên giao dịch gốc và mã yêu cầu.
Ghi lại dùng `clientRequestId` mới. Lịch sử và biên nhận vẫn giữ lần thu đã hủy, kèm
`voided`, `voidedAt`, `voidedBy`, `voidReason`; số dư không cộng lần này. Xem
[hợp đồng biên nhận](receipt-contract.md). Lý do được cắt khoảng trắng hai đầu trước khi lưu.

### Đóng kỳ

Chỉ BQL gọi `POST /api/v1/billing/periods/{periodId}/close` không cần body.
Giao diện tải chi tiết kỳ ngay khi mở hộp thoại và gửi danh sách ID của các phí
đang áp dụng, có căn hộ trong phạm vi và chưa phát hành mà BQL vừa xem. Gửi
`{"unissuedFeeIds":[]}` khi không còn phí nào cần cảnh báo. Server kiểm tra lại
trong giao dịch đóng kỳ. Nếu danh sách đã đổi, API trả 409
`PERIOD_CLOSE_PREVIEW_CHANGED` và kỳ vẫn mở để BQL xem lại trước khi xác nhận.

HTTP 200 trả

```json
{"periodCode":"2026-10","status":"CLOSED"}
```

Không tìm thấy trả 404 `PERIOD_NOT_FOUND`. Đóng lại, xem trước, phát hành
hoặc sửa phạm vi kỳ đã đóng trả 409 `PERIOD_CLOSED`. Vẫn cho ghi và hủy thu.
Phí theo diện tích làm tròn HALF_UP đến đồng khi xem trước và phát hành.

## Ghi một lần thu

`POST /api/v1/receivables/{receivableId}/payments` dùng Bearer token và JSON.
`ACCOUNTANT` được ghi. Kiểm phiên và quyền trước khi đọc body hoặc
tra khoản. `receivableId` là ID dương của khoản đã phát hành.

```json
{
  "amountVndExact": "300000",
  "clientRequestId": "req-a101-01",
  "paymentMethod": "CASH",
  "note": "Thu lần 1"
}
```

| Trường | Ràng buộc HT3 |
| --- | --- |
| `amountVndExact` | Bắt buộc, chuỗi khớp `[1-9][0-9]{0,17}`, theo `DECIMAL(18,0)` của migration 08. |
| `clientRequestId` | Bắt buộc, chuỗi 1–128 ký tự theo mẫu `[A-Za-z0-9_-]{1,128}`. Phân biệt chữ hoa/thường. |
| `paymentMethod` | Bắt buộc, chỉ nhận `CASH` hoặc `TRANSFER`. |
| `note` | Tùy chọn, nhận chuỗi hoặc null. Tối đa 1.000 ký tự Unicode. |

Form 3.1.3 đã đồng bộ giới hạn 18 chữ số với API và kiểm số dư bằng chuỗi
tiền nguyên. Xem [kết quả ghép form](../lich-su/sprint-3/form-ghi-thu-3.1.3.md) và [phạm vi demo đã rà](demo-scope-review.md).

Ví dụ HTTP `201 Created` cho A101, kỳ `2026-10`, phí `DEMO-AREA`.
ID và mã biên nhận do server sinh, mã biên nhận được coi là chuỗi định danh.

```json
{
  "paymentId": 1,
  "paymentMethod": "CASH",
  "receiptCode": "PT-DEMO-01",
  "receivableAmountVndExact": "490000",
  "paymentAmountVndExact": "300000",
  "paidVndExact": "300000",
  "remainingVndExact": "190000",
  "paymentStatus": "PARTIALLY_PAID"
}
```

`paidVndExact` và `remainingVndExact` là số dư ngay sau lần thu.
`paymentStatus` là `PARTIALLY_PAID` khi còn nợ hoặc `PAID` khi dư nợ bằng 0.
API đọc số dư dùng thêm `UNPAID` trước lần thu đầu. Chi tiết biên nhận dùng
`paidAfterVndExact` và `remainingAfterVndExact` cho giá trị tại thời điểm ghi.

## Mã lỗi

Body lỗi theo cấu trúc hiện hành `{ "code": "...", "message": "...", "field": "..." }`.
Server bỏ `field` nếu lỗi không gắn với một trường.

| HTTP | code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | ID sai, trường thiếu/sai định dạng hoặc JSON không hợp lệ. |
| 401 | `UNAUTHENTICATED` | Thiếu phiên hoặc phiên hết hiệu lực. |
| 403 | `FORBIDDEN` | Có phiên nhưng không có quyền ghi. |
| 404 | `RECEIVABLE_NOT_FOUND` | Khoản không tồn tại. |
| 409 | `DUPLICATE_PAYMENT_REQUEST` | Mã yêu cầu đã được ghi cho cùng khoản, kể cả khi payload thay đổi. |
| 409 | `PAYMENT_EXCEEDS_BALANCE` | Tiền thu vượt số còn nợ, kể cả khi số còn nợ bằng 0. |

Hai mã 409 được dùng trong v0. Sau khi kiểm đầu vào và tìm được khoản, kiểm trùng
mã trước khi kiểm vượt số dư. Nếu chưa biết lần thu đã ghi thành công hay chưa,
giữ mã cũ khi gửi lại cùng lần thu. Mã chỉ được lưu khi giao dịch thành công.

## Tích hợp và tiêu chí kiểm

- Một giao dịch DB lấy khóa trước khi đọc tổng tiền đã thu, sau đó kiểm mã và
  số dư rồi chèn một dòng vào `receivable_payments`. Dòng này chứa cả mã biên
  nhận và số đã thu sau giao dịch. Snapshot `receivables` giữ nguyên.
- Migration 08 có khóa duy nhất `(receivable_id, client_request_id)` và mã
  biên nhận duy nhất. Thiết kế DB 3.2.1 đề xuất khóa hàng kỳ–phí với
  `FOR UPDATE OF pf` và đọc tổng dưới `READ COMMITTED`. Minh chứng của Công
  Minh tại `f3fb2d8:docs/sprint-3/verification-3.2.1.md` ghi nhận tài khoản
  ứng dụng khóa được hàng kỳ–phí bằng truy vấn JOIN khoản theo đúng ID trên
  MySQL 8.4.13. Khóa trực tiếp trên bảng snapshot bị từ chối. Đây là kiểm
  tra quyền SQL của migration, kiểm tra đồng thời qua HTTP vẫn chờ tích hợp.
- POST ghi và hủy thu chỉ dành cho Kế toán. POST đóng kỳ chỉ dành cho BQL. Matcher GET cho hai vai trò khi ghép
  3.2.3 gồm `/api/v1/receivables/balances`,
  `/api/v1/receivables/*/payments` và `/api/v1/payments/*/receipt`.
- Ca A101 từ 490.000 đ: thu 300.000 đ nhận 201 còn 190.000 đ, gửi lại cùng mã
  nhận 409, thử 200.000 đ với mã mới nhận 409, thu 190.000 đ nhận 201 còn 0 đ.
  Kiểm có đúng hai dòng với hai mã biên nhận khác nhau và snapshot gốc giữ nguyên.
- Ca lỗi quyền hoặc ghi thất bại phải giữ nguyên số dòng và số dư. Ca đồng
  thời trên MySQL của Nam dùng hai mã khác nhau, mỗi yêu cầu 300.000 đ, kỳ vọng
  một 201, một 409 và tổng đã thu 300.000 đ.

### Ca giao dịch cho `PaymentWriteApiTest`

Mỗi ca bắt đầu từ fixture A101 đã phát hành 490.000 đ, chưa thu. Kiểm trực
tiếp các dòng giao dịch và toàn bộ snapshot khoản gốc sau từng yêu cầu.

| Ca dự kiến | Thao tác | Dữ liệu kỳ vọng |
| --- | --- | --- |
| Hai lần thu | Gửi 300.000 đ rồi 190.000 đ với hai mã khác nhau. | Hai lần 201, hai mã biên nhận khác nhau. `paid_after_vnd` lần lượt 300.000 và 490.000. |
| Lặp mã | Sau lần thu 300.000 đ, gửi lại mã cũ với cùng số tiền rồi với số tiền 100.000 đ. | Cả hai trả 409 trùng mã. Còn đúng một dòng và tổng vẫn 300.000. |
| Vượt nợ và thử lại | Sau lần thu 300.000 đ, gửi 200.000 đ với mã mới rồi gửi 190.000 đ với chính mã của yêu cầu bị từ chối. | Lần đầu 409, dữ liệu giữ nguyên. Lần sau 201, có đúng hai dòng. |
| Rollback | Trong kiểm thử tích hợp, tiêm lỗi sau khi câu INSERT chạy thành công trong giao dịch, trước khi service trả về. Sau đó bỏ lỗi và gửi lại cùng mã. | Lần đầu trả lỗi máy chủ, không còn dòng thu hoặc mã đã dùng. Lần sau 201 và chỉ có một dòng thu. |

## Kiểm thử HT3.03 ngày 12/12/2026

Nhánh `feature/ht3-03-payments`, thay đổi cục bộ trên `5eb9010`, Windows,
Java 25.0.5. Trong `backend`, `.\mvnw.cmd -B verify` đạt 96/96 ca.
Trong `frontend`, `npm.cmd test` đạt 73/73 ca sau khi cài phụ thuộc từ cache.
Bộ test frontend dùng transport giả lập, chưa xác nhận tích hợp giao diện.

| Ca MockMvc/H2 | Kết quả |
| --- | --- |
| A101 kỳ đóng, thu 300.000 đ, hủy rồi thu lại với mã mới | Đạt, còn 490.000 đ sau hủy và 190.000 đ sau thu lại |
| Hủy lần hai, thiếu quyền, lý do trống | Đạt, lần lượt 409, 403, 400 |
| Đóng lại, xem trước, phát hành và sửa phạm vi kỳ đóng | Đạt, 409 PERIOD_CLOSED |
| A102 diện tích 62,50 m², đơn giá 7.001 đ | Đạt, xem trước và phát hành cùng 437.563 đ |

### Kiểm thử HTTP với MySQL

Ngày 12/12/2026, chạy JAR từ lượt verify trên với hai MySQL Community
26.10.0 độc lập trên loopback. Mỗi lượt dùng DB mới, các script 01, 02, 05,
06, 07, 08, migration 10 lấy từ `7f35f8d`, tài khoản demo ngẫu nhiên và seed 09.
Ứng dụng dùng quyền của chế độ payments trong `scripts/provision-docker-demo.sh`
tại `7f35f8d`. Không nhập migration vào nhánh HT3.03.

| Lệnh từ thư mục gốc trên môi trường thử riêng | Kết quả |
| --- | --- |
| `python -B tests/api/sprint3_payments.py flow` | Đạt. Sau hai lần thu 300.000 và 190.000 đ, đóng kỳ, hủy lần đầu còn nợ 300.000 đ, hủy lại trả 409. Thu lại bằng TRANSFER trả 201, còn 0 đ và DB lưu đúng phương thức. |
| `python -B tests/api/sprint3_payments.py race` | Đạt. Hai phiên ghi đồng thời nhận 201 và 409. Hai yêu cầu hủy cùng lần thu trả 200 và 409. Còn nợ 490.000 đ, thu lại còn 190.000 đ. |

Ghi và hủy cùng khóa dòng kỳ–phí bằng `FOR UPDATE OF pf` trước khi đọc
tổng ở mức `READ COMMITTED`. Khác với hướng dẫn khóa trực tiếp dòng thanh toán,
cách này giữ quyền SELECT và INSERT trên sổ thu, không cần cấp UPDATE.

Build frontend với `VITE_APARTMENT_DATA_SOURCE=api` và `npm.cmd run build` đạt.
Chưa chạy `bash scripts/smoke-image.sh ancu:ci payments-flow` trên Docker/MySQL 8.4
vì Docker Engine trả HTTP 500. Ca A102 được kiểm bằng H2.

### Phối hợp khi ghép

- SecurityConfig đã có matcher BQL theo API cư dân tại `29917e9` và tài khoản
  tại `8ba7285`. Theo hợp đồng HT3.04 tại `3ee5ffc`, cả hai vai trò được
  GET báo cáo kỳ, CSV và công nợ căn. Công nợ căn dùng quyền GET căn hộ sẵn có.
  Cần kiểm lại với các controller tương ứng khi ghép.
- Form ghi thu yêu cầu chọn tiền mặt hoặc chuyển khoản cho từng lần thu
  và gửi `paymentMethod`. Tại thời điểm ghép HT3.03, API đọc chưa loại lần thu đã
  hủy khỏi số dư; HT3.04 đã bổ sung, số dư hiện chỉ cộng các lần thu chưa hủy.

## Kiểm thử cục bộ

Ngày 09/12/2026, nhánh `codex/s3-312-contract` trên nền `4fde39d`,
Windows, Java 25.0.5, MockMvc và H2 dùng riêng. Chạy từ `backend`:

- `.\mvnw.cmd -o -B -Dtest=PaymentWriteApiTest test`: 4 test đạt.
  Bao phủ thu đủ hai lần, lỗi trùng/vượt nợ, tách theo khoản, xác thực,
  phân quyền và tiêm lỗi sau khi INSERT để kiểm rollback. Lượt chạy đầu
  phát hiện fixture thiếu `billing_targets`; đã sửa và chạy lại.
- `.\mvnw.cmd -o -B verify`: BUILD SUCCESS, 87 test đạt và JAR được đóng gói.
- Kiểm quyền khóa MySQL dựa trên minh chứng migration 3.2.1. Ca HTTP đồng
  thời và kiểm thử trình duyệt Sprint 3 chưa chạy trên bản ghép.
