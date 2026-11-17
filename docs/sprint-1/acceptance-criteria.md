# An Cư - Hệ thống quản lý chung cư. Tiêu chí nghiệm thu

Nguồn: `Sprint 1/An_Cu_Sprint1_T2.xlsm` · sheet `Acceptance Criteria`.

Sprint 1. T2. Người thực hiện: Lưu Thùy Dương

Đây là tiêu chí cần đáp ứng, chưa phải kết quả kiểm thử. Tiêu chí quyền ở US-02 áp dụng chung cho căn hộ/cư dân.

[User Stories](user-stories.md) · [Question Log](question-log.md)

## US-01

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01.1 | US-01 | BQL đăng nhập đúng | Tài khoản BQL do T4 cung cấp có thông tin hợp lệ. | BQL nhập đúng thông tin và chọn đăng nhập. | Hệ thống nhận đúng vai trò BQL và cho truy cập chức năng theo quyền của tài khoản. | Theo T1 |  |
| AC-01.2 | US-01 | Kế toán đăng nhập đúng | Tài khoản Kế toán do T4 cung cấp có thông tin hợp lệ. | Kế toán nhập đúng thông tin và chọn đăng nhập. | Hệ thống nhận đúng vai trò Kế toán và cho truy cập chức năng theo quyền của tài khoản. | Theo T1 |  |
| AC-01.3 | US-01 | Sai thông tin đăng nhập | Người dùng chưa đăng nhập. | Người dùng nhập sai tài khoản hoặc mật khẩu rồi đăng nhập. | Hệ thống báo đăng nhập không thành công; không tạo phiên đăng nhập và không cho truy cập dữ liệu quản lý. | Theo T1 |  |
| AC-01.4 | US-01 | Thiếu thông tin đăng nhập | Người dùng chưa đăng nhập. | Người dùng để trống tài khoản hoặc mật khẩu rồi đăng nhập. | Hệ thống yêu cầu nhập đủ thông tin; không tạo phiên đăng nhập. | Chờ Q-04 | Không đặt độ dài hoặc độ mạnh mật khẩu. |

## US-02

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-02.1 | US-02 | Chưa đăng nhập yêu cầu xem dữ liệu | Không có phiên đăng nhập hợp lệ. | Người dùng yêu cầu xem danh sách, tìm mã, xem chi tiết căn hộ hoặc danh sách cư dân. | Backend từ chối và không trả dữ liệu quản lý; giao diện yêu cầu đăng nhập. | Theo T1 | Áp dụng chung cho US-04, US-05, US-06, US-09. |
| AC-02.2 | US-02 | Chưa đăng nhập yêu cầu thêm/sửa | Không có phiên đăng nhập hợp lệ. | Người dùng gửi yêu cầu thêm hoặc sửa căn hộ/cư dân. | Backend từ chối; không tạo hồ sơ và không thay đổi dữ liệu đã có. | Theo T1 | Áp dụng chung cho US-07, US-08; thêm US-10, US-11 nếu Q-02 được thống nhất. |
| AC-02.3 | US-02 | Thực hiện thao tác được cấp quyền | Người dùng đã đăng nhập; thao tác thuộc quyền của tài khoản theo T4. | Người dùng thực hiện thao tác đó. | Backend cho phép qua bước kiểm tra quyền; kết quả chức năng tuân theo tiêu chí của Story tương ứng. | Chờ Q-01 | Quyền cụ thể theo T4; đăng nhập đúng không đồng nghĩa được thêm/sửa. |
| AC-02.4 | US-02 | Kế toán sửa A101 trái quyền | Kế toán đã đăng nhập; theo T4, tài khoản chỉ được tra cứu A101. | Kế toán gửi trực tiếp yêu cầu sửa A101 đến backend. | Backend từ chối và báo không đủ quyền. Dữ liệu A101 cùng liên kết cư dân giữ nguyên; tra cứu lại vẫn thấy dữ liệu trước yêu cầu. | Chờ Q-01 | Nguyên tắc từ chối áp dụng cho US-07, US-08; US-10, US-11 nếu được giữ trong Sprint 1. |
| AC-02.5 | US-02 | Thao tác trái quyền trên giao diện | Kế toán đã đăng nhập; theo T4, tài khoản chỉ có quyền tra cứu. | Kế toán mở màn hình căn hộ/cư dân. | Thao tác thêm/sửa không khả dụng. Yêu cầu gửi trực tiếp vẫn phải bị backend từ chối. | Chờ Q-01 | Tiêu chí quyền áp dụng chung, không lặp ở từng Story. |

