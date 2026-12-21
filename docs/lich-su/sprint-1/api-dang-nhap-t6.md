# T6.3 — Hợp đồng Auth bàn giao T7/T8

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Nguyễn Đức Huy — An Cư, Sprint 1. Bản triển khai ngày 16/11/2026.

[Luồng xác thực Sprint 1](../../sprint-1/use-cases.md#uc-s1-01) · [Hợp đồng hiện hành](../../sprint-1/apartment-api.md#s1-api-auth) · [Kiểm thử xác thực](../../sprint-1/test-results.md#tc-s1-01)

## Đăng nhập

```http
POST /api/v1/auth/login
Content-Type: application/json

{"username":"demo_bql","password":"<mật khẩu được cấp khi tạo demo>"}
```

```http
200 OK
Content-Type: application/json
Cache-Control: no-store
```

```json
{
  "accessToken": "<token ngẫu nhiên>",
  "tokenType": "Bearer",
  "expiresIn": 1800,
  "user": {"id": 1, "username": "demo_bql", "role": "BQL"}
}
```

Kế toán dùng demo_ketoan, id 2, role ACCOUNTANT. Không trả password/hash. JSON không có lớp bọc data.

- username/password bắt buộc là string, không rỗng hoặc toàn khoảng trắng. Username tối đa 64 ký tự, trim trước khi tìm và phân biệt hoa/thường. Password được so nguyên văn bằng BCrypt.
- Từ chối JSON sai, null/array, trường lạ, trường lặp, dữ liệu sai kiểu và dữ liệu nối thêm sau JSON.
- Thiếu cả hai trường: báo username trước. Thiếu/rỗng/toàn khoảng trắng: 400 với field tương ứng. Đây là lựa chọn triển khai cho Q-04, cần BA ghi nhận vào Question Log.

## Phiên và các lần gọi tiếp theo

```http
GET /api/v1/apartments?code=A101
Authorization: Bearer <accessToken>
```

Token opaque 256 bit, hiệu lực tuyệt đối 1800 giây kể từ lúc cấp, không gia hạn theo lần truy cập. Server giữ SHA-256 của token trong bộ nhớ và dọn phiên hết hạn. Restart backend kết thúc mọi phiên. Không cần thêm bảng DB. Phiên này phù hợp bản Sprint 1 chạy một backend.

Frontend giữ token trong bộ nhớ, không giữ mật khẩu và không cần cookie. Không truyền token qua URL/query. Các request dữ liệu phải gửi Bearer header. user.role dùng cho hiển thị; quyền thực tế được backend quyết định.

Mã mẫu dùng được ở frontend/src/api/auth.js:

```js
import { authClient, ApiError } from './api/auth.js'

try {
  const user = await authClient.login(username, password)
  // user.role: BQL hoặc ACCOUNTANT
  const apartments = await authClient.request('/api/v1/apartments?code=A101')
} catch (error) {
  if (error instanceof ApiError) {
    // Hiển thị error.message; gắn error.field với ô nhập nếu có.
    // 401: về màn đăng nhập. 403: báo thiếu quyền, không coi là mất phiên.
  }
}
```

`POST /api/v1/auth/logout` nhận Bearer hiện tại và trả 204 sau khi thu hồi. Phiên khác của cùng tài khoản vẫn dùng được. API đối chiếu trạng thái và phiên bản tài khoản theo migration 07. Khi tài khoản bị khóa, đổi vai trò hoặc đổi mật khẩu, token cũ mất hiệu lực. Mỗi tài khoản có tối đa 8 phiên và một địa chỉ kết nối có tối đa 30 yêu cầu đăng nhập mỗi phút. Mật khẩu đăng nhập giới hạn 72 byte UTF-8.

Vite đã có proxy /api → http://localhost:8080. Nếu backend chạy cổng khác, đổi đích proxy khi tích hợp. CORS cho localhost:5173 và 127.0.0.1:5173; cấu hình bằng APP_AUTH_ALLOWED_ORIGINS khi cần.

## Lỗi mẫu

| HTTP | code | message | field |
|---|---|---|---|
| 400 | VALIDATION_ERROR | Vui lòng nhập tài khoản. | username |
| 400 | VALIDATION_ERROR | Vui lòng nhập mật khẩu. | password |
| 400 | VALIDATION_ERROR | Tài khoản không được dài quá 64 ký tự. | username |
| 400 | VALIDATION_ERROR | Yêu cầu phải có nội dung JSON hợp lệ. | Không có |
| 401 | INVALID_CREDENTIALS | Tài khoản hoặc mật khẩu không đúng. | Không có |
| 401 | UNAUTHENTICATED | Vui lòng đăng nhập. | Không có |
| 403 | FORBIDDEN | Bạn không có quyền thực hiện thao tác này. | Không có |
| 500 | INTERNAL_ERROR | Không thể xử lý yêu cầu. Vui lòng thử lại. | Không có |

```json
{"code":"VALIDATION_ERROR","message":"Vui lòng nhập tài khoản.","field":"username"}
```

```json
{"code":"INVALID_CREDENTIALS","message":"Tài khoản hoặc mật khẩu không đúng."}
```

```json
{"code":"UNAUTHENTICATED","message":"Vui lòng đăng nhập."}
```

401 của API được bảo vệ có WWW-Authenticate: Bearer. Các phản hồi /api dùng Cache-Control: no-store. Không ghi body đăng nhập, mật khẩu/hash/token vào log, ảnh hay slide minh chứng.

## Quy tắc bàn giao Thái Minh

SecurityConfig.java là nơi khai báo chính sách URL:

| Đường dẫn dưới /api/v1 | BQL | ACCOUNTANT |
|---|---|---|
| GET /apartments và các đường đọc chi tiết/cư dân | Cho phép qua kiểm quyền | Cho phép qua kiểm quyền |
| POST /apartments | Cho phép qua kiểm quyền khi T7 có endpoint | 403 |
| PATCH /apartments/{id} | Như trên | 403 |

Thiếu, sai hoặc hết hạn Bearer trả 401. Sai vai trò trả 403 trước khi xử lý nghiệp vụ. API thử `/api/test/apartments` chỉ bật ở profile `test`. Đường chưa khai báo chính sách bị từ chối mặc định.

Kiểm thử tích hợp dùng API `/api/v1` và UI thật. Quyền từ chối được kiểm tra trước thao tác với căn hộ và cư dân.
