# Truy vết Sprint 3 · 3.3.1.b

Nguồn mã là [quy tắc BR-S3](https://github.com/chantrangcong0-boop/SE_Project/blob/bdd275a/docs/sprint-3/business-rules.md) và [AC-S3 đề xuất](https://github.com/chantrangcong0-boop/SE_Project/blob/bdd275a/docs/sprint-3/user-stories.md). Bảng dùng hậu tố, ví dụ BR **01** là BR-S3-01, AC **01.1** là AC-S3-01.1 và TC **05** là TC-S3-05. Mỗi TC có bước, fixture và expected trong [kế hoạch](test-plan.md). Nam chạy và cập nhật actual. Hiển duyệt 3.3.1, Công Minh rà 3.3.2.

| BR | AC | TC | Việc, chủ trì và nguồn PR | Actual / chứng cứ hoặc điều kiện chạy lại |
| --- | --- | --- | --- | --- |
| 01 | 01.1 | 05 | 3.1.1 Huy #18, 3.1.4 Huy, 3.1.2 Chấn #23, 3.1.3 Huấn #22 | HTTP 401 sau thu hồi/thiếu phiên, BQL 403. Chờ UI chỉ đọc |
| 02, 03, 05 | 01.2 | 01, 02, 04, 09 | 3.1.2 Chấn #23, 3.1.3 Huấn #22, 3.2.1 Công Minh #19, 3.2.3 Thái Minh #21, 3.2.4 Dương | HTTP 201 hai lần và MySQL khớp, 2 giao dịch. UI trang thật Pending |
| 03 | 01.3 | 06 | 3.1.2 Chấn #23, 3.1.4 Huy, 3.1.3 Huấn #22 | HTTP 400, dữ liệu giữ nguyên. Form độc lập đã rà |
| 03, 04 | 01.4 | 03 | 3.1.2 Chấn #23, 3.1.4 Huy, 3.1.3 Huấn #22 | HTTP 409 khi vượt 190.000 và khi đã hết nợ. Bảo toàn dữ liệu |
| 04 | 01.5 | 07 | 3.1.1 Huy #18, 3.1.2 Chấn #23 | Hai 409 DUPLICATE_PAYMENT_REQUEST. Giữ nguyên hàng đã ghi |
| 02 | 01.6 | 11 | 3.1.2 Chấn #23 | 404 khi ghi vào ID chưa phát hành |
| 04 | 01.7 | 08 | 3.1.1 Huy #18, 3.1.2 Chấn #23, 3.2.1 Công Minh #19, 3.3.2 Nam | Đã kiểm đồng thời trên MySQL thật, 201/409, một hàng 300.000 |
| 02, 03 | 02.1 | 01–04 | 3.2.1 Công Minh #19, 3.2.3 Thái Minh #21, 3.2.4 Dương | Ba mốc DB và GET của cả hai vai khớp; chờ UI hiển thị số dư |
| 02 | 02.2 | 01, 09 | 3.2.3 Thái Minh #21, 3.2.4 Dương | H2 kiểm A101/A102 và snapshot. MySQL kiểm snapshot A101 sau mọi bước |
| 01, 05 | 02.3 | 10 | 3.2.3 Thái Minh #21, quyền chung Chấn | Hai vai GET 200; thiếu phiên hoặc đã logout 401. Chưa đo expiry theo TTL |
| 02, 05 | 03.1 | 09 | 3.2.2/3.2.4 Dương, 3.2.3 Thái Minh #21 | H2 kiểm thứ tự cùng thời điểm; HTTP/MySQL đối chiếu đúng hai hàng. Chờ panel |
| 04, 05 | 03.2 | 01, 03, 10 | 3.1.2 Chấn #23, 3.2.3 Thái Minh #21 | HTTP/DB rỗng ban đầu, vẫn một dòng sau lần vượt nợ |
| 01, 02 | 03.3 | 10, 11 | 3.2.3 Thái Minh #21, quyền chung Chấn | HTTP 200 hai vai, thiếu/thu hồi phiên 401, ID thiếu 404 |
| 05 | 04.1 | 04, 09 | 3.2.2/3.2.4 Dương, 3.2.3 Thái Minh #21 | HTTP/DB xác nhận hai biên nhận giữ snapshot riêng sau tất toán |
| 02, 05 | 04.2 | 09 | 3.2.1 Công Minh #19, 3.2.3 Thái Minh #21, 3.2.4 Dương | Hai vai mở đúng ID, căn/kỳ/phí, số tiền, người ghi, thời điểm; đọc lại giữ dữ liệu |
| 01, 05 | 04.3 | 09–11 | 3.2.3 Thái Minh #21, quyền chung Chấn | Mở biên nhận theo ID từ lịch sử bằng cả hai vai. ID thiếu 404, thiếu/thu hồi phiên 401 |

Các kết quả HTTP và MySQL trong cột actual lấy từ lượt flow/race của bản ghép #19 + #21 + #22 + #23. [Log theo TC/SHA](../lich-su/sprint-3/tich-hop-a101-3.3.2-log.txt)

**Nguồn PR** · [#23 ghi thu và matcher](https://github.com/chantrangcong0-boop/SE_Project/pull/23) · [#18 quy tắc](https://github.com/chantrangcong0-boop/SE_Project/pull/18) · [#19 migration](https://github.com/chantrangcong0-boop/SE_Project/pull/19) · [#21 API đọc](https://github.com/chantrangcong0-boop/SE_Project/pull/21) · [#22 form](https://github.com/chantrangcong0-boop/SE_Project/pull/22). Các việc thiếu số PR trong bảng đang chờ đầu ra công khai. PR của Nam sẽ được điền sau khi có hướng dẫn push.

**Mỗi lần kiểm tiếp** · Bổ sung ngày, SHA, TC, lớp đã chạy, expected, actual và link log vào [sổ kết quả](../lich-su/sprint-3/tich-hop-a101-3.3.2.md). Hủy/sửa/hoàn tiền theo Q-S3-01 và điều kiện của kỳ đã đóng theo Q-S2-04 còn chờ quyết định phạm vi.

<a id="ht3-trace"></a>
## Bổ sung sau khi chốt · HT3.01 · 11/12/2026

Các [quyết định HT3.01](decision-log.md) và [AC đã chốt](user-stories.md#story-map-ht3) được nối với [ca TC-S3-12–31](test-plan.md#ht3-cases). Actual theo lớp nằm ở [kết quả HT3.08](test-results.md#ht308-results).

| BR | AC | TC | Việc và người phụ trách | Actual / chứng cứ |
| --- | --- | --- | --- | --- |
| 06 | [01.8](user-stories.md#ac-s3-01-8) | 12 | HT3.03 Chấn [#39](https://github.com/chantrangcong0-boop/SE_Project/pull/39), HT3.07 Huấn | [Thu và phương thức](test-results.md#ht308-other) |
| 07 | [05.1–05.4](user-stories.md#ac-s3-05-1) | 13–16 | HT3.02 Công Minh, HT3.03 Chấn [#39](https://github.com/chantrangcong0-boop/SE_Project/pull/39), HT3.07 Huấn, HT3.06 Huy | [Hủy và ghi lại](test-results.md#ht308-other) |
| 08 | [06.1–06.3](user-stories.md#ac-s3-06-1) | 17–19 | HT3.02 Công Minh, HT3.03 Chấn [#39](https://github.com/chantrangcong0-boop/SE_Project/pull/39), HT3.07 Huấn | [Đóng kỳ và quy tắc sau đóng](test-results.md#ht308-other) |
| 12 | [07.1–07.3](user-stories.md#ac-s3-07-1) | 20–22 | HT3.04 Thái Minh [#38](https://github.com/chantrangcong0-boop/SE_Project/pull/38), HT3.08 Tiến Nam | [Báo cáo, lọc và CSV](test-results.md#ht308-report) |
| 12 | [08.1–08.2](user-stories.md#ac-s3-08-1) | 23–24 | HT3.04 Thái Minh [#38](https://github.com/chantrangcong0-boop/SE_Project/pull/38), HT3.08 Tiến Nam | [Công nợ căn hộ](test-results.md#ht308-report) |
| 10 | [09.1–09.3](user-stories.md#ac-s3-09-1) | 25–27 | HT3.02 Công Minh, HT3.05 Dương | [Cư dân và chủ hộ](test-results.md#ht308-other) |
| 11 | [10.1–10.3](user-stories.md#ac-s3-10-1) | 28–30 | HT3.06 Huy | [Tài khoản](test-results.md#ht308-other) |
| 09 | [11.1](user-stories.md#ac-s3-11-1) | 31 | HT3.02 Công Minh [#35](https://github.com/chantrangcong0-boop/SE_Project/pull/35), HT3.03 Chấn | [Làm tròn phí](test-results.md#ht308-other) |
