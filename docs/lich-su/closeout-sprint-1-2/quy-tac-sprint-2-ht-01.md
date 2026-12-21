# HT.01 · Hồ sơ quy tắc Sprint 2

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Người phụ trách: **Nguyễn Đức Huy**. Người rà chính: **Tạ Đức Hiển**; **Lưu Thùy Dương** rà định danh và khóa dữ liệu. Ngày lập và chạy kiểm: **06/12/2026**, giờ Việt Nam (UTC+7).

Hồ sơ thực hiện [HT.01, dòng 5 và các bước dòng 26–28](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=1791368251&range=A26:M28) trong tab **Hoàn thiện trước mắt** của nhóm. Phạm vi là ghi đúng hiện trạng Sprint 2 và chuyển câu hỏi cần quyết định; triển khai thanh toán Sprint 3 thuộc việc tiếp theo.

## 1. Phiên bản và cách đọc trạng thái

- Nhánh làm việc: `docs/ht-01-policy-huy`, tạo từ `origin/main`.
- Mốc đối chiếu của sheet: `1c86dc7`.
- **Mã nguồn thực tế đã kiểm:** [`e806428c6a22d6218dc3cecaad03f85d5628ede6`](https://github.com/chantrangcong0-boop/SE_Project/commit/e806428c6a22d6218dc3cecaad03f85d5628ede6). Đây là SHA của ứng dụng được chạy, không phải SHA của commit tài liệu HT.01 sẽ tạo sau.
- So với `1c86dc7`, các đường dẫn billing backend, SQL 05/06 và Question Log không có diff tại mốc kiểm. Kết quả mới bên dưới vẫn gắn SHA thực tế, không lấy kết quả lịch sử thay cho lần chạy này.
- **PASS** chỉ là hành vi đã kiểm được. **Pending** là quy tắc nghiệp vụ chưa được người có thẩm quyền xác nhận. Cả bảy câu trong [Question Log của repo](../../sprint-2/question-log.md) vẫn **Pending**.
- Phần soạn và tự kiểm HT.01.1–.2 đã có đầu ra cục bộ. HT.01.3 chỉ hoàn tất khi có Draft PR truy cập được. Trạng thái `Hoàn thành` trên sheet cần reviewer đối chiếu và có link; tài liệu này không tự xác nhận đã nộp hoặc đã duyệt.

## 2. Bảng đủ bảy câu hỏi của repo

Các mã dưới đây lấy từ repo. Cột “việc nhận” là bàn giao câu hỏi khi triển khai Sprint 3, không phải quyết định mới đã được duyệt.

| ID | Câu hỏi cần quyết định | Bản demo tại SHA đã kiểm | Nguồn và minh chứng | Trạng thái quyết định | Việc tiếp nhận |
| --- | --- | --- | --- | --- | --- |
| Q-S2-01 | Loại phí nào thu thật, ai chịu từng khoản, thu một lần hay theo kỳ? | Hai phí tổng hợp `DEMO-AREA` (`per_m2`) và `DEMO-FIXED` (`fixed`). Căn áp dụng được gán rõ theo kỳ–phí; fixture không chứng minh danh mục phí thật hay người chịu phí thật. | [Câu gốc](../../sprint-2/question-log.md#q-s2-01), [seed demo](../../../database/06_seed_sprint2_demo.sql), [công thức](../../../backend/src/main/java/com/example/backend/billing/FeeCalculation.java); MySQL M02/M03 trong [bằng chứng](evidence/HT-01-mysql-2026-12-06.json). | **Pending** · đã kiểm hành vi demo. | [3.1.1](#sprint3-311) nhận phần xác định khoản được ghi thu; danh mục/đối tượng phí thật tiếp tục ở Question Log nếu không ảnh hưởng trực tiếp thanh toán. |
| Q-S2-02 | Phát hành 20/10 khi giá đổi 15/10 dùng giá nào? Thiếu hoặc nhiều giá hiệu lực xử lý ra sao? | Chọn giá theo **ngày phát hành ở `Asia/Ho_Chi_Minh`**, không lấy ngày đầu kỳ: `effective_from <= ngày < effective_to`, mốc cuối có thể null. Ví dụ trên lấy giá hiệu lực ngày 20/10. Thiếu giá trả `409 RATE_NOT_EFFECTIVE`; hai giá trả `409 RATE_AMBIGUOUS`. Lưu đơn giá/diện tích/cách tính vào snapshot khoản đã phát hành. | [Câu gốc](../../sprint-2/question-log.md#q-s2-02), [ReceivableService](../../../backend/src/main/java/com/example/backend/billing/ReceivableService.java), [test tc208/tc212](../../../backend/src/test/java/com/example/backend/billing/ReceivableApiTest.java); MySQL M08/M10/M11. Ca chồng giá được chèn trực tiếp bởi admin vào DB thử để kiểm nhánh lỗi, API tạo giá có kiểm chống chồng khoảng. | **Pending** · đã kiểm demo, chưa duyệt mốc chọn giá nghiệp vụ. | [3.1.1](#sprint3-311) xác nhận ghi thu dùng số tiền đã phát hành; [3.2.1](#sprint3-321) bảo toàn snapshot. Quyết định đổi mốc tính giá vẫn theo dõi tại câu gốc. |
| Q-S2-03 | Diện tích pháp lý hay diện tích đang lưu? A102 ra 437.562,50đ thì làm tròn thế nào? | Đọc `apartments.area_m2`. `per_m2 = diện tích × đơn giá`; `fixed = đơn giá`. `RoundingMode.UNNECESSARY` yêu cầu số nguyên VNĐ, chưa có cách làm tròn. Preview đưa A102 vào `issues` ở `amountVnd`; issue trả `409 INVALID_RECEIVABLES` và không ghi cả đợt. | [Câu gốc](../../sprint-2/question-log.md#q-s2-03), [FeeCalculation](../../../backend/src/main/java/com/example/backend/billing/FeeCalculation.java), [test tc209](../../../backend/src/test/java/com/example/backend/billing/ReceivableApiTest.java); [phép tính và kết quả](#a102), MySQL M09. | **Pending** · đã kiểm chặn tiền lẻ; chưa chốt nguồn diện tích/làm tròn. | [3.1.1](#sprint3-311) nhận phần đơn vị tiền và số tiền hợp lệ khi ghi thu; [3.2.1](#sprint3-321) đối chiếu kiểu dữ liệu. Không tự chọn làm tròn trong HT.01. |
| Q-S2-04 | Kỳ theo tháng hay tùy chọn? Có tính ngày cuối? Ai sửa/đóng/mở lại kỳ, khi nào phát hành? | Kỳ tháng lịch, mã tháng duy nhất, từ ngày đầu tháng đến trước ngày đầu tháng kế tiếp. Chỉ kỳ `OPEN` và phí active được phát hành. BQL sửa **phạm vi phí/căn** của kỳ đang mở và chưa có khoản phát hành nào; dùng `scopeVersion` chống lưu bản cũ. Có `CLOSED` trong schema, chưa có API đóng/mở lại/phê duyệt kỳ. | [Câu gốc](../../sprint-2/question-log.md#q-s2-04), [BillingConfigService](../../../backend/src/main/java/com/example/backend/billing/BillingConfigService.java), [SQL 05](../../../database/05_sprint2_receivables.sql), [JUnit](evidence/HT-01-junit-2026-12-06.json) các ca scope; MySQL M07 xác nhận `PERIOD_SCOPE_LOCKED`. | **Pending** · không suy ra có chức năng đóng/mở kỳ chỉ từ enum. | [3.1.1](#sprint3-311) nhận điều kiện kỳ ảnh hưởng ghi thu. Quy trình sửa/đóng/mở lại phí cũ giữ Pending; [3.2.1](#sprint3-321) chỉ thiết kế sau quyết định liên quan. |
| Q-S2-05 | Căn trống/mới bàn giao/đổi giữa kỳ có tính không? Ai chốt danh sách, vào lúc nào? | Chỉ tính căn trong `billing_targets` của cặp kỳ–phí; không tự suy ra từ số cư dân hay tình trạng trống. B201 tồn tại nhưng không nằm trong phạm vi seed nên không phát sinh khoản. Cặp không có căn trả `409 NO_BILLING_TARGETS`. | [Câu gốc](../../sprint-2/question-log.md#q-s2-05), [seed](../../../database/06_seed_sprint2_demo.sql), [ReceivableService](../../../backend/src/main/java/com/example/backend/billing/ReceivableService.java), MySQL M05. | **Pending** · chưa chốt quy tắc căn trống/bàn giao/phân bổ giữa kỳ. | [3.1.1](#sprint3-311) nhận phạm vi khoản được thanh toán; các chính sách phí không trực tiếp ảnh hưởng ghi thu tiếp tục ở Question Log. |
| Q-S2-06 | Ma trận cuối cho lập/sửa kỳ, phê duyệt, phát hành, hủy? Kế toán có được sửa cấu hình không? | BQL ghi cấu hình và sửa phạm vi kỳ theo điều kiện Q04. Kế toán chỉ đọc cấu hình. **Cả BQL và Kế toán được preview, phát hành và tra cứu khoản**. Thiếu phiên trả 401, sai quyền trả 403. Chưa triển khai phê duyệt, hủy/phát hành lại, đóng/mở kỳ hay ghi nhận tiền thanh toán. | [Câu gốc](../../sprint-2/question-log.md#q-s2-06), [SecurityConfig](../../../backend/src/main/java/com/example/backend/security/SecurityConfig.java), [ma trận bên dưới](#quyen), tc206/tc214 trong [JUnit](evidence/HT-01-junit-2026-12-06.json); MySQL M02/M06. | **Pending** · quyền demo có bằng chứng; quyền ghi tiền Sprint 3 chưa được suy ra từ quyền phát hành. | **[3.1.1](#sprint3-311)**: Huy soạn ma trận ghi thu, Hiển duyệt. [3.2.1](#sprint3-321) nhận yêu cầu lưu người/thời điểm ghi và liên kết dữ liệu khi đã chốt. |
| Q-S2-07 | Khóa theo hộ hay căn hộ? Khóa cả cặp kỳ–phí sau đợt đầu? Gọi lại trả cũ hay lỗi? | Demo dùng **`(billing_period_id, fee_type_id, apartment_id)`**, không có hộ trong khóa. Issue khóa giao dịch theo kỳ → phí → cặp kỳ–phí và phát hành toàn bộ tập; nếu cặp đã có khoản thì trả `409 ALREADY_ISSUED`, không tạo thêm/ghi đè. Cùng cặp gọi đồng thời: một 201, một 409. DB còn có UNIQUE chống trùng. | [Câu gốc](../../sprint-2/question-log.md#q-s2-07), [SQL 05](../../../database/05_sprint2_receivables.sql), [ReceivableService](../../../backend/src/main/java/com/example/backend/billing/ReceivableService.java), [kiểm chống trùng](#chong-trung); MySQL M02/M04 và tc204/tc205. | **Pending** · đã kiểm khóa kỹ thuật demo; định danh nghiệp vụ và chính sách retry cuối chưa duyệt. | **[3.1.1](#sprint3-311)** chốt định danh khoản, quyền và ghi lặp; **[3.2.1](#sprint3-321)** nhận quyết định trước khi cố định FK/khóa migration. Không dùng khóa căn hộ để mặc nhiên chốt chính sách hộ. |

## 3. A101, tiền lẻ và dữ liệu đã phát hành

### 3.1 A101: tính tay, API và MySQL khớp nhau

Fixture [SQL 06](../../../database/06_seed_sprint2_demo.sql): kỳ `2026-10`, phí `DEMO-AREA`, A101 diện tích `70.00 m²`, giá `7.000 đ/m²`.

```text
A101: 70,00 m² × 7.000 đ/m² = 490.000 đ
A102: 62,50 m² × 7.000 đ/m² = 437.500 đ
Tổng riêng đợt DEMO-AREA: 490.000 + 437.500 = 927.500 đ
```

MySQL M03 đọc trực tiếp: `101 | 70.00 | 7000 | 490000 | UNPAID` và `102 | 62.50 | 7000 | 437500 | UNPAID`. API preview không ghi dòng; issue thành công lưu hai khoản. Xem [log HTTP](evidence/HT-01-http-smoke-2026-12-06.txt) và [JSON MySQL](evidence/HT-01-mysql-2026-12-06.json).

Smoke còn phát hành **DEMO-FIXED 120.000đ cho A101** trong cùng kỳ: khi đó tổng **tất cả phí** của kỳ là **1.047.500đ**, riêng A101 cả hai phí là **610.000đ**. Số **490.000đ** chỉ là khoản phí diện tích A101; **927.500đ** chỉ là tổng đợt diện tích, không phải tổng kỳ sau mọi thao tác smoke.

Snapshot gồm cách tính, diện tích (null với fixed), đơn giá/rate, tiền, người phát hành, thời điểm UTC và `UNPAID`. M08 sửa diện tích hiện tại A101 từ 70 thành 72 bằng API BQL: khoản cũ vẫn 70/490.000, toàn bộ hàng receivables giữ nguyên; sau ca đã trả diện tích về 70. `UNPAID` là trạng thái khoản phải thu, không phải bằng chứng đã ghi tiền thanh toán.

<a id="a102"></a>
### 3.2 A102: chưa tự quyết định làm tròn

```text
62,50 m² × 7.001 đ/m² = 437.562,50 đ
```

Ca M09 dùng **phí thử riêng `HT01-FRACTION`**, kỳ `2026-12`, hai căn A101/A102, không sửa phí seed đã phát hành. Preview trả A101 hợp lệ `490.070đ`, A102 trong `issues` với `field=amountVnd`. `totalVnd=490070` khi preview có lỗi chỉ cộng các dòng hợp lệ, không phải tổng có thể phát hành.

Phát hành trả **409 `INVALID_RECEIVABLES`**; SQL đếm khoản của kỳ thử bằng **0**. A101 cũng không bị ghi một phần. Demo không làm tròn thành 437.562 hoặc 437.563; quyết định đó vẫn ở Q-S2-03.

<a id="chong-trung"></a>
### 3.3 Chống trùng và giữ bản gốc

| Tầng kiểm | Thao tác thực tế | Kết quả ngày 06/12/2026 |
| --- | --- | --- |
| HTTP đồng thời | BQL và Kế toán cùng issue `(periodId=1, feeTypeId=1)` trên seed mới | Một **201**, một **409 `ALREADY_ISSUED`**; chỉ 2 khoản cho A101/A102. |
| HTTP gọi lại | Kế toán issue lại đúng cặp, rồi GET danh sách | **409 `ALREADY_ISSUED`**; danh sách bằng hệt bản gốc, gồm ID, số tiền, thời điểm và người phát hành. |
| MySQL UNIQUE | INSERT bản sao A101, bỏ ID tự tăng nhưng giữ cặp kỳ–phí–căn | **1062**, khóa `receivables.uq_receivables_target`; không có thêm khoản. SHA-256 của toàn bộ hàng receivables trước/sau bằng nhau, ghi tại M04. |
| Tách kỳ/phí | Phát hành phí fixed cùng kỳ và phí diện tích ở kỳ khác | Được phép trong smoke; chống trùng không chặn mọi khoản của một căn ở mọi kỳ/phí. |

Khóa duy nhất ở mức từng khoản và khóa giao dịch ở mức phát hành là hai lớp khác nhau. Code còn khóa hàng kỳ trước, vì vậy các lần issue khác phí trong cùng kỳ có thể phải chờ nhau; hồ sơ không khẳng định chúng chạy song song độc lập. Khi có một khoản trong cặp kỳ–phí, demo từ chối phát hành lại cả cặp; không hỗ trợ bù thêm căn, hủy hay phát hành lại sau hủy.

<a id="quyen"></a>
## 4. Ma trận quyền dùng để Hiển/Dương đối chiếu

Ma trận này ghi **quyền demo**, chưa phải phê duyệt nghiệp vụ cuối. Nguồn: [SecurityConfig tại SHA đã kiểm](https://github.com/chantrangcong0-boop/SE_Project/blob/e806428c6a22d6218dc3cecaad03f85d5628ede6/backend/src/main/java/com/example/backend/security/SecurityConfig.java#L84-L96).

| Thao tác | BQL | Kế toán | Giới hạn hiện tại |
| --- | --- | --- | --- |
| Đọc loại phí, giá, kỳ | Có | Có | Cần phiên hợp lệ. |
| Tạo/sửa loại phí, đơn giá; tạo kỳ | Có | Không, 403 | Đầu vào phải qua validation; mã/cách tính và giá đã dùng có ràng buộc. |
| Sửa phạm vi loại phí/căn của kỳ | Có | Không, 403 | Kỳ OPEN, chưa phát hành khoản nào, `scopeVersion` còn đúng. |
| Xem trước tính phí | Có | Có | Chỉ đọc; lỗi tiền lẻ hiển thị từng căn. |
| Phát hành khoản phải thu | Có | Có | Cả đợt hợp lệ, không trùng; không đồng nghĩa quyền ghi nhận tiền. |
| Tra cứu khoản phải thu theo kỳ | Có | Có | Đọc snapshot đã lưu. |
| Phê duyệt, đóng/mở lại kỳ, hủy/phát hành lại | Chưa triển khai | Chưa triển khai | Còn chờ quyết định Q04/Q06/Q07 và câu hủy riêng của tài liệu đầu vào. |
| Ghi nhận thanh toán, đối chiếu tiền | Sprint 3 | Sprint 3 | Ma trận và xử lý yêu cầu lặp do 3.1.1 chốt trước khi triển khai. |

## 5. Đối chiếu tài liệu đầu vào 14 câu

[Bản phân tích Sprint 2 của Huy trên Drive](https://drive.google.com/file/d/1RLEqkRaEo1HOREkGm90Ds92pP5I_OwuW/view) là nguồn đầu vào. Mã câu của tài liệu đó không đồng nhất nội dung với bộ bảy mã trong repo. HT.01 dùng **bảy mã repo** như sheet yêu cầu.

| Mã trong tài liệu đầu vào | Nơi theo dõi trong repo/HT.01 |
| --- | --- |
| Q-S2-11 và Q-S2-12 | Phần quyền, phê duyệt và phát hành của Q-S2-06. |
| Q-S2-13 | Định danh/chống trùng ở Q-S2-07. |
| Q-S2-14 | Hủy/phát hành lại được theo dõi riêng; liên quan giới hạn Q06/Q07, chưa triển khai. |
| Q-S2-01…07 trong tài liệu đầu vào | Không ghép theo số thứ tự; cần đối chiếu nội dung từng câu. |

Mapping này đã được [Question Log của repo](../../sprint-2/question-log.md) ghi nhận. Không sao chép 14 dòng rồi coi đã hoàn thành yêu cầu bảng bảy câu.

## 6. Bàn giao câu hỏi sang Sprint 3

<a id="sprint3-311"></a>
### 6.1 Việc 3.1.1 · Quy tắc ghi thu và quyền

[Mở việc 3.1.1 trên sheet, dòng 14](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=30612053&range=A14:J14). Huy soạn quyết định/BR/AC, Hiển duyệt phạm vi.

1. **Q07 – định danh khoản:** xác nhận demo ghi thu vào khoản của căn hay hộ. Nếu đổi sang hộ, ghi rõ ảnh hưởng dữ liệu cũ và chuyển 3.2.1 trước khi cố định khóa. Tách lỗi phát hành lặp của Sprint 2 khỏi chính sách ghi tiền lặp Sprint 3; chưa mặc nhiên áp dụng cùng một cách trả lỗi.
2. **Q06 – quyền ghi tiền:** xác định ai ghi thu, ai đọc/đối chiếu, ai được sửa/hủy nếu có. Việc Kế toán được phát hành trong demo không tự cấp mọi quyền thanh toán.
3. **Q02/Q03 – số tiền:** xác nhận khoản đã phát hành dùng snapshot, đơn vị tiền/số tiền hợp lệ và cách đối chiếu. Không tính lại 490.000đ theo diện tích hay giá mới khi ghi thu nếu chưa có quyết định thay đổi nghiệp vụ.
4. **Q01/Q04/Q05 – điều kiện áp dụng:** chỉ đưa vào quyết định ghi thu phần ảnh hưởng trực tiếp khoản nào/kỳ nào được thanh toán. Các câu phí cũ còn lại tiếp tục Pending, có người theo dõi trong Question Log.

Đầu ra cần có người xác nhận, ngày, nguồn, trạng thái và ví dụ A101; HT.01 chỉ chuẩn bị căn cứ này. Việc **3.1.4** kiểm thử quyền/số tiền cũng thuộc Huy nhưng bắt đầu sau khi có contract ghi thu, không gộp vào kết quả kiểm Sprint 2 ở đây.

<a id="sprint3-321"></a>
### 6.2 Việc 3.2.1 · Thiết kế và migration MySQL

[Mở việc 3.2.1 trên sheet, dòng 18](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=30612053&range=A18:J18). **Đoàn Công Minh phụ trách**, đối chiếu cùng Dương; Huy bàn giao quy tắc, không nhận thay việc migration.

- Nhận kết luận định danh Q07 từ 3.1.1 trước khi chốt liên kết/khóa thanh toán.
- Giữ schema/seed Sprint 1–2 và snapshot khoản đã phát hành; dùng DB thử Sprint 3 riêng để kiểm nâng cấp.
- Thiết kế lưu liên kết khoản phải thu, số tiền, thời điểm và người ghi theo quy tắc đã duyệt. Không sửa khóa/cho phép trạng thái thanh toán trực tiếp trong SQL 05 chỉ để “đóng” câu Pending.

## 7. Kết quả tự kiểm và giới hạn

| Kiểm tra đã thực hiện | Môi trường và cách kiểm | Kết quả / bằng chứng |
| --- | --- | --- |
| Công thức và API billing | JDK 25.0.5; tại `backend`: `.\mvnw.cmd -B "-Dtest=FeeCalculationTest,ReceivableApiTest" package` | **PASS**, BUILD SUCCESS: 18 test, 0 failures/errors/skipped. [Tổng hợp từ Surefire](evidence/HT-01-junit-2026-12-06.json). Các test Spring dùng H2, không dùng kết quả đó để kết luận khóa MySQL. |
| HTTP smoke hiện có | Python, backend JAR cùng SHA, MySQL 8.4.13 mới/riêng; `python -B tests/api/test_sprint2.py` | **PASS**, 1 unittest chứa các assertion HTTP trong log; concurrent/repeat/snapshot/role/đổi kỳ. [Log](evidence/HT-01-http-smoke-2026-12-06.txt). |
| SQL và API kiểm riêng HT.01 | DB `an_cu_ht01`, MySQL loopback 13317, HTTP 18083; dữ liệu tổng hợp; tài khoản ứng dụng giới hạn quyền | **PASS 11 nhóm M01–M11**: khởi tạo rỗng, smoke, A101, UNIQUE thật, B201, quyền ghi cấu hình, khóa kỳ đã phát hành, snapshot, tiền lẻ, thiếu giá, chồng giá. [JSON](evidence/HT-01-mysql-2026-12-06.json), [cách kiểm lại](cach-chay-lai-minh-chung-ht-01.md). M02 là chính lần smoke trên, không đếm thành một bộ độc lập khác. |

MySQL chạy từ **14:18:41 đến 14:18:56 ngày 06/12/2026 (UTC+7)**. SHA-256 các SQL nguồn, kết quả SQL, mã lỗi, dữ liệu an toàn và hash trước/sau nằm trong JSON. Tài khoản/mật khẩu dùng riêng cho lần kiểm, không đưa vào hồ sơ. Backend/MySQL thử đã dừng; không thay đổi dịch vụ/dữ liệu dùng chung.

Chưa chạy browser E2E, Docker smoke, full regression hay CI mới trong HT.01; không tuyên bố PASS cho các lớp này. Hồ sơ hiện chỉ thêm tài liệu/minh chứng, không đổi code ứng dụng, schema hay quyền. Hồ sơ đã vào `main` qua [PR #11](https://github.com/chantrangcong0-boop/SE_Project/pull/11).

## 8. Phần Huy rà cho HT.02

Huy là reviewer, Dương là người tạo đầu ra HT.02. Khi có PR cần kiểm: mục lục và ảnh **bốn màn wireframe**; Use Case khớp ma trận demo ở mục 4, có nhãn quyền Pending; Activity có đường thành công, lỗi và phát hành trùng, nêu thao tác tiếp theo. Tại thời điểm đọc sheet, HT.02 chưa có link kết quả nên chưa thể xác nhận đã review. Đây là phụ thuộc riêng, không thay bằng tự làm bài của Dương.
