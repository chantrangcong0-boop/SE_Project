# Kết quả kiểm tra T6 — Nguyễn Đức Huy

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Ngày chạy: 16/11/2026 (Asia/Bangkok). Mã nguồn chạy trên Java 25.0.5.0.3, Spring Boot 4.0.9. MySQL kiểm tích hợp: 8.4.13, DB demo mới và riêng trên 127.0.0.1:13316. Frontend dùng Node 24.11.1.

## Kết quả đã chạy

| Kiểm tra | Kết quả |
|---|---|
| Maven test: AuthFlowTest (Spring Security + MVC + JPA/H2) | 46/46 đạt |
| Maven test: TokenStoreTest | 6/6 đạt |
| Maven test: BackendApplicationTests.contextLoads | 1/1 đạt, profile test không cần MySQL |
| Tổng backend | **53/53 đạt; 0 lỗi, 0 bỏ qua** |
| Node test: frontend/src/api/auth.test.js | **8/8 đạt** |
| Kiểm HTTP với backend thật và hai tài khoản seed trên MySQL | **26/26 đạt** |
| Token hết hạn qua HTTP, backend riêng cấu hình TTL=1 giây | 200 trước hạn → 401 UNAUTHENTICATED sau hạn |
| Mapping JPA với MySQL thật, ddl-auto=validate | Đạt |
| Quét log bằng mật khẩu demo, hash seed đầy đủ và token của ca quét | Không tìm thấy các giá trị đã kiểm |
| Maven package | Đạt |
| npm run build / npm run lint | Đạt / Đạt |

Bằng chứng máy đọc được:

- [26 ca HTTP, response đã che token](../evidence/t6-http-2026-11-16.json).
- [MySQL, hết hạn phiên và quét log](../evidence/t6-mysql-expiry-log-2026-11-16.json).
- [Tổng hợp kiểm thử tự động](../evidence/t6-automated-tests-2026-11-16.json).

## Đối chiếu đúng mã AC của T2

| Tiêu chí / đầu việc | Bằng chứng | Giới hạn |
|---|---|---|
| AC-01.1 — BQL đăng nhập đúng | H2 và HTTP/MySQL: demo_bql → id1/BQL, token Bearer | Luồng giao diện thật thuộc T8 |
| AC-01.2 — Kế toán đăng nhập đúng | H2 và HTTP/MySQL: demo_ketoan → id2/ACCOUNTANT | Như trên |
| AC-01.3 — Sai thông tin | Sai password và tài khoản không tồn tại cùng 401 INVALID_CREDENTIALS, không có token/phiên cookie | Đã kiểm backend |
| AC-01.4 — Thiếu thông tin | Missing/null/rỗng/khoảng trắng → 400, field đúng | Chọn 400 cho Q-04; nhóm ghi nhận lựa chọn |
| AC-02.1 — Chưa đăng nhập yêu cầu xem | 401 trên các đường /api/v1 và API thử; token giả/hết hạn bị chặn | Chuyển UI về login thuộc T8 |
| AC-02.2 — Chưa đăng nhập yêu cầu ghi | 401 trước đọc body; DB test không đổi | Endpoint nghiệp vụ ghi còn phụ thuộc phạm vi/T7 |
| AC-02.3 — Thao tác đúng quyền | Hai vai trò đọc DB thật qua API thử; BQL được qua tầng quyền ghi trong test fixture | Controller ghi trong test không được đưa vào production; chưa tuyên bố T7 đã hoàn thành |
| AC-02.4 — Kế toán sửa A101 | HTTP thật nhận 403; đọc lại A101 vẫn 70.00. Test fixture còn kiểm liên kết cư dân giữ nguyên | Nghiệm thu đầy đủ trên endpoint ghi T7 khi nhóm bật US-08 |
| AC-02.5 — Thao tác UI trái quyền | Hàm gọi API giữ phiên khi gặp 403 và chuyển lỗi rõ cho UI | Chưa có UI T8, không ghi tiêu chí này đã nghiệm thu E2E |
| T6.3 — Hợp đồng bàn giao | docs/T6_AUTH_API.md và frontend/src/api/auth.js + 8 tests | T8 cần nhập hàm mẫu vào form của họ |
| T6.4 — Tài khoản/minh chứng | Hai tài khoản seed đăng nhập được; hash prefix $2b$12$, length60; báo cáo che bí mật | Mật khẩu demo giữ tại nguồn T4, không đưa vào báo cáo |

## Các ca bảo mật/ngoại lệ bổ sung đã đạt

- Username trim, phân biệt hoa/thường, giới hạn 64; password giữ nguyên khi đối chiếu.
- Từ chối body sai kiểu, trường lạ/lặp và JSON có nội dung dư phía sau.
- Token ngẫu nhiên độc lập, server chỉ giữ digest; không gia hạn trượt; dọn phiên hết hạn; restart không khôi phục token cũ.
- Phiên không tự theo sang request không có Authorization. Cookie/query token và Basic Auth không được dùng để xác thực API.
- Từ chối Authorization bị lặp hoặc sai định dạng; không nhận vai trò tự khai từ client.
- Kế toán POST/PATCH căn hộ và cư dân bị chặn; 403 có trước tra ID/đọc body.
- Cache-Control: no-store và lỗi JSON; 401 phiên có WWW-Authenticate: Bearer.
- CORS cho hai origin dev đã cấu hình, chặn origin khác.
- /api/test không còn là đường đọc dữ liệu công khai; API chưa khai báo quyền bị từ chối mặc định.
- Lỗi nội bộ trả thông báo trung tính; phép kiểm log không thấy mật khẩu/token/marker nội bộ được dùng trong test.

## Dữ liệu MySQL sau các lần thử trái quyền

Hai account: demo_bql/BQL và demo_ketoan/ACCOUNTANT. Mỗi hash dài 60, tiền tố $2b$12$.

A101 vẫn id101, area_m2=70.00; cư dân1001 và1002 vẫn có apartment_id=101. Xem JSON bằng chứng để đối chiếu kết quả query, không có hash đầy đủ.

## Điều kiện bàn giao và phần nhóm cần kiểm tiếp

T6.1–T6.4 đã có mã nguồn, kiểm thử, tài liệu gọi và bằng chứng backend. Mẫu kiểm quyền ghi được chuẩn bị cho T7, không tự mở rộng phạm vi nghiệp vụ.

Khi Chấn ghép T7/T8, Hiển cần chạy lại đúng hai vai trò trên /api/v1 và UI thật; xác nhận nút ghi của Kế toán không khả dụng và A101 không đổi khi gửi request trái quyền. Với US-08 được duyệt, kiểm thêm BQL sửa thành công và hoàn nguyên dữ liệu demo. Logout (US-03) chỉ bổ sung khi được chọn vào phạm vi.

Tài liệu này không thay thế việc người khác trong nhóm review PR/commit hoặc xác nhận các câu hỏi nghiệp vụ đang mở. Chưa tự đánh dấu DoD của cả bản tích hợp là hoàn tất.

## Cách tái hiện

Xem docs/T6_BAN_GIAO.md. JUnit XML gốc được Maven tạo trong backend/target/surefire-reports; không commit target. scripts/check_auth.py có thể tạo file kết quả mới từ backend đang chạy bằng mật khẩu nhập ẩn. Kết quả HTTP trong tài liệu này được chạy với schema/seed T4 nguyên bản; không sửa DB/script SQL của nhóm.
