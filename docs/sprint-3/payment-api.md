# Sprint 3 · Hợp đồng API ghi thu · 3.1.2.a

**Hợp đồng v0 của bản triển khai demo, chờ nhóm rà kỹ thuật.** Nguồn là hai
sheet Sprint 3, mục 3.1.2.a và mẫu 3.1.2.
Đã đối chiếu dự thảo quy tắc 3.1.1 (`bdd275a`), migration 08 (`f3fb2d8`),
API đọc (`023a396`) và form (`9ae1b20`). Huy rà quy tắc, Dương và Thái Minh
đối chiếu tên trường. Người yêu cầu xác nhận trong trao đổi ngày 09/12/2026
rằng phạm vi demo đã được Hiển duyệt. Xác nhận này áp dụng cho ghi thu từng
phần trên khoản đã phát hành và quyền demo.

## Ghi một lần thu

`POST /api/v1/receivables/{receivableId}/payments` dùng Bearer token và JSON.
`ACCOUNTANT` được ghi. Kiểm phiên và quyền trước khi đọc body hoặc
tra khoản. `receivableId` là ID dương của khoản đã phát hành.

```json
{
  "amountVndExact": "300000",
  "clientRequestId": "req-a101-01",
  "note": "Thu lần 1"
}
```

| Trường | Ràng buộc v0 |
| --- | --- |
| `amountVndExact` | Bắt buộc, chuỗi khớp `[1-9][0-9]{0,17}`, theo `DECIMAL(18,0)` của migration 08. |
| `clientRequestId` | Bắt buộc, chuỗi 1–128 ký tự theo mẫu `[A-Za-z0-9_-]{1,128}`. Phân biệt chữ hoa/thường. |
| `note` | Tùy chọn, nhận chuỗi hoặc null. Tối đa 1.000 ký tự Unicode. |

Form 3.1.3 hiện chuẩn hóa số 0 đầu và giới hạn đầu vào ở 30 chữ số, còn
giới hạn lưu tiền của migration 08 là 18 chữ số. Khi ghép, Huấn cần đồng
bộ giới hạn với contract đã duyệt để form và API phản hồi thống nhất.

Ví dụ HTTP `201 Created` cho A101, kỳ `2026-10`, phí `DEMO-AREA`.
ID và mã biên nhận do server sinh, mã biên nhận được coi là chuỗi định danh.

```json
{
  "paymentId": 1,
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
- Matcher POST chỉ dành cho Kế toán. Matcher GET cho hai vai trò khi ghép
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

API ghi thu cần migration 08 của 3.2.1 và quyền ứng dụng tương ứng khi chạy
trên MySQL. Các matcher GET đã sẵn sàng để ghép controller đọc của 3.2.3.
Phạm vi kiểm thử ghi thu dùng khoản A101 thuộc kỳ mở. Chính sách khi kỳ đã
đóng tiếp tục được theo dõi trong Question Log 3.1.1. API ghi dựa trên khoản
đã phát hành và chưa có quy trình đóng hoặc mở lại kỳ.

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
