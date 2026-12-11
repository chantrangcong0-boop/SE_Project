# User Stories Sprint 3 · 3.1.1

Người soạn: **Nguyễn Đức Huy** · **09/12/2026** · Mốc nguồn: `4fde39d255ebb8559d3ca53ba94d984cb6b53f20` · Hiển duyệt, Chấn/Dương rà chữ dùng chung.

**Cập nhật 11/12/2026 · HT3.01:** bốn story dưới đây đã được Tạ Đức Hiển chốt theo [Decision Log](decision-log.md); bổ sung AC-S3-01.8 và US-S3-05…11 ở [cuối tài liệu](#story-map-ht3). Quyền chính thức theo [ma trận chính thức](business-rules.md#permission-matrix-final).

**Bản 09/12/2026 · Dự thảo/Pending phê duyệt demo.** Bốn story mô tả yêu cầu, không phải báo cáo chức năng đã hoàn thành. Nguồn: [tracker 3.1.1](business-rules.md#src-tracker), [hướng dẫn](business-rules.md#src-guide) và [HT.01](../closeout/HT-01-sprint2-policy-baseline.md). Quyền thanh toán theo [ma trận đề nghị](business-rules.md#permission-matrix).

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

<a id="story-map-ht3"></a>
## Story bổ sung sau khi chốt · HT3.01 · 11/12/2026

Người chốt: **Tạ Đức Hiển** · Nguồn: [Decision Log](decision-log.md), [quy tắc BR-S3-06…12](business-rules.md#br-ht3). Các AC dưới đây là tiêu chí nghiệm thu **đã chốt nhưng chưa chạy**; người triển khai ghi kết quả ở [test-results.md](test-results.md), Tiến Nam nối mã ca trong [truy vết](traceability.md) (HT3.08). AC-S3-01.8 bổ sung cho [US-S3-01](#us-s3-01).

| ID | Vai trò / nhu cầu | Rule | AC | Việc |
| --- | --- | --- | --- | --- |
| [US-S3-01](#us-s3-01) (bổ sung) | Kế toán ghi rõ phương thức thanh toán | [BR-S3-06](business-rules.md#br-s3-06) | [01.8](#ac-s3-01-8) | HT3.03, HT3.07 |
| [US-S3-05](#us-s3-05) | Kế toán hủy lần thu ghi nhầm | [BR-S3-07](business-rules.md#br-s3-07) | [05.1](#ac-s3-05-1)–[05.4](#ac-s3-05-4) | HT3.03, HT3.07 |
| [US-S3-06](#us-s3-06) | BQL đóng kỳ thu | [BR-S3-08](business-rules.md#br-s3-08) | [06.1](#ac-s3-06-1)–[06.3](#ac-s3-06-3) | HT3.03, HT3.07 |
| [US-S3-07](#us-s3-07) | BQL/Kế toán xem báo cáo kỳ và xuất CSV | [BR-S3-12](business-rules.md#br-s3-12) | [07.1](#ac-s3-07-1)–[07.3](#ac-s3-07-3) | HT3.04, HT3.08 |
| [US-S3-08](#us-s3-08) | BQL/Kế toán xem công nợ của một căn qua các kỳ | [BR-S3-12](business-rules.md#br-s3-12) | [08.1](#ac-s3-08-1)–[08.2](#ac-s3-08-2) | HT3.04, HT3.08 |
| [US-S3-09](#us-s3-09) | BQL quản lý cư dân và chủ hộ | [BR-S3-10](business-rules.md#br-s3-10) | [09.1](#ac-s3-09-1)–[09.3](#ac-s3-09-3) | HT3.05 |
| [US-S3-10](#us-s3-10) | BQL quản lý tài khoản | [BR-S3-11](business-rules.md#br-s3-11) | [10.1](#ac-s3-10-1)–[10.3](#ac-s3-10-3) | HT3.06 |
| [US-S3-11](#us-s3-11) | BQL/Kế toán phát hành phí có số lẻ đồng | [BR-S3-09](business-rules.md#br-s3-09) | [11.1](#ac-s3-11-1) | HT3.02, HT3.03 |

### Bổ sung US-S3-01 · Phương thức thanh toán

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-01-8"></a>AC-S3-01.8 | Kế toán hợp lệ, A101 còn nợ 490.000đ. | Ghi 300.000đ với `paymentMethod` = `CASH`; thử ghi lần khác thiếu `paymentMethod` hoặc giá trị `CARD`. | Lần có `CASH`: 201, lịch sử và biên nhận hiện "Tiền mặt". Thiếu hoặc sai giá trị: 400, không có giao dịch mới. | [BR-S3-06](business-rules.md#br-s3-06) |

<a id="us-s3-05"></a>
### US-S3-05 · Hủy lần thu ghi nhầm

**Là Kế toán, tôi muốn hủy một lần thu đã ghi nhầm kèm lý do để số còn nợ đúng trở lại mà vẫn giữ dấu vết.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-05-1"></a>AC-S3-05.1 | A101 đã thu 300.000đ, còn 190.000đ. | Kế toán hủy lần thu đó với lý do "Ghi nhầm căn". | Thành công; đã thu 0, còn nợ 490.000đ, `UNPAID`. Lịch sử vẫn có lần thu, đánh dấu đã hủy, có người hủy, thời điểm, lý do. Biên nhận mở được và hiện ĐÃ HỦY. | [BR-S3-07](business-rules.md#br-s3-07) |
| <a id="ac-s3-05-2"></a>AC-S3-05.2 | Như 05.1, lần thu đã hủy. | Kế toán ghi lại 300.000đ với mã yêu cầu mới. | 201; đã thu 300.000đ, còn 190.000đ; lịch sử có 2 dòng (1 đã hủy, 1 hợp lệ) và 2 biên nhận khác mã. | [BR-S3-07](business-rules.md#br-s3-07) |
| <a id="ac-s3-05-3"></a>AC-S3-05.3 | Lần thu đã bị hủy; hoặc lý do trống; hoặc `paymentId` không tồn tại. | Kế toán gọi hủy. | Lần lượt 409, 400, 404. Không thêm bản ghi hủy, số dư không đổi. | [BR-S3-07](business-rules.md#br-s3-07) |
| <a id="ac-s3-05-4"></a>AC-S3-05.4 | BQL có phiên hợp lệ; hoặc không có phiên. | Gọi hủy một lần thu hợp lệ. | 403 và 401; giao diện BQL không có nút hủy. Dữ liệu không đổi. | [BR-S3-01](business-rules.md#br-s3-01), [BR-S3-07](business-rules.md#br-s3-07) |

<a id="us-s3-06"></a>
### US-S3-06 · Đóng kỳ thu

**Là BQL, tôi muốn đóng một kỳ đã phát hành xong để không ai phát hành thêm hoặc đổi phạm vi của kỳ đó, trong khi Kế toán vẫn thu được nợ cũ.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-06-1"></a>AC-S3-06.1 | Kỳ `2026-10` đang mở, A101 đã phát hành. | BQL đóng kỳ. | Kỳ chuyển `CLOSED`, lưu người và thời điểm đóng. Danh sách kỳ hiện trạng thái đã đóng. | [BR-S3-08](business-rules.md#br-s3-08) |
| <a id="ac-s3-06-2"></a>AC-S3-06.2 | Kỳ `2026-10` đã đóng. | Phát hành thêm, sửa phạm vi, hoặc đóng lại lần nữa. | 409 cho cả ba; khoản phải thu và phạm vi không đổi. | [BR-S3-08](business-rules.md#br-s3-08) |
| <a id="ac-s3-06-3"></a>AC-S3-06.3 | Kỳ `2026-10` đã đóng, A101 còn nợ 490.000đ. | Kế toán ghi thu 300.000đ; Kế toán thử đóng một kỳ khác. | Ghi thu 201, còn 190.000đ. Kế toán đóng kỳ: 403. | [BR-S3-08](business-rules.md#br-s3-08), [BR-S3-01](business-rules.md#br-s3-01) |

<a id="us-s3-07"></a>
### US-S3-07 · Báo cáo kỳ và xuất CSV

**Là BQL hoặc Kế toán, tôi muốn xem tổng phải thu, đã thu, còn nợ của một kỳ, lọc theo trạng thái và xuất CSV để biết căn nào chưa đóng và gửi số liệu đi.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-07-1"></a>AC-S3-07.1 | Kỳ có A101 (đã thu 300.000/490.000), các căn khác chưa thu và một căn đã thu đủ. | Mở báo cáo kỳ không lọc. | Hiện tổng phải thu, tổng đã thu, tổng còn nợ và số khoản theo 3 trạng thái. Tổng bằng tổng các dòng chi tiết. Lần thu đã hủy không được cộng. | [BR-S3-12](business-rules.md#br-s3-12) |
| <a id="ac-s3-07-2"></a>AC-S3-07.2 | Như 07.1. | Lọc trạng thái `PARTIALLY_PAID`, rồi lọc căn A101. | Chỉ còn các dòng khớp bộ lọc; tổng tính lại theo bộ lọc. Lọc không khớp dòng nào thì tổng bằng 0. | [BR-S3-12](business-rules.md#br-s3-12) |
| <a id="ac-s3-07-3"></a>AC-S3-07.3 | Đang lọc `PARTIALLY_PAID`. | Bấm Xuất CSV, mở bằng Excel. | Tệp UTF-8 có BOM, tiếng Việt đúng dấu, đúng 7 cột theo BR-S3-12, chỉ có các dòng đang lọc; tổng cột khớp màn hình. Không có phiên: 401. | [BR-S3-12](business-rules.md#br-s3-12) |

<a id="us-s3-08"></a>
### US-S3-08 · Công nợ của một căn qua các kỳ

**Là BQL hoặc Kế toán, tôi muốn xem mọi khoản phải thu của một căn qua các kỳ để trả lời cư dân căn đó còn nợ bao nhiêu.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-08-1"></a>AC-S3-08.1 | A101 có khoản ở hai kỳ, một kỳ đã thu đủ, một kỳ thu một phần. | Mở phần Công nợ trong chi tiết căn A101. | Thấy từng khoản theo kỳ và loại phí với phải thu, đã thu, còn nợ, trạng thái; dòng tổng còn nợ của căn bằng tổng các dòng. Không lẫn khoản của A102. | [BR-S3-12](business-rules.md#br-s3-12) |
| <a id="ac-s3-08-2"></a>AC-S3-08.2 | Căn tồn tại nhưng chưa có khoản phải thu; hoặc căn không tồn tại. | Mở công nợ của căn. | Danh sách rỗng, tổng 0; căn không tồn tại: 404. | [BR-S3-12](business-rules.md#br-s3-12) |

<a id="us-s3-09"></a>
### US-S3-09 · Quản lý cư dân và chủ hộ

**Là BQL, tôi muốn thêm, sửa và đánh dấu chuyển đi cho cư dân của một căn để hồ sơ cư trú đúng với thực tế mà không mất lịch sử.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-09-1"></a>AC-S3-09.1 | BQL hợp lệ, A101 có cư dân mẫu. | Thêm cư dân mới, sửa họ tên, đặt làm chủ hộ. | Thành công; chi tiết A101 hiện cư dân mới với nhãn chủ hộ; chủ hộ cũ (nếu có) phải được bỏ nhãn trước, nếu không thì 409. | [BR-S3-10](business-rules.md#br-s3-10) |
| <a id="ac-s3-09-2"></a>AC-S3-09.2 | A101 có cư dân đang ở. | BQL đánh dấu một cư dân chuyển đi kèm ngày. | Cư dân chuyển sang mục "Đã chuyển đi", không bị xóa; khoản phải thu của A101 không đổi. | [BR-S3-10](business-rules.md#br-s3-10) |
| <a id="ac-s3-09-3"></a>AC-S3-09.3 | Họ tên trống; hoặc Kế toán có phiên hợp lệ. | Thêm hoặc sửa cư dân. | 400 với tên trống; Kế toán 403 và giao diện Kế toán không có nút sửa. Dữ liệu không đổi. | [BR-S3-10](business-rules.md#br-s3-10), [BR-S3-01](business-rules.md#br-s3-01) |

<a id="us-s3-10"></a>
### US-S3-10 · Quản lý tài khoản

**Là BQL, tôi muốn tạo, khóa, mở khóa và đặt lại mật khẩu tài khoản nhân viên để chỉ người đang làm việc mới vào được hệ thống.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-10-1"></a>AC-S3-10.1 | BQL hợp lệ. | Tạo tài khoản Kế toán mới; tạo tiếp tài khoản trùng tên đăng nhập. | Lần 1 thành công và tài khoản mới đăng nhập được; lần 2: 409. Mật khẩu không xuất hiện trong phản hồi hay log. | [BR-S3-11](business-rules.md#br-s3-11) |
| <a id="ac-s3-10-2"></a>AC-S3-10.2 | Tài khoản Kế toán đang đăng nhập. | BQL khóa tài khoản đó; sau đó mở khóa và đặt lại mật khẩu. | Sau khi khóa, phiên đang mở nhận 401 ở lần gọi kế tiếp và không đăng nhập lại được. Sau khi mở khóa, đăng nhập được bằng mật khẩu mới. | [BR-S3-11](business-rules.md#br-s3-11) |
| <a id="ac-s3-10-3"></a>AC-S3-10.3 | BQL tự khóa chính mình; hoặc Kế toán gọi API tài khoản. | Gửi yêu cầu. | 409 và 403; không tài khoản nào đổi trạng thái. | [BR-S3-11](business-rules.md#br-s3-11), [BR-S3-01](business-rules.md#br-s3-01) |

<a id="us-s3-11"></a>
### US-S3-11 · Phát hành phí có số lẻ đồng

**Là BQL hoặc Kế toán, tôi muốn phát hành được khoản phí theo m² ngay cả khi phép nhân ra số lẻ đồng, với cách làm tròn thống nhất.**

| ID | Given | When | Then mong đợi | Rule |
| --- | --- | --- | --- | --- |
| <a id="ac-s3-11-1"></a>AC-S3-11.1 | A102 diện tích 62,50 m², đơn giá 7.001 đ/m², kỳ đang mở. | Xem trước rồi phát hành. | Xem trước và khoản đã phát hành đều là 437.563 đ (HALF_UP); A101 vẫn 490.000 đ. Đổi đơn giá sau đó không làm đổi khoản đã phát hành. | [BR-S3-09](business-rules.md#br-s3-09) |
