# HT3.06 · Hợp đồng API quản lý tài khoản

Nguyễn Đức Huy · 12/12/2026 · Nguồn: [QĐ-02](decision-log.md#qd-02), [BR-S3-11](business-rules.md#br-s3-11), [US-S3-10 và AC](user-stories.md#us-s3-10). Mốc bắt đầu: `5eb9010cfd3026a036de384191334e3c481207f8`. Người rà: Chấn. [Hướng dẫn HT3.06](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1326118567&range=A58:J62).

Bản 2.0 bổ sung quy tắc giữ lại BQL hoạt động cuối cùng: [account-api-v2](account-api-v2.md).

## Quyền và phạm vi

Tất cả route bên dưới chỉ dành cho **BQL**. Không có/hết/thu hồi phiên: **401**; Kế toán: **403**, trước khi kiểm payload hoặc tìm tài khoản. Backend kiểm quyền; mục Tài khoản chỉ hiện trong giao diện API-mode của BQL. Không có API xóa tài khoản hoặc sửa vai trò/tên của tài khoản đã tạo trong phạm vi này.

Mật khẩu/BCrypt hash không được trả trong JSON, ghi log hay lưu ở browser storage. JSON request kiểm chặt theo cấu hình hiện tại: từ chối trường lạ, trường lặp, sai kiểu, JSON null hoặc rỗng.

## DTO trả về

Chỉ có bốn trường, cho cả danh sách và kết quả ghi:

```json
{"id":100,"username":"ketoan2","role":"ACCOUNTANT","active":true}
```

`id`: số nguyên dương; `username`: tên đã chuẩn hóa; `role`: `BQL` hoặc `ACCOUNTANT`; `active`: boolean. Không trả mật khẩu, hash hoặc phiên. Client từ chối phản hồi sai DTO, nhầm ID, nhầm trạng thái hoặc có trường bí mật bằng `INVALID_RESPONSE`.

## Các thao tác

| Method và route | JSON / điều kiện | Thành công |
| --- | --- | --- |
| `GET /api/v1/users` | Không cần body. | **200**, mảng DTO, sắp theo tên đăng nhập rồi ID; rỗng là `[]`. |
| `POST /api/v1/users` | `username`, `role`, `password`; luôn tạo tài khoản active. | **201**, DTO và `Location: /api/v1/users/{id}`. |
| `PATCH /api/v1/users/{id}` | `{"active":false}` để khóa; `{"active":true}` để mở khóa. | **200**, DTO mới. |
| `POST /api/v1/users/{id}/password` | `{"password":"<mat-khau-moi-gui-qua-kenh-rieng>"}`; chuỗi trong ví dụ chỉ là placeholder. | **200**, DTO; giữ nguyên active. |

Ví dụ tạo, dùng mật khẩu riêng thực tế thay placeholder, không đưa giá trị đó vào bằng chứng:

```json
{"username":"ketoan2","role":"ACCOUNTANT","password":"<gia-tri-rieng-khong-ghi-vao-repo>"}
```

### Validation

- Tên đăng nhập bỏ khoảng trắng đầu/cuối; dài 1–64 ký tự, bắt đầu bằng chữ Latin hoặc số, các ký tự còn lại là chữ Latin/số/dấu chấm/gạch dưới/gạch ngang. **Phân biệt hoa thường**, khớp cách đăng nhập và collation của `app_users`.
- Vai trò chỉ nhận đúng chuỗi `BQL` hoặc `ACCOUNTANT`; không nhận vai trò tự khai khác.
- Mật khẩu mới ít nhất **12 ký tự**, tối đa **72 byte UTF-8**, không rỗng/blank. Không trim mật khẩu. Băm bằng `PasswordEncoder` BCrypt cost 12 hiện có; không thêm cơ chế xác thực khác.
- `active` phải là boolean thật, không nhận `"false"`, số, null hoặc thiếu trường. ID phải là số nguyên dương trong miền Java `long`.
- Giới hạn trên là validation của hợp đồng HT3.06, không thay chính sách đăng nhập tài khoản lịch sử. BQL không sửa username/role bằng endpoint PATCH này.

## Khóa, mở khóa và đặt lại mật khẩu

1. Khóa tài khoản khác: transaction cập nhật `active=false` và phiên bản tài khoản; sau commit thu hồi toàn bộ session của người đó. Mỗi request còn kiểm trạng thái/phiên bản trên DB theo `BearerTokenFilter` hiện có. Token cũ nhận **401** ở lần gọi tiếp theo và không dùng lại được sau mở khóa.
2. Mở khóa chỉ đổi `active=true`; không khôi phục token cũ hoặc thay mật khẩu. Người dùng đăng nhập lại để lấy phiên mới.
3. Đặt lại mật khẩu cập nhật hash và phiên bản, thu hồi mọi phiên cũ **sau commit**; không tự mở khóa. Tài khoản đang khóa vẫn không đăng nhập được cho đến khi được mở khóa.
4. BQL tự khóa tài khoản đang dùng: **409 `SELF_LOCK_FORBIDDEN`**, không sửa dữ liệu. BQL có thể đặt lại mật khẩu chính mình; sau đó cần đăng nhập lại.
5. Gửi lại đúng active hiện tại trả 200 và không làm mất phiên chỉ vì PATCH lặp không thay trạng thái.
6. Khóa hàng tài khoản khi đổi active/password, tăng phiên bản tối thiểu một microsecond để hai thay đổi sát nhau không phục hồi phiên cũ. Nếu transaction thất bại thì không thu hồi session do thao tác thất bại đó.

Khi BQL đặt lại mật khẩu chính mình thành công ở trang Tài khoản, giao diện xóa phiên
cũ trên trình duyệt, về màn đăng nhập và báo đã đặt lại mật khẩu, yêu cầu dùng mật khẩu
mới. Không tải lại danh sách tài khoản bằng phiên vừa bị thu hồi. Thông báo vẫn được
giữ khi chuyển trang trước phản hồi hoặc một yêu cầu khác nhận 401 trước đó; phản hồi
cũ không ghi đè một phiên đăng nhập mới hay thông báo đăng xuất chủ động. Đặt lại mật
khẩu cho người khác vẫn giữ phiên BQL và tải lại danh sách như trước. Lỗi hoặc kết quả
chưa rõ không được coi là đặt lại thành công.

## Lỗi

Giữ cấu trúc chung `code`, `message` và `field` khi có.

| HTTP | Code | Khi nào |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | ID, trường dữ liệu hoặc JSON không hợp lệ. `field`: `username`, `role`, `password`, `active` hoặc `userId` nếu xác định được. |
| 401 | `UNAUTHENTICATED` | Không có/hết/thu hồi phiên; tài khoản bị khóa. |
| 403 | `FORBIDDEN` | Kế toán gọi API quản lý tài khoản; route/phương thức ngoài danh sách cho phép. |
| 404 | `USER_NOT_FOUND` | BQL sửa trạng thái/đặt lại mật khẩu của ID không tồn tại. |
| 409 | `DUPLICATE_USERNAME` | Tên đăng nhập đã tồn tại; DB UNIQUE cũng chặn cạnh tranh khi tạo. |
| 409 | `SELF_LOCK_FORBIDDEN` | BQL tự khóa chính mình. |

Không trả thành công giả khi mạng lỗi. Client chỉ gửi một thao tác ghi tại một thời điểm, giữ lỗi 401/403/409, tải lại danh sách sau thành công; không tự gửi lại thao tác tạo chỉ do chưa nhận được phản hồi.

Khi tạo tài khoản gặp lỗi mạng, phản hồi 5xx hoặc phản hồi thành công sai DTO, giao
diện giữ bản nháp, báo kết quả chưa rõ và tải lại danh sách để kiểm tra. Không coi tài
khoản tìm thấy trong lần đọc là xác nhận yêu cầu tạo đã thành công. Trong lúc tải hoặc
khi lần đọc này lỗi, các ô nhập và nút lưu tạm khóa; nút Thử lại chỉ gửi GET. Sau khi
đọc thành công, người dùng có thể kiểm tra rồi chủ động thử tạo lại. Lỗi 4xx giữ cách
hiển thị hiện có. Hủy biểu mẫu vẫn được phép khi không còn thao tác ghi đang chạy.

Khi khóa hoặc mở khóa gặp lỗi mạng, phản hồi 5xx hoặc phản hồi thành công sai DTO,
giao diện đóng hộp thoại, báo kết quả chưa rõ và tải lại danh sách. Trạng thái và
nút thao tác lấy theo kết quả đọc mới nhất. Trong lúc chờ hoặc nếu đọc lỗi, giao
diện ẩn danh sách cũ và chặn thao tác ghi. Nút **Thử lại** chỉ gửi `GET /api/v1/users`.
Giao diện không tự gửi lại `PATCH` hay báo thành công dựa vào lần đọc này. Lỗi 4xx
vẫn được xử lý như trước.

## Phối hợp SecurityConfig và DB

Chấn là người rà/gộp `SecurityConfig`. PR HT3.06 đề xuất **chỉ matcher cho các route tài khoản của Huy**:

```java
.requestMatchers(HttpMethod.GET, "/api/v1/users").hasRole("BQL")
.requestMatchers(HttpMethod.POST, "/api/v1/users", "/api/v1/users/*/password").hasRole("BQL")
.requestMatchers(HttpMethod.PATCH, "/api/v1/users/*").hasRole("BQL")
```

Giữ `.anyRequest().denyAll()`; không mở wildcard cho API không tồn tại. Huy không triển khai các route thanh toán/báo cáo/cư dân của thành viên khác.

**Công Minh giữ migration và script dựng DB.** Tài khoản ứng dụng cần `SELECT, INSERT, UPDATE` trên `app_users`; không cần DELETE hoặc quyền quản trị. `SELECT ... FOR UPDATE` phục vụ đổi active/password cũng cần quyền ghi phù hợp. `roles` phải có `BQL/ACCOUNTANT` và ứng dụng chỉ cần đọc. Schema 01/07 đã có ID tự tăng, `active`, `session_changed_at`, không cần thêm cột cho tài khoản.

Tại mốc `5eb9010` và bản PR #35 đã đối chiếu, các script chưa cấp INSERT/UPDATE cho `app_users`. Đây là đầu nối cần Công Minh gộp trước khi chạy chức năng trên môi trường nhóm/online. Kiểm thử trên DB tạm có thể cấp đúng quyền này riêng cho lần thử; không được chạy backend bằng root để che thiếu grant.

## Kiểm và bàn giao

- [UserAdminApiTest](../../backend/src/test/java/com/example/backend/auth/UserAdminApiTest.java): HTTP/JSON, hai vai trò tạo được, trùng tên, tự khóa, khóa nhiều phiên, mở lại, đặt lại mật khẩu và chống lộ thông tin.
- [PermissionMatrixTest](../../backend/src/test/java/com/example/backend/security/PermissionMatrixTest.java): dùng filter chain thật, kiểm 401/403/route hợp lệ và dữ liệu sau từ chối.
- [Client test](../../frontend/src/api/accountApi.test.js): payload/route, dữ liệu trả về, lỗi, abort đọc và giới hạn mật khẩu UTF-8.
- [Bảng ca quyền](payment-permission-cases.md#ht3-06): trạng thái từng nhóm phụ thuộc; không coi ca `@Disabled` là PASS.
- Maven/H2 không chứng minh grant/collation MySQL hoặc UI. Kết quả thực thi, HTTP/MySQL và browser được báo riêng trong bàn giao HT3.06, với mốc nguồn và giới hạn rõ ràng.
