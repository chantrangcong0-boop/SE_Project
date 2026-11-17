# An Cư - Hệ thống quản lý chung cư. Question Log

Nguồn: `Sprint 1/An_Cu_Sprint1_T2.xlsm` · sheet `Question Log`.

Sprint 1. T2. Người thực hiện: Lưu Thùy Dương

Q-01 đến Q-05 giữ vấn đề gốc của T1. Q-06 đến Q-09 làm rõ nội dung còn thiếu.

[User Stories](user-stories.md) · [Acceptance Criteria](acceptance-criteria.md)

| Mã câu hỏi | Vấn đề cần làm rõ | Phương án đề xuất | Người cần trao đổi | User Story liên quan | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- |
| Q-01 | BQL được thêm/sửa những trường nào? Kế toán chỉ xem hồ sơ hay có ngoại lệ? | Đề xuất BQL được xem, thêm, sửa căn hộ/cư dân; Kế toán chỉ tra cứu. Công Minh thống nhất quyền cụ thể trong T4 trước khi triển khai. | Đoàn Công Minh | US-02; US-04; US-05; US-06; US-07; US-08; US-09; US-10; US-11 | Chưa thống nhất | T1 mục 02, 05; AUTH-02. Chưa phải ma trận quyền chính thức. |
| Q-02 | Sprint 1 có bắt buộc thêm/sửa cư dân hay chỉ hiển thị danh sách trên A101? | Đề xuất giữ cả thêm và sửa thông tin cơ bản theo RES-02 của T1. US-10, US-11 chỉ được triển khai khi nhóm thống nhất phạm vi. | Nguyễn Văn Huấn; Trần Thái Minh | US-10; US-11 | Chưa thống nhất | T1 mục 03.C, 05; RES-02. |
| Q-03 | Chính sách xóa/ngừng hồ sơ căn hộ, xóa/chuyển cư dân và bảo toàn lịch sử là gì? | Đề xuất chưa đưa các thao tác này vào Sprint 1. Sửa thông tin không kèm xóa hồ sơ hoặc đổi căn liên kết của cư dân. | Đoàn Công Minh | US-08; US-11 | Chưa thống nhất | T1 mục 03, 05; APT-06, RES-03. Không tạo Story xóa/chuyển. |
| Q-04 | Trường dữ liệu bắt buộc và định dạng mã căn hộ được thống nhất thế nào? | Đề xuất đăng nhập cần tài khoản/mật khẩu. Căn hộ có mã không rỗng, duy nhất và diện tích là số > 0 (m²); giữ mã khi sửa. Cư dân có họ tên không rỗng và căn liên kết có thật. Định dạng mã, trường khác trao đổi với T4; không suy ra mẫu mã từ A101. | Đoàn Công Minh | US-01; US-06; US-07; US-08; US-10; US-11 | Chưa thống nhất | T1 mục 05, Q-04. Đây là đề xuất; không bắt buộc CCCD hoặc đặt độ dài/độ mạnh mật khẩu. |
| Q-05 | T1 nêu WBS 1.7 giao Huấn trong Agile Plan, nhưng bảng Sprint 1 hiện tại giao API ở T7 cho Thái Minh. | Trao đổi lại với Huấn và Thái Minh để thống nhất cách bàn giao. Không tự đổi người phụ trách; bảng hiện tại đang ghi Thái Minh ở T7. | Nguyễn Văn Huấn; Trần Thái Minh | Không áp dụng | Chưa thống nhất | T1 mục 05, Q-05; bảng phân công T7. Đây là vấn đề phân công, không phải yêu cầu chức năng. |
| Q-06 | Đăng xuất có thuộc Sprint 1 không? | Đề xuất bổ sung nếu nhóm thống nhất: kết thúc phiên hiện tại, về màn hình đăng nhập và không cho dùng lại phiên đó để truy cập dữ liệu. | Nguyễn Văn Huấn; Nguyễn Đức Huy | US-03 | Chưa thống nhất | T1 AUTH-03 chưa chốt. |
| Q-07 | Quên mật khẩu trong AUTH-03 có thuộc Sprint 1 không? | Đề xuất để sau Sprint 1 vì T1 chưa có quy trình khôi phục. Không viết Story hoặc tiêu chí triển khai trong bản này. | Nguyễn Văn Huấn; Nguyễn Đức Huy | Không áp dụng | Chưa thống nhất | T1 mục 03.A; AUTH-03. |
| Q-08 | Tìm mã có khớp một phần, phân biệt hoa/thường, bỏ khoảng trắng đầu/cuối không? Ô tìm rỗng xử lý thế nào? | Đề xuất khớp toàn bộ mã, bỏ khoảng trắng đầu/cuối, không phân biệt hoa/thường. Ô rỗng yêu cầu nhập mã. Dùng cùng cách so sánh để phát hiện mã trùng khi thêm căn hộ. | Đoàn Công Minh; Trần Thái Minh | US-05; US-07 | Chưa thống nhất | T1 APT-02 chưa quy định cách so khớp. |
| Q-09 | Dựa vào thông tin nào để nhận diện hồ sơ cư dân trùng? | Đề xuất không chặn hoặc gộp chỉ vì trùng họ tên. Chưa áp đặt trường định danh duy nhất; trao đổi với T4 trước khi bổ sung quy tắc chặn trùng người. | Đoàn Công Minh | US-10; US-11 | Chưa thống nhất | T1 RES-02 chưa có quy tắc nhận diện trùng; không mặc định dùng CCCD. |
