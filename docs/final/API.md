# Mục lục API · An Cư

54 endpoint nghiệp vụ dưới `/api/v1`, đối chiếu với controller và [SecurityConfig](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java) tại `aa75a8f` cộng các bản sửa R-01 đến R-08 (21/12/2026). Trang này cho biết có API nào và ai được gọi. Trường dữ liệu và mã lỗi đầy đủ nằm ở hợp đồng được dẫn trong từng nhóm.

## Quy ước chung

- **Đăng nhập:** gửi `Authorization: Bearer <accessToken>` lấy từ `POST /auth/login`. Token là chuỗi ngẫu nhiên lưu ở máy chủ, không phải JWT, hết hạn sau 30 phút.
- **Quyền:** thiếu phiên trả `401`, sai vai trò trả `403`. Đường dẫn không khai báo bị từ chối mặc định.
- **Lỗi:** thân lỗi luôn là `{ "code", "message", "field" }`. `field` có khi lỗi gắn với một trường.
- **Dữ liệu vào:** trường lạ hoặc sai kiểu bị từ chối với `400 VALIDATION_ERROR`.
- **Tiền:** đọc và ghi bằng chuỗi số nguyên đồng ở các trường `…VndExact`.
- **Hai người cùng sửa:** các thao tác có dấu **V** bắt buộc gửi `version` đã đọc. Dữ liệu đã bị người khác sửa thì trả `409 STALE_DATA` và không ghi gì.
- **Gửi lại an toàn:** ghi thu và ghi đóng góp có `clientRequestId`. Gửi lại cùng mã trả `409`, không ghi lần hai.

## Danh sách

Cột Quyền: **K** là khách, **B** là BQL, **T** là Kế toán.

### Phiên đăng nhập và tài khoản

