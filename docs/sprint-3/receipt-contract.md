# Sprint 3 - Receipt Contract

- Mã việc: 3.2.2.b
- Người thực hiện: Lưu Thùy Dương
- Người rà: Nguyễn Đức Huy
- Ngày: 09/12/2026
- Baseline: 4fde39d255ebb8559d3ca53ba94d984cb6b53f20
- Trạng thái: Dự thảo, chờ xác nhận contract cuối.
- Cập nhật 19/12/2026 (A-11): bổ sung phương thức thu và hủy lần thu theo code tại `cf37e28`
  và [Q-S3-03](decision-log.md#q-s3-03).

## 1. Nguồn đối chiếu

- [Acceptance Criteria](acceptance.md)
- [PR #18 - Quy tắc nghiệp vụ Sprint 3](https://github.com/chantrangcong0-boop/SE_Project/pull/18)
- [PR #19 - Thiết kế dữ liệu thanh toán](https://github.com/chantrangcong0-boop/SE_Project/pull/19)
- [PR #21 - API đọc công nợ và biên nhận](https://github.com/chantrangcong0-boop/SE_Project/pull/21), commit 023a396.
- Tracker Sprint 3, mục 3.2.2 và 3.2.3.

Tên trường và JSON mẫu bên dưới sử dụng theo
hợp đồng API đọc v0 của Thái Minh.

Contract ghi thu cuối của 3.1.2 và quyền demo
vẫn cần được xác nhận theo Q-S3-02, Q-S3-03 và Q-S2-06.

## 2. Phạm vi và quyền

| Chức năng | BQL | Kế toán |
| --- | --- | --- |
| Xem công nợ | Có | Có |
| Xem lịch sử thanh toán | Có | Có |
| Xem biên nhận | Có | Có |
| Ghi nhận thanh toán | Không | Có |
| Hủy lần thu | Không | Có |

- Chỉ đọc dữ liệu đã ghi thành công.
- Không tạo biên nhận mới khi mở lại biên nhận.
- Không sửa, xóa hoặc hoàn thu. Lần thu ghi nhầm được hủy bằng một bản ghi hủy riêng,
  giữ nguyên giao dịch gốc và mã biên nhận; xem [API hủy](payment-api.md#hủy-lần-thu).
- Không thay đổi snapshot khoản phải thu Sprint 2.
- Quyền trên là phạm vi demo đề xuất, chưa phải chính sách cuối.

## 3. API liên quan

| Method | Route | Kết quả thành công |
| --- | --- | --- |
| GET | /api/v1/receivables/balances?periodId={id} | 200, mảng số dư |
| GET | /api/v1/receivables/{receivableId}/payments | 200, mảng lịch sử |
| GET | /api/v1/payments/{paymentId}/receipt | 200, đối tượng biên nhận |

Route ghi thu đề xuất của 3.1.2:

POST /api/v1/receivables/{receivableId}/payments

Contract ghi thu do Chấn phụ trách.
Tài liệu này không thay đổi route hoặc cấu hình phân quyền.

## 4. Trường dữ liệu chung

### 4.1. Định danh khoản phải thu

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| receivableId | Integer | ID khoản phải thu đã phát hành |
| periodId | Integer | ID kỳ thu |
| periodCode | String | Mã kỳ thu |
| feeTypeId | Integer | ID loại phí |
| feeCode | String | Mã loại phí |
| apartmentId | Integer | ID căn hộ |
| apartmentCode | String | Mã căn hộ |

ID phải là số nguyên dương.
UI sử dụng ID từ response, không cố định theo mã căn hoặc fixture.

### 4.2. Số dư hiện tại

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| receivableAmountVndExact | String | Số gốc từ snapshot đã phát hành |
| paidVndExact | String | Tổng số tiền đã thu hiện tại |
| remainingVndExact | String | Số tiền còn nợ hiện tại |
| paymentStatus | String | Trạng thái thanh toán suy ra |

paymentStatus gồm:

- UNPAID
- PARTIALLY_PAID
- PAID

Không ghi đè receivables.status của Sprint 2.

### 4.3. Lịch sử thanh toán

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| paymentId | Integer | ID giao dịch |
| receivableId | Integer | ID khoản phải thu |
| receiptCode | String | Mã biên nhận |
| paymentAmountVndExact | String | Số tiền của lần thu |
| paidAfterVndExact | String | Tổng đã thu ngay sau lần thu này |
| remainingAfterVndExact | String | Số còn nợ ngay sau lần thu này |
| recordedAt | String | Thời điểm ghi thu, ISO 8601 UTC |
| recordedBy | Integer | ID tài khoản ghi thu |
| recordedByUsername | String | Tên tài khoản tại thời điểm truy vấn |
| paymentMethod | String | `CASH` hoặc `TRANSFER` |
| voided | Boolean | `true` nếu lần thu đã bị hủy |
| voidedAt | String hoặc null | Thời điểm hủy, ISO 8601 UTC |
| voidedBy | Integer hoặc null | ID tài khoản hủy |
| voidReason | String hoặc null | Lý do hủy |

Lần thu đã hủy vẫn nằm trong lịch sử và biên nhận vẫn mở được. `paidAfterVndExact` và
`remainingAfterVndExact` giữ giá trị tại thời điểm thu, kể cả khi lần này hoặc lần trước đó
bị hủy sau này. Số dư hiện tại (mục 4.2) chỉ cộng các lần thu chưa hủy.

Lịch sử sắp tăng dần theo recordedAt, sau đó paymentId.
Khoản chưa thu trả mảng rỗng [].

### 4.4. Chi tiết biên nhận

Biên nhận bao gồm:

- Các trường định danh khoản tại mục 4.1.
- Các trường giao dịch tại mục 4.3.
- receivableAmountVndExact: số gốc của khoản.
- note: ghi chú lần thu, kiểu String hoặc null.

Mỗi biên nhận thuộc đúng một paymentId.
receiptCode là mã biên nhận duy nhất.

Số tiền dùng chuỗi số nguyên VNĐ, không có dấu phân cách.
Frontend chỉ định dạng tiền khi hiển thị,
không tính toán tiền bằng số thực.

## 5. Phân biệt số dư hiện tại và số dư biên nhận

| Dữ liệu | Trường sử dụng |
| --- | --- |
| Công nợ hiện tại | paidVndExact, remainingVndExact |
| Biên nhận của một lần thu | paidAfterVndExact, remainingAfterVndExact |

Không dùng số dư hiện tại để thay thế số dư trên biên nhận cũ.

Ví dụ A101 sau khi thu đủ 490000:

| Nội dung | Lần 1 | Lần 2 |
| --- | ---: | ---: |
| Tiền lần thu | 300000 | 190000 |
| Đã thu sau giao dịch | 300000 | 490000 |
| Còn nợ sau giao dịch | 190000 | 0 |

Mặc dù công nợ hiện tại bằng 0,
biên nhận lần 1 vẫn phải hiển thị còn nợ 190000.

recordedByUsername được đọc từ app_users tại lúc gọi API.
Không khẳng định tên tài khoản là snapshot bất biến.

## 6. JSON mẫu

Các ID, mã biên nhận, thời điểm và tên tài khoản dưới đây
là dữ liệu minh họa theo PR #21, không phải dữ liệu chạy thật.

### 6.1. Công nợ A101 sau khi thu đủ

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

### 6.2. Lịch sử hai lần thu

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

### 6.3. Biên nhận lần 1

GET /api/v1/payments/21/receipt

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

### 6.4. Biên nhận lần 2

GET /api/v1/payments/22/receipt

```json
{
  "paymentId": 22,
  "receivableId": 11,
  "receiptCode": "PT-DEMO-02",
  "periodId": 1,
  "periodCode": "2026-10",
  "feeTypeId": 1,
  "feeCode": "DEMO-AREA",
  "apartmentId": 101,
  "apartmentCode": "A101",
  "receivableAmountVndExact": "490000",
  "paymentAmountVndExact": "190000",
  "paidAfterVndExact": "490000",
  "remainingAfterVndExact": "0",
  "recordedAt": "2026-10-20T03:10:00Z",
  "recordedBy": 2,
  "recordedByUsername": "demo_ketoan",
  "note": "Thu lần 2",
  "paymentMethod": "CASH",
  "voided": false,
  "voidedAt": null,
  "voidedBy": null,
  "voidReason": null
}
```

## 7. Xử lý lỗi API đọc

| HTTP | Mã lỗi | Cách xử lý UI |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Kiểm tra ID hoặc tham số |
| 401 | UNAUTHENTICATED | Yêu cầu đăng nhập lại |
| 404 | PERIOD_NOT_FOUND | Tải lại hoặc chọn kỳ khác |
| 404 | RECEIVABLE_NOT_FOUND | Tải lại danh sách khoản |
| 404 | PAYMENT_NOT_FOUND | Tải lại lịch sử giao dịch |

Lỗi mạng hoặc lỗi tải dữ liệu phải hiển thị trạng thái lỗi
và cho phép tải lại. Không thay lỗi bằng danh sách rỗng.

Ví dụ lỗi không tìm thấy biên nhận:

```json
{
  "code": "PAYMENT_NOT_FOUND",
  "message": "Không tìm thấy giao dịch thanh toán.",
  "field": "paymentId"
}
```

## 8. Yêu cầu đối với frontend

PaymentHistoryPanel:

- Đọc lịch sử theo receivableId.
- Hiển thị mã biên nhận, tiền lần thu, thời điểm và người ghi.
- Có trạng thái đang tải, trống, lỗi và tải lại.
- Chọn giao dịch theo paymentId.

ReceiptModal:

- Đọc đúng biên nhận theo paymentId được chọn.
- Hiển thị căn hộ, kỳ thu, loại phí, mã biên nhận.
- Hiển thị số gốc, tiền lần thu, đã thu và còn nợ sau lần thu.
- Hiển thị thời điểm, người ghi và ghi chú nếu có.
- Hiển thị phương thức thu. Biên nhận đã hủy có nhãn **ĐÃ HỦY**, tài khoản hủy (theo ID),
  thời điểm và lý do; ghi rõ các số bên dưới là số tại thời điểm thu.
- Đóng hộp thoại không thay đổi dữ liệu.

Sau khi ghi thu thành công, trang chung tải lại số dư
và lịch sử. Việc tích hợp trang ReceivablesPage.jsx thuộc Huấn.

## 9. Truy vết Acceptance Criteria

| Nội dung | AC liên quan |
| --- | --- |
| Đọc số dư theo khoản | AC-S3-02.1, AC-S3-02.2 |
| Quyền đọc | AC-S3-02.3, AC-S3-03.3, AC-S3-04.3 |
| Thứ tự lịch sử | AC-S3-03.1 |
| Lịch sử rỗng và request bị từ chối | AC-S3-03.2 |
| Giữ số dư biên nhận cũ | AC-S3-04.1 |
| Mở đúng giao dịch | AC-S3-04.2 |

## 10. Giới hạn và điểm chờ

- Hợp đồng đọc sử dụng PR #21, commit 023a396.
- Tên trường ghi thu cuối chờ đối chiếu 3.1.2.
- Quyền demo chờ xác nhận theo PR #18.
- Matcher GET dùng chung chưa được tích hợp tại mốc nguồn.
- JSON mẫu dùng cho wireframe và phát triển frontend độc lập.
- Không bổ sung chức năng xuất PDF riêng cho biên nhận (dùng lệnh in của trình duyệt) hoặc hoàn thu.
  Hủy lần thu đã có, theo cập nhật ở đầu tài liệu.
- Chưa chạy API/UI trong bước soạn contract này.

Các ví dụ là dữ liệu mong đợi, không phải kết quả kiểm thử.