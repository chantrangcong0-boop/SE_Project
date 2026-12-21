# HT.01 · Cách đối chiếu và chạy lại minh chứng

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Ngày chạy được ghi trong bộ bằng chứng: **06/12/2026**. Ứng dụng: `e806428c6a22d6218dc3cecaad03f85d5628ede6`. [Hồ sơ chính](quy-tac-sprint-2-ht-01.md) giải thích kết luận nghiệp vụ; tệp này nêu cách kiểm kỹ thuật.

## 1. Bằng chứng thực tế

| Tệp | Nguồn tạo và ý nghĩa |
| --- | --- |
| [JUnit JSON](evidence/HT-01-junit-2026-12-06.json) | Tổng hợp đúng hai XML Surefire `FeeCalculationTest` và `ReceivableApiTest`; chỉ giữ tên ca, số lượng/kết quả, thời gian và lệnh; không sao chép toàn bộ system properties hoặc log có thông tin máy. 18 ca PASS. |
| [HTTP smoke log](evidence/HT-01-http-smoke-2026-12-06.txt) | stdout/stderr của `tests/api/test_sprint2.py`, exit 0. Một ký tự dấu nhân trên stdout bị mất do chuyển bảng mã Windows; các số và kết quả assertion vẫn đầy đủ. |
| [MySQL JSON](evidence/HT-01-mysql-2026-12-06.json) | Kết quả probe SQL/HTTP riêng M01–M11, thời điểm UTC, SHA nguồn, checksum SQL gốc, dữ liệu tổng hợp và hash hàng trước/sau kiểm chống trùng. M02 là cùng lần smoke trong log trên. |

Lần chạy MySQL dùng một tiến trình MySQL 8.4.13 với **datadir mới**, DB `an_cu_ht01`, cổng loopback 13317; JAR Spring Boot/JDK 25.0.5 ở HTTP 18083 với `ddl-auto=validate`. Các mật khẩu mới, khác nhau được tạo cho root, DB ứng dụng, BQL và Kế toán, giữ riêng trong tiến trình. Backend không chạy bằng root: SELECT trên DB và quyền ghi giới hạn từng bảng theo nhu cầu smoke. Đã dừng hai tiến trình thử sau kiểm.

Probe được điều phối riêng ngoài repo để khởi tạo MySQL portable, gọi HTTP/SQL và thu kết quả. Không thay test/code ứng dụng để tạo PASS. Phần dưới ghi lại đầu vào và assertion để người rà tái hiện bằng công cụ tương đương, không phụ thuộc đường dẫn riêng trên máy người chạy.

## 2. Kiểm lại hai lớp test backend

Điều kiện: JDK 25 được chọn cho `JAVA_HOME`, Maven Wrapper sẵn sàng. Từ thư mục `backend` trong PowerShell:

```powershell
.\mvnw.cmd -B "-Dtest=FeeCalculationTest,ReceivableApiTest" package
```

Đối chiếu `target/surefire-reports/TEST-com.example.backend.billing.FeeCalculationTest.xml` (2 ca) và `TEST-com.example.backend.billing.ReceivableApiTest.xml` (16 ca). H2 của bộ test này kiểm logic/controller, không thay cho InnoDB/khóa MySQL. Không cần nạp DB dùng chung để chạy hai lớp này.

## 3. Dựng điều kiện cho smoke MySQL

