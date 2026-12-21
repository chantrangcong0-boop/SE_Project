# Mức độ sẵn sàng demo Sprint 1

[Trình tự thao tác](demo-script.md) · [Đối chiếu T1–T9](sprint-review.md#s1-deliverables) · [Bằng chứng theo TC](test-results.md)

## Việc cần kiểm tra trên máy trình bày

| Đầu mối theo hồ sơ Sprint 1 | Việc cần đối chiếu | Điểm kiểm |
| --- | --- | --- |
| T3 · Trần Thái Minh | Ghép slide chung, ERD, ma trận quyền và minh chứng. Chốt slide chuyển sang A101. | [Bối cảnh A101](business-context.md#s1-a101) · [ERD](data-design.md#s1-relations) |
| T5/T8 · Trang Công Chấn, Nguyễn Danh Tiến Nam | Chạy JDK 25, MySQL demo và web ở API mode. Ghi commit bản dùng để trình bày. | [Chạy local](integration.md#s1-run) |
| T9 · Tạ Đức Hiển | Tập dượt hai vai trò, kết quả lỗi và màn hình cư dân rỗng. Lưu ảnh/video dự phòng theo mã TC và commit demo. | [Kịch bản](demo-script.md) · [Bộ smoke](../../tests/api/README.md) |
| T1/T2/T4 · Nguyễn Văn Huấn, Lưu Thùy Dương, Đoàn Công Minh | Rà các quyết định về ghi hồ sơ cư dân, vòng đời dữ liệu và cách áp dụng AC tìm mã trên UI. | [Question Log](question-log.md) |

## Mốc đối chiếu

- Tích hợp lịch sử ngày 17/11/2026 dùng bản T8 `0eb5281`. Xem bằng chứng nối API thật trong [T8 local API](../lich-su/evidence/t8-local-real-api-2026-11-17.json) và [bàn giao frontend](../lich-su/sprint-1/tich-hop-frontend-t8.md).
- Bản đã rà ngày 30/11/2026 là `64095b4`, chạy MySQL tạm và Chromium. Xem trạng thái đăng xuất phía server, tìm toàn mã, bộ lọc bảng và quyền xóa theo điều kiện trong [Kết quả kiểm thử](test-results.md).
