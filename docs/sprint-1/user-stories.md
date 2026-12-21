# User Stories Sprint 1

Nguồn T2 của Lưu Thùy Dương, sheet User Stories trong An_Cu_Sprint1_T2.xlsm. Mã US và tham chiếu AUTH/APT/RES được giữ để khớp với hồ sơ môn học.

[Bối cảnh](business-context.md) · [Use Cases](use-cases.md) · [Tiêu chí nghiệm thu](acceptance-criteria.md) · [Ma trận truy vết](traceability.md)

## US-01 — Đăng nhập

<a id="us-01"></a>

Là BQL hoặc Kế toán, tôi muốn đăng nhập bằng tài khoản được cấp để sử dụng hệ thống theo vai trò của mình.

**Đối chiếu T1** [AUTH-01](business-context.md#auth-01). Mã T2 trước khi đồng bộ **US-AUTH-01**.

Đã triển khai cho BQL và Kế toán.

[UC-S1-01](use-cases.md#uc-s1-01) · [AC-01](acceptance-criteria.md#us-01) · [TC-S1-01](test-results.md#tc-s1-01) · [Q-04](question-log.md#q-04)

## US-02 — Kiểm soát quyền truy cập

<a id="us-02"></a>

Là BQL hoặc Kế toán, tôi muốn chỉ thực hiện được thao tác đúng quyền để bảo vệ dữ liệu căn hộ và cư dân.

**Đối chiếu T1** [AUTH-02](business-context.md#auth-02). Mã T2 trước khi đồng bộ **US-AUTH-02**.

Đã triển khai trong UI và Spring Security. Quyền nêu ở đây áp dụng với hồ sơ căn hộ/cư dân.

[UC-S1-02](use-cases.md#uc-s1-02) · [AC-02](acceptance-criteria.md#us-02) · [TC-S1-02](test-results.md#tc-s1-02) · [Q-01](question-log.md#q-01)

## US-03 — Đăng xuất

<a id="us-03"></a>

Là BQL hoặc Kế toán, tôi muốn đăng xuất để kết thúc phiên làm việc hiện tại.

**Đối chiếu T1** [AUTH-03](business-context.md#auth-03). Mã T2 trước khi đồng bộ **US-AUTH-03**.

Bản T8 có đăng xuất cục bộ. Thu hồi trên server đã được bổ sung và kiểm thử ở bản hiện hành.

[UC-S1-03](use-cases.md#uc-s1-03) · [AC-03](acceptance-criteria.md#us-03) · [TC-S1-03](test-results.md#tc-s1-03) · [Q-06](question-log.md#q-06)

## US-04 — Xem danh sách căn hộ

<a id="us-04"></a>

Là BQL hoặc Kế toán có quyền xem, tôi muốn xem danh sách căn hộ để chọn căn cần tra cứu.

**Đối chiếu T1** [APT-01](business-context.md#apt-01). Mã T2 trước khi đồng bộ **US-APT-01**.

Đã triển khai trên web và API.

[UC-S1-04](use-cases.md#uc-s1-04) · [AC-04](acceptance-criteria.md#us-04) · [TC-S1-04](test-results.md#tc-s1-04) · [Q-01](question-log.md#q-01)

## US-05 — Tìm căn hộ theo mã

<a id="us-05"></a>

Là BQL hoặc Kế toán có quyền xem, tôi muốn tìm căn hộ theo mã để mở đúng hồ sơ cần tra cứu.

**Đối chiếu T1** [APT-02](business-context.md#apt-02). Mã T2 trước khi đồng bộ **US-APT-02**.

Đã triển khai tra chính xác ở API và Tìm nhanh. Ô lọc trên danh sách hỗ trợ khớp một phần.

[UC-S1-04](use-cases.md#uc-s1-04) · [AC-05](acceptance-criteria.md#us-05) · [TC-S1-05](test-results.md#tc-s1-05) · [Q-01](question-log.md#q-01) · [Q-08](question-log.md#q-08)

## US-06 — Xem chi tiết căn hộ

<a id="us-06"></a>

Là BQL hoặc Kế toán có quyền xem, tôi muốn xem thông tin căn hộ và diện tích để đối chiếu hồ sơ của căn đó.

**Đối chiếu T1** [APT-03](business-context.md#apt-03). Mã T2 trước khi đồng bộ **US-APT-03**.

Đã triển khai theo ID, hiển thị mã và diện tích.

[UC-S1-05](use-cases.md#uc-s1-05) · [AC-06](acceptance-criteria.md#us-06) · [TC-S1-06](test-results.md#tc-s1-06) · [Q-01](question-log.md#q-01) · [Q-04](question-log.md#q-04)

## US-07 — Thêm căn hộ

<a id="us-07"></a>

Là BQL có quyền thêm, tôi muốn tạo hồ sơ căn hộ để bổ sung căn hộ vào danh sách quản lý.

**Đối chiếu T1** [APT-04](business-context.md#apt-04). Mã T2 trước khi đồng bộ **US-APT-04**.

Đã triển khai cho BQL. Mã được chuẩn hóa và kiểm tra trùng trước khi lưu.

[UC-S1-06](use-cases.md#uc-s1-06) · [AC-07](acceptance-criteria.md#us-07) · [TC-S1-07](test-results.md#tc-s1-07) · [Q-01](question-log.md#q-01) · [Q-04](question-log.md#q-04) · [Q-08](question-log.md#q-08)

## US-08 — Cập nhật thông tin căn hộ

<a id="us-08"></a>

Là BQL có quyền sửa, tôi muốn cập nhật thông tin căn hộ để sửa thông tin chưa chính xác.

**Đối chiếu T1** [APT-05](business-context.md#apt-05). Mã T2 trước khi đồng bộ **US-APT-05**.

Đã triển khai cho BQL. Trường sửa được là diện tích.

[UC-S1-06](use-cases.md#uc-s1-06) · [AC-08](acceptance-criteria.md#us-08) · [TC-S1-08](test-results.md#tc-s1-08) · [Q-01](question-log.md#q-01) · [Q-03](question-log.md#q-03) · [Q-04](question-log.md#q-04)

## US-09 — Xem cư dân thuộc căn hộ

<a id="us-09"></a>

Là BQL hoặc Kế toán có quyền xem, tôi muốn xem cư dân thuộc căn hộ để đối chiếu hồ sơ cư dân của căn đó.

**Đối chiếu T1** [RES-01](business-context.md#res-01). Mã T2 trước khi đồng bộ **US-RES-01**.

Đã triển khai theo căn hộ, có trạng thái danh sách cư dân rỗng.

[UC-S1-05](use-cases.md#uc-s1-05) · [AC-09](acceptance-criteria.md#us-09) · [TC-S1-09](test-results.md#tc-s1-09) · [Q-01](question-log.md#q-01)

## US-10 — Thêm cư dân

<a id="us-10"></a>

Là BQL có quyền thêm, tôi muốn thêm cư dân vào căn hộ để bổ sung hồ sơ cư dân của căn đó.

**Đối chiếu T1** [RES-02 (phần thêm)](business-context.md#res-02). Mã T2 trước khi đồng bộ **US-RES-02**.

BQL thêm được cư dân từ Sprint 3 (HT3.05). Lỗi họ tên chỉ gồm khoảng trắng không ngắt (AC-10.2) đã sửa ở E-22: kiểm lại ngày 21/12/2026 tại `345bba8`, API trả 400.

[UC-S1-08](use-cases.md#uc-s1-08) · [AC-10](acceptance-criteria.md#us-10) · [Kết quả Sprint 3 và giới hạn v2](test-results.md#s1-us10-11) · [Q-01](question-log.md#q-01) · [Q-02](question-log.md#q-02) · [Q-04](question-log.md#q-04) · [Q-09](question-log.md#q-09)

## US-11 — Cập nhật thông tin cư dân

<a id="us-11"></a>

Là BQL có quyền sửa, tôi muốn cập nhật thông tin cư dân để sửa hồ sơ chưa chính xác.

**Đối chiếu T1** [RES-02 (phần sửa)](business-context.md#res-02). Mã T2 trước khi đồng bộ **US-RES-03**.

BQL sửa được hồ sơ từ Sprint 3 (HT3.05). Hai lỗi của rà soát v2 đợt 2 đã sửa ở E-22 và E-06. Kiểm lại ngày 21/12/2026 tại `345bba8`: họ tên chỉ gồm khoảng trắng không ngắt trả 400 (AC-11.2); phiên cũ lưu sau nhận 409 `STALE_DATA`, không ghi đè.

[UC-S1-08](use-cases.md#uc-s1-08) · [AC-11](acceptance-criteria.md#us-11) · [Kết quả Sprint 3 và giới hạn v2](test-results.md#s1-us10-11) · [Q-01](question-log.md#q-01) · [Q-02](question-log.md#q-02) · [Q-03](question-log.md#q-03) · [Q-04](question-log.md#q-04) · [Q-09](question-log.md#q-09)