1. Dùng MySQL 8.4 **mới, riêng, có quyền kiểm thử ghi dữ liệu**; không trỏ vào DB nhóm đang dùng. Chọn cổng trống và tên DB riêng. Khởi tạo datadir mới hoặc container mới, không xóa/reset DB cũ.
2. Nạp lần lượt [01_schema.sql](../../../database/01_schema.sql), [02_seed_demo.sql](../../../database/02_seed_demo.sql), [05_sprint2_receivables.sql](../../../database/05_sprint2_receivables.sql), [06_seed_sprint2_demo.sql](../../../database/06_seed_sprint2_demo.sql), [07_account_active.sql](../../../database/07_account_active.sql). Nếu đổi tên DB, thay `an_cu_sprint1` trong **nội dung nạp riêng** của 01/02; 05/06/07 chạy với DB đó đã được chọn. Không sửa các SQL nguồn của repo.
3. Sau migration 07, tạo hai account bằng [DemoAccountSql](../../../backend/src/main/java/com/example/backend/auth/DemoAccountSql.java), mật khẩu riêng mới trong `AN_CU_BQL_PASSWORD` và `AN_CU_ACCOUNTANT_PASSWORD`, khác nhau, từ 12 ký tự đến 72 byte UTF-8. Không dùng lại mật khẩu demo lịch sử. Nạp SQL tạo tài khoản trực tiếp, không đưa password hash vào log công khai.
4. Cấp tài khoản DB ứng dụng giới hạn quyền; xem cơ chế tham khảo tại [smoke-image.sh](../../../scripts/smoke-image.sh). Cho backend nhận `DB_URL`, `DB_USER`, `DB_PASSWORD` của DB riêng; khởi chạy JAR vừa build ở cổng HTTP riêng. Chỉ chạy trên loopback cho ca local này.
5. Xác nhận `receivables` rỗng, seed có kỳ 1/2 và fee 1/2. Các fixture thử bổ sung bên dưới cũng phải chưa tồn tại.

Có Docker và image đã build thì [runner hiện có](../../../scripts/smoke-image.sh) là một cách tạo môi trường bỏ được: `bash scripts/smoke-image.sh ancu:ci`. Lần HT.01 này dùng MySQL portable riêng, **không chạy Docker runner**.

## 4. Smoke HTTP có sẵn

Sau khi đã có backend và DB riêng như trên, từ gốc repo, giữ hai biến mật khẩu ở môi trường riêng của tiến trình:

```powershell
$env:ANCU_DISPOSABLE_DEMO = '1'
$env:ANCU_SPRINT2_URL = 'http://127.0.0.1:18083'
$env:PYTHONIOENCODING = 'utf-8'
python -B tests/api/test_sprint2.py
```

Cờ `ANCU_DISPOSABLE_DEMO=1` là điều kiện xác nhận môi trường thử; không tự tạo hoặc làm rỗng DB. Script ghi khoản phải thu và cần seed mới mỗi lần chạy, không chạy lại trên cùng seed đã phát hành rồi coi lỗi là regression.

Các assertion trong script gồm preview không ghi dữ liệu; A101 490.000/A102 437.500/tổng đợt 927.500; thiếu phiên 401; đầu vào sai 400; BQL/Kế toán cạnh tranh một 201/một 409; issue lặp 409 và GET bằng đúng bản đã lưu; fixed 120.000; kỳ khác phát hành được.

## 5. Các ca SQL/HTTP bổ sung đã dùng

Đăng nhập hai account qua `POST /api/v1/auth/login`, giữ Bearer token riêng trong client, không ghi vào bằng chứng. Các thao tác sau được thực hiện sau smoke trên **cùng DB bỏ được**. Khi tạo fee/period phải lấy ID thực tế từ response, không giả định ID mới luôn bằng 3/4.

