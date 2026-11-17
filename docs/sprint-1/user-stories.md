# An Cư - Hệ thống quản lý chung cư. User Stories

Nguồn: `Sprint 1/An_Cu_Sprint1_T2.xlsm` · sheet `User Stories`.

Sprint 1. T2. Người thực hiện: Lưu Thùy Dương.

Mã Story đổi đồng bộ sang US-01 đến US-11; mã cũ ở ghi chú. AUTH/APT/RES là mã gốc T1.

[Acceptance Criteria](acceptance-criteria.md) · [Question Log](question-log.md)

## US-01 — Đăng nhập

Là BQL hoặc Kế toán, tôi muốn đăng nhập bằng tài khoản được cấp để sử dụng hệ thống theo vai trò của mình.

- Nhóm chức năng: Đăng nhập và phân quyền
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: AUTH-01; T1 mục 02, 04
- Câu hỏi liên quan: Q-04
- Trạng thái: Trong Sprint 1
- Giả định/Ghi chú: Mã cũ: US-AUTH-01. Cư dân không đăng nhập trong MVP; quy tắc báo thiếu thông tin là đề xuất Q-04.

## US-02 — Kiểm soát quyền truy cập

Là BQL hoặc Kế toán, tôi muốn chỉ thực hiện được thao tác đúng quyền để bảo vệ dữ liệu căn hộ và cư dân.

- Nhóm chức năng: Đăng nhập và phân quyền
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: AUTH-02; T1 mục 02, 04
- Câu hỏi liên quan: Q-01
- Trạng thái: Trong Sprint 1
- Giả định/Ghi chú: Mã cũ: US-AUTH-02. Quyền cụ thể chờ T4; backend phải kiểm tra quyền.

## US-03 — Đăng xuất

Là BQL hoặc Kế toán, tôi muốn đăng xuất để kết thúc phiên làm việc hiện tại.

- Nhóm chức năng: Đăng nhập và phân quyền
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: AUTH-03; T1 mục 03.A
- Câu hỏi liên quan: Q-06
- Trạng thái: Chưa chốt phạm vi
- Giả định/Ghi chú: Mã cũ: US-AUTH-03. Không bao gồm quên mật khẩu.

## US-04 — Xem danh sách căn hộ

Là BQL hoặc Kế toán có quyền xem, tôi muốn xem danh sách căn hộ để chọn căn cần tra cứu.

- Nhóm chức năng: Quản lý căn hộ
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: APT-01; T1 mục 03.B
- Câu hỏi liên quan: Q-01
- Trạng thái: Trong Sprint 1
- Giả định/Ghi chú: Mã cũ: US-APT-01. Quyền xem cụ thể chờ Q-01.

## US-05 — Tìm căn hộ theo mã

Là BQL hoặc Kế toán có quyền xem, tôi muốn tìm căn hộ theo mã để mở đúng hồ sơ cần tra cứu.

- Nhóm chức năng: Quản lý căn hộ
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: APT-02; T1 mục 04
- Câu hỏi liên quan: Q-01; Q-08
- Trạng thái: Trong Sprint 1
- Giả định/Ghi chú: Mã cũ: US-APT-02. A101 là ví dụ; cách so khớp chờ Q-08.

## US-06 — Xem chi tiết căn hộ

Là BQL hoặc Kế toán có quyền xem, tôi muốn xem thông tin căn hộ và diện tích để đối chiếu hồ sơ của căn đó.

- Nhóm chức năng: Quản lý căn hộ
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: APT-03; T1 mục 04
- Câu hỏi liên quan: Q-01; Q-04
- Trạng thái: Trong Sprint 1
- Giả định/Ghi chú: Mã cũ: US-APT-03. A101 có diện tích minh họa 70 m²; cư dân liên kết thuộc US-09.

## US-07 — Thêm căn hộ

Là BQL có quyền thêm, tôi muốn tạo hồ sơ căn hộ để bổ sung căn hộ vào danh sách quản lý.

- Nhóm chức năng: Quản lý căn hộ
- Tác nhân: Ban quản lý (BQL)
- Tham chiếu T1: APT-04; T1 mục 03.B
- Câu hỏi liên quan: Q-01; Q-04; Q-08
- Trạng thái: Dự kiến - chờ chi tiết
- Giả định/Ghi chú: Mã cũ: US-APT-04. T1 xếp Sprint 1*; quyền và quy tắc dữ liệu chưa thống nhất.

## US-08 — Cập nhật thông tin căn hộ

Là BQL có quyền sửa, tôi muốn cập nhật thông tin căn hộ để sửa thông tin chưa chính xác.

- Nhóm chức năng: Quản lý căn hộ
- Tác nhân: Ban quản lý (BQL)
- Tham chiếu T1: APT-05; T1 mục 03.B, 04
- Câu hỏi liên quan: Q-01; Q-03; Q-04
- Trạng thái: Dự kiến - chờ chi tiết
- Giả định/Ghi chú: Mã cũ: US-APT-05. Đề xuất sửa diện tích, giữ mã và liên kết cư dân; không xóa/ngừng hồ sơ.

## US-09 — Xem cư dân thuộc căn hộ

Là BQL hoặc Kế toán có quyền xem, tôi muốn xem cư dân thuộc căn hộ để đối chiếu hồ sơ cư dân của căn đó.

- Nhóm chức năng: Quản lý cư dân
- Tác nhân: Ban quản lý (BQL); Kế toán
- Tham chiếu T1: RES-01; T1 mục 04
- Câu hỏi liên quan: Q-01
- Trạng thái: Trong Sprint 1
- Giả định/Ghi chú: Mã cũ: US-RES-01. Chỉ hiển thị cư dân thực sự liên kết với căn được chọn.

## US-10 — Thêm cư dân

Là BQL có quyền thêm, tôi muốn thêm cư dân vào căn hộ để bổ sung hồ sơ cư dân của căn đó.

- Nhóm chức năng: Quản lý cư dân
- Tác nhân: Ban quản lý (BQL)
- Tham chiếu T1: RES-02 (phần thêm); T1 mục 03.C, 05
- Câu hỏi liên quan: Q-01; Q-02; Q-04; Q-09
- Trạng thái: Chưa chốt phạm vi
- Giả định/Ghi chú: Mã cũ: US-RES-02. T1 đã dự kiến nhưng Q-02 còn hỏi có bắt buộc trong Sprint 1 không.

## US-11 — Cập nhật thông tin cư dân

Là BQL có quyền sửa, tôi muốn cập nhật thông tin cư dân để sửa hồ sơ chưa chính xác.

- Nhóm chức năng: Quản lý cư dân
- Tác nhân: Ban quản lý (BQL)
- Tham chiếu T1: RES-02 (phần sửa); T1 mục 03.C, 05
- Câu hỏi liên quan: Q-01; Q-02; Q-03; Q-04; Q-09
- Trạng thái: Chưa chốt phạm vi
- Giả định/Ghi chú: Mã cũ: US-RES-03. Tham chiếu RES-02 của T1; RES-03 là xóa/chuyển, chưa triển khai.
