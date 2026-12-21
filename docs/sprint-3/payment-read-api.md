# Sprint 3 · API đọc công nợ và biên nhận

**3.2.3 · Trần Thái Minh · Người rà Trang Công Chấn**

Các route đọc 3.2.3 đã ghép vào main qua [PR #29](https://github.com/chantrangcong0-boop/SE_Project/pull/29). HT3.04 bổ sung dữ liệu phương thức/hủy theo [quyết định Q-S3-03](decision-log.md#q-s3-03) và sử dụng [migration 10](../../database/10_ht3_completion.sql).

## Route và trường chung

| GET dưới `/api/v1` | 200 | 404 khi có phiên hợp lệ |
| --- | --- | --- |
| `/receivables/balances?periodId={id}` | Mảng số dư từng khoản thuộc kỳ. Xếp theo mã căn, mã phí và ID khoản. Kỳ chưa phát hành khoản nào trả `[]`. | `PERIOD_NOT_FOUND` |
| `/receivables/{receivableId}/payments` | Mảng lịch sử đúng một khoản, xếp tăng dần theo `recordedAt` rồi `paymentId`. Khoản chưa từng ghi thu trả `[]`. | `RECEIVABLE_NOT_FOUND` |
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

Khoản chưa từng ghi thu có lịch sử `[]`. Sau lần thu thứ nhất, mảng chỉ có phần tử đầu. Sau hai lần thu, lịch sử có hai phần tử.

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
    "recordedByUsername": "demo_ketoan",
    "paymentMethod": "CASH",
    "voided": false,
    "voidedAt": null,
    "voidedBy": null,
    "voidReason": null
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
    "recordedByUsername": "demo_ketoan",
    "paymentMethod": "CASH",
    "voided": false,
    "voidedAt": null,
    "voidedBy": null,
    "voidReason": null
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
  "note": "Thu lần 1",
  "paymentMethod": "CASH",
  "voided": false,
  "voidedAt": null,
  "voidedBy": null,
  "voidReason": null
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

<a id="ht304-voided-payments"></a>
## HT3.04 · Phương thức và lần thu đã hủy

Cả lịch sử và biên nhận trả thêm năm trường. `paymentMethod` là `CASH` hoặc `TRANSFER`, migration 10 đặt mặc định `CASH` cho dữ liệu cũ. `voided` là boolean. Khi chưa hủy, `voidedAt`, `voidedBy` và `voidReason` là `null`. Khi đã hủy, đây lần lượt là thời điểm UTC, ID tài khoản hủy và lý do hủy.

```json
{
  "paymentMethod": "CASH",
  "voided": true,
  "voidedAt": "2026-10-20T03:15:00.123456Z",
  "voidedBy": 2,
  "voidReason": "Ghi nhầm căn"
}
```

Sau khi hủy lần thu 300.000đ của A101, số đã thu hiện tại trở về 0 và còn nợ 490.000đ. Lịch sử vẫn có một dòng, biên nhận lần đó vẫn giữ snapshot 300.000đ đã thu và 190.000đ còn nợ lúc ghi. UI dùng cờ `voided` để hiển thị **ĐÃ HỦY**. Các lần thu còn hiệu lực được tính vào số dư hiện tại của [báo cáo, CSV và công nợ theo căn](report-api.md).

## Bàn giao và kiểm thử

Các route đọc 3.2.3 dùng matcher cho hai vai trò BQL và Kế toán. Bộ [PaymentReadApiTest](../../backend/src/test/java/com/example/backend/billing/PaymentReadApiTest.java) kiểm hợp đồng, số dư sau hủy, biên nhận lịch sử và hồi quy snapshot Sprint 2.

[Sequence Mermaid](uml/sequence.mmd) · [Sequence SVG](uml/sequence.svg) · [Class Mermaid](uml/class.mmd) · [Class SVG](uml/class.svg) · [Kết quả kiểm thử 3.2.3](../lich-su/sprint-3/api-doc-cong-no-3.2.3.md)
