# Hợp đồng API Sprint 1 · Auth, căn hộ và cư dân

Hợp đồng theo bản được [kiểm thử](test-results.md). Nguồn bàn giao gồm [T6 Auth](../lich-su/sprint-1/api-dang-nhap-t6.md), [T7 căn hộ/cư dân](../lich-su/sprint-1/ban-giao-can-ho-cu-dan-t7.md) và [T8 frontend](../lich-su/sprint-1/tich-hop-frontend-t8.md).

<a id="s1-api-auth"></a>

## Phiên đăng nhập và quyền

| Method và đường dẫn | Điều kiện | Kết quả |
| --- | --- | --- |
| `POST /api/v1/auth/login` | JSON `{"username":"demo_bql","password":"<mật khẩu được cấp>"}`. Kế toán dùng `demo_ketoan`. | `200` với `accessToken`, `tokenType: "Bearer"`, `expiresIn: 1800`, `user: {id, username, role}`. |
| `POST /api/v1/auth/logout` | Gửi `Authorization: Bearer <accessToken>` hiện tại. | `204` sau khi thu hồi phiên. Token đó dùng lại nhận `401`. |

Sau khi đăng nhập, các request dưới đây mang Bearer header. Giao diện giữ phiên trong bộ nhớ. Backend cấp và xác thực token, đối chiếu tài khoản và thực thi quyền. [AuthController.java](../../backend/src/main/java/com/example/backend/auth/AuthController.java) · [BearerTokenFilter.java](../../backend/src/main/java/com/example/backend/security/BearerTokenFilter.java) · [SecurityConfig.java](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java) · [TC-S1-01–03](test-results.md#tc-s1-01)

<a id="s1-api-read"></a>

## Tra cứu căn hộ và cư dân

| Method và đường dẫn | Quyền và kết quả | Tiêu chí |
| --- | --- | --- |
| `GET /api/v1/apartments` | BQL và Kế toán. `200` mảng `{id, code, areaM2, version}` sắp theo `code`, rồi `id`. | [AC-04.1](acceptance-criteria.md#ac-04-1) · [AC-04.2](acceptance-criteria.md#ac-04-2) |
| `GET /api/v1/apartments?code=%20a101%20` | Cùng quyền đọc. `200 [{"id":101,"code":"A101","areaM2":70,"version":0}]` trên seed gốc. Mã hợp lệ không khớp trả `[]`. `code` rỗng, lặp hoặc dài quá 32 ký tự sau khi cắt khoảng trắng trả `400`. | [AC-05.1–05.5](acceptance-criteria.md#us-05) |
| `GET /api/v1/apartments/101` | Cùng quyền đọc. `200 {"id":101,"code":"A101","areaM2":70,"version":0}`. ID hợp lệ không có bản ghi trả `404`. | [AC-06.1–06.2](acceptance-criteria.md#us-06) |
| `GET /api/v1/apartments/101/residents` | Cùng quyền đọc. `200` mảng `{id, apartmentId, fullName}` theo ID cư dân. A101 trả `1001`, `1002`. A102 trả `[]`. Căn không tồn tại trả `404`. | [AC-09.1–09.3](acceptance-criteria.md#us-09) |

Mảng và object trả trực tiếp dưới dạng JSON. Xem [controller](../../backend/src/main/java/com/example/backend/apartment/ApartmentController.java), [service](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java) và [kiểm thử HTTP](../../tests/api/test_sprint1.py).

<a id="s1-api-write"></a>

## Thao tác ghi căn hộ

| Method và đường dẫn | Payload và quyền | Kết quả |
| --- | --- | --- |
| `POST /api/v1/apartments` | BQL. `{"code":"QA-S1-01","areaM2":65.5}`. | `201`, object vừa tạo và `Location` trỏ đến căn mới. `409 DUPLICATE_APARTMENT_CODE` nếu trùng mã. [US-07](user-stories.md#us-07) |
| `PATCH /api/v1/apartments/{id}` | BQL. `{"areaM2":71.25,"version":0}`, với `version` đọc từ GET. Gửi thêm `code` bị từ chối. | `200` với bản ghi đã cập nhật và `version` mới. `404 APARTMENT_NOT_FOUND` nếu ID hợp lệ không tồn tại. `409 STALE_DATA` nếu `version` không còn khớp. [US-08](user-stories.md#us-08) · [QĐ-V2-07](#s1-row-version) |
| `DELETE /api/v1/apartments/{id}` | BQL. Căn phải trống cư dân, chưa có xe, khoản đóng góp, lịch sử biến động nhân khẩu và chưa gắn phạm vi tính phí. | `204` khi xóa. Khi còn liên kết, `409` với mã chỉ đúng liên kết: `APARTMENT_HAS_RESIDENTS`, `APARTMENT_HAS_BILLING_TARGETS`, `APARTMENT_HAS_VEHICLES`, `APARTMENT_HAS_DONATIONS`, `APARTMENT_HAS_RESIDENT_HISTORY`; liên kết khác trả `APARTMENT_IN_USE`. [UC-S1-07](use-cases.md#uc-s1-07) |

ID phải là số nguyên dương. `areaM2` phải là số lớn hơn 0, tối đa `999999.99` m² với tối đa hai chữ số thập phân có nghĩa. API cư dân hiện hỗ trợ đọc theo căn hộ.

<a id="s1-row-version"></a>

**Kiểm phiên bản (v2 · E-05 · QĐ-V2-07).** Mỗi căn có `version`, bắt đầu từ 0. Thao tác sửa bắt buộc gửi `version` đã đọc. Thiếu hoặc sai kiểu (không phải số nguyên không âm) trả `400 VALIDATION_ERROR` với `field:"version"`. Nếu người khác đã lưu trước, server trả `409 STALE_DATA` với thông báo "Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu." và không ghi gì. Lưu thành công tăng `version` thêm 1. Lưu lại đúng diện tích đang có chỉ cần khớp `version` và không tăng nó. Cần chạy [migration 17](../../database/17_v2_row_version.sql). [BR-S1-06–07](business-rules.md#br-s1-06) · [Q-02](question-log.md#q-02) · [Kiểm thử Java](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java)

<a id="s1-api-errors"></a>

## Đối chiếu lỗi

| HTTP | Mã JSON | Cách diễn giải ở UI |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Thông tin gửi chưa hợp lệ. `field` có mặt khi backend xác định được trường có lỗi. |
| `401` | `INVALID_CREDENTIALS` khi đăng nhập, `UNAUTHENTICATED` khi gọi API bảo vệ | Báo sai thông tin khi đăng nhập hoặc đưa về đăng nhập nếu phiên không còn hợp lệ. API bảo vệ gửi `WWW-Authenticate: Bearer`. |
| `403` | `FORBIDDEN` | Giữ phiên và báo không đủ quyền. |
| `404` | `APARTMENT_NOT_FOUND` | Hiển thị trạng thái không tìm thấy hồ sơ. |
| `409` | `STALE_DATA` (sửa với `version` cũ), `DUPLICATE_APARTMENT_CODE`, `APARTMENT_HAS_RESIDENTS`, `APARTMENT_HAS_BILLING_TARGETS`, `APARTMENT_HAS_VEHICLES`, `APARTMENT_HAS_DONATIONS`, `APARTMENT_HAS_RESIDENT_HISTORY`, `APARTMENT_IN_USE` | Báo dữ liệu đã đổi (giữ nội dung đang nhập, có nút "Tải lại dữ liệu mới"), báo trùng mã hoặc chỉ rõ liên kết ngăn xóa. |
| `429` | `TOO_MANY_LOGIN_ATTEMPTS` | Đợi trước khi thử đăng nhập lại. [LoginAttemptLimiter](../../backend/src/main/java/com/example/backend/auth/LoginAttemptLimiter.java) |
| `500` | `INTERNAL_ERROR` | Thông báo lỗi máy chủ. |

[Ánh xạ UI](../../frontend/src/api/errorPresentation.js) · [Kiểm thử tầng tích hợp](integration.md#s1-implementation) · [Ma trận truy vết](traceability.md)
