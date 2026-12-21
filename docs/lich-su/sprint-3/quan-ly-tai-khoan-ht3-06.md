# HT3.06 · Kiểm thử và bàn giao của Nguyễn Đức Huy

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Ngày kiểm: **12/12/2026** (UTC+7). Mốc bắt đầu: `5eb9010cfd3026a036de384191334e3c481207f8`. Nhánh: `codex/ht3-06-huy`. Người rà theo tracker: **Chấn**.

[Phân công HT3.06](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=916790662&range=A33:M33) · [Hướng dẫn a–e](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1326118567&range=A58:J62) · [Hợp đồng tài khoản](../../sprint-3/account-api.md) · [Bảng ca quyền](../../sprint-3/payment-permission-cases.md#ht3-06)

## Đầu ra theo từng bước

| Bước | Đầu ra của Huy | Kết quả / phần phối hợp |
| --- | --- | --- |
| HT3.06.a | `account-api.md`; mở rộng `payment-permission-cases.md` | Có JSON, validation, lỗi, 28 dòng quyền hiện có/tài khoản × 3 vai trò; thêm 8 dòng route tương lai × 3 vai trò, nêu rõ dependency. |
| HT3.06.b | `auth/UserAdminController`, `UserAdminService`; cập nhật `AppUser`, repository, `AuthService` và hàm thu hồi theo user trong `TokenStore` | Tạo hai vai trò, chặn trùng, khóa/mở khóa, reset mật khẩu, không tự khóa/không xóa; token cũ không sống lại sau mở khóa. Không lộ password/hash. H2 và MySQL riêng đã kiểm. |
| HT3.06.c | `AccountsPage.jsx/css`, `accountApi.js` và test; navigation trong `App.jsx` | BQL có màn/nút quản lý; Kế toán không thấy mục, mở URL trực tiếp thấy từ chối. Đã kiểm CRUD thuộc phạm vi trên HTTP thật, desktop, mobile và dark theme. |
| HT3.06.d | `security/PermissionMatrixTest.java`; `auth/UserAdminApiTest.java` | **84 ca quyền hiện có + 24 ca API tài khoản đạt**. **Ba nhóm còn `@Disabled`** cho HT3.03/04/05, không tính là PASS; có lý do và tên PR chờ. Khi nhóm đó merge cần mở test và cập nhật fixture/contract. |
| HT3.06.e | Gói PR HT3.06 có hợp đồng, code, bảng ca, ảnh và báo cáo | Đưa Chấn rà/gộp. Trạng thái review/CI thực tế xem PR; không coi báo cáo này là phê duyệt hay bằng chứng đã merge. |

Không triển khai PaymentWrite/Report/Resident, không thay migration/script DB, workflow, bản online hoặc dữ liệu nhóm. PR chỉ đề xuất **ba matcher cho route tài khoản của Huy** trong `SecurityConfig` để Chấn rà/gộp; các matcher khác và deny-all giữ nguyên. `TokenStore` thêm thu hồi tất cả phiên của một user; `AuthService` thực hiện sau commit để request thất bại không vô tình đăng xuất người khác.

## Kết quả đã chạy

| Lớp kiểm | Lệnh / môi trường | Kết quả thực tế |
| --- | --- | --- |
| Backend đầy đủ | Tại `backend`: `.\mvnw.cmd -B verify`, JDK 25.0.5.0.3, Maven 3.10.0, H2 riêng theo test | **BUILD SUCCESS**: 204 test ghi nhận, **201 đạt**, 0 failures/errors, **3 skipped groups**. Trong đó `UserAdminApiTest`: 24 đạt; `PermissionMatrixTest`: 84 đạt và 3 nhóm bỏ qua. |
| Frontend logic | Tại `frontend`: `npm test`, Node 24.11.1 | **79/79 đạt**, gồm 6 ca mới của `accountApi.test.js`; không có ca bỏ qua. |
| Frontend lint | `npm run lint -- --deny-warnings` | **Đạt**, 0 warning/error. |
| Frontend build | `VITE_APARTMENT_DATA_SOURCE=api`, `npm run build` | **Đạt**; browser bên dưới chạy đúng build API-mode này. |
| HTTP / MySQL | JAR đã verify; MySQL 8.4.13 với datadir/DB mới, loopback 13319; backend HTTP 18086 | **11 nhóm SQL/HTTP đạt**. App dùng user giới hạn quyền, không dùng root. Kiểm role, create/login, duplicate, khóa nhiều phiên, mở lại, reset, self-lock, dữ liệu sai, tên phân biệt hoa thường và cấm xóa. |
| Trình duyệt | Playwright 1.62.1, Chromium revision 1234, headless, frontend build thật + API/MySQL thật | **10 ca UI đạt**. Desktop 1440×1000, mobile 390×844; nút không bị cắt ngang trang, có dark theme. Ca lỗi tải/empty list dùng response fixture có ghi riêng trong JSON; chức năng tạo/khóa/mở/reset dùng API thật. |

Tổng hợp máy đọc: [JUnit/frontend](../../sprint-3/evidence/HT3-06-verification-2026-12-12.json), [MySQL/browser](../../sprint-3/evidence/HT3-06-mysql-browser-2026-12-12.json). JSON MySQL có SHA-256 JAR và các tệp ứng dụng đã kiểm để đối chiếu working tree; không chứa token, mật khẩu hoặc BCrypt hash. Đây là minh chứng của thay đổi HT3.06 trên mốc nền ghi ở đầu, không phải kết quả chạy trên production hay main đã merge.

Probe MySQL/browser điều phối ngoài repo trên môi trường tạm. Người rà có thể lặp lại theo [hợp đồng](../../sprint-3/account-api.md), bảng ca và luồng bên dưới; không nạp/xóa/reset DB đang dùng chung. Trong lần thử: nạp schema/seed 01/02/05/06/07/08, provision hai demo account bằng password riêng mới, bật `ddl-auto=validate`, phục vụ frontend build từ cùng backend. DB và backend tạm đã dừng sau kiểm.

## Những điều đã đối chiếu trên HTTP/MySQL

1. Không phiên: 401; Kế toán: 403 cho cả bốn endpoint tài khoản. So hash của dữ liệu hàng tài khoản trước/sau để xác nhận không đổi.
2. BQL tạo tài khoản BQL và Kế toán, hai tài khoản mới đăng nhập được. JSON chỉ có bốn trường; password lưu thành BCrypt, không trả ra response.
3. Trùng username: 409, giữ hàng gốc. `api_manager` và `API_MANAGER` phân biệt theo collation case-sensitive.
4. Một user có hai phiên: khóa xong cả hai request cũ nhận 401; không đăng nhập khi khóa. Mở khóa không khôi phục các token cũ; đăng nhập mới được.
5. Reset mật khẩu: token/mật khẩu cũ không dùng được. Reset khi đang khóa vẫn giữ khóa; mở khóa sau đó đăng nhập bằng mật khẩu mới.
6. BQL tự khóa: 409. Đầu vào sai kiểu, mật khẩu ngắn/quá giới hạn UTF-8: 400. Yêu cầu xóa: bị deny-all. Các nhánh lỗi giữ dữ liệu gốc.

## Minh chứng giao diện

### BQL trên desktop

Sau tạo tài khoản bằng API thật, danh sách có tên, vai trò, trạng thái, nút khóa/reset; tài khoản đang dùng không tự khóa được. Dữ liệu và tên trong ảnh đều là fixture tổng hợp.

![BQL quản lý tài khoản trên desktop](../../sprint-3/evidence/HT3-06-accounts-desktop-2026-12-12.png)

### Mobile và dark theme

Màn 390×844 dùng bố cục hàng xếp dọc, đọc được tên/vai trò/trạng thái và toàn bộ nút thao tác; không tràn ngang trang.

![Tài khoản trên điện thoại ở dark theme](../../sprint-3/evidence/HT3-06-accounts-mobile-dark-2026-12-12.png)

### Kế toán bị chặn

Navigation không có mục quản lý tài khoản. Mở URL trực tiếp sau đăng nhập Kế toán hiển thị từ chối, không gọi API danh sách để tải dữ liệu tài khoản. Backend 403 được kiểm độc lập bằng HTTP thật.

![Kế toán mở URL tài khoản trực tiếp](../../sprint-3/evidence/HT3-06-accountant-denied-2026-12-12.png)

Luồng UI đã chạy: đăng nhập BQL → tạo `ui_worker` → đăng nhập user đó ở phiên khác → BQL khóa → phiên đó về đăng nhập → mở khóa và đăng nhập lại → reset mật khẩu → phiên cũ mất hiệu lực, mật khẩu mới đăng nhập được → thử tạo trùng thấy lỗi → kiểm tải lỗi/empty bằng fixture → kiểm mobile/dark → kiểm Kế toán.

## Đầu nối cần nhóm gộp

- **Công Minh / HT3.02:** cấp `INSERT, UPDATE` trên `app_users` cho runtime DB user trong script/môi trường nhóm; SELECT đã có. Lần MySQL riêng chỉ cấp quyền đó trên DB tạm để kiểm đúng least privilege. Không thay script của Công Minh hoặc cấu hình online trong PR Huy.
- **Chấn / HT3.03:** rà/gộp ba dòng quyền tài khoản trong PR này cùng các route mới do nhóm bàn giao. API tài khoản và test không mở quyền cho route khác.
- **HT3.03/04/05:** ba nhóm `@Disabled` tương ứng 24 ô quyền dự kiến; xem [bảng chờ](../../sprint-3/payment-permission-cases.md#ht3-06). Khi có API/migration mới, cập nhật fixture, thêm `paymentMethod` cho ca ghi thu và kiểm lại đúng contract; không đổi kỳ vọng quyền để chiều code sai.
- **Chấn review HT3.06:** kiểm các thao tác quản lý tài khoản và những ca còn bỏ qua. Sheet chỉ chuyển **Chờ review** khi nộp; chưa đánh dấu Hoàn thành hoặc tuyên bố toàn bộ ma trận API tương lai đã chạy.

Hai tệp T6 không thuộc HT3.06 ở working tree được giữ nguyên, không đưa vào PR. Không chứa thông tin đăng nhập thật trong code/bằng chứng và không cấp tài khoản demo online trong phần việc này.
