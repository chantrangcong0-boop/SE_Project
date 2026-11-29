# Hợp đồng API khoản phải thu Sprint 2

Cả BQL và Kế toán có thể gọi các đường dẫn dưới đây theo [ma trận quyền demo](policy-input.md#s2-permissions). Dùng `Authorization: Bearer <token>` lấy từ `POST /api/v1/auth/login`. Xem tài khoản tổng hợp trong [T7 Handover](../../T7_HANDOVER.md).

## Điểm gọi API

| Phương thức và đường dẫn | Đầu vào | Thành công |
| --- | --- | --- |
| `POST /api/v1/receivables/preview` | JSON `{"periodId":1,"feeTypeId":1}` | `200`, kỳ, phí, cách tính, ngày tính giá, giá, các dòng tính được, tổng và lỗi theo căn nếu có |
| `POST /api/v1/receivables/issue` | Cùng JSON sau khi người dùng xác nhận | `201`, mảng các khoản đã lưu trong kỳ và phí vừa phát hành |
| `GET /api/v1/receivables?periodId=1` | `periodId` là số nguyên dương | `200`, mảng khoản phải thu thuộc kỳ. Kỳ chưa phát hành trả `[]`. |

Preview chỉ đọc. Khi confirm, API kiểm tra lại dữ liệu và tính tại thời điểm phát hành. Khi có lỗi, cả lần phát hành dừng. `totalVnd` là tổng các dòng tính được, còn `issues` khác rỗng thì cặp kỳ–phí không thể phát hành.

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
    {"apartmentId": 101, "apartmentCode": "A101", "areaM2": 70.00, "amountVnd": 490000},
    {"apartmentId": 102, "apartmentCode": "A102", "areaM2": 62.50, "amountVnd": 437500}
  ],
  "issues": [],
  "totalVnd": 927500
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
  "unitPriceVnd": 7000,
  "amountVnd": 490000,
  "status": "UNPAID",
  "issuedAt": "2026-11-29T11:30:00Z",
  "issuedBy": 2
}
```

Với phí cố định, `areaM2` của khoản là null. Ví dụ lỗi preview có `issues` chứa `{"apartmentId":102,"apartmentCode":"A102","field":"amountVnd","message":"Số tiền có phần lẻ VNĐ. Cần quy tắc làm tròn trước khi phát hành."}`.

| HTTP | `code` | Giao diện có thể xử lý |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Kiểm lại JSON, `periodId`, `feeTypeId`. Dùng `field` nếu có. |
| 401/403 | Trạng thái phiên/quyền của API Sprint 1 | Đăng nhập lại hoặc báo thiếu quyền. |
| 404 | `PERIOD_FEE_NOT_FOUND`, `PERIOD_NOT_FOUND` | Tải lại danh sách kỳ/phí. |
| 409 | `ALREADY_ISSUED` | Thông báo đã phát hành và mở tra cứu kỳ. Bản ghi gốc được giữ. |
| 409 | `NOT_ISSUABLE`, `NO_BILLING_TARGETS` | Kiểm trạng thái kỳ/phí và danh sách căn. |
| 409 | `RATE_NOT_EFFECTIVE`, `RATE_AMBIGUOUS`, `INVALID_RECEIVABLES` | Kiểm cấu hình giá hoặc mở lại preview để đọc lỗi theo căn. |

## Chạy demo trên MySQL

1. Dùng một DB demo MySQL 8.0.16+ đã chạy `01_schema.sql` và `02_seed_demo.sql`. Áp dụng [migration 05](../../database/05_sprint2_receivables.sql) trên DB được chọn rồi chạy [seed 06](../../database/06_seed_sprint2_demo.sql) một lần. Các tệp 05 và 06 không đổi DB mặc định.
2. Với tài khoản DB ứng dụng Sprint 1 đã có quyền đọc và ghi căn hộ, cấp thêm `INSERT` trên `receivables` và `UPDATE` trên `billing_period_fees` cho khóa `FOR UPDATE`. Tài khoản cần `SELECT` trên các bảng mới. Không cấp quyền DDL cho ứng dụng.
3. Đặt `DB_URL`, `DB_USER`, `DB_PASSWORD` như [README](../../README.md), chạy backend rồi đăng nhập bằng BQL và Kế toán demo. `backend\mvnw.cmd -B verify` chạy bộ unit/HTTP test tự động trên H2. Có thể chạy riêng bằng `-Dtest=FeeCalculationTest,ReceivableApiTest test`.
4. Gọi preview rồi issue với `{"periodId":1,"feeTypeId":1}`. So sánh A101 với 490.000 đ. Gọi list kỳ 1 để đọc snapshot, rồi gọi issue lần hai để thấy 409. Kỳ 2 vẫn độc lập. Phần giao diện có thể dùng hợp đồng này cho việc 2.6.

Từ gốc repo, mở MySQL CLI với tài khoản có quyền dựng DB thử. Trên một DB sạch, chạy:

```sql
SOURCE database/01_schema.sql
SOURCE database/02_seed_demo.sql
USE an_cu_sprint1;
SOURCE database/05_sprint2_receivables.sql
SOURCE database/06_seed_sprint2_demo.sql
SELECT code, area_m2 FROM apartments WHERE code = 'A101';
SELECT id, period_code FROM billing_periods ORDER BY id;
```

Nếu đã có DB Sprint 1 với dữ liệu cần giữ, sao lưu, chọn đúng cơ sở dữ liệu, chạy từ bước 05 và dành seed 06 cho DB demo. Xem [kết quả từng dòng và cách chạy smoke test](test-results.md).
