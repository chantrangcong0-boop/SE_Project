# T6: Đăng nhập và bảo vệ API cho BQL/Kế toán

Backend trước đây cho đọc API thử mà chưa kiểm danh tính. Thay đổi bổ sung POST /api/v1/auth/login, đối chiếu hai tài khoản seed bằng BCrypt, cấp phiên opaque Bearer 30 phút và kiểm quyền trước khi truy cập API. Yêu cầu thiếu/sai/hết hạn phiên nhận 401 JSON; Kế toán gọi thao tác ghi nhận 403. API thử cũng được bảo vệ.

Token lưu trong bộ nhớ server dưới dạng digest; restart kết thúc phiên, không thay schema. Thêm lỗi JSON/validation nghiêm ngặt, no-store, cấu hình CORS và Vite proxy. Bàn giao helper Auth cho frontend, hướng dẫn chạy và mẫu request/response.

Validation: 53 backend tests; 8 frontend helper tests; 26 ca HTTP với MySQL8.4.13 và seed T4; kiểm expiry qua HTTP, mapping JPA validate, quét log; Maven package, frontend build/lint đều đạt. Bằng chứng đã che bí mật ở docs/evidence, mô tả phạm vi tại docs/T6_TEST_RESULTS.md.

Phạm vi: T6.1–T6.4. Không tạo controller nghiệp vụ T7 hoặc thay giao diện T8. Chính sách ghi đã sẵn sàng nhưng nhóm vẫn cần chốt US-07/08/10/11; ca E2E ghi/UI chạy lại khi ghép T7/T8. Q-04 dùng 400 cho thiếu/rỗng/toàn khoảng trắng; chọn opaque Bearer1800 giây theo T4. Không nhận thêm logout/khôi phục mật khẩu vào phần bắt buộc. Reviewer của nhóm cần xác nhận lựa chọn nghiệp vụ và kiểm bản ghép trước merge.

Khởi chạy và hợp đồng: docs/T6_BAN_GIAO.md, docs/T6_AUTH_API.md. Mật khẩu demo lấy từ nguồn T4; cấu hình DB qua môi trường, không có bí mật local trong thay đổi.
