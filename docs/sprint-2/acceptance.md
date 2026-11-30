# User Story và tiêu chí nghiệm thu Sprint 2

## US-S2-01

Là BQL, tôi muốn quản lý danh mục phí để các kỳ có đúng từng loại phí. [UC-S2-01](use-cases.md#uc-s2-01)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| <a id="ac-s2-01-1"></a>AC-S2-01.1 | BQL chọn mã `DEMO-AREA`, tên hợp lệ và `per_m2`. | Lưu rồi tải lại danh mục. | Hiển thị đúng phí và đơn vị VNĐ/m². [BR06](business-rules.md#br06) |
| <a id="ac-s2-01-2"></a>AC-S2-01.2 | Kế toán đã đăng nhập. | Gọi API ghi danh mục. | Nhận 403 và dữ liệu giữ nguyên. [BR02](business-rules.md#br02) |

## US-S2-02

Là BQL, tôi muốn đặt giá có hiệu lực để tính theo đúng mức áp dụng và vẫn giữ lịch sử cũ. [UC-S2-02](use-cases.md#uc-s2-02)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| <a id="ac-s2-02-1"></a>AC-S2-02.1 | BQL nhập đơn giá 7.000 đ/m² có hiệu lực từ 01/10. | Lưu và mở lại. | Giá, đơn vị và ngày khớp giá trị đã nhập. [BR06](business-rules.md#br06) · [BR09](business-rules.md#br09) |
| <a id="ac-s2-02-2"></a>AC-S2-02.2 | BQL nhập đơn giá 0 hoặc ngày kết thúc trước ngày bắt đầu. | Lưu giá. | API từ chối và không có giá mới. [BR06](business-rules.md#br06) · [BR09](business-rules.md#br09) |
| <a id="ac-s2-02-3"></a>AC-S2-02.3 | Đơn giá đã dùng để phát hành. | BQL sửa giá, ngày bắt đầu hoặc đặt ngày kết thúc bằng hay trước ngày áp giá gần nhất. | Nhận 409 `RATE_ALREADY_USED`. Có thể đặt ngày kết thúc sau lần áp giá cuối và tạo giá mới tiếp nối. Snapshot cũ giữ nguyên. [BR09](business-rules.md#br09) |

## US-S2-03

Là người lập kỳ, tôi muốn chỉ rõ tháng, loại phí và căn áp dụng để phát hành đúng phạm vi. [UC-S2-03](use-cases.md#uc-s2-03)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| <a id="ac-s2-03-1"></a>AC-S2-03.1 | BQL có mã kỳ 2026-10, phí `DEMO-AREA` và căn A101. | Tạo kỳ với ngày bắt đầu 01/10, kết thúc trước 01/11. | Kỳ có đúng mã, ngày, phí, mục tiêu A101. Kế toán đọc được và gọi tạo kỳ trực tiếp bị từ chối. [BR02](business-rules.md#br02) · [BR04](business-rules.md#br04) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19) |
| <a id="ac-s2-03-2"></a>AC-S2-03.2 | Kỳ 2026-10 đã tồn tại. | Tạo thêm kỳ cùng tháng. | API từ chối, kỳ gốc giữ nguyên. [BR08](business-rules.md#br08) · [BR18](business-rules.md#br18) |
| <a id="ac-s2-03-3"></a>AC-S2-03.3 | Kỳ đang mở và chưa có khoản đã phát hành. | BQL cập nhật danh sách phí/căn. Kế toán gọi cùng API, hoặc BQL lưu với phiên bản cũ hay sau khi đã phát hành. | BQL hợp lệ lưu được phạm vi mới. Kế toán nhận 403. Phiên bản cũ hoặc kỳ khóa trả 409 và giữ nguyên dữ liệu. [BR02](business-rules.md#br02) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19) |

## US-S2-04

Là BQL hoặc Kế toán, tôi muốn xem trước và phát hành khoản phải thu theo kỳ để đối chiếu số tiền trước khi ghi. [UC-S2-04](use-cases.md#uc-s2-04)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| <a id="ac-s2-04-1"></a>AC-S2-04.1 | Phí cố định 120.000 đ, danh sách có A101. | Tính và phát hành. | Khoản phải thu bằng 120.000 đ. Thay giá trong ca tính độc lập cho kết quả đúng giá mới. [BR06](business-rules.md#br06) · [BR10](business-rules.md#br10) |
| <a id="ac-s2-04-2"></a>AC-S2-04.2 | Kỳ 2026-10, A101 có 70 m², đơn giá 7.000 đ/m². | Xem trước rồi phát hành. | Xem trước ra 490.000 đ và không ghi. Phát hành lưu A101 490.000 đ trạng thái `UNPAID` với giá, diện tích và người phát hành. [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) · [BR10](business-rules.md#br10) · [BR20](business-rules.md#br20) |
| <a id="ac-s2-04-3"></a>AC-S2-04.3 | Cặp 2026-10 và phí đã phát hành, hoặc hai phiên gọi cùng cặp. | Gửi yêu cầu lặp/đồng thời. | Giữ duy nhất một dòng cho từng căn, yêu cầu thứ hai trả 409. Cùng căn/phí ở kỳ khác vẫn phát hành được. [BR08](business-rules.md#br08) |
| <a id="ac-s2-04-4"></a>AC-S2-04.4 | Thiếu phiên, phiên sai vai trò hoặc hai vai trò hợp lệ. | Gọi trực tiếp API phát hành. | Thiếu phiên trả 401, sai vai trò 403, BQL/Kế toán hợp lệ có thể phát hành theo demo. [BR01](business-rules.md#br01) · [BR02](business-rules.md#br02) |
| <a id="ac-s2-04-5"></a>AC-S2-04.5 | Thiếu mã kỳ/phí, kỳ đóng, không có giá, có hai giá hoặc A102 ra số lẻ VNĐ. | Gọi phát hành. | Trả lỗi theo hợp đồng và giữ 0 khoản mới, kể cả khi A101 hợp lệ. Ca số lẻ xuất hiện trong danh sách lỗi xem trước. [BR04](business-rules.md#br04) · [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) · [BR10](business-rules.md#br10) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19) |
| <a id="ac-s2-04-6"></a>AC-S2-04.6 | UI đã xem trước và đơn giá đổi trước khi xác nhận. | Gửi xác nhận với mã bản tính cũ, rồi xem trước lại. | Lần đầu trả 409 và không lưu. Xác nhận bản tính mới lưu đúng số tiền mới. [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) |

## US-S2-05

Là BQL hoặc Kế toán, tôi muốn tra cứu khoản đã phát hành theo kỳ để xem số tiền và căn cứ tính ở thời điểm phát hành. [UC-S2-05](use-cases.md#uc-s2-05)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| <a id="ac-s2-05-1"></a>AC-S2-05.1 | Kỳ 2026-10 đã phát hành A101 và A102, kỳ 2026-11 chưa phát hành. Diện tích và giá gốc đã đổi. | Tra cứu lần lượt hai kỳ và mở chi tiết A101. | Tháng 10 có 2 khoản, tổng 927.500 đ. A101 giữ 490.000 đ, 70 m², 7.000 đ/m² và `UNPAID`. Tháng 11 trả rỗng. [BR09](business-rules.md#br09) · [BR20](business-rules.md#br20) · [BR21](business-rules.md#br21) |
| <a id="ac-s2-05-2"></a>AC-S2-05.2 | A101 có liên kết tính phí. | BQL gọi xóa hồ sơ căn hộ. | Nhận 409, căn và các khóa tham chiếu được giữ lại. [BR05](business-rules.md#br05) |
