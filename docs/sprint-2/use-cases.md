# Use Case Sprint 2

Tên nghiệp vụ được dùng thống nhất từ tracker đến đặc tả. Đăng nhập là điều kiện chung theo [BR01](business-rules.md#br01).

| Tên thao tác trong đề xuất hoặc tracker | Tên Use Case Sprint 2 |
| --- | --- |
| CRUD danh mục phí | [Quản lý danh mục phí](#uc-s2-01) |
| Cấu hình đơn giá | [Quản lý đơn giá có hiệu lực](#uc-s2-02) |
| Lập đợt thu | [Lập kỳ thu và chọn phạm vi áp dụng](#uc-s2-03) |
| Phát hành nghĩa vụ | [Phát hành khoản phải thu theo kỳ](#uc-s2-04) |
| Xem công nợ, phần khoản phải thu Sprint 2 | [Tra cứu khoản phải thu theo kỳ](#uc-s2-05) |

## UC-S2-01

**Quản lý danh mục phí.** Tác nhân BQL quản lý, Kế toán xem. Sau khi đăng nhập, người dùng mở danh mục.

1. Hệ thống kiểm tra quyền xem và hiển thị mã, tên, cách tính, đơn vị và trạng thái. [BR02](business-rules.md#br02)
2. BQL tạo phí với mã, tên và cách tính. Khi sửa, mã giữ nguyên. Cách tính được giữ cố định sau khi có đơn giá. [BR02](business-rules.md#br02) · [BR06](business-rules.md#br06)
3. Hệ thống từ chối trường không hợp lệ hoặc yêu cầu ghi của Kế toán. Khi lưu thành công, tải lại hiển thị đúng cấu hình. [BR02](business-rules.md#br02) · [BR06](business-rules.md#br06)

## UC-S2-02

**Quản lý đơn giá có hiệu lực.** Tác nhân BQL quản lý, Kế toán xem. Tiền điều kiện là loại phí tồn tại. Người dùng mở lịch sử đơn giá của một loại phí.

1. Hệ thống hiển thị giá và khoảng hiệu lực theo loại phí. [BR02](business-rules.md#br02) · [BR09](business-rules.md#br09)
2. BQL nhập giá dương và ngày hiệu lực, sau đó lưu để đọc lại. [BR02](business-rules.md#br02) · [BR06](business-rules.md#br06)
3. Yêu cầu ghi sai quyền hoặc sai dữ liệu bị từ chối. Đơn giá đã dùng để phát hành khóa mức giá và ngày bắt đầu. Mốc kết thúc mới phải sau ngày áp giá gần nhất. Các khoản đã phát hành giữ snapshot gốc. [BR02](business-rules.md#br02) · [BR09](business-rules.md#br09)

## UC-S2-03

**Lập kỳ thu và chọn phạm vi áp dụng.** BQL tạo kỳ, cả BQL và Kế toán đọc/chọn kỳ theo quyền demo. Tiền điều kiện là danh mục phí và hồ sơ căn hộ tồn tại. Người dùng mở danh sách kỳ.

1. BQL nhập mã tháng, chọn phí đang hoạt động và các căn áp dụng. Hệ thống dùng khoảng ngày của tháng và tạo kỳ `OPEN`. [BR02](business-rules.md#br02) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19)
2. Hệ thống lưu kỳ và các liên kết. Mã kỳ trùng, ngày sai hoặc tham chiếu thiếu bị từ chối. [BR04](business-rules.md#br04) · [BR08](business-rules.md#br08) · [BR18](business-rules.md#br18)
3. BQL có thể sửa phí và căn áp dụng khi kỳ đang mở và chưa có khoản nào được phát hành. Hệ thống từ chối phạm vi đã lỗi thời hoặc kỳ đã khóa. [BR02](business-rules.md#br02) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19)
4. Kết thúc khi có mã kỳ để chọn ở UC-S2-04. Quyền chính thức và thao tác đóng/mở lại kỳ chờ [Q-S2-04](question-log.md#q-s2-04).

## UC-S2-04

**Phát hành khoản phải thu theo kỳ.** Tác nhân BQL hoặc Kế toán có phiên hợp lệ. Tiền điều kiện là kỳ và loại phí đã được cấu hình. Người dùng chọn kỳ và phí, sau đó xem trước.

1. Hệ thống kiểm quyền, kiểm kỳ `OPEN`, phí active và tập căn áp dụng. [BR02](business-rules.md#br02) · [BR04](business-rules.md#br04) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19)
2. Hệ thống chọn đơn giá theo ngày thực hiện tại Việt Nam, dùng đúng công thức và hiển thị ngày áp giá, dòng A101 cùng tổng. Nếu có số lẻ thì ghi lỗi theo căn. [BR06](business-rules.md#br06) · [BR09](business-rules.md#br09) · [BR10](business-rules.md#br10)
3. Khi tác nhân xác nhận, hệ thống kiểm lại điều kiện và đối chiếu bản tính đã xem, rồi lưu toàn bộ snapshot cùng trạng thái `UNPAID`. Nếu giá hoặc dữ liệu tính thay đổi, UI yêu cầu xem trước lại. [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) · [BR20](business-rules.md#br20)
4. Sai quyền, không có đơn giá hiệu lực, dữ liệu không hợp lệ, phát hành lặp hoặc phát hành đồng thời lần đến sau đều để dữ liệu gốc nguyên vẹn. [BR02](business-rules.md#br02) · [BR07](business-rules.md#br07) · [BR08](business-rules.md#br08) · [BR09](business-rules.md#br09) · [BR10](business-rules.md#br10)
5. Luồng kết thúc bằng danh sách khoản mới. Không xóa căn còn tham chiếu tính phí. [BR05](business-rules.md#br05) · [BR20](business-rules.md#br20)

## UC-S2-05

**Tra cứu khoản phải thu theo kỳ.** Tác nhân BQL hoặc Kế toán. Người dùng mở luồng tra cứu và chọn kỳ.

1. Hệ thống kiểm quyền và kỳ tồn tại. [BR02](business-rules.md#br02) · [BR21](business-rules.md#br21)
2. Hệ thống trả các dòng đúng kỳ, gồm căn hộ, loại phí, giá/diện tích snapshot, số tiền và trạng thái. [BR05](business-rules.md#br05) · [BR09](business-rules.md#br09) · [BR20](business-rules.md#br20) · [BR21](business-rules.md#br21)
3. Đổi kỳ hiển thị tập khác. Kỳ tồn tại nhưng chưa có khoản trả danh sách rỗng. Kỳ không tồn tại báo lỗi 404. [BR21](business-rules.md#br21)
