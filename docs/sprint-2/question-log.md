# Question Log Sprint 2

Tất cả câu hỏi trong bảng còn Pending. Người phụ trách quy tắc tập hợp căn cứ và ghi lại quyết định cùng nguồn sau khi được xác nhận.

[Bản phân tích 2.1 của Nguyễn Đức Huy](https://docs.google.com/document/d/1RLEqkRaEo1HOREkGm90Ds92pP5I_OwuW/edit) cũng theo dõi các câu hỏi này với mã riêng. Trong tài liệu đó, Q-S2-11/12 tương ứng phần quyền/phê duyệt/phát hành ở Q-S2-06 dưới đây, Q-S2-13 tương ứng khóa chống trùng ở Q-S2-07, và Q-S2-14 theo dõi riêng việc hủy/phát hành lại.

| ID | Câu hỏi cần quyết định | Bản demo hiện tại | Người xử lý | Việc bị ảnh hưởng |
| --- | --- | --- | --- | --- |
| <a id="q-s2-01"></a>Q-S2-01 | Loại phí nào thu thật, ai chịu từng khoản, thu một lần hay theo kỳ? | Hai loại phí tổng hợp, danh sách căn gán trước theo kỳ. | Nguyễn Đức Huy | 2.1.1, 2.3.2, 2.4.1 |
| <a id="q-s2-02"></a>Q-S2-02 | Khi ngày bắt đầu kỳ là 01/10, giá đổi 15/10 và phát hành 20/10 thì dùng giá nào? Nếu không có giá hoặc có hai giá hiệu lực thì xử lý ra sao? | Ngày phát hành theo giờ Việt Nam, khoảng hiệu lực nửa mở, thiếu hoặc nhiều giá đều báo lỗi. | Nguyễn Đức Huy, Lưu Thúy Dương | 2.1.2, 2.4.2, 2.5.2, 2.7.5 |
| <a id="q-s2-03"></a>Q-S2-03 | A102 có 62,50 m² × 7.001 đ/m² ra 437.562,50 đ. Làm tròn lên, xuống hay theo quy tắc khác? Dùng diện tích pháp lý hay trường diện tích hiện có? | Dùng `apartments.area_m2` cho demo, dừng ở trường hợp lẻ VNĐ. A101 ra 490.000 đ không phụ thuộc làm tròn. | Nguyễn Đức Huy | 2.1.2, 2.5.2, 2.7.5 |
| <a id="q-s2-04"></a>Q-S2-04 | Kỳ là tháng lịch hay tùy chọn? Ngày kết thúc có tính vào kỳ? Ai được sửa, đóng hoặc mở lại kỳ và khi nào được phát hành? | Mã tháng duy nhất, demo dùng khoảng nửa mở và trạng thái `OPEN/CLOSED`. BQL được sửa loại phí và căn áp dụng trước lần phát hành đầu tiên của kỳ mở. | Nguyễn Đức Huy, Tạ Đức Hiển | 2.1.3, 2.3.3, 2.4.3 |
| <a id="q-s2-05"></a>Q-S2-05 | Căn trống, căn mới bàn giao hoặc thay đổi giữa kỳ có bị tính không? Ai xác nhận danh sách và tại mốc nào? | Chỉ tính căn được gán rõ cho kỳ–phí. | Nguyễn Đức Huy, Lưu Thúy Dương | 2.1.3, 2.3.4, 2.6.1 |
| <a id="q-s2-06"></a>Q-S2-06 | Ma trận cuối cho quyền lập/sửa kỳ, phê duyệt, phát hành và hủy là gì? Kế toán chỉ đọc cấu hình hay cũng được chỉnh kỳ? | Trong demo, BQL ghi cấu hình và sửa phạm vi theo Q-S2-04. Kế toán đọc cấu hình. Hai vai trò đều được phát hành. Quyền chính thức, phê duyệt, đóng/mở lại kỳ, hủy và phát hành lại sau hủy chờ quyết định. | Nguyễn Đức Huy, Tạ Đức Hiển | 2.1.4, 2.4.3, 2.4.4, 2.6.4, 2.7.4 |
| <a id="q-s2-07"></a>Q-S2-07 | Khóa thật theo hộ hay căn hộ nếu một căn có nhiều hộ? Có khóa cả cặp kỳ–phí sau một đợt phát hành? Khi gọi lại trả kết quả cũ hay lỗi? | Căn hộ–kỳ–phí, toàn bộ cặp phát hành cùng lúc, lặp trả 409 và giữ nguyên bản gốc. | Nguyễn Đức Huy, Lưu Thúy Dương, Tạ Đức Hiển | 2.1.4, 2.3.5, 2.5.5, 2.7.3 |
