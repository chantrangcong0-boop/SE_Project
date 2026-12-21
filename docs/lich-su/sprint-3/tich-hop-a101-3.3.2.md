# Kết quả tích hợp 3.3.2 · Nguyễn Danh Tiến Nam · 09/12/2026

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

**A101 đạt ở API và MySQL trên bản ghép thử.** Kế toán ghi 300.000 đ, còn 190.000 đ. Lệnh thu 200.000 đ bị từ chối và giữ nguyên giao dịch đầu. Ghi nốt 190.000 đ đưa số dư về 0. Hai vai đọc được đúng hai biên nhận. Ca ghi lặp và ca hai phiên ghi đồng thời đều đạt. Nghiệm thu trên trang thật còn chờ Huấn gắn form và panel lịch sử của Dương. [Log theo TC và SHA](tich-hop-a101-3.3.2-log.txt) · [Kế hoạch 11 TC](../../sprint-3/test-plan.md) · [Truy vết 16 AC](../../sprint-3/traceability.md)

## Tiến độ nhóm

Cả sáu sheet trong *Nhập môn CNPM.xlsx* đã được đọc. Bảng phân công Sprint 3 vẫn ghi “Chưa bắt đầu”. Khi đối chiếu các nhánh và PR trên GitHub ngày 09/12, main ở `4fde39d`. Trong lúc kiểm, Chấn bổ sung PR #23 và #24. Nam lấy lại nguồn, ghép #23 vào bản thử và chạy lại các ca bị chặn trước đó. Bảng dưới chỉ ghi đầu ra nhóm đã công bố hoặc Nam đã kiểm tại máy.

