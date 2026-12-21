# Sprint 3 - Acceptance Criteria

- Mã việc: 3.2.2.a
- Người thực hiện: Lưu Thùy Dương
- Người rà: Nguyễn Đức Huy
- Ngày: 09/12/2026
- Baseline: 4fde39d255ebb8559d3ca53ba94d984cb6b53f20
- Trạng thái: phạm vi đã chốt theo [Decision Log](decision-log.md); kết quả kiểm ở [test-results](test-results.md).

## 1. Nguồn đối chiếu

- [PR #18 - Business Rules, User Stories và Use Cases](https://github.com/chantrangcong0-boop/SE_Project/pull/18)
- [PR #19 - Thiết kế dữ liệu thanh toán](https://github.com/chantrangcong0-boop/SE_Project/pull/19)
- [PR #21 - API đọc công nợ và biên nhận](https://github.com/chantrangcong0-boop/SE_Project/pull/21), commit 023a396.
- [HT.01 - Chính sách Sprint 2](../lich-su/closeout-sprint-1-2/quy-tac-sprint-2-ht-01.md)

Giữ nguyên mã US, UC, BR và AC trong PR #18
để thống nhất truy vết giữa nghiệp vụ, giao diện và kiểm thử.

## 2. Quy tắc số dư và trạng thái

- Số gốc: lấy từ snapshot khoản phải thu đã phát hành.
- Đã thu: tổng tiền các giao dịch hợp lệ của đúng receivableId.
- Còn nợ = Số gốc - Đã thu.
- Số tiền mỗi lần thu là số nguyên VNĐ dương,
  không vượt số còn nợ tại thời điểm xử lý.
- Không sửa snapshot khoản phải thu của Sprint 2.

| Trạng thái | Điều kiện |
| --- | --- |
| UNPAID | Đã thu = 0 |
| PARTIALLY_PAID | 0 < Đã thu < Số gốc |
| PAID | Đã thu = Số gốc, còn nợ = 0 |

paymentStatus là trạng thái thanh toán suy ra,
không thay đổi receivables.status của Sprint 2.

## 3. Dữ liệu nghiệm thu A101

- Căn hộ: A101.
- Kỳ thu: 2026-10.
- Loại phí: DEMO-AREA.
- Số gốc: 70 m² x 7.000 đ/m² = 490.000 đ.
- Khoản đã phát hành và chưa ghi nhận thanh toán.
- Xác định khoản bằng receivableId, không cố định ID theo fixture.

Đơn vị tiền trong bảng: VNĐ.

| Mốc | Thao tác | HTTP dự kiến | Gốc | Đã thu | Còn nợ | paymentStatus | Số giao dịch |
| --- | --- | --- | ---: | ---: | ---: | --- | ---: |
| 0 | Trước thu | 200 khi đọc | 490000 | 0 | 490000 | UNPAID | 0 |
| 1 | Thu 300000, req-a101-01 | 201 | 490000 | 300000 | 190000 | PARTIALLY_PAID | 1 |
| 2 | Gửi lại req-a101-01 | 409 | 490000 | 300000 | 190000 | PARTIALLY_PAID | 1 |
| 3 | Thử thu 200000 với mã mới | 409 | 490000 | 300000 | 190000 | PARTIALLY_PAID | 1 |
| 4 | Thu 190000, req-a101-02 | 201 | 490000 | 490000 | 0 | PAID | 2 |
| 5 | Thu thêm khi đã hết nợ | 409 | 490000 | 490000 | 0 | PAID | 2 |

Mỗi giao dịch thành công có một biên nhận logic.
Request bị từ chối không tạo giao dịch hoặc biên nhận mới.

## 4. Acceptance Criteria

### US-S3-01 - Ghi nhận thanh toán từng phần

Use Case: UC-S3-01.

| Mã AC | Điều kiện và thao tác | Kết quả mong đợi | Quy tắc |
| --- | --- | --- | --- |
| AC-S3-01.1 | Thiếu/hết/thu hồi phiên hoặc BQL gọi API ghi thu | 401 nếu phiên không hợp lệ; 403 nếu BQL ghi. Không thay đổi dữ liệu. | BR-S3-01 |
| AC-S3-01.2 | Kế toán thu 300000 rồi 190000 cho A101 bằng hai mã yêu cầu khác nhau | Mỗi lần trả 201. Số dư và trạng thái đúng bảng A101. Có đúng hai giao dịch và hai biên nhận. Snapshot giữ nguyên. | BR-S3-02, 03, 04, 05 |
| AC-S3-01.3 | Nhập tiền thiếu, rỗng, 0, âm, lẻ VNĐ hoặc sai định dạng | Form chặn dữ liệu sai; API trả 400 theo hợp đồng API. Không tự làm tròn hoặc ghi tiền. | BR-S3-03 |
| AC-S3-01.4 | Thu 200000 khi còn nợ 190000 hoặc thu thêm khi đã hết nợ | API trả 409. Không tự giảm số tiền thu, không tạo giao dịch mới. | BR-S3-03, 04 |
| AC-S3-01.5 | Gửi lại clientRequestId đã ghi thành công cho cùng receivableId, kể cả khi đổi số tiền | Trả 409. Không ghi lần thứ hai hoặc sửa giao dịch cũ. Retry cùng lần thu giữ mã yêu cầu cũ. | BR-S3-04 |
| AC-S3-01.6 | Kế toán gửi payload hợp lệ nhưng receivableId không tồn tại | Trả 404 theo hợp đồng API. Không tạo khoản hoặc giao dịch mồ côi. | BR-S3-02 |
| AC-S3-01.7 | Hai yêu cầu đồng thời thu 300000 với hai mã khác nhau khi A101 chưa thu | Một 201, một 409. Đã thu 300000, còn nợ 190000, đúng một giao dịch và biên nhận. | BR-S3-04 |

Nếu có lỗi trong quá trình ghi, rollback toàn bộ lần thu.
Sau request bị từ chối, kiểm lại số dư, giao dịch,
biên nhận và snapshot gốc đều không đổi.

Nếu mất phản hồi do lỗi mạng, đọc lại lịch sử trước khi retry.
Không tạo mã yêu cầu mới chỉ vì chưa nhận được phản hồi.

### US-S3-02 - Xem công nợ

Use Case: UC-S3-02.

| Mã AC | Điều kiện và thao tác | Kết quả mong đợi | Quy tắc |
| --- | --- | --- | --- |
| AC-S3-02.1 | Đọc A101 ở ba mốc chưa thu, thu một phần và thu đủ | Hiển thị đúng số gốc, đã thu, còn nợ và paymentStatus theo bảng A101. | BR-S3-02, 03 |
| AC-S3-02.2 | Xem A101, A102 hoặc các khoản khác kỳ/phí | Số dư tính riêng theo receivableId. Không trộn giao dịch giữa các khoản. Gốc lấy từ snapshot. | BR-S3-02 |
| AC-S3-02.3 | BQL hoặc Kế toán đọc công nợ; thử thiếu/hết phiên | Hai vai trò hợp lệ được đọc; phiên không hợp lệ nhận 401. Đọc không làm thay đổi dữ liệu. | BR-S3-01, 05 |

### US-S3-03 - Xem lịch sử thanh toán

Use Case: UC-S3-02.

| Mã AC | Điều kiện và thao tác | Kết quả mong đợi | Quy tắc |
| --- | --- | --- | --- |
| AC-S3-03.1 | Mở lịch sử A101 sau hai lần thu hợp lệ | Có đúng hai giao dịch 300000 và 190000, sắp tăng dần theo recordedAt rồi paymentId. Không lẫn A102. | BR-S3-02, 05 |
| AC-S3-03.2 | Mở khoản chưa thu hoặc khoản có request bị từ chối | Khoản chưa thu có lịch sử rỗng. Request bị từ chối không xuất hiện như giao dịch thành công. | BR-S3-04, 05 |
| AC-S3-03.3 | BQL/Kế toán đọc lịch sử; thử thiếu phiên hoặc ID khoản không tồn tại | Phiên hợp lệ đọc được; thiếu/hết phiên trả 401; khoản không tồn tại trả 404. Không ghi dữ liệu. | BR-S3-01, 02 |

### US-S3-04 - Xem biên nhận

Use Case: UC-S3-03.

| Mã AC | Điều kiện và thao tác | Kết quả mong đợi | Quy tắc |
| --- | --- | --- | --- |
| AC-S3-04.1 | Mở lần lượt hai biên nhận sau khi A101 đã thu đủ | Biên nhận lần 1 vẫn còn nợ 190000; lần 2 còn nợ 0. Không thay số dư lịch sử bằng số dư hiện tại. | BR-S3-05 |
| AC-S3-04.2 | Chọn một paymentId từ lịch sử | Hiển thị đúng mã biên nhận, khoản/căn/kỳ/phí, số gốc, tiền lần thu, số dư tại lúc thu, thời điểm và người ghi. Đọc lại không tạo biên nhận mới. | BR-S3-02, 05 |
| AC-S3-04.3 | BQL/Kế toán đọc biên nhận; thử thiếu phiên hoặc paymentId không tồn tại | Phiên hợp lệ đọc được; thiếu/hết phiên trả 401; giao dịch không tồn tại trả 404. Không sửa dữ liệu. | BR-S3-01, 05 |

## 5. Đối chiếu hai biên nhận A101

| Trường | Lần thu 1 | Lần thu 2 |
| --- | ---: | ---: |
| receivableAmountVndExact | 490000 | 490000 |
| paymentAmountVndExact | 300000 | 190000 |
| paidAfterVndExact | 300000 | 490000 |
| remainingAfterVndExact | 190000 | 0 |

Tiền trao đổi qua API dưới dạng chuỗi số nguyên VNĐ.
Chi tiết tên trường và JSON mẫu theo receipt-contract.md
và hợp đồng API đọc tại PR #21.

## 6. Yêu cầu giao diện

- Kế toán được ghi thu khi khoản còn nợ.
- BQL chỉ có thao tác đọc trong phạm vi thanh toán.
- Hiển thị số gốc, đã thu, còn nợ và trạng thái.
- Lịch sử hỗ trợ trạng thái đang tải, trống, lỗi và tải lại.
- Chọn giao dịch bằng paymentId để mở đúng biên nhận.
- Biên nhận sử dụng số dư tại thời điểm thu.
- Sau ghi thu thành công, tải lại số dư và lịch sử.
- Không hiển thị lỗi tải như lịch sử rỗng hoặc đã thanh toán đủ.

## 7. Các điểm đã chốt

| Mã | Nội dung | Kết luận |
| --- | --- | --- |
| Q-S2-06 | Quyền nghiệp vụ | [Kế toán ghi và hủy lần thu, cả hai vai trò xem](decision-log.md#q-s2-06) |
| Q-S2-07 | Định danh nghiệp vụ | [Theo căn hộ, kỳ và phí](decision-log.md#q-s2-07) |
| Q-S2-04 | Khoản thuộc kỳ đã đóng | [Vẫn ghi và hủy lần thu được](decision-log.md#q-s2-04) |
| Q-S3-01 | Ghi nhầm lần thu | [Hủy kèm lý do, giữ bản ghi gốc](decision-log.md#q-s3-01) |
| Q-S3-02, Q-S3-03 | Hợp đồng ghi, đọc và biên nhận | [API ghi](payment-api.md), [API đọc](payment-read-api.md) |

Kết quả chạy các tiêu chí này ở [test-results](test-results.md).

## 8. Quản lý cư dân và chủ hộ · HT3.05

Nguồn: US-S3-09, BR-S3-10 và Decision Log
đã chốt ngày 11/12/2026.

| Mã AC | Given | When | Then |
| --- | --- | --- | --- |
| AC-S3-09.1 | BQL hợp lệ, A101 có cư dân mẫu | Thêm cư dân mới, sửa họ tên, đặt làm chủ hộ | Thành công; chi tiết A101 hiện cư dân mới với nhãn chủ hộ; chủ hộ cũ nếu có phải được bỏ nhãn trước, nếu không trả 409. |
| AC-S3-09.2 | A101 có cư dân đang ở | BQL đánh dấu một cư dân chuyển đi kèm ngày | Cư dân chuyển sang mục Đã chuyển đi, không bị xóa; khoản phải thu của A101 không đổi. |
| AC-S3-09.3 | Họ tên trống hoặc Kế toán có phiên hợp lệ | Thêm hoặc sửa cư dân | 400 với tên trống; Kế toán nhận 403 và giao diện Kế toán không có nút sửa. Dữ liệu không đổi. |

Chi tiết API: [resident-api.md](resident-api.md).

Các tiêu chí trên đã được chốt trong HT3.01.
Kết quả kiểm thử HT3.05: đạt trên CI, xem [test-results](test-results.md#ht308-other).