# Sprint 3 · API đọc công nợ và biên nhận

**3.2.3 · Trần Thái Minh · Người rà Trang Công Chấn**

Hợp đồng đọc v0 để Chấn, Dương và Huấn đối chiếu với 3.1.2/3.2.2. Quyền demo và hợp đồng cuối đang chờ nhóm xác nhận theo [PR #18](https://github.com/chantrangcong0-boop/SE_Project/pull/18). Controller và truy vấn dùng [schema 3.2.1](data-design.md) trên [PR #19](https://github.com/chantrangcong0-boop/SE_Project/pull/19). Việc gắn matcher vào cấu hình dùng chung thuộc Chấn theo tracker 3.2.3.

## Route và trường chung

| GET dưới `/api/v1` | 200 | 404 khi có phiên hợp lệ |
| --- | --- | --- |
| `/receivables/balances?periodId={id}` | Mảng số dư từng khoản thuộc kỳ. Xếp theo mã căn, mã phí và ID khoản. Kỳ chưa phát hành trả `[]`. | `PERIOD_NOT_FOUND` |
| `/receivables/{receivableId}/payments` | Mảng lịch sử đúng một khoản, xếp tăng dần theo `recordedAt` rồi `paymentId`. Khoản chưa thu trả `[]`. | `RECEIVABLE_NOT_FOUND` |
| `/payments/{paymentId}/receipt` | Một đối tượng biên nhận đúng giao dịch. `note` có thể là `null`. | `PAYMENT_NOT_FOUND` |

ID là số nguyên dương. ID sai kiểu, không dương hoặc thiếu `periodId` trả `400 VALIDATION_ERROR`. Thời điểm dùng ISO 8601 UTC. Tiền VNĐ dùng chuỗi số nguyên. `recordedBy` là ID tài khoản ghi thu. `recordedByUsername` là tên tài khoản đọc từ `app_users` tại lúc gọi. `paymentStatus` là trạng thái thanh toán suy ra từ tổng giao dịch. Gốc là `receivables.amount_vnd`. API và snapshot Sprint 2 tiếp tục dùng hợp đồng riêng.

Khớp tên dùng chung trong mẫu ghi của 3.1.2 gồm `paymentId`, `receiptCode`, `receivableAmountVndExact`, `paymentAmountVndExact`, `paidVndExact`, `remainingVndExact` và `paymentStatus`. Hai trường số dư tại lần ghi trên lịch sử/biên nhận dùng `paidAfterVndExact`, `remainingAfterVndExact` từ snapshot giao dịch.

## Mẫu JSON cho UI

ID dưới đây là dữ liệu minh họa. UI lấy ID thật từ response. Số gốc của A101 kỳ `2026-10`, phí `DEMO-AREA`, là 490.000 đồng. Nếu lần thử 200.000 đồng bị từ chối giữa hai lần thu, dữ liệu đọc vẫn ở mốc đã thu 300.000 đồng.

### Công nợ A101 ở ba mốc

**Chưa thu**

```json
[
  {
    "receivableId": 11,
    "periodId": 1,
    "periodCode": "2026-10",
    "feeTypeId": 1,
    "feeCode": "DEMO-AREA",
    "apartmentId": 101,
    "apartmentCode": "A101",
    "receivableAmountVndExact": "490000",
    "paidVndExact": "0",
    "remainingVndExact": "490000",
    "paymentStatus": "UNPAID"
  }
]
```

**Đã thu 300.000 đồng**

```json
[
  {
    "receivableId": 11,
    "periodId": 1,
    "periodCode": "2026-10",
    "feeTypeId": 1,
    "feeCode": "DEMO-AREA",
    "apartmentId": 101,
    "apartmentCode": "A101",
    "receivableAmountVndExact": "490000",
    "paidVndExact": "300000",
    "remainingVndExact": "190000",
    "paymentStatus": "PARTIALLY_PAID"
  }
]
```

**Đã thu thêm 190.000 đồng**

```json
[
  {
    "receivableId": 11,
    "periodId": 1,
    "periodCode": "2026-10",
    "feeTypeId": 1,
    "feeCode": "DEMO-AREA",
    "apartmentId": 101,
    "apartmentCode": "A101",
    "receivableAmountVndExact": "490000",
    "paidVndExact": "490000",
    "remainingVndExact": "0",
    "paymentStatus": "PAID"
  }
]
```

### Lịch sử và biên nhận

Khoản chưa thu có lịch sử `[]`. Sau lần thu thứ nhất, mảng chỉ có phần tử đầu. Sau hai lần thu, lịch sử có hai phần tử.

```json
[
  {
    "paymentId": 21,
    "receivableId": 11,
    "receiptCode": "PT-DEMO-01",
    "paymentAmountVndExact": "300000",
    "paidAfterVndExact": "300000",
    "remainingAfterVndExact": "190000",
    "recordedAt": "2026-10-20T03:00:00Z",
    "recordedBy": 2,
    "recordedByUsername": "demo_ketoan"
  },
  {
    "paymentId": 22,
    "receivableId": 11,
    "receiptCode": "PT-DEMO-02",
    "paymentAmountVndExact": "190000",
    "paidAfterVndExact": "490000",
    "remainingAfterVndExact": "0",
    "recordedAt": "2026-10-20T03:10:00Z",
    "recordedBy": 2,
    "recordedByUsername": "demo_ketoan"
  }
]
```

Biên nhận của giao dịch **21** khi mở sau cả hai lần thu:

```json
{
  "paymentId": 21,
  "receivableId": 11,
  "receiptCode": "PT-DEMO-01",
  "periodId": 1,
  "periodCode": "2026-10",
  "feeTypeId": 1,
  "feeCode": "DEMO-AREA",
  "apartmentId": 101,
  "apartmentCode": "A101",
  "receivableAmountVndExact": "490000",
  "paymentAmountVndExact": "300000",
  "paidAfterVndExact": "300000",
  "remainingAfterVndExact": "190000",
  "recordedAt": "2026-10-20T03:00:00Z",
  "recordedBy": 2,
  "recordedByUsername": "demo_ketoan",
  "note": "Thu lần 1"
}
```

Biên nhận **22** trả `paymentAmountVndExact: "190000"`, `paidAfterVndExact: "490000"` và `remainingAfterVndExact: "0"`. Khoản A102 có `receivableId` riêng và chỉ tính giao dịch của khoản đó.

### Mẫu lỗi

Thiếu hoặc hết hiệu lực phiên trả `401` kèm `WWW-Authenticate: Bearer`.

```json
{
  "code": "UNAUTHENTICATED",
  "message": "Vui lòng đăng nhập."
}
```

Giao dịch không tồn tại trả `404`.

```json
{
  "code": "PAYMENT_NOT_FOUND",
  "message": "Không tìm thấy giao dịch thanh toán.",
  "field": "paymentId"
}
```

## Bàn giao và kiểm thử

Chấn thêm matcher chỉ cho ba route GET trước `.anyRequest().denyAll()` sau khi chốt quyền demo. Đoạn cấu hình dưới đây dùng chung cơ chế xác thực hiện tại.

```java
.requestMatchers(HttpMethod.GET,
        "/api/v1/receivables/balances",
        "/api/v1/receivables/*/payments",
        "/api/v1/payments/*/receipt")
    .hasAnyRole("BQL", "ACCOUNTANT")
```

Bản 3.2.3 hiện đi qua deny-by-default của cấu hình chung. Bộ [PaymentReadApiTest](../../backend/src/test/java/com/example/backend/billing/PaymentReadApiTest.java) kiểm hợp đồng MVC và JDBC/H2, đường từ chối truy cập qua cấu hình thật, số tiền theo từng lần thu và hồi quy API Sprint 2. Sau khi gắn matcher, chạy lại kiểm thử HTTP với phiên thật của cả BQL và Kế toán trên bản ghép. Dương và Huấn có thể dùng mẫu JSON phía trên để nối UI. Các yêu cầu truy vết tham chiếu dự thảo `US-S3-02`, `US-S3-03` và `US-S3-04` trong PR #18.

[Sequence Mermaid](uml/sequence.mmd) · [Sequence SVG](uml/sequence.svg) · [Class Mermaid](uml/class.mmd) · [Class SVG](uml/class.svg) · [Kết quả kiểm thử 3.2.3](verification-3.2.3.md)