## US-03

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-03.1 | US-03 | Đăng xuất khỏi phiên hiện tại | BQL hoặc Kế toán đang đăng nhập. | Người dùng chọn đăng xuất. | Hệ thống kết thúc phiên hiện tại và đưa về màn hình đăng nhập. | Chờ Q-06 |  |
| AC-03.2 | US-03 | Dùng lại phiên đã đăng xuất | Phiên hiện tại đã được đăng xuất. | Người dùng dùng lại phiên đó để yêu cầu xem hoặc sửa dữ liệu quản lý. | Backend từ chối, không trả dữ liệu quản lý và không thay đổi dữ liệu; người dùng phải đăng nhập lại. | Chờ Q-06 |  |

## US-04

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-04.1 | US-04 | Hiển thị danh sách căn hộ | Người dùng đã đăng nhập và có quyền xem. Có dữ liệu căn hộ. | Người dùng mở danh sách căn hộ. | Danh sách hiển thị đúng mã các căn được phép xem; có A101 nếu đã nạp dữ liệu minh họa. | Theo T1; quyền xem chờ Q-01 |  |
| AC-04.2 | US-04 | Chưa có căn hộ | Người dùng đã đăng nhập và có quyền xem. Danh sách căn được phép xem đang rỗng. | Người dùng mở danh sách căn hộ. | Hệ thống hiển thị chưa có căn hộ; không dùng dữ liệu cũ hoặc hồ sơ giả làm kết quả. | Theo T1; quyền xem chờ Q-01 |  |

## US-05

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-05.1 | US-05 | Tìm A101 | Người dùng đã đăng nhập và có quyền xem. A101 tồn tại trong dữ liệu minh họa. | Người dùng tìm theo mã A101. | Hệ thống trả đúng căn A101; không trả căn khác như kết quả khớp. | Theo T1; quyền xem chờ Q-01 | Áp dụng cho cả BQL và Kế toán có quyền xem. |
| AC-05.2 | US-05 | Mã không tồn tại | Người dùng đã đăng nhập và có quyền xem. Mã được tìm không tồn tại. | Người dùng tìm theo mã đó. | Hệ thống báo không có kết quả; không hiển thị kết quả của lần tìm trước. | Theo T1; quyền xem chờ Q-01 |  |
| AC-05.3 | US-05 | Chưa nhập mã tìm kiếm | Người dùng đã đăng nhập và có quyền xem. | Người dùng tìm với ô mã rỗng hoặc chỉ có khoảng trắng. | Hệ thống yêu cầu nhập mã căn hộ; không tự trả toàn bộ danh sách. | Chờ Q-08; quyền xem chờ Q-01 |  |
| AC-05.4 | US-05 | Khoảng trắng và hoa/thường | Người dùng đã đăng nhập và có quyền xem. A101 tồn tại. | Người dùng nhập a101 có khoảng trắng đầu/cuối rồi tìm. | Hệ thống bỏ khoảng trắng đầu/cuối và trả đúng A101 theo toàn bộ mã đã chuẩn hóa. | Chờ Q-08; quyền xem chờ Q-01 |  |
| AC-05.5 | US-05 | Không khớp một phần mã | Người dùng đã đăng nhập và có quyền xem. A101 tồn tại; không có căn mang mã A10. | Người dùng tìm mã A10. | Hệ thống báo không có kết quả; không trả A101 theo cách khớp một phần. | Chờ Q-08; quyền xem chờ Q-01 | A10 chỉ là đầu vào minh họa, không yêu cầu tạo seed. |

## US-06

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-06.1 | US-06 | Xem chi tiết A101 | Người dùng đã đăng nhập và có quyền xem. Dữ liệu minh họa A101 có diện tích 70 m². | Người dùng mở chi tiết A101. | Hệ thống hiển thị đúng mã A101 và diện tích 70 m² từ dữ liệu đã lưu. | Theo T1; quyền xem chờ Q-01 | 70 m² là giá trị minh họa trước khi sửa; cư dân liên kết xem tại US-09. |
| AC-06.2 | US-06 | Căn hộ không tồn tại | Người dùng đã đăng nhập và có quyền xem. Hồ sơ được yêu cầu không tồn tại. | Người dùng mở chi tiết hồ sơ đó. | Hệ thống báo không tìm thấy căn hộ; không thay bằng hồ sơ khác. | Theo T1; quyền xem chờ Q-01 |  |

