# Use Cases Sprint 3 · 3.1.1

Người soạn: **Nguyễn Đức Huy** · **09/12/2026** · Nguồn repo: `4fde39d255ebb8559d3ca53ba94d984cb6b53f20` · Hiển duyệt phạm vi, Chấn/Dương rà chữ dùng chung.

**Cập nhật 21/12/2026:** các use case dưới đây đã được triển khai; phạm vi hiện hành ở [sơ đồ use case bản 2.0](../final/uml/README.md). Đoạn sau giữ nguyên theo ngày soạn.

**Dự thảo/Pending phê duyệt demo.** Đặc tả ba use case theo [hướng dẫn 3.1.1.b](business-rules.md#src-guide). Các bước hệ thống là hành vi mong đợi sau triển khai, chưa phải bằng chứng đã có API/UI. [Quy tắc](business-rules.md) · [User Stories/AC đề xuất](user-stories.md) · [Question Log](question-log.md)

| Use Case | Tác nhân | Story | Quyền / quy tắc |
| --- | --- | --- | --- |
| [UC-S3-01 · Ghi nhận thanh toán](#uc-s3-01) | Kế toán | [US-S3-01](user-stories.md#us-s3-01) | [Ma trận quyền](business-rules.md#permission-matrix), [BR01](business-rules.md#br-s3-01)–[BR05](business-rules.md#br-s3-05) |
| [UC-S3-02 · Xem công nợ và lịch sử](#uc-s3-02) | BQL hoặc Kế toán | [US-S3-02](user-stories.md#us-s3-02), [US-S3-03](user-stories.md#us-s3-03) | [BR01](business-rules.md#br-s3-01), [BR02](business-rules.md#br-s3-02), [BR03](business-rules.md#br-s3-03), [BR05](business-rules.md#br-s3-05) |
| [UC-S3-03 · Xem biên nhận](#uc-s3-03) | BQL hoặc Kế toán | [US-S3-04](user-stories.md#us-s3-04) | [BR01](business-rules.md#br-s3-01), [BR05](business-rules.md#br-s3-05) |

Ma trận nguồn và người duyệt nằm ở [business-rules.md](business-rules.md#permission-matrix). Kế toán ghi, hai vai trò đọc; chưa/hết phiên 401, BQL ghi 403. Hủy/sửa/hoàn thu không phải use case đã được chốt trong bản này.

<a id="uc-s3-01"></a>
## UC-S3-01 · Ghi nhận thanh toán

**Mục đích:** lưu đúng một lần thu cho khoản đã phát hành, cập nhật số dư đọc được và có biên nhận theo thời điểm thu.

- **Tác nhân chính:** Kế toán (`ACCOUNTANT`).
- **Kích hoạt:** chọn ghi thu cho một khoản từ màn công nợ.
- **Tiền điều kiện của luồng thành công:** phiên Kế toán hợp lệ, khoản đã phát hành tồn tại, số còn nợ dương; xác định khoản bằng `receivableId`. Điều kiện kỳ đóng còn chờ [Q-S2-04](question-log.md#q-s2-04), không tự chuyển điều kiện OPEN của phát hành Sprint 2 sang ghi tiền.
- **Dữ liệu đầu vào đề xuất:** `receivableId`, số tiền nguyên VNĐ dạng chuỗi `amountVndExact`, `clientRequestId`; ghi chú theo contract Chấn chốt. Số gốc và số dư không do client tự quyết.
- **Hậu điều kiện thành công:** một giao dịch/biên nhận mới, số dư đúng; snapshot khoản gốc và giao dịch cũ không đổi.
- **Bảo đảm khi thất bại:** không thêm lần thu/biên nhận thành công, không ghi đè dữ liệu gốc; đọc lại để xác nhận dữ liệu giữ nguyên.

### Luồng chính

1. Kế toán mở khoản A101 kỳ `2026-10`, phí `DEMO-AREA`; hệ thống đọc số gốc 490.000đ và số còn nợ của đúng `receivableId`. [BR02](business-rules.md#br-s3-02)
2. Kế toán nhập 300.000đ, kiểm lại thông tin rồi xác nhận. Client gắn một mã cho lần thu này, giữ mã đó khi thử lại cùng lần thu. [BR03](business-rules.md#br-s3-03), [BR04](business-rules.md#br-s3-04)
3. Backend kiểm phiên/quyền, xác định khoản và kiểm dữ liệu theo contract. Kế toán được ghi; BQL không được ghi dù tự gọi API. [BR01](business-rules.md#br-s3-01)
4. Trong một giao dịch DB, hệ thống dùng cơ chế khóa được Chấn/Công Minh thống nhất, kiểm mã yêu cầu và đọc lại số đã thu/còn nợ. Số tiền phải dương, nguyên VNĐ và không vượt số nợ mới nhất. [BR03](business-rules.md#br-s3-03), [BR04](business-rules.md#br-s3-04)
5. Hệ thống lưu một lần thu cùng dữ liệu biên nhận: người ghi, thời điểm, số tiền và số đã thu/còn nợ sau lần này; commit toàn bộ hoặc rollback toàn bộ. Không yêu cầu số lượng bảng vật lý ở use case này; schema thuộc 3.2.1. [BR04](business-rules.md#br-s3-04), [BR05](business-rules.md#br-s3-05)
6. Thành công 201 theo mẫu; giao diện tải lại số dư/lịch sử, thấy đã thu 300.000đ, còn 190.000đ và một biên nhận. [US-S3-01/AC01.2](user-stories.md#ac-s3-01-2)
7. Một lần thu mới 190.000đ dùng mã mới, lặp các bước 2–6; số đã thu 490.000đ, còn 0, `paymentStatus=PAID`, hai giao dịch/biên nhận. Có thể mở [UC-S3-03](#uc-s3-03) để đối chiếu từng lần.

### Luồng thay thế / ngoại lệ

| Điểm phát sinh | Kết quả mong đợi | Người dùng làm tiếp / điểm kết thúc |
| --- | --- | --- |
| Thiếu phiên, phiên hết hạn hoặc đã thu hồi | 401; không ghi tiền. | Đăng nhập lại, đọc số dư/lịch sử rồi thực hiện lại theo trạng thái mới. |
| BQL gọi ghi | 403; không ghi tiền. | Trở về phần đọc; không thử đổi payload để vượt quyền. |
| Khoản không tồn tại | 404 theo dự thảo; không tạo khoản/giao dịch mới. | Tải lại danh sách, chọn khoản tồn tại; kết thúc request lỗi. |
| Số tiền thiếu/rỗng, 0/âm/lẻ hoặc sai định dạng | 400 theo draft; không làm tròn/ghi một phần. | Sửa dữ liệu theo thông báo và contract; gửi yêu cầu hợp lệ sau khi kiểm số dư. |
| A101 còn 190.000đ nhưng gửi 200.000đ; hoặc khoản hết nợ | 409; giữ số dư và giao dịch cũ. | Tải lại số dư; nhập số không vượt nợ nếu còn nợ, hoặc kết thúc khi đã thu đủ. |
| Cùng mã yêu cầu đã ghi cho cùng khoản | 409, không có lần thu/biên nhận thứ hai; không ghi đè lần cũ. | Xem lịch sử và mở biên nhận cũ để xác nhận; không tự đổi sang mã mới để ép retry. |
| Hai yêu cầu khác mã cùng tranh số nợ | Kiểm số dư sau khóa; yêu cầu không còn đủ số nợ bị từ chối, tổng thu không vượt gốc. | Tải lại số dư. Ca A101 300.000 + 300.000 có một 201/một 409; Nam xác minh trên MySQL ở 3.3.2. |
| Lỗi giữa lúc ghi giao dịch và biên nhận | Rollback toàn bộ lần ghi, không để bản ghi thành công dở dang; mã lỗi cụ thể theo contract. | Báo lỗi an toàn, đọc lại lịch sử trước khi thử lại. |
| Mất mạng/không nhận được phản hồi | Chưa thể kết luận server đã ghi hay chưa. | Đọc lại lịch sử; retry cùng lần thu giữ `clientRequestId`. Không tạo mã mới chỉ do chưa nhận được phản hồi. |
| Muốn hủy/sửa/hoàn lần thu | Chính sách và quyền còn Pending, chưa có route/luồng được duyệt. | Ghi [Q-S3-01](question-log.md#q-s3-01) để Hiển xác nhận; không sửa/xóa giao dịch bằng cách lách luồng. |

Mẫu route dự thảo của Chấn: `POST /api/v1/receivables/{receivableId}/payments`. Đây là nguồn phối hợp trong sheet, chưa phải API hiện hữu tại mốc repo. [Điểm chờ contract](question-log.md#q-s3-02).

<a id="uc-s3-02"></a>
## UC-S3-02 · Xem công nợ và lịch sử

**Mục đích:** đối chiếu gốc/đã thu/còn nợ và các lần thu của đúng khoản, không thay dữ liệu.

- **Tác nhân:** BQL hoặc Kế toán có phiên hợp lệ.
- **Kích hoạt:** mở công nợ, chọn kỳ; từ một khoản chọn xem lịch sử.
- **Tiền điều kiện:** kỳ/khoản cần xem tồn tại; khoản có thể có 0, 1 hoặc nhiều giao dịch.
- **Hậu điều kiện:** chỉ đọc; không phát sinh thanh toán hoặc thay snapshot/số dư.

### Luồng chính

1. Người dùng chọn kỳ; hệ thống kiểm phiên/quyền và đọc đúng các khoản của kỳ đó. [BR01](business-rules.md#br-s3-01), [BR02](business-rules.md#br-s3-02)
2. Với từng `receivableId`, hệ thống lấy số gốc từ snapshot, tính đã thu/còn nợ theo giao dịch hợp lệ và trả `paymentStatus` suy ra. Không sửa `receivables.status` của Sprint 2. [BR02](business-rules.md#br-s3-02), [BR03](business-rules.md#br-s3-03)
3. Người dùng xem A101: trước thu là 490.000/0/490.000; sau lần 1 là 490.000/300.000/190.000; sau lần 2 là 490.000/490.000/0. Khoản A102 và các kỳ/phí khác được tách riêng. [US-S3-02](user-stories.md#us-s3-02)
4. Người dùng chọn A101; hệ thống đọc lịch sử đúng `receivableId`, sắp theo `(recordedAt, paymentId)`. Hai lần hợp lệ là 300.000đ và 190.000đ; các request bị từ chối không thành lần thu. [US-S3-03](user-stories.md#us-s3-03)
5. Người dùng chọn một giao dịch để chuyển sang [UC-S3-03](#uc-s3-03), hoặc kết thúc đọc.

### Nhánh thay thế / lỗi

- Khoản chưa thu: hiển thị số đã thu 0, còn nợ bằng gốc và lịch sử rỗng; không tạo lần thu giả.
- Kỳ tồn tại nhưng không có khoản: hiển thị trạng thái danh sách trống, cho đổi kỳ; JSON cuối do API đọc chốt.
- Thiếu/hết phiên: 401, yêu cầu đăng nhập lại. ID kỳ/khoản không tồn tại: 404 theo draft đọc, cho tải lại/chọn lại dữ liệu. Không ghi thay đổi sau lỗi.
- Lỗi tải/mạng: báo chưa lấy được dữ liệu và cho thử tải lại; không hiển thị mặc định đã thu đủ hoặc biến lỗi thành lịch sử rỗng.

Mẫu API đọc trong sheet: `GET /api/v1/receivables/balances?periodId=...` và `GET /api/v1/receivables/{receivableId}/payments`. Thái Minh phụ trách chốt tại 3.2.3; [Q-S3-03](question-log.md#q-s3-03).

<a id="uc-s3-03"></a>
## UC-S3-03 · Xem biên nhận

**Mục đích:** đọc đúng bằng chứng của một giao dịch và số dư tại thời điểm giao dịch, phục vụ đối chiếu.

- **Tác nhân:** BQL hoặc Kế toán có phiên hợp lệ.
- **Kích hoạt:** chọn một giao dịch trong lịch sử hoặc mở kết quả lần thu thành công.
- **Tiền điều kiện:** `paymentId` có thật, giao dịch đã được ghi thành công.
- **Hậu điều kiện:** trả đúng biên nhận; đọc lại không tạo biên nhận mới và không thay các số đã lưu.

### Luồng chính

1. Người dùng chọn giao dịch cụ thể; hệ thống kiểm phiên/quyền đọc. [BR01](business-rules.md#br-s3-01)
2. Hệ thống lấy biên nhận gắn với đúng `paymentId`, liên kết đúng khoản/căn/kỳ/phí; hiển thị mã duy nhất, gốc, tiền lần thu, số đã thu/còn nợ sau lần đó, thời điểm và người ghi. [BR05](business-rules.md#br-s3-05)
3. Với A101, mở lần 1 thấy thu 300.000đ, đã thu 300.000đ, còn 190.000đ; mở lần 2 thấy thu 190.000đ, đã thu 490.000đ, còn 0. Dù khoản hiện tại đã PAID, biên nhận lần 1 vẫn phản ánh mốc sau lần 1. [AC04.1](user-stories.md#ac-s3-04-1)
4. Người dùng đóng biên nhận và quay về lịch sử, có thể chọn giao dịch khác; hệ thống không ghi dữ liệu do thao tác đọc.

### Nhánh thay thế / lỗi

- Thiếu/hết phiên: 401; đăng nhập lại trước khi đọc.
- `paymentId` không tồn tại: 404 theo draft; quay về/tải lại lịch sử, không tạo một biên nhận trống thay thế.
- Lỗi tải/mạng: giữ rõ trạng thái chưa đọc được, cho tải lại đúng giao dịch; không lấy biên nhận giao dịch khác để hiển thị.
- Yêu cầu đổi nội dung/hủy biên nhận thuộc [Q-S3-01](question-log.md#q-s3-01), chưa có luồng được duyệt ở demo này.

Mẫu route đọc của Thái Minh: `GET /api/v1/payments/{paymentId}/receipt`. Trường biên nhận do Dương/Thái Minh đối chiếu Chấn; [Q-S3-03](question-log.md#q-s3-03). Bản này không chốt thay thiết kế DB, mẫu in hoặc khả năng xuất PDF.

## Bàn giao và kiểm theo yêu cầu

Ba use case này bao phủ bốn story: ghi thu; xem công nợ; xem lịch sử; xem biên nhận. Chấn nhận UC-S3-01 để chốt contract ghi; Dương/Thái Minh nhận UC-S3-02/03 để đối chiếu AC/đọc/biên nhận; Huấn nhận luồng UI; Nam nhận các nhánh cho truy vết và kiểm thử. Tên/mã lỗi chi tiết chờ contract; các mô tả 201/400/401/403/404/409 là kết quả mong đợi, chưa được báo PASS.