| Nhóm trong JSON | Đầu vào và assertion để đối chiếu |
| --- | --- |
| M01 | Sau nạp schema/seed/account và trước smoke: `SELECT COUNT(*) FROM receivables` bằng 0. |
| M02 | Chạy script ở mục 4, exit 0 và log có OK. |
| M03 | GET `/api/v1/receivables?periodId=1`; chỉ lấy `feeTypeId=1` để cộng tổng đợt diện tích. SQL đọc các cột bên dưới phải khớp `70.00/7000/490000`, `62.50/7000/437500`. Tổng mọi phí ở kỳ 1 sau smoke là 1047500. |
| M04 | Đọc toàn bộ `SELECT * FROM receivables ORDER BY id`, băm SHA-256; INSERT SELECT bản sao A101 với đủ snapshot/FK nhưng bỏ ID; mong 1062 ở `uq_receivables_target`. Đọc/băm lại theo cùng thứ tự/cách biểu diễn, phải bằng trước. Auto-increment có thể tiêu thụ ID dù INSERT lỗi; ca này so dữ liệu hàng, không so bộ đếm tự tăng. |
| M05 | B201 `id=103` tồn tại trong apartments, không có trong billing_targets và receivables. Không suy ra nghiệp vụ căn trống từ ca này. |
| M06 | Kế toán POST fee hợp lệ mới: `{"code":"HT01-DENIED","name":"Denied","calculationMethod":"fixed","active":true}` tới `/api/v1/billing/fees`; mong 403, số fee không đổi. |
| M07 | BQL GET kỳ 1 lấy `scopeVersion`, PATCH `/api/v1/billing/periods/1/scope` với version đó và `fees:[{feeTypeId:1,apartmentIds:[101]}]`; vì đã phát hành, mong 409 `PERIOD_SCOPE_LOCKED`. |
| M08 | Lưu GET khoản kỳ 1 và hash hàng SQL, BQL PATCH `/api/v1/apartments/101` với `{"areaM2":72}`. GET và hash khoản không đổi; sau đó PATCH lại `{"areaM2":70}`. |
| M09 | Tạo phí per_m2 `HT01-FRACTION`, giá 7001 hiệu lực từ 2026-01-01 không có ngày hết; tạo kỳ `2026-12`, từ 2026-12-01 đến trước 2027-01-01, gán hai căn 101/102. Preview có A102 trong issues/amountVnd; issue 409 `INVALID_RECEIVABLES`; SQL đếm khoản kỳ mới bằng 0. |
| M10 | Tạo phí fixed `HT01-RATE` chưa có giá, kỳ `2027-01`, từ 2027-01-01 đến trước 2027-02-01, chỉ gán 101; preview 409 `RATE_NOT_EFFECTIVE`. |
| M11 | **Chỉ trong DB bỏ được**, admin chèn thẳng hai giá 100/200 cho phí M10, bắt đầu 2026-01-01/2026-02-01, ngày kết thúc null. Preview 409 `RATE_AMBIGUOUS`, không có khoản của kỳ thử. Cố ý bỏ qua API chống chồng khoảng để kiểm nhánh phòng vệ; không khẳng định API cho tạo giá chồng. |

Các fixture giá ở đây phù hợp ngày chạy 06/12/2026; lần tái kiểm ngày khác cần chọn mốc hiệu lực phù hợp và ghi ngày/SHA mới, không sửa bằng chứng cũ.

SQL đọc A101/A102 cho M03:

```sql
SELECT apartment_id, area_m2, unit_price_vnd, amount_vnd, status
FROM receivables
WHERE billing_period_id = 1 AND fee_type_id = 1
ORDER BY apartment_id;
```

SQL gây trùng cho M04, chỉ dùng trong DB thử mới đã có khoản:

```sql
INSERT INTO receivables (
    billing_period_id, fee_type_id, apartment_id, fee_rate_id,
    calculation_method, area_m2, unit_price_vnd, amount_vnd,
    issued_at_utc, issued_by, status
)
SELECT billing_period_id, fee_type_id, apartment_id, fee_rate_id,
       calculation_method, area_m2, unit_price_vnd, amount_vnd,
       issued_at_utc, issued_by, status
FROM receivables
WHERE billing_period_id = 1 AND fee_type_id = 1 AND apartment_id = 101;
```

Lưu kết quả lần tái kiểm thành tệp **tên mới** có ngày/SHA; không ghi đè bộ 06/12/2026. Dừng đúng tiến trình/container do lần thử tạo sau khi xong; giữ dữ liệu và dịch vụ khác của người dùng nguyên trạng.
