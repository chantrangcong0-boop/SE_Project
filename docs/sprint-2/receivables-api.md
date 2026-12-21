# Hợp đồng API khoản phải thu Sprint 2

Cả BQL và Kế toán có thể gọi các đường dẫn dưới đây theo [ma trận quyền demo](policy-input.md#s2-permissions). Dùng `Authorization: Bearer <token>` lấy từ `POST /api/v1/auth/login`. Xem [cách tạo tài khoản demo](../van-hanh/chay-local.md#dựng-mysql-thủ-công).

## Điểm gọi API

| Phương thức và đường dẫn | Đầu vào | Thành công |
| --- | --- | --- |
| `POST /api/v1/receivables/preview` | JSON `{"periodId":1,"feeTypeId":1}` | `200`, kỳ, phí, cách tính, ngày tính giá, giá, các dòng tính được, tổng và lỗi theo căn nếu có |
| `POST /api/v1/receivables/issue` | `periodId`, `feeTypeId` và `previewKey` từ lần xem trước khi xác nhận trên UI | `201`, mảng các khoản đã lưu trong kỳ và phí vừa phát hành |
| `GET /api/v1/receivables?periodId=1` | `periodId` là số nguyên dương | `200`, mảng khoản phải thu thuộc kỳ. Kỳ chưa phát hành trả `[]`. |

Preview chỉ đọc. Khi xác nhận, API kiểm tra lại dữ liệu và tính tại thời điểm phát hành. Nếu `previewKey` đã đổi, API yêu cầu xem trước lại. API giữ tương thích với khách từ PR #4 chỉ gửi hai ID. `totalVnd` là tổng các dòng tính được, còn `issues` khác rỗng thì cặp kỳ–phí không thể phát hành. Mỗi dòng có thêm `amountVndExact` và preview có `totalVndExact` dưới dạng chuỗi số nguyên để JavaScript hiển thị tiền chính xác, kể cả số vượt giới hạn số nguyên an toàn.

Ví dụ preview kỳ 2026-10, phí diện tích:

```json
{
  "periodId": 1,
  "periodCode": "2026-10",
  "feeTypeId": 1,
  "feeCode": "DEMO-AREA",
  "calculationMethod": "per_m2",
  "rateDate": "2026-11-29",
  "rateId": 1,
  "unitPriceVnd": 7000,
  "items": [
    {"apartmentId": 101, "apartmentCode": "A101", "areaM2": 70.00, "quantity": null, "amountVnd": 490000, "amountVndExact": "490000"},
    {"apartmentId": 102, "apartmentCode": "A102", "areaM2": 62.50, "quantity": null, "amountVnd": 437500, "amountVndExact": "437500"}
  ],
  "issues": [],
  "skipped": [],
  "totalVnd": 927500,
  "totalVndExact": "927500",
  "previewKey": "<chuỗi do máy chủ trả về>"
}
```

Một dòng mẫu từ `issue` hoặc `list`:

```json
{
  "id": 1,
  "periodId": 1,
  "periodCode": "2026-10",
  "feeTypeId": 1,
  "feeCode": "DEMO-AREA",
  "apartmentId": 101,
  "apartmentCode": "A101",
  "rateId": 1,
  "calculationMethod": "per_m2",
  "areaM2": 70.00,
  "quantity": null,
  "unitPriceVnd": 7000,
  "amountVnd": 490000,
  "amountVndExact": "490000",
  "status": "UNPAID",
  "issuedAt": "2026-11-29T11:30:00Z",
  "issuedBy": 2
}
```

Với phí cố định, `areaM2` của khoản là null. Nếu số tiền của một căn sau khi làm tròn vượt
`999999999999999999` đ, preview đưa căn đó vào `issues` với trường `amountVnd`.
Phát hành khi còn lỗi này trả 409 `INVALID_RECEIVABLES` và không ghi khoản nào.

| HTTP | `code` | Giao diện có thể xử lý |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Kiểm lại JSON, `periodId`, `feeTypeId`. Dùng `field` nếu có. |
| 401/403 | Trạng thái phiên/quyền của API Sprint 1 | Đăng nhập lại hoặc báo thiếu quyền. |
| 404 | `PERIOD_FEE_NOT_FOUND`, `PERIOD_NOT_FOUND` | Tải lại danh sách kỳ/phí. |
| 409 | `ALREADY_ISSUED` | Thông báo đã phát hành và mở tra cứu kỳ. Bản ghi gốc được giữ. |
| 409 | `PREVIEW_CHANGED` | Yêu cầu xem trước lại trước khi xác nhận. Dữ liệu chưa được ghi. |
| 409 | `NOT_ISSUABLE`, `NO_BILLING_TARGETS` | Kiểm trạng thái kỳ/phí và danh sách căn. |
| 409 | `RATE_NOT_EFFECTIVE`, `RATE_AMBIGUOUS`, `INVALID_RECEIVABLES` | Kiểm cấu hình giá hoặc mở lại preview để đọc lỗi theo căn. |

## API cấu hình

Đường dẫn bên dưới nối sau `/api/v1/billing`. BQL và Kế toán đọc được cả ba loại cấu hình. BQL ghi cấu hình trong demo, gồm sửa phạm vi kỳ đang mở trước lần phát hành đầu tiên. BQL có thể đóng kỳ theo [quyết định Sprint 3](../sprint-3/decision-log.md). [Ma trận và nguồn](policy-input.md#s2-permissions)

| Endpoint | Request mẫu và kiểm tra | Phản hồi chính |
| --- | --- | --- |
| `GET /fees` | Bearer | 200, mảng đối tượng có `id`, `code`, `name`, `calculationMethod`, `active`, `version` |
| `POST /fees`, `PATCH /fees/{feeId}` | `{"code":"DEMO-AREA","name":"Phí quản lý mẫu","calculationMethod":"per_m2","active":true}`. `PATCH` bắt buộc thêm `"version"` đọc từ GET. | 201/200, đối tượng đã lưu kèm `version`. Mã giữ nguyên khi sửa. Trùng mã hoặc đổi cách tính sau khi có giá trả 409. `version` cũ trả `409 STALE_DATA`. |
| `GET /fees/{feeId}/rates` | Bearer | 200, mảng `id`, `feeTypeId`, `unitPriceVnd`, `effectiveFrom`, `effectiveTo` |
| `POST /fees/{feeId}/rates`, `PATCH /fees/{feeId}/rates/{rateId}` | `{"unitPriceVnd":7000,"effectiveFrom":"2026-10-01","effectiveTo":null,"version":0}`, với `version` là phiên bản **loại phí** đọc từ `GET /fees`. Giá dương, số nguyên, tối đa 12 chữ số. Khoảng nửa mở, không chồng lấn. | 201/200, đơn giá đã lưu kèm `feeVersion` (phiên bản mới của loại phí). Loại phí đã đổi sau khi mở form, kể cả đổi cách tính, trả `409 STALE_DATA`. Khoảng chồng lấn trả 409. Đơn giá đã phát hành khóa giá và ngày bắt đầu. Ngày kết thúc mới phải sau ngày áp giá gần nhất, nếu không trả `409 RATE_ALREADY_USED`. |
| `GET /periods`, `GET /periods/{periodId}` | Bearer | 200, mảng hoặc đối tượng kỳ kèm `scopeVersion` và `version`. Danh sách chưa có kỳ trả `[]`. |
| `POST /periods` | `{"periodCode":"2027-01","startsOn":"2027-01-01","endsBefore":"2027-02-01","fees":[{"feeTypeId":1,"apartmentIds":[101]}]}` | 201, kỳ `OPEN`. Tháng được chọn không quá 12 tháng tới, sai trả 400 tại `periodCode` (QĐ-V2-11 · R-08). Kỳ phải khớp tháng được chọn. Mỗi phí đang hoạt động và có tập căn không rỗng. Tháng trùng trả 409. |
| `PATCH /periods/{periodId}/scope` | BQL gửi `scopeVersion` và `version` nhận từ GET cùng toàn bộ `fees` theo định dạng tạo kỳ. | 200, kỳ với phạm vi đã cập nhật và `version` mới (giữ nguyên nếu phạm vi không đổi). `version` cũ trả `409 STALE_DATA`. Kỳ đã đóng trả `409 PERIOD_CLOSED`. Kỳ đang mở đã phát hành bất kỳ khoản nào trả `409 PERIOD_SCOPE_LOCKED`. Phạm vi vừa được người khác cập nhật trả `409 PERIOD_SCOPE_CHANGED`. |

Ví dụ một kỳ để UI nạp lựa chọn:

```json
{
  "id": 1,
  "periodCode": "2026-10",
  "startsOn": "2026-10-01",
  "endsBefore": "2026-11-01",
  "status": "OPEN",
  "version": 0,
  "scopeVersion": "6f1c2c1e-3b0a-3d41-9e55-2a7d0c8f4b10",
  "fees": [
    {
      "id": 1,
      "code": "DEMO-AREA",
      "name": "Phí quản lý mẫu theo diện tích",
      "calculationMethod": "per_m2",
      "active": true,
      "issued": false,
      "targets": [{"id": 101, "code": "A101"}, {"id": 102, "code": "A102"}]
    }
  ]
}
```

<a id="s2-row-version"></a>

**Kiểm phiên bản (v2 · E-05 · QĐ-V2-07).** Loại phí và kỳ thu có `version`, bắt đầu từ 0. Các thao tác sửa ở trên bắt buộc gửi `version`. Thiếu hoặc sai kiểu trả `400 VALIDATION_ERROR` với `field:"version"`. Server khóa bản ghi, so `version` rồi cập nhật bằng `version = version + 1`. Không khớp thì trả `409 STALE_DATA` với thông báo "Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu." và không ghi gì. Lưu mà không đổi gì chỉ cần khớp `version` và không tăng nó. Thêm hoặc sửa đơn giá tăng `version` của loại phí, nên tab khác đang mở form đơn giá hay loại phí phải tải lại. Đóng kỳ, nhập chỉ số và tài khoản không dùng `version`. Cần chạy [migration 17](../../database/17_v2_row_version.sql).

Lỗi dùng chung `code`, `message` và `field` khi có. Ví dụ `409 {"code":"RATE_OVERLAP","message":"Khoảng hiệu lực trùng với một đơn giá đã có.","field":"effectiveFrom"}`. Kế toán gọi ghi nhận 403 trước khi server xử lý body. [Kết quả HTTP và UI](integration.md#kết-quả)

## Chạy demo trên MySQL

Dùng MySQL 8.4 trên một DB thử riêng. Làm theo [hướng dẫn chạy trên Windows](../van-hanh/chay-local.md#cách-nhanh-trên-windows)
hoặc [dựng MySQL thủ công](../van-hanh/chay-local.md#dựng-mysql-thủ-công).
Nếu dựng thủ công, chạy đủ migration, nạp seed 02 và 06 trên DB demo mới, tạo hai tài khoản
bằng `DemoAccountSql` và cấp quyền cho tài khoản MySQL riêng của backend.
Với DB đã có dữ liệu, sao lưu trước và chỉ áp dụng migration còn thiếu.

1. Đăng nhập lần lượt bằng `demo_bql` và `demo_ketoan`. Mỗi vai trò phải mở được căn A101 và thấy hai cư dân mẫu.
2. Trên bộ dữ liệu 02 và 06 chưa phát hành, gọi `POST /api/v1/receivables/preview` với `{"periodId":1,"feeTypeId":1}`. Đối chiếu A101 là 490.000 đ và tổng hai căn là 927.500 đ.
3. Gọi `POST /api/v1/receivables/issue` với hai ID trên và `previewKey` vừa nhận. Đọc lại bằng `GET /api/v1/receivables?periodId=1`. Phát hành lại cùng kỳ và phí phải trả `409 ALREADY_ISSUED`.

Từ gốc repo, chạy `node --test frontend/src/api/receivablesDocs.test.js` để kiểm tra các mẫu JSON trong tài liệu bằng `parseBillingResponse`. Xem thêm [kiểm thử API](test-results.md).
