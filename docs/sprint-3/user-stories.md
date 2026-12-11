# User Stories Sprint 3 · 3.1.1

Người soạn: **Nguyễn Đức Huy** · **09/12/2026** · Mốc nguồn: `4fde39d255ebb8559d3ca53ba94d984cb6b53f20` · Hiển duyệt, Chấn/Dương rà chữ dùng chung.

**Dự thảo/Pending phê duyệt demo.** Bốn story mô tả yêu cầu, không phải báo cáo chức năng đã hoàn thành. Nguồn: [tracker 3.1.1](business-rules.md#src-tracker), [hướng dẫn](business-rules.md#src-guide) và [HT.01](../closeout/HT-01-sprint2-policy-baseline.md). Quyền thanh toán theo [ma trận đề nghị](business-rules.md#permission-matrix).

Các mã **AC-S3** dưới đây là tiêu chí **đề xuất gắn với story**, để Dương đối chiếu/chốt trong việc 3.2.2; bản này không tạo thay `acceptance.md` hoặc hợp đồng biên nhận của Dương. Khi có AC chính thức, thống nhất mã/mapping trước khi Nam chốt truy vết; hiện chưa có bản AC đó tại mốc nguồn. Tất cả AC dưới đây **chưa chạy** API/UI thanh toán.

<a id="story-map"></a>
## Danh mục bốn story và liên kết

| ID | Vai trò / nhu cầu | Rule | Use Case | AC đề xuất |
| --- | --- | --- | --- | --- |
| [US-S3-01](#us-s3-01) | Kế toán ghi nhận một phần/toàn bộ số còn nợ | [BR01](business-rules.md#br-s3-01), [BR02](business-rules.md#br-s3-02), [BR03](business-rules.md#br-s3-03), [BR04](business-rules.md#br-s3-04), [BR05](business-rules.md#br-s3-05) | [UC-S3-01](use-cases.md#uc-s3-01) | [01.1](#ac-s3-01-1)–[01.7](#ac-s3-01-7) |
| [US-S3-02](#us-s3-02) | BQL/Kế toán xem số phải thu, đã thu và còn nợ | [BR01](business-rules.md#br-s3-01), [BR02](business-rules.md#br-s3-02), [BR03](business-rules.md#br-s3-03) | [UC-S3-02](use-cases.md#uc-s3-02) | [02.1](#ac-s3-02-1)–[02.3](#ac-s3-02-3) |
| [US-S3-03](#us-s3-03) | BQL/Kế toán đối chiếu lịch sử thu từng khoản | [BR01](business-rules.md#br-s3-01), [BR02](business-rules.md#br-s3-02), [BR05](business-rules.md#br-s3-05) | [UC-S3-02](use-cases.md#uc-s3-02) | [03.1](#ac-s3-03-1)–[03.3](#ac-s3-03-3) |
| [US-S3-04](#us-s3-04) | BQL/Kế toán xem biên nhận đúng giao dịch | [BR01](business-rules.md#br-s3-01), [BR05](business-rules.md#br-s3-05) | [UC-S3-03](use-cases.md#uc-s3-03) | [04.1](#ac-s3-04-1)–[04.3](#ac-s3-04-3) |

<a id="us-s3-01"></a>
## US-S3-01 · Ghi nhận thanh toán từng phần

**Là Kế toán, tôi muốn ghi nhận số tiền đã thu cho một khoản phải thu để theo dõi số còn nợ và có biên nhận cho từng lần thu.**

Điều kiện: phiên Kế toán hợp lệ, khoản đã phát hành được xác định bằng `receivableId`. Mỗi lần xác nhận có số tiền nguyên VNĐ và mã yêu cầu riêng; retry cùng lần thu giữ mã cũ. Gốc A101 trong [bảng ví dụ](business-rules.md#a101) là 490.000đ, không tính lại từ giá/diện tích hiện tại.

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-01-1"></a>AC-S3-01.1 | Chưa có phiên, phiên hết hạn/thu hồi; hoặc BQL có phiên hợp lệ. | Gọi ghi tiền với dữ liệu hợp lệ. | Thiếu/hết phiên nhận 401; BQL nhận 403. Không thêm giao dịch/biên nhận, số dư và các hàng đã lưu không đổi. | [BR01](business-rules.md#br-s3-01) |
| <a id="ac-s3-01-2"></a>AC-S3-01.2 | Kế toán hợp lệ, A101 gốc 490.000đ, chưa thu. | Thu 300.000đ rồi thu 190.000đ với hai mã yêu cầu khác nhau. | Mỗi lần 201; sau lần 1 đã thu 300.000/còn 190.000, `PARTIALLY_PAID`; sau lần 2 đã thu 490.000/còn 0, `PAID`; có đúng hai giao dịch và hai biên nhận. Snapshot gốc không đổi. | [BR02](business-rules.md#br-s3-02), [BR03](business-rules.md#br-s3-03), [BR05](business-rules.md#br-s3-05) |
| <a id="ac-s3-01-3"></a>AC-S3-01.3 | Kế toán hợp lệ, khoản tồn tại. | Gửi thiếu/rỗng số tiền, 0, số âm, số lẻ VNĐ hoặc sai kiểu theo contract v0. | 400; không tự làm tròn, không ghi một phần. Đọc lại số dư, số giao dịch/biên nhận và dữ liệu gốc đều giữ nguyên. Giới hạn/định dạng cụ thể chờ [Q-S3-02](question-log.md#q-s3-02). | [BR03](business-rules.md#br-s3-03) |
| <a id="ac-s3-01-4"></a>AC-S3-01.4 | A101 còn nợ 190.000đ; hoặc khoản đã hết nợ. | Thu 200.000đ; hoặc thu thêm số dương khi hết nợ. | 409; không cắt tự động thành 190.000đ. Không có giao dịch/biên nhận mới, số dư và hàng gốc không đổi. | [BR03](business-rules.md#br-s3-03), [BR04](business-rules.md#br-s3-04) |
| <a id="ac-s3-01-5"></a>AC-S3-01.5 | Lần thu `req-a101-01` đã ghi thành công cho đúng `receivableId`. | Gửi lại cùng mã của khoản đó, kể cả đổi số tiền trong request gửi lại. | 409; không tạo lần thu thứ hai, không ghi đè số tiền/biên nhận cũ. Khi không chắc kết quả do lỗi mạng, tra lịch sử trước; retry giữ mã cũ. | [BR04](business-rules.md#br-s3-04) |
| <a id="ac-s3-01-6"></a>AC-S3-01.6 | Kế toán hợp lệ, payload hợp lệ, ID khoản không tồn tại. | Ghi thu vào ID đó. | 404 theo draft; không tạo khoản phải thu mới hoặc giao dịch mồ côi. Kiểm dữ liệu sau từ chối. | [BR02](business-rules.md#br-s3-02) |
| <a id="ac-s3-01-7"></a>AC-S3-01.7 | A101 còn nợ 490.000đ, hai phiên Kế toán hợp lệ. | Đồng thời ghi hai lần 300.000đ khác mã yêu cầu. | Một 201, một 409; tổng đã thu 300.000đ/còn 190.000đ, một giao dịch/biên nhận. Đây là yêu cầu để Nam kiểm MySQL 3.3.2, chưa có kết quả chạy trong 3.1.1. | [BR04](business-rules.md#br-s3-04) |

Điểm chờ: [Q-S2-06](question-log.md#q-s2-06), [Q-S2-07](question-log.md#q-s2-07), [Q-S2-04](question-log.md#q-s2-04), [Q-S3-02](question-log.md#q-s3-02). Hủy/sửa/hoàn tiền không có story triển khai ở bản này, theo [Q-S3-01](question-log.md#q-s3-01).

<a id="us-s3-02"></a>
## US-S3-02 · Xem công nợ

**Là BQL hoặc Kế toán, tôi muốn xem số phải thu, số đã thu và số còn nợ theo kỳ để biết khoản nào chưa thu, thu một phần hoặc đã thu đủ.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-02-1"></a>AC-S3-02.1 | Khoản A101 gốc 490.000đ lần lượt chưa thu, đã thu 300.000đ, đã thu đủ 490.000đ. | Đọc công nợ ở từng mốc. | Lần lượt thấy `0/490000/UNPAID`, `300000/190000/PARTIALLY_PAID`, `490000/0/PAID` cho đã thu/còn nợ/trạng thái; gốc luôn 490.000đ. | [BR02](business-rules.md#br-s3-02), [BR03](business-rules.md#br-s3-03) |
| <a id="ac-s3-02-2"></a>AC-S3-02.2 | Có A101/A102 hoặc cùng căn ở nhiều kỳ/phí; giá/diện tích hiện tại có thể đã đổi. | Chọn kỳ và đọc các khoản. | Mỗi số dư gắn đúng `receivableId`, căn, kỳ và phí; tiền A101 không cộng vào A102/khoản khác. Khoản cũ dùng snapshot đã phát hành. | [BR02](business-rules.md#br-s3-02) |
| <a id="ac-s3-02-3"></a>AC-S3-02.3 | BQL/Kế toán có phiên hợp lệ; hoặc thiếu/hết phiên. | Đọc công nợ. | Hai vai trò hợp lệ được đọc; thiếu/hết phiên 401. Đọc không tạo giao dịch hay thay số dư. | [BR01](business-rules.md#br-s3-01), [BR05](business-rules.md#br-s3-05) |

Nguồn HTTP/JSON cuối nhận từ 3.2.3; [Q-S3-03](question-log.md#q-s3-03). Trạng thái thanh toán suy ra không thay `receivables.status` của Sprint 2.

<a id="us-s3-03"></a>
## US-S3-03 · Xem lịch sử thanh toán

**Là BQL hoặc Kế toán, tôi muốn xem từng lần thu của một khoản phải thu để đối chiếu số tiền, thời điểm và người ghi nhận.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-03-1"></a>AC-S3-03.1 | A101 đã thu 300.000đ và 190.000đ bằng hai giao dịch hợp lệ. | Mở lịch sử của khoản A101 đó. | Có đúng hai giao dịch, sắp theo `(recordedAt, paymentId)`, nhận diện được tiền từng lần/người ghi và chọn được biên nhận đúng; không lẫn giao dịch A102. | [BR02](business-rules.md#br-s3-02), [BR05](business-rules.md#br-s3-05) |
| <a id="ac-s3-03-2"></a>AC-S3-03.2 | Khoản có thật nhưng chưa thu; hoặc trước đó có request bị từ chối. | Đọc lịch sử. | Khoản chưa thu có lịch sử rỗng; request bị từ chối không thành một lần thu/biên nhận thành công. Đọc không ghi dữ liệu. | [BR04](business-rules.md#br-s3-04), [BR05](business-rules.md#br-s3-05) |
| <a id="ac-s3-03-3"></a>AC-S3-03.3 | Hai vai trò hợp lệ, hoặc thiếu/hết phiên; thử thêm ID khoản không tồn tại với phiên hợp lệ. | Đọc lịch sử. | BQL/Kế toán đọc được; thiếu/hết phiên 401; khoản không tồn tại 404 theo draft đọc. Dữ liệu không đổi. | [BR01](business-rules.md#br-s3-01), [BR02](business-rules.md#br-s3-02) |

Use Case dùng chung với xem công nợ: [UC-S3-02](use-cases.md#uc-s3-02). Contract/read thuộc Thái Minh, AC đối chiếu Dương; [Q-S3-03](question-log.md#q-s3-03).

<a id="us-s3-04"></a>
## US-S3-04 · Xem biên nhận

**Là BQL hoặc Kế toán, tôi muốn xem biên nhận của một giao dịch đã ghi để xác nhận tiền đã thu và số dư tại đúng thời điểm giao dịch đó.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-04-1"></a>AC-S3-04.1 | A101 có hai lần thu hợp lệ 300.000đ rồi 190.000đ. | Mở biên nhận lần 1 rồi lần 2 sau khi đã thu đủ. | Lần 1: tiền thu 300.000, đã thu sau lần đó 300.000, còn 190.000. Lần 2: tiền thu 190.000, đã thu 490.000, còn 0. Biên nhận lần 1 không bị thay bằng số dư hiện tại. | [BR05](business-rules.md#br-s3-05) |
| <a id="ac-s3-04-2"></a>AC-S3-04.2 | Chọn một `paymentId` có thật từ lịch sử. | Mở biên nhận. | Mã biên nhận duy nhất, đúng giao dịch/khoản/căn/kỳ/phí, gốc, tiền thu, số dư tại lúc ghi, thời điểm và người ghi; không tạo thêm biên nhận chỉ vì đọc lại. Tên trường cuối chờ contract. | [BR02](business-rules.md#br-s3-02), [BR05](business-rules.md#br-s3-05) |
| <a id="ac-s3-04-3"></a>AC-S3-04.3 | BQL/Kế toán có phiên hợp lệ; thiếu/hết phiên; hoặc `paymentId` không tồn tại với phiên hợp lệ. | Đọc biên nhận. | Hai vai trò hợp lệ đọc được; thiếu/hết phiên 401; giao dịch không tồn tại 404 theo draft. Mọi request đọc giữ dữ liệu nguyên trạng. | [BR01](business-rules.md#br-s3-01), [BR05](business-rules.md#br-s3-05) |

## Bàn giao truy vết

Nam 3.3.1 dùng các liên kết BR → UC → US → AC đề xuất trên để lập ma trận; Dương xác nhận AC/biên nhận tại 3.2.2; Chấn/Thái Minh đối chiếu mã lỗi và JSON tại 3.1.2/3.2.3. Huy sẽ cập nhật mapping nếu nhóm chốt mã khác, giữ dấu vết nguồn. Không coi bảng AC này là log test hoặc tự đánh dấu hoàn thành các việc của thành viên khác.