## US-07

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-07.1 | US-07 | Thêm căn hộ hợp lệ | BQL đã đăng nhập và có quyền thêm căn hộ. Mã mới chưa được dùng. | BQL nhập mã không rỗng, diện tích là số > 0 rồi lưu. | Hệ thống tạo một hồ sơ mới; xem lại thấy đúng mã và diện tích. Các hồ sơ cũ giữ nguyên. | Chờ Q-01, Q-04 | Cách so sánh mã trùng chờ Q-08. |
| AC-07.2 | US-07 | Thiếu trường bắt buộc | BQL đã đăng nhập và có quyền thêm căn hộ. | BQL lưu khi mã rỗng/chỉ có khoảng trắng hoặc chưa nhập diện tích. | Hệ thống chỉ rõ trường còn thiếu và không tạo hồ sơ; dữ liệu đã có giữ nguyên. | Chờ Q-01, Q-04 |  |
| AC-07.3 | US-07 | Diện tích không hợp lệ | BQL đã đăng nhập và có quyền thêm căn hộ. | BQL nhập diện tích không phải số hoặc ≤ 0 rồi lưu. | Hệ thống báo diện tích phải là số > 0; không tạo hồ sơ và không đổi dữ liệu đã có. | Chờ Q-01, Q-04 |  |
| AC-07.4 | US-07 | Trùng mã căn hộ | BQL đã đăng nhập và có quyền thêm căn hộ. A101 đã tồn tại. | BQL thêm căn hộ có mã A101. | Hệ thống báo trùng mã; không tạo hồ sơ thứ hai và không ghi đè A101. | Chờ Q-01, Q-04, Q-08 | Mã a101 có khoảng trắng đầu/cuối cũng coi là trùng theo Q-08. |

## US-08

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-08.1 | US-08 | Cập nhật diện tích A101 | BQL đã đăng nhập, có quyền sửa; A101 tồn tại. | BQL sửa diện tích thành một số > 0 khác giá trị đang lưu rồi lưu. | Hệ thống cập nhật đúng diện tích mới; tải lại thấy giá trị đã lưu. Mã A101, liên kết cư dân và dữ liệu căn khác giữ nguyên. | Chờ Q-01, Q-04 | Không ấn định diện tích mới hoặc tạo seed. |
| AC-08.2 | US-08 | Thiếu diện tích khi cập nhật | BQL đã đăng nhập, có quyền sửa; A101 tồn tại. | BQL xóa trắng diện tích rồi lưu. | Hệ thống báo thiếu diện tích và từ chối; toàn bộ dữ liệu A101 cùng liên kết cư dân giữ nguyên. | Chờ Q-01, Q-04 |  |
| AC-08.3 | US-08 | Diện tích cập nhật không hợp lệ | BQL đã đăng nhập, có quyền sửa; A101 tồn tại. | BQL nhập diện tích không phải số hoặc ≤ 0 rồi lưu. | Hệ thống báo diện tích không hợp lệ và từ chối; dữ liệu A101 cùng liên kết cư dân giữ nguyên. | Chờ Q-01, Q-04 |  |
| AC-08.4 | US-08 | Căn hộ cần sửa không tồn tại | BQL đã đăng nhập, có quyền sửa; căn được yêu cầu không tồn tại. | BQL gửi yêu cầu cập nhật căn đó. | Hệ thống báo không tìm thấy; không tạo căn mới và không thay đổi dữ liệu đã có. | Chờ Q-01 |  |
| AC-08.5 | US-08 | Giữ mã căn hộ khi cập nhật | BQL đã đăng nhập, có quyền sửa; A101 tồn tại. | BQL cố đổi mã trong yêu cầu cập nhật thông tin căn hộ. | Hệ thống từ chối yêu cầu đổi mã; hồ sơ A101 và liên kết cư dân giữ nguyên. | Chờ Q-01, Q-04 | Giữ mã khi sửa là đề xuất Q-04, chưa thống nhất. |

## US-09

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-09.1 | US-09 | Xem cư dân thuộc A101 | Người dùng đã đăng nhập và có quyền xem. A101 có ít nhất một cư dân minh họa do T4 cung cấp. | Người dùng mở danh sách cư dân của A101. | Hệ thống hiển thị đúng các hồ sơ liên kết với A101; không lẫn cư dân chỉ thuộc căn khác. | Theo T1; quyền xem chờ Q-01 | Không tự đặt tên hoặc mã cư dân. |
| AC-09.2 | US-09 | Căn hộ chưa có cư dân | Người dùng đã đăng nhập và có quyền xem. Căn được chọn có thật nhưng chưa có cư dân liên kết. | Người dùng mở danh sách cư dân của căn đó. | Hệ thống báo chưa có cư dân; không hiển thị cư dân của căn khác. | Theo T1; quyền xem chờ Q-01 |  |
| AC-09.3 | US-09 | Căn được yêu cầu không tồn tại | Người dùng đã đăng nhập và có quyền xem. Căn được yêu cầu không tồn tại. | Người dùng yêu cầu danh sách cư dân của căn đó. | Hệ thống báo không tìm thấy căn hộ; không trả cư dân của căn khác. | Theo T1; quyền xem chờ Q-01 |  |

