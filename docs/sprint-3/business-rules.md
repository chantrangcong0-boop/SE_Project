# Quy tắc ghi thu Sprint 3 · 3.1.1

Người soạn: **Nguyễn Đức Huy** · Ngày: **09/12/2026** · Người duyệt phạm vi: **Tạ Đức Hiển**. Chấn và Dương rà thuật ngữ dùng chung theo tracker.

**Cập nhật 11/12/2026 · HT3.01 (Tạ Đức Hiển):** BR-S3-01…05 đã được chốt theo [Decision Log](decision-log.md); các chữ "Pending" trong bảng bên dưới giữ làm lịch sử của bản 09/12. Quy tắc bổ sung BR-S3-06…12 và [ma trận quyền chính thức](#permission-matrix-final) nằm ở [cuối tài liệu](#br-ht3).

**Bản 09/12/2026 · Dự thảo để review, Pending phê duyệt demo.** Các hành vi Sprint 3 bên dưới là yêu cầu/đề xuất từ sheet, chưa phải chức năng đã chạy. Tại mốc đối chiếu [`4fde39d255ebb8559d3ca53ba94d984cb6b53f20`](https://github.com/chantrangcong0-boop/SE_Project/commit/4fde39d255ebb8559d3ca53ba94d984cb6b53f20), repo chưa có API/migration thanh toán Sprint 3. Việc merge HT.01 xác nhận hồ sơ hiện trạng Sprint 2, không thay cho duyệt chính sách thanh toán.

[User Stories](user-stories.md) · [Use Cases](use-cases.md) · [Question Log và điểm chờ](question-log.md)

## Nguồn và phạm vi

| Nguồn | Nội dung dùng trong bản này |
| --- | --- |
| <a id="src-tracker"></a>[Tracker Sprint 3, 3.1.1 dòng 14](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1649584033&range=A14:M14) | Bốn story, ba use case, bảng A101, quyền Kế toán ghi/hai vai trò đọc; Hiển duyệt trước tích hợp. |
| <a id="src-guide"></a>[Hướng dẫn 3.1.1.a–c](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=992152400&range=A36:J38), [mẫu dòng 76](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=992152400&range=A76:J76) | Năm nhóm quy tắc; phạm vi theo `receivableId`; theo dõi Q-S2-06/07; soạn bốn tệp và nộp Draft PR. |
| <a id="src-ht01"></a>[HT.01 đã bàn giao](../lich-su/closeout-sprint-1-2/quy-tac-sprint-2-ht-01.md), [PR #11 đã merge](https://github.com/chantrangcong0-boop/SE_Project/pull/11), [Review 2](../sprint-2/sprint-review.md) | Khoản A101 490.000đ, snapshot và khóa phát hành Sprint 2; các câu chính sách vẫn Pending. Kết quả kiểm cũ là minh chứng Sprint 2, không phải PASS của thanh toán. |
| <a id="src-schema"></a>[SQL 05](../../database/05_sprint2_receivables.sql), [seed 06](../../database/06_seed_sprint2_demo.sql), [Question Log Sprint 2](../sprint-2/question-log.md) | Khoản phải thu duy nhất theo kỳ–phí–căn; snapshot và trạng thái lưu `UNPAID`; fixture `2026-10`/`DEMO-AREA`. |
| <a id="src-contract"></a>[Mẫu ghi thu 3.1.2](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=992152400&range=A77:J77), [mẫu migration 3.2.1 và biên nhận 3.2.2](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=992152400&range=A80:J82) | Tiền dạng chuỗi chính xác, mã yêu cầu, lỗi dự thảo, snapshot biên nhận và thứ tự lịch sử. Chấn/Dương/Thái Minh chốt contract; Công Minh chốt migration. |

Phạm vi demo đề nghị: ghi nhận thủ công nhiều lần cho **một khoản phải thu đã phát hành**, đọc công nợ/lịch sử và hai biên nhận A101. Không tự chốt chính sách phí thật, định danh theo hộ hoặc hủy/sửa khoản thu; xem [Question Log](question-log.md). Tài liệu này chỉ thuộc 3.1.1, không nhận thay API/DB/UI hay bộ test 3.1.4.

## Năm nhóm quy tắc

| ID | Nhóm và hành vi yêu cầu cho demo | Kết quả / ngoại lệ | Nguồn, người duyệt, trạng thái | Use Case |
| --- | --- | --- | --- | --- |
| <a id="br-s3-01"></a>BR-S3-01 | **Phiên và quyền.** Chỉ `ACCOUNTANT` ghi nhận thanh toán; `BQL` và `ACCOUNTANT` đọc công nợ, lịch sử và biên nhận. Backend kiểm quyền, không dựa vào nút ẩn ở UI. | Thiếu/hết/không còn hiệu lực phiên: 401. BQL gọi ghi: 403, không ghi dữ liệu. Kế toán hợp lệ tiếp tục kiểm khoản/số tiền. | [Tracker](#src-tracker), [hướng dẫn](#src-guide); Hiển duyệt; **Pending**. [Q-S2-06](question-log.md#q-s2-06). | [01](use-cases.md#uc-s3-01), [02](use-cases.md#uc-s3-02), [03](use-cases.md#uc-s3-03) |
| <a id="br-s3-02"></a>BR-S3-02 | **Định danh và số gốc.** Gắn mỗi lần ghi thu với `receivableId` tồn tại. Tiền gốc lấy từ snapshot `receivables.amount_vnd`, không tính lại theo diện tích/giá hiện tại. Mỗi khoản của căn–kỳ–phí khác nhau được đối chiếu riêng. | Khoản không tồn tại: 404 theo contract dự thảo. Ghi thu không sửa/xóa snapshot khoản gốc hoặc gộp tiền A101 với A102. Định danh nghiệp vụ theo hộ vẫn chưa chốt. | [HT.01](#src-ht01), [SQL/seed](#src-schema), [hướng dẫn](#src-guide); Hiển duyệt, đối chiếu Dương/Công Minh; **Pending**. [Q-S2-07](question-log.md#q-s2-07). | [01](use-cases.md#uc-s3-01), [02](use-cases.md#uc-s3-02) |
| <a id="br-s3-03"></a>BR-S3-03 | **Tiền thu và số dư.** Số tiền mỗi lần là số nguyên VNĐ dương, không vượt số còn nợ tại thời điểm xử lý ghi. Cho phép thanh toán từng phần. Số đã thu là tổng các giao dịch hợp lệ đã lưu cho đúng khoản. | Rỗng/thiếu, 0, âm, lẻ VNĐ hoặc sai định dạng: 400 theo dự thảo. Vượt nợ, kể cả khoản đã hết nợ: 409; không ghi một phần. `UNPAID`, `PARTIALLY_PAID`, `PAID` được suy ra từ số đã thu/còn nợ. | [Tracker A101 dòng 11](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1649584033&range=A11:M11), [contract mẫu](#src-contract); Hiển duyệt; **Pending**. [Chi tiết contract chờ chốt](question-log.md#q-s3-02). | [01](use-cases.md#uc-s3-01), [02](use-cases.md#uc-s3-02) |
| <a id="br-s3-04"></a>BR-S3-04 | **Một lần ghi, lặp và đồng thời.** Một yêu cầu hợp lệ lưu một giao dịch và một biên nhận logic trong cùng giao dịch DB. Đối chiếu `(receivableId, clientRequestId)` để tránh ghi hai lần; retry cùng lần thu giữ mã yêu cầu. Kiểm lại số nợ sau cơ chế khóa do API/DB triển khai. | Cùng mã yêu cầu đã ghi cho cùng khoản: 409, không thêm giao dịch/biên nhận và không thay dữ liệu gốc. Hai request 300.000đ khác mã trên A101 còn nợ 490.000đ: chỉ một được ghi, một xung đột; tổng đã thu 300.000đ. Lỗi phải rollback toàn bộ lần ghi. | [Mẫu contract/khóa](#src-contract), [ca đồng thời 3.3.2](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1649584033&range=A23:M23); Hiển duyệt, Chấn/Công Minh rà thiết kế; **Pending**. | [01](use-cases.md#uc-s3-01) |
| <a id="br-s3-05"></a>BR-S3-05 | **Lịch sử, biên nhận và sửa sai.** Đọc không ghi dữ liệu. Lịch sử theo đúng khoản, thứ tự `(recordedAt, paymentId)`. Biên nhận gắn đúng giao dịch, có mã duy nhất, số tiền lần thu, tổng đã thu/còn nợ tại thời điểm ghi, căn/kỳ/phí, thời điểm và người ghi. | Biên nhận lần 1 còn nợ 190.000đ phải giữ nguyên sau lần 2. Không tạo thêm biên nhận cho request bị từ chối. Hủy/sửa/hoàn thu còn mở: chưa quy định route/quyền/cách đảo số dư, không tự thêm vào demo. | [Mẫu đọc/biên nhận](#src-contract); Hiển duyệt, Dương/Thái Minh rà hợp đồng đọc; **Pending**. [Q-S3-01](question-log.md#q-s3-01), [Q-S3-03](question-log.md#q-s3-03). | [02](use-cases.md#uc-s3-02), [03](use-cases.md#uc-s3-03) |

<a id="permission-matrix"></a>
## Ma trận quyền đề nghị cho thanh toán

Nguồn: tracker 3.1.1 và hướng dẫn 3.1.1.b. Người duyệt: **Hiển**; trạng thái **Pending**, chưa có ngày/link phê duyệt. Bảng ghi hành vi mong đợi khi route được triển khai, không phải kết quả gọi API hiện tại.

| Phiên / vai trò | Ghi thu | Đọc công nợ | Đọc lịch sử / biên nhận |
| --- | --- | --- | --- |
| Không có phiên, hết hạn, phiên đã bị thu hồi | 401 | 401 | 401 |
| BQL, phiên hợp lệ | 403; không thay số dư/số giao dịch | Được phép | Được phép |
| Kế toán (`ACCOUNTANT`), phiên hợp lệ | Được phép; còn phải qua kiểm khoản/số tiền/lặp | Được phép | Được phép |

Kiểm phiên/quyền trước khi xử lý payload hoặc tra khoản theo quy ước API hiện hành; request sai quyền không được ghi dù payload hợp lệ. Việc **cả hai vai trò được phát hành phí Sprint 2** vẫn theo [SecurityConfig hiện có](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java), không suy ra BQL được ghi tiền. Quyền hủy/sửa chưa được cấp trong ma trận này.

<a id="balance-formula"></a>
## Số gốc, số dư và trạng thái

```text
gốc = snapshot khoản phải thu đã phát hành
đã thu = tổng tiền các giao dịch hợp lệ đã lưu của đúng receivableId
còn nợ = gốc - đã thu
0 <= đã thu <= gốc; 0 <= còn nợ <= gốc

UNPAID:         đã thu = 0
PARTIALLY_PAID: 0 < đã thu < gốc
PAID:           đã thu = gốc, còn nợ = 0
```

`paymentStatus` của Sprint 3 là trạng thái thanh toán suy ra. **Không đổi `receivables.status` từ `UNPAID` sang `PARTIALLY_PAID/PAID`**: SQL 05 đang ràng buộc `status='UNPAID'`, và Sprint 3 yêu cầu giữ snapshot/API Sprint 2. Các trường số gốc, cách tính, diện tích/giá, thời điểm/người phát hành cũng giữ nguyên. Thiết kế cột/bảng mới thuộc 3.2.1.

Theo mẫu contract, tiền trao đổi bằng chuỗi chính xác như `"300000"`, không có dấu phân cách/phần thập phân; Java dùng số thập phân chính xác, phía JavaScript không cộng trừ tiền bằng số thực. Tên trường dưới đây là tên **đề xuất trong sheet**, chưa thay cho contract Chấn/Dương/Thái Minh phải chốt:

| Ý nghĩa | Trường mẫu |
| --- | --- |
| Khoản cần ghi thu | `receivableId` |
| Request lần thu | `amountVndExact`, `clientRequestId`, `note` |
| Số gốc / tiền lần thu / tổng đã thu / còn nợ | `receivableAmountVndExact`, `paymentAmountVndExact`, `paidVndExact`, `remainingVndExact` |
| Số dư của chính thời điểm biên nhận | `paidAfterVndExact`, `remainingAfterVndExact` |
| Trạng thái thanh toán / giao dịch / biên nhận | `paymentStatus`, `paymentId`, `receiptCode` |

`receivableId` phải được lấy từ khoản đã phát hành, không cố định bằng `1` chỉ vì ví dụ. Mã căn A101 chưa đủ để phân biệt nhiều kỳ/loại phí. Giới hạn độ dài/giá trị và mã lỗi chi tiết được theo dõi ở [Q-S3-02](question-log.md#q-s3-02).

<a id="a101"></a>
## Bảng A101 cho PR và nghiệm thu sau triển khai

Điều kiện đầu: **A101 · kỳ `2026-10` · phí `DEMO-AREA` · 70 m² × 7.000đ/m² = 490.000đ**, đã phát hành, chưa ghi tiền. Bảng là **kết quả mong đợi**, chưa chạy API Sprint 3. Không cộng phí `DEMO-FIXED` 120.000đ hoặc khoản A102 vào cùng `receivableId` này.

| Bước | Vai trò / thao tác | HTTP dự kiến | Gốc | Đã thu sau bước | Còn nợ | paymentStatus | Giao dịch / biên nhận đã lưu |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| 0 | Đọc khoản ban đầu | Đọc thành công | 490.000 | 0 | 490.000 | UNPAID | 0 / 0 |
| 1 | Kế toán thu 300.000, `req-a101-01` | 201 | 490.000 | 300.000 | 190.000 | PARTIALLY_PAID | 1 / 1 |
| 2 | Gửi lại đúng lần thu 300.000 với `req-a101-01` | 409, trùng yêu cầu | 490.000 | 300.000 | 190.000 | PARTIALLY_PAID | Giữ 1 / 1; giao dịch cũ không đổi |
| 3 | Kế toán thử thu 200.000 với mã mới | 409, vượt nợ | 490.000 | 300.000 | 190.000 | PARTIALLY_PAID | Giữ 1 / 1 |
| 4 | Kế toán thu 190.000, `req-a101-02` | 201 | 490.000 | 490.000 | 0 | PAID | 2 / 2 |
| 5 | Thử thu thêm số dương với mã mới khi hết nợ | 409, vượt nợ còn lại bằng 0 | 490.000 | 490.000 | 0 | PAID | Giữ 2 / 2 |
| 6 | Đọc lại biên nhận lần 1, rồi lần 2 | Đọc thành công | 490.000 | Theo từng thời điểm | Lần 1: 190.000; lần 2: 0 | Theo từng thời điểm | Đúng hai biên nhận; không sửa bản lần 1 |

Các nhánh kiểm riêng, mỗi ca dùng trạng thái đầu nêu trong ca, không nối tiếp tùy ý vào bảng trên:

| Đầu vào / tình huống | Yêu cầu và dữ liệu sau |
| --- | --- |
| Thiếu/hết phiên; BQL gọi ghi 10.000đ khi còn nợ 190.000đ | Lần lượt 401/403; số giao dịch, biên nhận, đã thu và còn nợ không đổi. |
| Kế toán nhập rỗng, 0, -1, 1,5 VNĐ | 400 theo draft; không có lần thu mới, không tự làm tròn. |
| Hai request 300.000đ khác mã khi chưa thu | Một 201, một 409; đã thu 300.000đ, còn 190.000đ; một giao dịch/biên nhận. Nam kiểm đồng thời trên MySQL thật ở 3.3.2. |
| Yêu cầu hủy/sửa lần thu hợp lệ | **Pending**, chưa xác định hành vi/API; không giả lập xóa giao dịch rồi ghi lại. [Q-S3-01](question-log.md#q-s3-01). |

Sau lỗi kiểm lại **cả số dư, số dòng giao dịch/biên nhận và giá trị các hàng gốc**, không chỉ số lượng. Không coi lỗi mạng là chắc chắn chưa ghi: tra lịch sử, và nếu gửi lại cùng lần thu thì giữ `clientRequestId` để tránh tạo mã mới làm ghi hai lần.

## Bàn giao và tiêu chí tự rà 3.1.1

- Bốn tệp thuộc Huy: tài liệu này, [4 User Stories](user-stories.md), [3 Use Cases](use-cases.md), [Question Log](question-log.md). Đã dùng bộ mã câu của repo, không ghép theo số của tài liệu Word 14 câu.
- Chấn 3.1.2 nhận quy tắc/quyền và chốt JSON/mã lỗi; Dương 3.2.2 nhận story và ví dụ để chốt AC/biên nhận; Nam 3.3.1 nhận các mã để lập truy vết; Huấn 3.1.3 nhận quyền và luồng để dựng form. Công Minh 3.2.1 đối chiếu `receivableId`, khóa yêu cầu và snapshot. Đây là bàn giao theo tracker, không đổi phân công.
- Hiển duyệt phạm vi demo trước tích hợp ghi tiền. Mỗi quyết định cần ngày và link review/biên bản tại [Question Log](question-log.md#decision-record); cho đến lúc có bằng chứng vẫn Pending.
- Chưa chạy test thanh toán, HTTP/MySQL hoặc browser Sprint 3 trong việc soạn này; ví dụ tính tay không được báo PASS của API. Bảng ca/test quyền 3.1.4 thuộc đợt 2; chưa ghi hoàn thành việc đó.

<a id="br-ht3"></a>
## Quy tắc bổ sung sau khi chốt · HT3.01 · 11/12/2026

Người chốt: **Tạ Đức Hiển** · Nguồn: [Decision Log](decision-log.md). Cột "Đã chạy" ghi đúng hiện trạng `main` tại `b09dc12`; quy tắc chưa chạy là yêu cầu cho việc HT3 ghi bên cạnh, không phải chức năng đã có.

Ở bản ghép ngày 12/12/2026, API HT3.04 và giao diện HT3.08 thực hiện BR-S3-12 cho cả BQL và Kế toán. Xem [cách sử dụng](report-api.md#giao-diện-ht308) và [kết quả theo lớp của bản ghép](test-results.md#ht308-results).

| ID | Quy tắc | Kết quả / ngoại lệ | Quyết định | Đã chạy |
| --- | --- | --- | --- | --- |
| <a id="br-s3-06"></a>BR-S3-06 | **Phương thức thanh toán.** Mỗi lần thu phải có `paymentMethod` là `CASH` (tiền mặt) hoặc `TRANSFER` (chuyển khoản đã đối chiếu thủ công). Biên nhận và lịch sử hiển thị phương thức. | Thiếu hoặc giá trị khác: 400, không ghi. Ghi thu trên phần mềm không thay cho xác nhận ngân hàng. | [Q-S3-02](decision-log.md#q-s3-02) | Chưa · HT3.03, HT3.07 |
| <a id="br-s3-07"></a>BR-S3-07 | **Hủy lần thu.** Chỉ Kế toán hủy một lần thu đã ghi, lý do bắt buộc. Bản ghi gốc giữ nguyên; lưu bản ghi hủy gồm người hủy, thời điểm, lý do. Đã thu = tổng các lần thu **chưa bị hủy**. Biên nhận cũ vẫn mở được, có dấu ĐÃ HỦY. Muốn ghi đúng thì ghi một lần thu mới. | Lý do trống: 400. BQL: 403. Lần thu không tồn tại: 404. Hủy lần thứ hai: 409, dữ liệu không đổi. Hủy làm số còn nợ tăng lại đúng bằng số tiền lần đó. | [Q-S3-01](decision-log.md#q-s3-01) | Chưa · HT3.02, HT3.03, HT3.07 |
| <a id="br-s3-08"></a>BR-S3-08 | **Đóng kỳ.** Chỉ BQL đóng kỳ đang mở; lưu người và thời điểm đóng. Kỳ đã đóng không phát hành thêm và không sửa phạm vi. Ghi thu và hủy lần thu cho khoản của kỳ đã đóng vẫn được phép. Không mở lại kỳ. | Đóng kỳ đã đóng: 409. Kế toán đóng kỳ: 403. Phát hành hoặc sửa phạm vi kỳ đã đóng: 409, dữ liệu không đổi. | [Q-S2-04](decision-log.md#q-s2-04) | Chưa · HT3.02, HT3.03, HT3.07 |
| <a id="br-s3-09"></a>BR-S3-09 | **Làm tròn khi phát hành.** Số phải thu `per_m2` = diện tích × đơn giá, làm tròn HALF_UP về đồng, lưu số đã làm tròn trong snapshot. Khoản đã phát hành không bị tính lại. | A101: 70 × 7.000 = 490.000 đ. A102: 62,50 × 7.001 = 437.562,50 → 437.563 đ. | [Q-S2-03](decision-log.md#q-s2-03) | Chưa · code hiện báo lỗi với số lẻ; HT3.02, HT3.03 |
| <a id="br-s3-10"></a>BR-S3-10 | **Cư dân và chủ hộ.** BQL thêm, sửa họ tên, đánh dấu chủ hộ và đánh dấu chuyển đi (có ngày); không xóa cư dân. Mỗi căn có tối đa một chủ hộ đang ở. Phí vẫn tính theo căn hộ, không theo cư dân. | Tên trống: 400. Chủ hộ thứ hai đang ở: 409. Kế toán ghi: 403. Cư dân đã chuyển đi vẫn hiện trong lịch sử căn. | [Q-S2-07](decision-log.md#q-s2-07) | Chưa · HT3.02, HT3.05 |
| <a id="br-s3-11"></a>BR-S3-11 | **Tài khoản.** Chỉ BQL tạo tài khoản (vai trò BQL hoặc Kế toán), đặt lại mật khẩu, khóa và mở khóa. Không xóa tài khoản; BQL không tự khóa chính mình. Khóa tài khoản thu hồi phiên đang mở. | Tên đăng nhập trùng: 409. Kế toán gọi: 403. Tự khóa: 409. | [QĐ-02](decision-log.md#qd-02) | Một phần · khóa và thu hồi phiên đã có ở DB/auth; API quản lý chưa có · HT3.06 |
| <a id="br-s3-12"></a>BR-S3-12 | **Báo cáo kỳ và CSV.** Báo cáo theo kỳ có tổng phải thu, đã thu, còn nợ và số khoản theo `UNPAID`, `PARTIALLY_PAID`, `PAID`; lọc theo căn, loại phí, trạng thái. CSV xuất đúng bộ lọc đang chọn, UTF-8 có BOM, cột `Kỳ, Căn hộ, Loại phí, Phải thu, Đã thu, Còn nợ, Trạng thái`. Tổng CSV khớp màn hình và khớp tổng các dòng. | Kỳ không tồn tại: 404. Bộ lọc không khớp dòng nào: tổng bằng 0, CSV chỉ có dòng tiêu đề. Đọc không thay dữ liệu. | [QĐ-01](decision-log.md#qd-01) | Một phần · trang Khoản phải thu có tổng phải thu và lọc căn/phí; HT3.04, HT3.08 |

<a id="permission-matrix-final"></a>
## Ma trận quyền chính thức · 11/12/2026

Thay cho [ma trận đề nghị](#permission-matrix) ở trên. Nguồn: [Q-S2-06](decision-log.md#q-s2-06). Không có phiên hoặc phiên đã thu hồi: 401 với mọi thao tác trong bảng. Thao tác "Không" trả 403 và không đổi dữ liệu.

| Thao tác | BQL | Kế toán | Đã chạy |
| --- | --- | --- | --- |
| Quản lý tài khoản | Có | Không | Chưa · HT3.06 |
| Thêm, sửa diện tích, xóa căn hộ chưa dùng | Có | Không | Có |
| Thêm, sửa, chuyển đi cư dân | Có | Không | Chưa · HT3.05 |
| Tạo, sửa danh mục phí và đơn giá | Có | Không | Có |
| Tạo kỳ, sửa phạm vi kỳ | Có | Không | Có |
| Đóng kỳ | Có | Không | Chưa · HT3.03 |
| Xem trước và phát hành khoản phải thu | Có | Có | Có |
| Ghi thu | Không | Có | Có |
| Hủy lần thu | Không | Có | Chưa · HT3.03 |
| Xem căn hộ, cư dân, danh mục phí, kỳ, khoản phải thu, công nợ, lịch sử, biên nhận | Có | Có | Có |
| Xem báo cáo kỳ, xuất CSV, công nợ của một căn qua các kỳ | Có | Có | Chưa · HT3.04 |