Hợp đồng: [phiên đăng nhập](../sprint-1/apartment-api.md#s1-api-auth) · [đổi mật khẩu](../sprint-3/bluemoon-api.md#phương-tiện-và-mật-khẩu-ht314) · [tài khoản](../sprint-3/account-api.md) · [giữ BQL cuối cùng](../sprint-3/account-api-v2.md)

| API | Quyền | Việc |
| --- | --- | --- |
| `POST /auth/login` | K | Đăng nhập. Quá 30 lần/phút cho một tài khoản tại một địa chỉ mạng, hoặc quá 120 lần/phút từ một địa chỉ, trả `429`. |
| `POST /auth/logout` | B, T | Đăng xuất, thu hồi token. |
| `POST /auth/password` | B, T | Tự đổi mật khẩu, thu hồi mọi phiên của mình. |
| `GET /users` | B | Danh sách tài khoản. |
| `POST /users` | B | Tạo tài khoản. |
| `PATCH /users/{userId}` | B | Khóa hoặc mở khóa. Không khóa được chính mình hoặc BQL hoạt động cuối cùng. |
| `POST /users/{userId}/password` | B | Đặt lại mật khẩu, thu hồi phiên của tài khoản đó. |

### Căn hộ

Hợp đồng: [API Sprint 1](../sprint-1/apartment-api.md)

| API | Quyền | Việc |
| --- | --- | --- |
| `GET /apartments` | B, T | Danh sách, tìm đúng mã bằng `?code=`. |
| `GET /apartments/{apartmentId}` | B, T | Chi tiết một căn. |
| `POST /apartments` | B | Thêm căn. |
| `PATCH /apartments/{apartmentId}` | B | Sửa diện tích. **V** |
| `DELETE /apartments/{apartmentId}` | B | Xóa căn chưa có dữ liệu liên kết. |

### Cư dân, tạm trú và tạm vắng

Hợp đồng: [cư dân](../sprint-3/resident-api.md) · [nhân khẩu và khai báo](../sprint-3/bluemoon-api.md#nhân-khẩu-ht313)

| API | Quyền | Việc |
| --- | --- | --- |
| `GET /apartments/{apartmentId}/residents` | B, T | Cư dân của căn. CCCD chỉ trả 4 số cuối. |
| `POST /apartments/{apartmentId}/residents` | B | Thêm cư dân. |
| `PATCH /residents/{residentId}` | B | Sửa hồ sơ, đặt hoặc bỏ chủ hộ. **V** |
| `POST /residents/{residentId}/move-out` | B | Đánh dấu chuyển đi, tự kết thúc khai báo còn mở. **V** |
| `GET /apartments/{apartmentId}/resident-events` | B, T | Lịch sử biến động nhân khẩu. |
| `GET /apartments/{apartmentId}/registrations` | B, T | Khai báo tạm trú, tạm vắng. |
| `POST /residents/{residentId}/registrations` | B | Thêm khai báo. |
| `POST /registrations/{registrationId}/end` | B | Kết thúc khai báo đã bắt đầu. |
| `POST /registrations/{registrationId}/cancel` | B | Hủy khai báo chưa tới ngày bắt đầu. |

### Phương tiện

Hợp đồng: [phương tiện](../sprint-3/bluemoon-api.md#phương-tiện-và-mật-khẩu-ht314)

| API | Quyền | Việc |
| --- | --- | --- |
| `GET /apartments/{apartmentId}/vehicles` | B, T | Xe của căn. |
| `POST /apartments/{apartmentId}/vehicles` | B | Đăng ký xe. Biển số đang gửi không được trùng. |
| `POST /vehicles/{vehicleId}/remove` | B | Thôi gửi xe. |

### Phí, đơn giá và kỳ thu

Hợp đồng: [cấu hình phí và kỳ thu](../sprint-2/receivables-api.md#api-cấu-hình) · [đóng kỳ](../sprint-3/payment-api.md) · [chỉ số](../sprint-3/bluemoon-api.md#phí-theo-số-lượng-và-quỹ-đóng-góp-ht312)

| API | Quyền | Việc |
| --- | --- | --- |
| `GET /billing/fees` | B, T | Danh mục phí. |
| `POST /billing/fees` | B | Thêm loại phí. |
| `PATCH /billing/fees/{feeId}` | B | Sửa loại phí. **V** |
| `GET /billing/fees/{feeId}/rates` | B, T | Lịch sử đơn giá. |
| `POST /billing/fees/{feeId}/rates` | B | Thêm đơn giá. **V** theo loại phí |
| `PATCH /billing/fees/{feeId}/rates/{rateId}` | B | Sửa đơn giá chưa dùng. **V** theo loại phí |
| `GET /billing/periods` | B, T | Danh sách kỳ thu. |
| `GET /billing/periods/{periodId}` | B, T | Chi tiết kỳ và phạm vi. |
| `POST /billing/periods` | B | Tạo kỳ thu, trong vòng 12 tháng tới. |
| `PATCH /billing/periods/{periodId}/scope` | B | Sửa phạm vi kỳ. **V** |
| `POST /billing/periods/{periodId}/close` | B | Đóng kỳ. |
| `GET /billing/periods/{periodId}/fees/{feeTypeId}/readings` | B, T | Chỉ số điện, nước đã nhập. |
| `POST /billing/periods/{periodId}/fees/{feeTypeId}/readings` | B, T | Lưu chỉ số. |

### Khoản phải thu và thu tiền

Hợp đồng: [phát hành](../sprint-2/receivables-api.md) · [ghi thu và hủy](../sprint-3/payment-api.md) · [công nợ và lịch sử](../sprint-3/payment-read-api.md) · [biên nhận](../sprint-3/receipt-contract.md)

| API | Quyền | Việc |
| --- | --- | --- |
| `POST /receivables/preview` | B, T | Xem trước số tiền, không ghi dữ liệu. |
| `POST /receivables/issue` | B, T | Phát hành. Ghi tất cả hoặc không ghi khoản nào. |
| `GET /receivables` | B, T | Khoản đã phát hành theo kỳ. |
| `GET /receivables/balances` | B, T | Phải thu, đã thu, còn nợ. |
| `GET /receivables/{receivableId}/payments` | B, T | Lịch sử các lần thu. |
| `POST /receivables/{receivableId}/payments` | T | Ghi một lần thu. |
| `POST /payments/{paymentId}/void` | T | Hủy lần thu ghi nhầm, bắt buộc có lý do. |
| `GET /payments/{paymentId}/receipt` | B, T | Biên nhận của một lần thu. |

### Báo cáo, quỹ đóng góp và thống kê

Hợp đồng: [báo cáo](../sprint-3/report-api.md) · [quỹ](../sprint-3/bluemoon-api.md#phí-theo-số-lượng-và-quỹ-đóng-góp-ht312) · [thống kê](../sprint-3/bluemoon-api.md#thống-kê-ht315)

| API | Quyền | Việc |
| --- | --- | --- |
| `GET /reports/periods/{periodId}` | B, T | Báo cáo kỳ, lọc theo căn, phí, trạng thái. |
| `GET /reports/periods/{periodId}/export.csv` | B, T | Tải CSV theo cùng bộ lọc. |
| `GET /apartments/{apartmentId}/receivables` | B, T | Công nợ của một căn qua các kỳ. |
| `GET /donations/campaigns` | B, T | Danh sách đợt đóng góp. |
| `POST /donations/campaigns` | B | Mở đợt. |
| `POST /donations/campaigns/{campaignId}/close` | B | Kết thúc đợt. |
| `GET /donations/campaigns/{campaignId}/donations` | B, T | Các khoản đóng góp của đợt. |
| `POST /donations/campaigns/{campaignId}/donations` | T | Ghi nhận khoản đóng góp trong thời gian của đợt. |
| `GET /statistics/overview` | B, T | Số liệu tổng hợp cho trang Thống kê. |

Hai endpoint `/api/test/apartments` chỉ bật ở profile `test` và không tính vào số trên. [PermissionMatrixTest](../../backend/src/test/java/com/example/backend/security/PermissionMatrixTest.java) kiểm quyền bằng khách, BQL và Kế toán.
