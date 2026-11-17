# Mức độ sẵn sàng demo Sprint 1

Đối chiếu ngày 17/11/2026 với bảng phân công T1–T9, T1, T2 và Sprint Backlog/DoD trong gói T4 đính kèm. Bản chạy dùng T8 integration tại `0eb5281` cùng backend và SQL đã có trong `main` trước khi ghép T8.

## Việc còn lại trước demo

| Ưu tiên | Người phụ trách theo kế hoạch | Việc cần chốt |
| --- | --- | --- |
| T3 | Trần Thái Minh | Gộp slide chung, ERD, ma trận quyền, backlog, DoD và minh chứng. Đặt điểm chuyển sang luồng A101. ZIP và repo đã rà chưa có bộ slide chung. |
| T5, T8 | Trang Công Chấn, Nguyễn Danh Tiến Nam | Chuẩn bị JDK 25, MySQL đã nạp seed, backend cổng 8080 và frontend chạy ở chế độ `api` trên máy trình bày. Ghi commit demo vào bảng phân công. |
| T9 | Tạ Đức Hiển | Tập dượt trên máy trình bày và lưu ảnh/video dự phòng. Ghi kết quả theo mã AC và commit demo. Dùng [bộ smoke test API](../../tests/api/README.md) để chạy lại trên bản nhóm chốt. |
| T1, T2, T4 | Nguyễn Văn Huấn, Lưu Thùy Dương, Đoàn Công Minh | Xác nhận các quyết định mở trong [Question Log](question-log.md). Chủ yếu là phạm vi thao tác ghi, đăng xuất thu hồi phiên, quy tắc mã và hồ sơ cư dân. Ghi trạng thái và link đầu ra vào bảng phân công. |

## Phạm vi đã xác nhận

| Hạng mục | Kết quả trên máy kiểm tra |
| --- | --- |
| T4, T5 · schema và seed | Dựng MySQL 8.0.45 riêng bằng ba script của repo. SQL đối chứng trả A101 diện tích 70 m² với cư dân 1001/1002, A102 chưa có cư dân và B201 có cư dân 1003. |
| T6, T7 · API thật | 58 test Java (H2) và 8 ca smoke test HTTP với seed MySQL đạt. Smoke test xác nhận cả hai vai trò đọc được, thiếu phiên trả 401, Kế toán gửi PATCH bị 403 và dữ liệu A101 giữ nguyên. |
| T8 · giao diện tích hợp | 34 test frontend, lint và build đạt. Chrome với API thật đã chạy đăng nhập sai, đăng nhập cả hai vai trò, tìm A101 với hoa/thường và khoảng trắng, mã không khớp, hai cư dân A101, A102 rỗng và ID 999. Chi tiết A101 vừa khung trình duyệt 375 px. |

Các giới hạn cần nói rõ khi trình bày.

- US-07–US-08 được xếp có điều kiện. US-10–US-11 chưa chốt. Backend hiện có API đọc. Ca Kế toán bị 403 minh họa kiểm tra quyền ở backend. Khả năng BQL lưu thay đổi vẫn chờ phạm vi được xác nhận và endpoint ghi được triển khai.
- Nút Đăng xuất của T8 xóa phiên trên trình duyệt. Thu hồi token ngay trên server theo AC-03.2 còn chờ Q-06.
- Tìm với mã rỗng trong UI T8 hiện đưa về danh sách. API trả 400 khi nhận mã chỉ có khoảng trắng. AC-05.3 về thông báo trên UI còn chờ Q-08.

## Thứ tự demo

1. Từ [hướng dẫn T8](../LOCAL_RUN_T8.md), chạy backend với seed và đặt `$env:VITE_APARTMENT_DATA_SOURCE = 'api'` trước khi chạy Vite. Dùng URL do Vite in ra. Mặc định dùng cổng 5173 với cấu hình CORS của backend.
2. Đăng nhập BQL, tìm `A101`, mở chi tiết và chỉ diện tích 70 m² cùng hai cư dân. Tìm `Z999` để minh họa không có kết quả.
3. Đổi sang Kế toán và mở lại A101. Nếu cần minh họa kiểm tra quyền, chạy [smoke test API](../../tests/api/README.md) để trình bày kết quả PATCH 403 và lần đọc lại A101.
4. Nếu demo cần đối chứng trực tiếp, mở A102 để xem trạng thái chưa có cư dân. Dùng ảnh/video từ lần tập dượt nếu máy trình bày gặp lỗi.
