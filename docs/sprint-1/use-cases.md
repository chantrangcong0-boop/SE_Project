# Use Cases Sprint 1

Tác nhân thao tác là BQL và Kế toán. Dữ liệu minh họa dùng seed MySQL. Các luồng bảo vệ xác thực theo [UC-S1-02](#uc-s1-02). [Phạm vi T1](business-context.md) · [Ma trận truy vết](traceability.md)

## UC-S1-01 · Đăng nhập

<a id="uc-s1-01"></a>

- **Điều kiện** Tài khoản BQL hoặc Kế toán đã được cấp và còn hoạt động.
- **Luồng chính** Mở web ở chế độ API → nhập tên đăng nhập và mật khẩu → backend xác thực, trả Bearer và vai trò → giao diện mở workspace.
- **Ngoại lệ** Thiếu trường hiển thị lỗi tương ứng. Sai thông tin không tạo phiên. Khi hết hạn, người dùng đăng nhập lại.
- **Đối chiếu** [BR-S1-01](business-rules.md#br-s1-01) · [US-01](user-stories.md#us-01) · [AC-01.1–01.4](acceptance-criteria.md#us-01) · [TC-S1-01](test-results.md#tc-s1-01) · [Hợp đồng Auth](apartment-api.md#s1-api-auth)

## UC-S1-02 · Kiểm tra quyền

<a id="uc-s1-02"></a>

- **Điều kiện** Người dùng yêu cầu đọc hoặc ghi dữ liệu quản lý.
- **Luồng chính** Backend kiểm Bearer → đối chiếu vai trò với phương thức và đường dẫn → hai vai trò được đọc, BQL được thực hiện thao tác ghi căn hộ theo quy tắc dữ liệu.
- **Ngoại lệ** Thiếu hoặc hết hiệu lực phiên trả `401`. Kế toán yêu cầu ghi căn hộ nhận `403`. Đọc lại A101 sau PATCH bị từ chối cho thấy hồ sơ giữ nguyên. UI Kế toán ẩn thao tác ghi.
- **Đối chiếu** [BR-S1-02](business-rules.md#br-s1-02) · [US-02](user-stories.md#us-02) · [AC-02.1–02.5](acceptance-criteria.md#us-02) · [TC-S1-02](test-results.md#tc-s1-02)

## UC-S1-03 · Đăng xuất

<a id="uc-s1-03"></a>

- **Điều kiện** BQL hoặc Kế toán có phiên đang hoạt động.
- **Luồng chính** Chọn Đăng xuất → web gửi `POST /api/v1/auth/logout` với token hiện tại → backend thu hồi phiên → UI bỏ phiên cục bộ và về màn hình đăng nhập. Dùng lại token đã thu hồi trả `401`.
- **Ngoại lệ** Nếu kết nối lỗi, UI vẫn kết thúc phiên cục bộ. Việc thu hồi phía server được xác nhận khi nhận `204`. Bản T8 ban đầu chỉ có đăng xuất cục bộ.
- **Đối chiếu** [BR-S1-08](business-rules.md#br-s1-08) · [US-03](user-stories.md#us-03) · [AC-03.1–03.2](acceptance-criteria.md#us-03) · [TC-S1-03](test-results.md#tc-s1-03)

## UC-S1-04 · Liệt kê và tìm căn hộ

<a id="uc-s1-04"></a>

- **Điều kiện** BQL hoặc Kế toán đã đăng nhập. Seed gốc có A101, A102 và B201.
- **Luồng chính** Mở Căn hộ → web tải danh sách → nhập mã `a101` vào Tìm nhanh → tra mã chuẩn hóa và mở A101. Trên bảng Căn hộ, lọc `A10` cho phép chọn giữa A101 và A102.
- **Ngoại lệ** API tìm `Z999` hoặc `A10` trả `[]` trên seed gốc. `code=` rõ ràng trả `400`. Bảng web dùng trạng thái rỗng khi chưa có hồ sơ hoặc khi bộ lọc không khớp. Lỗi API được hiển thị với hành động phù hợp.
- **Đối chiếu** [BR-S1-03](business-rules.md#br-s1-03) · [US-04](user-stories.md#us-04) · [US-05](user-stories.md#us-05) · [AC-04.1–04.2](acceptance-criteria.md#us-04) · [AC-05.1–05.5](acceptance-criteria.md#us-05) · [TC-S1-04](test-results.md#tc-s1-04) · [TC-S1-05](test-results.md#tc-s1-05)

## UC-S1-05 · Xem chi tiết và cư dân của căn hộ

<a id="uc-s1-05"></a>

- **Điều kiện** BQL hoặc Kế toán mở một hồ sơ từ danh sách hoặc từ Tìm nhanh.
- **Luồng chính** API đọc hồ sơ theo ID → web hiển thị A101, diện tích `70 m²` → đọc danh sách cư dân của ID `101` → hiển thị cư dân `1001`, `1002`.
- **Ngoại lệ** A102 tồn tại nhưng chưa có cư dân nên hiển thị danh sách rỗng. B201 chỉ có cư dân `1003`. ID `999` trên seed gốc hiển thị không tìm thấy căn hộ.
- **Đối chiếu** [BR-S1-04](business-rules.md#br-s1-04) · [BR-S1-05](business-rules.md#br-s1-05) · [US-06](user-stories.md#us-06) · [US-09](user-stories.md#us-09) · [TC-S1-06](test-results.md#tc-s1-06) · [TC-S1-09](test-results.md#tc-s1-09)

## UC-S1-06 · Tạo căn hộ và sửa diện tích

<a id="uc-s1-06"></a>

- **Điều kiện** BQL có phiên hợp lệ. Dùng hồ sơ mới trong dữ liệu demo để thực hành.
- **Luồng chính** Chọn Thêm căn hộ, nhập mã mới và diện tích → lưu, nhận `201` → mở hồ sơ → chọn Sửa diện tích và lưu, nhận `200` → mở lại để xác nhận diện tích mới và cùng mã.
- **Ngoại lệ** Mã trùng trả `409`. Trường thiếu, diện tích ngoài giới hạn hoặc trường `code` trong PATCH trả `400`. Căn chưa tồn tại trả `404` khi cập nhật bằng yêu cầu hợp lệ.
- **Đối chiếu** [BR-S1-06](business-rules.md#br-s1-06) · [BR-S1-07](business-rules.md#br-s1-07) · [US-07](user-stories.md#us-07) · [US-08](user-stories.md#us-08) · [TC-S1-07](test-results.md#tc-s1-07) · [TC-S1-08](test-results.md#tc-s1-08)

## UC-S1-07 · Xóa căn hộ theo điều kiện hiện hành

<a id="uc-s1-07"></a>

- **Điều kiện** BQL mở căn thử đã tạo. Căn chưa có cư dân và chưa gắn phạm vi tính phí.
- **Luồng chính** Chọn Xóa căn hộ → xác nhận → API trả `204` → danh sách cập nhật, đọc lại ID trả `404`.
- **Ngoại lệ** Hủy xác nhận giữ nguyên hồ sơ. Căn có cư dân hoặc gắn kỳ thu bị từ chối với mã lỗi tương ứng.
- **Đối chiếu** [BR-S1-09](business-rules.md#br-s1-09) · [APT-06](business-context.md#s1-scope) · [TC-S1-10](test-results.md#tc-s1-10)

## UC-S1-08 · Thêm và sửa cư dân theo đề xuất T2

<a id="uc-s1-08"></a>

- **Điều kiện đề xuất** Nhóm chốt phạm vi ghi hồ sơ cư dân, quyền và quy tắc dữ liệu.
- **Luồng đề xuất** BQL thêm người có họ tên vào căn tồn tại hoặc cập nhật họ tên hồ sơ đã có. Việc chuyển căn và nhận diện trùng người cần quyết định riêng.
- **Đối chiếu** [BR-S1-10](business-rules.md#br-s1-10) · [US-10](user-stories.md#us-10) · [US-11](user-stories.md#us-11) · [Q-02](question-log.md#q-02) · [Q-09](question-log.md#q-09) · [Kết quả kiểm](test-results.md#s1-us10-11)
- **Hiện trạng** Làm ở Sprint 3 qua HT3.05 ([PR #37](https://github.com/chantrangcong0-boop/SE_Project/pull/37)): thêm, sửa, gán chủ hộ, chuyển đi. Sửa thông tin không chuyển căn; trùng họ tên vẫn tạo hồ sơ riêng.