## US-10

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-10.1 | US-10 | Thêm cư dân vào A101 | BQL đã đăng nhập, có quyền thêm; A101 tồn tại. | BQL nhập họ tên không rỗng và lưu hồ sơ gắn với A101. | Hệ thống tạo một hồ sơ cư dân liên kết A101; tải lại thấy đúng hồ sơ mới. Dữ liệu đã có giữ nguyên. | Chờ Q-01, Q-02, Q-04 | Không áp đặt trường định danh; quy tắc nhận diện trùng chờ Q-09. |
| AC-10.2 | US-10 | Thiếu thông tin bắt buộc | BQL đã đăng nhập, có quyền thêm; A101 tồn tại. | BQL lưu khi họ tên rỗng/chỉ có khoảng trắng hoặc thiếu căn liên kết. | Hệ thống chỉ rõ thông tin còn thiếu; không tạo hồ sơ và không thay đổi dữ liệu đã có. | Chờ Q-01, Q-02, Q-04 |  |
| AC-10.3 | US-10 | Thêm vào căn không tồn tại | BQL đã đăng nhập, có quyền thêm; căn được yêu cầu không tồn tại. | BQL gửi yêu cầu thêm cư dân vào căn đó. | Hệ thống báo không tìm thấy căn hộ; không tạo cư dân hoặc căn mới, không gắn sang căn khác. | Chờ Q-01, Q-02, Q-04 |  |
| AC-10.4 | US-10 | Hai cư dân trùng họ tên | BQL đã đăng nhập, có quyền thêm; A101 tồn tại. Đã có cư dân cùng họ tên. | BQL lưu hồ sơ cư dân khác có cùng họ tên và đủ thông tin bắt buộc. | Hệ thống tạo hồ sơ riêng; không chặn hoặc gộp chỉ vì trùng họ tên. | Chờ Q-01, Q-02, Q-04, Q-09 | Chưa có quy tắc bảo đảm phát hiện mọi hồ sơ trùng người. |

## US-11

| Mã tiêu chí | Mã User Story | Tình huống | Điều kiện ban đầu (Given) | Hành động (When) | Kết quả mong đợi (Then) | Trạng thái/Điều kiện áp dụng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-11.1 | US-11 | Cập nhật thông tin cư dân | BQL đã đăng nhập, có quyền sửa; cư dân liên kết A101 tồn tại. | BQL sửa họ tên thành giá trị không rỗng rồi lưu. | Hệ thống lưu đúng họ tên mới; tải lại thấy thay đổi. Liên kết A101, hồ sơ cư dân khác và dữ liệu căn hộ giữ nguyên. | Chờ Q-01, Q-02, Q-04 | Họ tên là trường đề xuất tại Q-04; các trường sửa khác trao đổi với T4. |
| AC-11.2 | US-11 | Thiếu họ tên khi cập nhật | BQL đã đăng nhập, có quyền sửa; cư dân liên kết A101 tồn tại. | BQL lưu khi họ tên rỗng hoặc chỉ có khoảng trắng. | Hệ thống báo thiếu họ tên và từ chối; hồ sơ cư dân cùng liên kết căn hộ giữ nguyên. | Chờ Q-01, Q-02, Q-04 |  |
| AC-11.3 | US-11 | Cư dân cần sửa không tồn tại | BQL đã đăng nhập, có quyền sửa; hồ sơ được yêu cầu không tồn tại. | BQL gửi yêu cầu cập nhật hồ sơ đó. | Hệ thống báo không tìm thấy cư dân; không tạo hồ sơ mới và không thay đổi dữ liệu đã có. | Chờ Q-01, Q-02 |  |
| AC-11.4 | US-11 | Không chuyển căn bằng sửa thông tin | BQL đã đăng nhập, có quyền sửa; cư dân liên kết A101 tồn tại. | BQL yêu cầu đổi căn liên kết trong thao tác sửa thông tin cư dân. | Hệ thống từ chối yêu cầu; hồ sơ cư dân và liên kết A101 giữ nguyên. | Chờ Q-01, Q-02, Q-03 | Chuyển cư dân chưa được đưa vào bản T2 này. |
