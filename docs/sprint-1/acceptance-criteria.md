# Tiêu chí nghiệm thu Sprint 1

Nguồn T2 của Lưu Thùy Dương, sheet Acceptance Criteria trong An_Cu_Sprint1_T2.xlsm. Giữ 40 mã AC và các tình huống Given / When / Then. Cột đối chiếu cho biết phạm vi bằng chứng của bản hiện hành.

[User Stories](user-stories.md) · [Ma trận truy vết](traceability.md) · [Kết quả kiểm thử](test-results.md) · [Question Log](question-log.md)

## US-01

[User Story](user-stories.md#us-01) · [UC-S1-01](use-cases.md#uc-s1-01) · [BR-S1-01](business-rules.md#br-s1-01)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-01-1"></a>**AC-01.1** · BQL đăng nhập đúng | Tài khoản BQL do T4 cung cấp có thông tin hợp lệ. | BQL nhập đúng thông tin và chọn đăng nhập. | Hệ thống nhận đúng vai trò BQL và cho truy cập chức năng theo quyền của tài khoản. | [TC-S1-01](test-results.md#tc-s1-01) |
| <a id="ac-01-2"></a>**AC-01.2** · Kế toán đăng nhập đúng | Tài khoản Kế toán do T4 cung cấp có thông tin hợp lệ. | Kế toán nhập đúng thông tin và chọn đăng nhập. | Hệ thống nhận đúng vai trò Kế toán và cho truy cập chức năng theo quyền của tài khoản. | [TC-S1-01](test-results.md#tc-s1-01) |
| <a id="ac-01-3"></a>**AC-01.3** · Sai thông tin đăng nhập | Người dùng chưa đăng nhập. | Người dùng nhập sai tài khoản hoặc mật khẩu rồi đăng nhập. | Hệ thống báo đăng nhập không thành công. Không tạo phiên đăng nhập và không cho truy cập dữ liệu quản lý. | [TC-S1-01](test-results.md#tc-s1-01) |
| <a id="ac-01-4"></a>**AC-01.4** · Thiếu thông tin đăng nhập | Người dùng chưa đăng nhập. | Người dùng để trống tài khoản hoặc mật khẩu rồi đăng nhập. | Hệ thống yêu cầu nhập đủ thông tin. Không tạo phiên đăng nhập. | [TC-S1-01](test-results.md#tc-s1-01) |

## US-02

[User Story](user-stories.md#us-02) · [UC-S1-02](use-cases.md#uc-s1-02) · [BR-S1-02](business-rules.md#br-s1-02)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-02-1"></a>**AC-02.1** · Chưa đăng nhập yêu cầu xem dữ liệu | Không có phiên đăng nhập hợp lệ. | Người dùng yêu cầu xem danh sách, tìm mã, xem chi tiết căn hộ hoặc danh sách cư dân. | Backend từ chối và không trả dữ liệu quản lý. Giao diện yêu cầu đăng nhập. | [TC-S1-02](test-results.md#tc-s1-02) |
| <a id="ac-02-2"></a>**AC-02.2** · Chưa đăng nhập yêu cầu thêm/sửa | Không có phiên đăng nhập hợp lệ. | Người dùng gửi yêu cầu thêm hoặc sửa căn hộ/cư dân. | Backend từ chối. Không tạo hồ sơ và không thay đổi dữ liệu đã có. | [TC-S1-02](test-results.md#tc-s1-02). Đã chứng minh với thao tác ghi căn hộ. Phần ghi cư dân phụ thuộc [Q-02](question-log.md#q-02). |
| <a id="ac-02-3"></a>**AC-02.3** · Thực hiện thao tác được cấp quyền | Người dùng đã đăng nhập. Thao tác thuộc quyền của tài khoản theo T4. | Người dùng thực hiện thao tác đó. | Backend cho phép qua bước kiểm tra quyền. Kết quả chức năng tuân theo tiêu chí của Story tương ứng. | [TC-S1-02](test-results.md#tc-s1-02) |
| <a id="ac-02-4"></a>**AC-02.4** · Kế toán sửa A101 trái quyền | Kế toán đã đăng nhập. Theo T4, tài khoản chỉ được tra cứu A101. | Kế toán gửi trực tiếp yêu cầu sửa A101 đến backend. | Backend từ chối và báo không đủ quyền. Dữ liệu A101 cùng liên kết cư dân giữ nguyên. Tra cứu lại vẫn thấy dữ liệu trước yêu cầu. | [TC-S1-02](test-results.md#tc-s1-02). Dùng HTTP và Java để xác nhận dữ liệu căn hộ. Java đọc lại liên kết cư dân. |
| <a id="ac-02-5"></a>**AC-02.5** · Thao tác trái quyền trên giao diện | Kế toán đã đăng nhập. Theo T4, tài khoản chỉ có quyền tra cứu. | Kế toán mở màn hình căn hộ/cư dân. | Thao tác thêm/sửa không khả dụng. Yêu cầu gửi trực tiếp vẫn phải bị backend từ chối. | [TC-S1-02](test-results.md#tc-s1-02). Đã đối chiếu trên Chromium với tài khoản Kế toán. |

## US-03

[User Story](user-stories.md#us-03) · [UC-S1-03](use-cases.md#uc-s1-03) · [BR-S1-08](business-rules.md#br-s1-08)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-03-1"></a>**AC-03.1** · Đăng xuất khỏi phiên hiện tại | BQL hoặc Kế toán đang đăng nhập. | Người dùng chọn đăng xuất. | Hệ thống kết thúc phiên hiện tại và đưa về màn hình đăng nhập. | [TC-S1-03](test-results.md#tc-s1-03). Có từ T8. Bản hiện hành gọi endpoint đăng xuất khi có phiên. |
| <a id="ac-03-2"></a>**AC-03.2** · Dùng lại phiên đã đăng xuất | Phiên hiện tại đã được đăng xuất. | Người dùng dùng lại phiên đó để yêu cầu xem hoặc sửa dữ liệu quản lý. | Backend từ chối, không trả dữ liệu quản lý và không thay đổi dữ liệu. Người dùng phải đăng nhập lại. | [TC-S1-03](test-results.md#tc-s1-03). Đạt trên bản hiện hành sau khi bổ sung thu hồi token ở backend. |

## US-04

[User Story](user-stories.md#us-04) · [UC-S1-04](use-cases.md#uc-s1-04) · [BR-S1-03](business-rules.md#br-s1-03)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-04-1"></a>**AC-04.1** · Hiển thị danh sách căn hộ | Người dùng đã đăng nhập và có quyền xem. Có dữ liệu căn hộ. | Người dùng mở danh sách căn hộ. | Danh sách hiển thị đúng mã các căn được phép xem. Có A101 nếu đã nạp dữ liệu minh họa. | [TC-S1-04](test-results.md#tc-s1-04) |
| <a id="ac-04-2"></a>**AC-04.2** · Chưa có căn hộ | Người dùng đã đăng nhập và có quyền xem. Danh sách căn được phép xem đang rỗng. | Người dùng mở danh sách căn hộ. | Hệ thống hiển thị chưa có căn hộ. Không dùng dữ liệu cũ hoặc hồ sơ giả làm kết quả. | [TC-S1-04](test-results.md#tc-s1-04). Đối chiếu bổ sung trên DB tạm không còn căn hộ. |

## US-05

[User Story](user-stories.md#us-05) · [UC-S1-04](use-cases.md#uc-s1-04) · [BR-S1-03](business-rules.md#br-s1-03)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-05-1"></a>**AC-05.1** · Tìm A101 | Người dùng đã đăng nhập và có quyền xem. A101 tồn tại trong dữ liệu minh họa. | Người dùng tìm theo mã A101. | Hệ thống trả đúng căn A101. Không trả căn khác như kết quả khớp. | [TC-S1-05](test-results.md#tc-s1-05) |
| <a id="ac-05-2"></a>**AC-05.2** · Mã không tồn tại | Người dùng đã đăng nhập và có quyền xem. Mã được tìm không tồn tại. | Người dùng tìm theo mã đó. | Hệ thống báo không có kết quả. Không hiển thị kết quả của lần tìm trước. | [TC-S1-05](test-results.md#tc-s1-05). API trả mảng rỗng. Tìm nhanh giữ người dùng trong hộp thoại và báo không tìm thấy. |
| <a id="ac-05-3"></a>**AC-05.3** · Chưa nhập mã tìm kiếm | Người dùng đã đăng nhập và có quyền xem. | Người dùng tìm với ô mã rỗng hoặc chỉ có khoảng trắng. | Hệ thống yêu cầu nhập mã căn hộ. Không tự trả toàn bộ danh sách. | [TC-S1-05](test-results.md#tc-s1-05). Đạt ở API khi gửi code rỗng. Tìm nhanh không gửi truy vấn mã rỗng. Xóa bộ lọc bảng hiện toàn bộ hồ sơ, vì vậy tiêu chí thông báo bắt buộc trên UI chưa áp dụng. |
| <a id="ac-05-4"></a>**AC-05.4** · Khoảng trắng và hoa/thường | Người dùng đã đăng nhập và có quyền xem. A101 tồn tại. | Người dùng nhập a101 có khoảng trắng đầu/cuối rồi tìm. | Hệ thống bỏ khoảng trắng đầu/cuối và trả đúng A101 theo toàn bộ mã đã chuẩn hóa. | [TC-S1-05](test-results.md#tc-s1-05) |
| <a id="ac-05-5"></a>**AC-05.5** · Không khớp một phần mã | Người dùng đã đăng nhập và có quyền xem. A101 tồn tại. Không có căn mang mã A10. | Người dùng tìm mã A10. | Hệ thống báo không có kết quả. Không trả A101 theo cách khớp một phần. | [TC-S1-05](test-results.md#tc-s1-05). Đạt ở API và Tìm nhanh. Bộ lọc bảng web hỗ trợ tìm một phần, nên A10 hiện A101 và A102 tại bảng. |

## US-06

[User Story](user-stories.md#us-06) · [UC-S1-05](use-cases.md#uc-s1-05) · [BR-S1-04](business-rules.md#br-s1-04)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-06-1"></a>**AC-06.1** · Xem chi tiết A101 | Người dùng đã đăng nhập và có quyền xem. Dữ liệu minh họa A101 có diện tích 70 m². | Người dùng mở chi tiết A101. | Hệ thống hiển thị đúng mã A101 và diện tích 70 m² từ dữ liệu đã lưu. | [TC-S1-06](test-results.md#tc-s1-06) |
| <a id="ac-06-2"></a>**AC-06.2** · Căn hộ không tồn tại | Người dùng đã đăng nhập và có quyền xem. Hồ sơ được yêu cầu không tồn tại. | Người dùng mở chi tiết hồ sơ đó. | Hệ thống báo không tìm thấy căn hộ. Không thay bằng hồ sơ khác. | [TC-S1-06](test-results.md#tc-s1-06) |

## US-07

[User Story](user-stories.md#us-07) · [UC-S1-06](use-cases.md#uc-s1-06) · [BR-S1-06](business-rules.md#br-s1-06)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-07-1"></a>**AC-07.1** · Thêm căn hộ hợp lệ | BQL đã đăng nhập và có quyền thêm căn hộ. Mã mới chưa được dùng. | BQL nhập mã không rỗng, diện tích là số > 0 rồi lưu. | Hệ thống tạo một hồ sơ mới. Xem lại thấy đúng mã và diện tích. Các hồ sơ cũ giữ nguyên. | [TC-S1-07](test-results.md#tc-s1-07) |
| <a id="ac-07-2"></a>**AC-07.2** · Thiếu trường bắt buộc | BQL đã đăng nhập và có quyền thêm căn hộ. | BQL lưu khi mã rỗng/chỉ có khoảng trắng hoặc chưa nhập diện tích. | Hệ thống chỉ rõ trường còn thiếu và không tạo hồ sơ. Dữ liệu đã có giữ nguyên. | [TC-S1-07](test-results.md#tc-s1-07). Kiểm tra POST bổ sung trên MySQL cho mã trắng và thiếu diện tích. |
| <a id="ac-07-3"></a>**AC-07.3** · Diện tích không hợp lệ | BQL đã đăng nhập và có quyền thêm căn hộ. | BQL nhập diện tích không phải số hoặc ≤ 0 rồi lưu. | Hệ thống báo diện tích phải là số > 0. Không tạo hồ sơ và không đổi dữ liệu đã có. | [TC-S1-07](test-results.md#tc-s1-07). Kiểm tra POST bổ sung cho diện tích bằng 0 và kiểu dữ liệu sai. |
| <a id="ac-07-4"></a>**AC-07.4** · Trùng mã căn hộ | BQL đã đăng nhập và có quyền thêm căn hộ. A101 đã tồn tại. | BQL thêm căn hộ có mã A101. | Hệ thống báo trùng mã. Không tạo hồ sơ thứ hai và không ghi đè A101. | [TC-S1-07](test-results.md#tc-s1-07) |

## US-08

[User Story](user-stories.md#us-08) · [UC-S1-06](use-cases.md#uc-s1-06) · [BR-S1-07](business-rules.md#br-s1-07)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-08-1"></a>**AC-08.1** · Cập nhật diện tích A101 | BQL đã đăng nhập, có quyền sửa. A101 tồn tại. | BQL sửa diện tích thành một số > 0 khác giá trị đang lưu rồi lưu. | Hệ thống cập nhật đúng diện tích mới. Tải lại thấy giá trị đã lưu. Mã A101, liên kết cư dân và dữ liệu căn khác giữ nguyên. | [TC-S1-08](test-results.md#tc-s1-08). Đã đối chiếu trên A101, đọc lại cư dân và A102 trên DB riêng sau khi lưu. |
| <a id="ac-08-2"></a>**AC-08.2** · Thiếu diện tích khi cập nhật | BQL đã đăng nhập, có quyền sửa. A101 tồn tại. | BQL xóa trắng diện tích rồi lưu. | Hệ thống báo thiếu diện tích và từ chối. Toàn bộ dữ liệu A101 cùng liên kết cư dân giữ nguyên. | [TC-S1-08](test-results.md#tc-s1-08) |
| <a id="ac-08-3"></a>**AC-08.3** · Diện tích cập nhật không hợp lệ | BQL đã đăng nhập, có quyền sửa. A101 tồn tại. | BQL nhập diện tích không phải số hoặc ≤ 0 rồi lưu. | Hệ thống báo diện tích không hợp lệ và từ chối. Dữ liệu A101 cùng liên kết cư dân giữ nguyên. | [TC-S1-08](test-results.md#tc-s1-08) |
| <a id="ac-08-4"></a>**AC-08.4** · Căn hộ cần sửa không tồn tại | BQL đã đăng nhập, có quyền sửa. Căn được yêu cầu không tồn tại. | BQL gửi yêu cầu cập nhật căn đó. | Hệ thống báo không tìm thấy. Không tạo căn mới và không thay đổi dữ liệu đã có. | [TC-S1-08](test-results.md#tc-s1-08). PATCH ID 999 với diện tích hợp lệ trả 404 trong ca HTTP bổ sung. |
| <a id="ac-08-5"></a>**AC-08.5** · Giữ mã căn hộ khi cập nhật | BQL đã đăng nhập, có quyền sửa. A101 tồn tại. | BQL cố đổi mã trong yêu cầu cập nhật thông tin căn hộ. | Hệ thống từ chối yêu cầu đổi mã. Hồ sơ A101 và liên kết cư dân giữ nguyên. | [TC-S1-08](test-results.md#tc-s1-08) |

## US-09

[User Story](user-stories.md#us-09) · [UC-S1-05](use-cases.md#uc-s1-05) · [BR-S1-05](business-rules.md#br-s1-05)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-09-1"></a>**AC-09.1** · Xem cư dân thuộc A101 | Người dùng đã đăng nhập và có quyền xem. A101 có ít nhất một cư dân minh họa do T4 cung cấp. | Người dùng mở danh sách cư dân của A101. | Hệ thống hiển thị đúng các hồ sơ liên kết với A101. Không lẫn cư dân chỉ thuộc căn khác. | [TC-S1-09](test-results.md#tc-s1-09) |
| <a id="ac-09-2"></a>**AC-09.2** · Căn hộ chưa có cư dân | Người dùng đã đăng nhập và có quyền xem. Căn được chọn có thật nhưng chưa có cư dân liên kết. | Người dùng mở danh sách cư dân của căn đó. | Hệ thống báo chưa có cư dân. Không hiển thị cư dân của căn khác. | [TC-S1-09](test-results.md#tc-s1-09) |
| <a id="ac-09-3"></a>**AC-09.3** · Căn được yêu cầu không tồn tại | Người dùng đã đăng nhập và có quyền xem. Căn được yêu cầu không tồn tại. | Người dùng yêu cầu danh sách cư dân của căn đó. | Hệ thống báo không tìm thấy căn hộ. Không trả cư dân của căn khác. | [TC-S1-09](test-results.md#tc-s1-09) |

## US-10

[User Story](user-stories.md#us-10) · [UC-S1-08](use-cases.md#uc-s1-08) · [BR-S1-10](business-rules.md#br-s1-10)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-10-1"></a>**AC-10.1** · Thêm cư dân vào A101 | BQL đã đăng nhập, có quyền thêm. A101 tồn tại. | BQL nhập họ tên không rỗng và lưu hồ sơ gắn với A101. | Hệ thống tạo một hồ sơ cư dân liên kết A101. Tải lại thấy đúng hồ sơ mới. Dữ liệu đã có giữ nguyên. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
| <a id="ac-10-2"></a>**AC-10.2** · Thiếu thông tin bắt buộc | BQL đã đăng nhập, có quyền thêm. A101 tồn tại. | BQL lưu khi họ tên rỗng/chỉ có khoảng trắng hoặc thiếu căn liên kết. | Hệ thống chỉ rõ thông tin còn thiếu. Không tạo hồ sơ và không thay đổi dữ liệu đã có. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
| <a id="ac-10-3"></a>**AC-10.3** · Thêm vào căn không tồn tại | BQL đã đăng nhập, có quyền thêm. Căn được yêu cầu không tồn tại. | BQL gửi yêu cầu thêm cư dân vào căn đó. | Hệ thống báo không tìm thấy căn hộ. Không tạo cư dân hoặc căn mới, không gắn sang căn khác. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
| <a id="ac-10-4"></a>**AC-10.4** · Hai cư dân trùng họ tên | BQL đã đăng nhập, có quyền thêm. A101 tồn tại. Đã có cư dân cùng họ tên. | BQL lưu hồ sơ cư dân khác có cùng họ tên và đủ thông tin bắt buộc. | Hệ thống tạo hồ sơ riêng. Không chặn hoặc gộp chỉ vì trùng họ tên. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |

## US-11

[User Story](user-stories.md#us-11) · [UC-S1-08](use-cases.md#uc-s1-08) · [BR-S1-10](business-rules.md#br-s1-10)

| ID và tình huống | Given | When | Then | Đối chiếu |
| --- | --- | --- | --- | --- |
| <a id="ac-11-1"></a>**AC-11.1** · Cập nhật thông tin cư dân | BQL đã đăng nhập, có quyền sửa. Cư dân liên kết A101 tồn tại. | BQL sửa họ tên thành giá trị không rỗng rồi lưu. | Hệ thống lưu đúng họ tên mới. Tải lại thấy thay đổi. Liên kết A101, hồ sơ cư dân khác và dữ liệu căn hộ giữ nguyên. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
| <a id="ac-11-2"></a>**AC-11.2** · Thiếu họ tên khi cập nhật | BQL đã đăng nhập, có quyền sửa. Cư dân liên kết A101 tồn tại. | BQL lưu khi họ tên rỗng hoặc chỉ có khoảng trắng. | Hệ thống báo thiếu họ tên và từ chối. Hồ sơ cư dân cùng liên kết căn hộ giữ nguyên. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
| <a id="ac-11-3"></a>**AC-11.3** · Cư dân cần sửa không tồn tại | BQL đã đăng nhập, có quyền sửa. Hồ sơ được yêu cầu không tồn tại. | BQL gửi yêu cầu cập nhật hồ sơ đó. | Hệ thống báo không tìm thấy cư dân. Không tạo hồ sơ mới và không thay đổi dữ liệu đã có. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
| <a id="ac-11-4"></a>**AC-11.4** · Không chuyển căn bằng sửa thông tin | BQL đã đăng nhập, có quyền sửa. Cư dân liên kết A101 tồn tại. | BQL yêu cầu đổi căn liên kết trong thao tác sửa thông tin cư dân. | Hệ thống từ chối yêu cầu. Hồ sơ cư dân và liên kết A101 giữ nguyên. | [Chưa có ca đã chạy](test-results.md#s1-gaps). Giữ tiêu chí ở trạng thái đề xuất. |
