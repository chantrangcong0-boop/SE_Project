# T6.3 — Hợp đồng Auth bàn giao T7/T8

Nguyễn Đức Huy — An Cư, Sprint 1. Bản triển khai ngày 16/11/2026.

## Đăng nhập

```http
POST /api/v1/auth/login
Content-Type: application/json

{"username":"demo_bql","password":"<mật khẩu trong README của gói T4>"}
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

authClient tự gắn header, xử lý hết hạn và xóa phiên local khi API trả 401. clearSession() chỉ quên phiên phía trình duyệt; không phải chức năng đăng xuất server. Không quảng bá thao tác này là US-03 đã nghiệm thu.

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
| POST /apartments/{id}/residents | Như trên | 403 |
| PATCH /apartments/{id}/residents/{rid} | Như trên | 403 |

Thiếu/sai/hết hạn Bearer → 401 trước khi đọc DB. Sai vai trò → 403 trước khi đọc body hoặc tra ID. API thử /api/test/apartments cũng yêu cầu hai vai trò; không còn công khai. Đường chưa khai báo chính sách bị từ chối mặc định; thêm API mới phải thêm quy tắc phù hợp.

T6 không tạo controller nghiệp vụ của T7. Với checkout hiện tại, BQL qua kiểm quyền ở /api/v1/apartments rồi nhận 404 vì controller chưa có; Kế toán PATCH nhận 403 ngay. GET /api/test/apartments là API đọc DB thật để kiểm độc lập T6. Khi T7 sẵn sàng, nghiệm thu lại trên API /api/v1 và UI thật.

Quyền ghi đã được chuẩn bị theo T4 nhưng không tự kích hoạt nghiệp vụ. Việc nhận US-07/08/10/11 vào Sprint 1 vẫn do nhóm chốt. Logout/khôi phục mật khẩu chưa triển khai vì nằm ngoài phần T6 bắt buộc đã giao.
