# HT3.04 · API báo cáo kỳ, CSV và công nợ theo căn

**Trần Thái Minh · Người rà Trang Công Chấn**

Phạm vi theo [QĐ-01](decision-log.md#qd-01), [BR-S3-12](business-rules.md#br-s3-12) và [US-S3-07/08](user-stories.md#us-s3-07). BQL và Kế toán được đọc và xuất CSV theo [ma trận đã chốt](business-rules.md#permission-matrix-final). Tiền VNĐ trả dưới dạng chuỗi số nguyên trong JSON. Ba route chỉ đọc snapshot của khoản đã phát hành và các lần thu có hiệu lực.

| GET dưới `/api/v1` | Kết quả |
| --- | --- |
| `/reports/periods/{periodId}?apartmentCode=&feeCode=&status=` | Đối tượng có kỳ, tổng, số khoản theo trạng thái và các dòng sau lọc |
| `/reports/periods/{periodId}/export.csv` | CSV với cùng tham số lọc, tên `bao-cao-YYYY-MM.csv` |
| `/apartments/{apartmentId}/receivables` | Đối tượng có căn, tổng và danh sách khoản qua các kỳ, xếp tăng dần theo kỳ, mã phí và ID khoản |

`apartmentCode` tìm theo một phần mã căn như ô lọc của trang Khoản phải thu. `feeCode` khớp toàn bộ mã phí. Cả hai bỏ khoảng trắng ở hai đầu và bỏ qua hoa thường. `status` nhận `UNPAID`, `PARTIALLY_PAID` hoặc `PAID`. Các bộ lọc kết hợp theo điều kiện AND. Giá trị thiếu hoặc rỗng bỏ qua lọc tương ứng. Kỳ không có dòng khớp trả mảng rỗng, tổng và số đếm bằng 0, CSV chỉ có tiêu đề. Căn có thật nhưng chưa có khoản trả mảng rỗng và tổng 0.

## JSON báo cáo kỳ

Mẫu dưới đây dùng fixture A101 của bộ test. Kỳ 2026-10 có khoản gốc 490.000đ, đã thu 300.000đ hợp lệ. Một lần thu 300.000đ đã hủy được loại khỏi tổng.

`GET /api/v1/reports/periods/1?apartmentCode=A101&feeCode=DEMO-AREA&status=PARTIALLY_PAID`

```json
{
  "periodId": 1,
  "periodCode": "2026-10",
  "csvVersion": "<SHA-256 gồm 64 ký tự hex>",
  "totals": {
    "amountVndExact": "490000",
    "paidVndExact": "300000",
    "remainingVndExact": "190000"
  },
  "counts": {
    "UNPAID": 0,
    "PARTIALLY_PAID": 1,
    "PAID": 0
  },
  "rows": [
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
}
```

## CSV

Gọi `GET /api/v1/reports/periods/1/export.csv` với đúng bộ lọc trên màn hình. Giao diện gửi thêm `csvVersion` từ JSON báo cáo. Giá trị này là SHA-256 của nội dung CSV ứng với dữ liệu đã hiển thị. Khi nội dung thay đổi, máy chủ trả 409 để người dùng tải lại báo cáo trước khi xuất. Client gọi endpoint trực tiếp có thể bỏ `csvVersion` để xuất dữ liệu hiện tại.

Phản hồi tải tệp là `text/csv; charset=UTF-8` kèm `Content-Disposition: attachment`. Tệp bắt đầu bằng BOM `EF BB BF`, kết thúc dòng bằng CRLF. Ba cột tiền là số nguyên không dấu phân cách. Mã có dấu phân cách hoặc dấu ngoặc kép được escape theo CSV. Tiền tố có thể bị Excel hiểu là công thức được xử lý như văn bản.

[Xem hoặc tải CSV mẫu](report-2026-10-sample.csv)

## JSON công nợ căn

`GET /api/v1/apartments/101/receivables`

```json
{
  "apartmentId": 101,
  "apartmentCode": "A101",
  "totals": {
    "amountVndExact": "980000",
    "paidVndExact": "590000",
    "remainingVndExact": "390000"
  },
  "rows": [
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
    },
    {
      "receivableId": 13,
      "periodId": 2,
      "periodCode": "2026-11",
      "feeTypeId": 1,
      "feeCode": "DEMO-AREA",
      "apartmentId": 101,
      "apartmentCode": "A101",
      "receivableAmountVndExact": "490000",
      "paidVndExact": "100000",
      "remainingVndExact": "390000",
      "paymentStatus": "PARTIALLY_PAID"
    }
  ]
}
```

## Lỗi và tích hợp quyền

| HTTP | Code | Điều kiện |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | ID sai kiểu hoặc không dương, hay trạng thái ngoài tập giá trị |
| 401 | `UNAUTHENTICATED` | Thiếu phiên hợp lệ |
| 403 | `FORBIDDEN` | Vai trò nằm ngoài ma trận |
| 404 | `PERIOD_NOT_FOUND` | Kỳ không tồn tại |
| 404 | `APARTMENT_NOT_FOUND` | Căn không tồn tại |
| 409 | `REPORT_CHANGED` | Nội dung CSV hiện tại khác với `csvVersion` đã gửi |

Chấn gộp hai matcher đầu vào `SecurityConfig.java` cho cả hai vai trò. GET công nợ căn hiện được phép qua matcher GET căn hộ, cần giữ quyền tương đương nếu thu hẹp matcher này.

```java
.requestMatchers(HttpMethod.GET,
        "/api/v1/reports/periods/*",
        "/api/v1/reports/periods/*/export.csv",
        "/api/v1/apartments/*/receivables")
    .hasAnyRole("BQL", "ACCOUNTANT")
```

[Xem trường phương thức và hủy của lịch sử/biên nhận](payment-read-api.md#ht304-voided-payments).

## Giao diện HT3.08

- Trong chế độ API, BQL và Kế toán mở **Báo cáo kỳ thu** ở nhóm **Thu phí**. Màn hình mở kỳ mới nhất. Chọn kỳ rồi **Áp dụng bộ lọc** để cập nhật chi tiết, tổng và số khoản theo trạng thái. Đổi kỳ đặt lại bộ lọc.
- **Xuất PDF** hoặc **Ctrl+P** (macOS dùng **Cmd+P**) tải lại số liệu của kỳ theo bộ lọc đã áp dụng. Nếu tải lỗi, ứng dụng không mở hộp thoại in. Lệnh in từ menu trình duyệt chỉ hiện hướng dẫn dùng **Xuất PDF** để tránh in số liệu cũ.
- **Xuất CSV** dùng cùng phiên Bearer, bộ lọc đã áp dụng và phiên bản báo cáo đang hiển thị. Nếu bộ lọc đang sửa hoặc dữ liệu đang tải, nút chờ áp dụng hoặc tải xong. Khi dữ liệu xuất đã đổi, màn hình báo dùng **Tải lại** rồi xuất lại.
- Trong **Căn hộ**, mở căn cần xem rồi tìm mục **Công nợ**. Mục này liệt kê các khoản đã phát hành qua các kỳ, kể cả đã thanh toán đủ, và hiển thị tổng bằng 0 nếu căn chưa có khoản.

[Ca nghiệm thu và kết quả HT3.08](test-results.md#ht308-results)