| Thành viên | Phần đã có | Điểm bàn giao |
| --- | --- | --- |
| Nguyễn Đức Huy · 3.1.1, 3.1.4 | [#18](https://github.com/chantrangcong0-boop/SE_Project/pull/18) draft có BR, US/AC, UC và Question Log. [CI](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48146681491) đạt | Chưa thấy PR test quyền riêng 3.1.4. Các ca quyền của Nam đã chạy ở lớp HTTP |
| Trang Công Chấn · 3.1.2 | [#23](https://github.com/chantrangcong0-boop/SE_Project/pull/23) có API ghi, contract v0, matcher cho cả ba GET và test giao dịch. [CI của #23](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48306855390) đạt | Nam đã đối chiếu với #19, #21 trên MySQL. [#24](https://github.com/chantrangcong0-boop/SE_Project/pull/24) đổi cách chọn chiến lược tính phí, nằm ngoài bản ghép thanh toán này |
| Nguyễn Văn Huấn · 3.1.3, 3.3.4 | [#22](https://github.com/chantrangcong0-boop/SE_Project/pull/22) có form và 11 test logic. [CI](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48289069871) đạt | Form còn độc lập. Nam đã rà 3.1.3.a. Chờ điểm gắn vào trang, gói 3.3.4 và URL được duyệt |
| Đoàn Công Minh · 3.2.1 | [#19](https://github.com/chantrangcong0-boop/SE_Project/pull/19) có migration 08, fixture 09 và kiểm DB. [CI](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48243547333) đạt. [#20](https://github.com/chantrangcong0-boop/SE_Project/pull/20) chuẩn bị phương án demo 3.3.5 | Nam đã dựng lại DB và chạy ca ghi đồng thời; chờ Công Minh rà 3.3.2 |
| Trần Thái Minh · 3.2.3 | [#21](https://github.com/chantrangcong0-boop/SE_Project/pull/21) có GET công nợ, lịch sử và biên nhận, dựa trên #19 | Sau khi ghép matcher #23, cả ba GET hoạt động với phiên thật của hai vai |
| Lưu Thùy Dương · 3.2.2, 3.2.4 | Chưa thấy PR AC/contract biên nhận hoặc component lịch sử | Cần AC chính thức để đối chiếu ma trận và panel để Huấn gắn |
| Tạ Đức Hiển · 3.3.3 | Contract #23 ghi nhận xác nhận phạm vi demo và quyền ghi. Chưa thấy PR Review 3, SHA increment cuối hoặc gói được duyệt | Nam bàn giao log tại đây để Hiển rà. Khi có biên bản/gói/URL, Nam kiểm chéo theo 3.3.3–4 |
| Nguyễn Danh Tiến Nam · 3.3.1–2 | Kế hoạch, fixture, truy vết, runner, log chạy thật; đã rà form, kiểm quyền, ghi/đọc, từ chối, lặp và đồng thời | 3.3.1 sẵn sàng cho Hiển rà. 3.3.2 đã kiểm API/MySQL; bước thao tác thanh toán trên trang thật còn Pending |

**Phạm vi quyết định.** Question Log ở #18 còn ghi Pending cho quyền, định danh và xử lý lặp. Contract #23 ghi người yêu cầu xác nhận Hiển đã duyệt phạm vi **demo** cho khoản đã phát hành và quyền ghi. Nam dùng hành vi v0 ở #23 để kiểm bản thử. Huy và Hiển đối chiếu hai nguồn khi cập nhật Question Log; các kết quả dưới đây không tự đóng Q-S2-06/07, Q-S3-01/02/03 hay chính sách kỳ đóng. [Question Log tại bdd275a](https://github.com/chantrangcong0-boop/SE_Project/blob/bdd275a/docs/sprint-3/question-log.md) · [Contract tại 24d9ec7](https://github.com/chantrangcong0-boop/SE_Project/blob/24d9ec7/docs/sprint-3/payment-api.md)

<a id="evidence"></a>
## Bản ứng viên và minh chứng

- **Bản đầu** dùng nguồn `023a396` của #21 (đã chứa #19 `f3fb2d8`) và thư mục form từ #22 `9ae1b20`. Hai vai xem được A101 qua màn thật. GET công nợ và lịch sử trả 403 cho cả hai vai, probe thoát 2. Backend verify 87/87.
- **Bản chạy nghiệm thu kỹ thuật** thêm đúng năm tệp thay đổi của #23 `24d9ec7` vào bản sao trên. Đây là tổ hợp SHA cục bộ, chưa có merge commit/CI chung. Backend verify **91/91**, gồm 4 test API đọc và 4 test API ghi; các test Maven dùng H2. Frontend **49/49**, lint và build API mode đạt.
- Windows, JDK 25, Node 26.13.1, Chrome 158 và MySQL 8.4.13. Mỗi chế độ chạy trên datadir, cổng loopback và bộ mật khẩu mới. Nạp 01 → 02 → 05 → 06 → 07 → 08 → tài khoản demo → 09. Backend dùng SELECT để đọc, UPDATE trên bảng kỳ–phí để khóa và INSERT trên bảng thanh toán để ghi. Sau mỗi lượt, runner dừng tiến trình và thu dọn DB riêng.
- Baseline Sprint 1–2 dùng SHA riêng `168e4fb`. Kết quả baseline là minh chứng bàn giao cũ; các lượt Sprint 3 không dùng DB hay runner HT.07. [Review 2](../../sprint-2/sprint-review.md) · [CI baseline](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/47763498680)

| TC | Thao tác trên bản đã thêm #23 | Actual |
| --- | --- | --- |
| 01 | Đăng nhập bằng Chrome với từng vai, chọn kỳ 2026-10, xem A101 và DEMO-AREA; đọc snapshot và đếm DB | PASS. Hai vai cùng thấy 490.000 đ trên trang. DB khởi đầu 0 giao dịch |
| 02, 03, 04 | POST 300.000 → thử 200.000 → POST 190.000 → thử thêm 1 đ | PASS HTTP/MySQL. Mã lần lượt 201, 409 PAYMENT_EXCEEDS_BALANCE, 201, 409. Số giao dịch 1 → 1 → 2 → 2. Còn nợ 190.000 → 190.000 → 0 → 0 |
| 05, 06, 11 | Ghi bằng phiên thiếu/đã thu hồi/BQL, thử tiền thiếu/rỗng/0/âm/lẻ/sai kiểu và ID không tồn tại | PASS. Phiên thiếu/thu hồi 401, BQL 403, tiền sai 400, ID thiếu 404. Sau từ chối, snapshot và số dư được đọc lại |
| 07 | Sau khi đã thu 300.000, gửi lại cùng mã với 300.000 rồi với 1 đ | PASS. Hai 409 DUPLICATE_PAYMENT_REQUEST, đúng một hàng, giữ tiền và biên nhận cũ |
| 08 | Hai phiên Kế toán cùng gửi 300.000 đ cho một khoản mới, hai mã khác nhau | PASS trên MySQL riêng. Một 201 và một 409, một giao dịch 300.000, còn 190.000 |
| 09, 10 | BQL và Kế toán GET lại số dư, lịch sử và biên nhận sau từng mốc. Thiếu phiên hoặc đã logout thử đọc | PASS HTTP/MySQL. Hai ID và hai mã biên nhận riêng. Biên nhận đầu lưu 300.000/còn 190.000, biên nhận sau 190.000/còn 0. Hai vai đọc 200; thiếu/thu hồi phiên 401. Chưa đo hết hạn TTL tự nhiên |
| 02–05, 09–10 trên trang khoản phải thu | Ghi qua form trên trang, mở hai biên nhận từ panel và đổi vai | **Pending UI.** Bản #22 chỉ có component form. Bằng chứng API/DB và form độc lập được ghi riêng |

Lượt diễn tập fixture SQL cũng kiểm số dư sau hai hàng tổng hợp rồi rollback về 0 trước khi chạy giao dịch thật. Hai biên nhận của luồng HTTP có `paymentId` 3 và 4 ở lượt này. Runner tra ID động; khoảng trống AUTO_INCREMENT sau rollback là bình thường. [Log trước và sau ghép #23, flow, race](tich-hop-a101-3.3.2-log.txt)

<a id="form"></a>
### Rà form 3.1.3.a

Nam mở riêng `PaymentFormDialog` của #22 bằng Vite và Playwright/Chrome, dùng fixture A101 còn 490.000 đ. Với từng giá trị rỗng, `0`, `-1`, `490001`, nhấn **Xác nhận thu** hiện lỗi và số lần gọi callback vẫn bằng 0. Với `300000`, callback nhận đúng chuỗi tiền một lần và dialog đóng. Test Node của form cũng kiểm chuỗi 300.000 → chặn 200.000 → 190.000 theo số dư đầu vào. Huấn cần đối chiếu giới hạn chuỗi 30 chữ số ở form với giới hạn 18 chữ số ở #23 khi nối trang.

<a id="blockers"></a>
## Điều kiện kiểm phần còn lại

| Mục | Expected và hiện trạng | Đầu mối |
| --- | --- | --- |
| 3.1.3.b, 3.2.4 | Ở A101, Kế toán ghi hai lần bằng form trên trang; BQL chỉ xem; chọn mỗi dòng để mở đúng biên nhận. Trang ứng viên chỉ hiển thị khoản đã phát hành. #22 chưa gắn form; chưa thấy panel hoặc adapter của Dương | Dương bàn giao component đọc và AC 3.2.2. Huấn gắn form/panel. Nam chạy lại mục UI của [test plan](../../sprint-3/test-plan.md) trên fixture mới |
| 3.3.3, 3.3.4 | Cần Review 3, SHA cuối, gói kỹ thuật và URL demo được duyệt để Nam kiểm chéo bằng phiên riêng | Hiển chốt phiên bản/môi trường. Huấn bàn giao gói. Nam đối chiếu log với bản cuối |
| 3.3.1, 3.3.2 | Đã có bản local và minh chứng. Chưa có PR/CI của nhánh Nam | Hiển rà kế hoạch, Công Minh rà kết quả sau khi có hướng dẫn push |

## Tái hiện

Dùng thư mục thử mới. Xuất `git archive 023a396` vào đó, chồng `frontend/src/components/payment` từ `9ae1b20`, rồi chồng các đường dẫn liệt kê bởi `git diff --name-only 4fde39d...24d9ec7` từ đúng commit `24d9ec7`. Đặt `$candidate` tới thư mục đó. Build trong thư mục tương ứng của ứng viên:

```powershell
Push-Location "$candidate/backend"
.\mvnw.cmd -B verify
Pop-Location
Push-Location "$candidate/frontend"
npm.cmd ci --no-audit --no-fund
npm.cmd test
npm.cmd run lint -- --deny-warnings
$env:VITE_APARTMENT_DATA_SOURCE='api'
npm.cmd run build
Pop-Location
```

Từ gốc nhánh Nam, dùng Python 3, Node và MySQL Server/client 8.4. Đặt `$mysqlBin` tới thư mục chứa mysql và mysqld. Nếu Playwright hoặc Chrome nằm ngoài vị trí mặc định, đặt `PLAYWRIGHT_MODULE` tới module Playwright và `CHROMIUM_EXECUTABLE` tới trình duyệt.

```powershell
python -B tests/api/probe_sprint3_local.py $candidate --mysql-bin $mysqlBin --mode flow
python -B tests/api/probe_sprint3_local.py $candidate --mysql-bin $mysqlBin --mode race
```

Hai lệnh trên đã chạy với mã thoát 0. Mỗi lệnh dựng một DB mới, kiểm màn thật bằng hai vai, rồi thực hiện kịch bản HTTP và đọc lại dữ liệu qua MySQL. Để kiểm riêng điều kiện ban đầu, dùng `--mode probe`. Mã 2 kèm PENDING chỉ ra bước đọc chưa đủ điều kiện. [Runner dựng môi trường](../../../tests/api/probe_sprint3_local.py) · [Runner HTTP/MySQL](../../../tests/api/sprint3_payments.py) · [Kiểm màn khoản phát hành](../../../tests/api/sprint3-issued-browser.mjs)

## Cập nhật kiểm thử trên bản ghép HT3.08

Ngày 12/12/2026, chạy lại 3.3.2 trên `d3b65c6` và diff HT3.08. API, MySQL và Chrome khớp luồng A101 **490.000 → 190.000 → 0 đ**. Ca vượt nợ và gửi lặp giữ nguyên dữ liệu. Ca gửi đồng thời có một 201 và một 409. [Lệnh, kết quả và giới hạn xác minh](../../sprint-3/test-results.md#ht308-results)
