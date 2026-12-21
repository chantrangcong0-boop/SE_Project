# Sprint 3 · Thiết kế dữ liệu thanh toán

**3.2.1 · Đoàn Công Minh · Người rà Lưu Thùy Dương**

Thiết kế dựa trên [snapshot khoản phải thu Sprint 2](../sprint-2/data-design.md) và [hướng dẫn 3.2.1](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=992152400&range=A48:J50). Chấn và Thái Minh đối chiếu tên trường với API ghi và API đọc, Dương rà schema và dữ liệu biên nhận.

## ERD

```mermaid
erDiagram
    RECEIVABLES ||--o{ RECEIVABLE_PAYMENTS : "thanh toán theo khoản đã phát hành"
    APP_USERS ||--o{ RECEIVABLE_PAYMENTS : "người ghi thu"
    RECEIVABLE_PAYMENTS ||--o| PAYMENT_VOIDS : "có thể bị hủy một lần"
    APP_USERS ||--o{ PAYMENT_VOIDS : "người hủy lần thu"
    APP_USERS o|--o{ BILLING_PERIODS : "người đóng kỳ"
    BILLING_PERIODS ||--o{ RECEIVABLES : "khoản phải thu trong kỳ"
    APARTMENTS ||--o{ RESIDENTS : "hồ sơ cư dân"
    RECEIVABLES {
        bigint id PK
        bigint billing_period_id FK
        decimal amount_vnd
        string status
    }
    APP_USERS {
        bigint id PK
    }
    RECEIVABLE_PAYMENTS {
        bigint id PK
        bigint receivable_id FK
        string receipt_code UK
        decimal amount_vnd
        decimal paid_after_vnd
        string client_request_id
        datetime recorded_at_utc
        bigint recorded_by FK
        string payment_method
        string note
    }
    PAYMENT_VOIDS {
        bigint payment_id PK,FK
        text reason
        bigint voided_by FK
        datetime voided_at_utc
    }
    BILLING_PERIODS {
        bigint id PK
        string status
        datetime closed_at_utc
        bigint closed_by FK
    }
    APARTMENTS {
        bigint id PK
        string code UK
        decimal area_m2
    }
    RESIDENTS {
        bigint id PK
        bigint apartment_id FK
        string full_name
        boolean is_head
        string phone
        string status
        date moved_out_on
    }
```

| Cột | Kiểu và ý nghĩa |
| --- | --- |
| `id` | `BIGINT` tự tăng, định danh giao dịch và đích đọc một biên nhận. |
| `receivable_id`, `recorded_by` | `BIGINT` tham chiếu khoản đã phát hành và tài khoản ghi. Hai FK dùng `RESTRICT` khi đổi khóa hoặc xóa. |
| `receipt_code` | `VARCHAR(64)`, duy nhất toàn bảng. |
| `client_request_id` | `VARCHAR(128)`, duy nhất theo `(receivable_id, client_request_id)`. Hai cột mã phân biệt hoa thường, yêu cầu có nội dung và không có dấu cách ở hai đầu. Chấn chốt định dạng và giới hạn API riêng. |
| `amount_vnd`, `paid_after_vnd` | `DECIMAL(18,0)` theo độ chính xác của snapshot. Số tiền lần thu lớn hơn 0 và tổng đã thu tại lần ghi ít nhất bằng số tiền lần thu. API kiểm đầu vào là số nguyên VNĐ trước khi gửi sang MySQL. |
| `recorded_at_utc` | `DATETIME(6)` UTC. Lịch sử xếp theo `(recorded_at_utc, id)` trong từng khoản. |
| `note` | `TEXT`, có thể bỏ trống. Giới hạn người dùng nhập theo contract ghi. |

`ix_payments_history` phục vụ đọc và sắp lịch sử theo khoản. `ix_payments_recorder` phục vụ FK theo người ghi. Giữ tất cả cột snapshot và `receivables.status` theo Sprint 2. Tính số đã thu hiện tại từ tổng giao dịch, số còn nợ = số gốc − số đã thu. Để đọc lại biên nhận cũ, lấy `paid_after_vnd` tại chính lần thu đó, rồi lấy số gốc trừ đi giá trị này. Biên nhận lần đầu của A101 vẫn còn nợ 190.000 đ sau khi đã thu đủ.

## Quyền và khóa giao dịch

Tài khoản MySQL của ứng dụng dùng quyền `SELECT` hiện hành và thêm `INSERT` trên `receivable_payments`. Tài khoản quản trị áp migration trước khi cấp quyền. Hai runner ứng dụng không cấp quyền sửa hoặc xóa dòng thu. Quyền BQL và Kế toán trên HTTP do API thực thi.

Cách khóa đưa Chấn rà là dùng hàng `billing_period_fees` đã có quyền `UPDATE`. Khi ghi, khóa đúng cặp kỳ–phí của khoản với `FOR UPDATE OF pf`, rồi đọc tổng hiện tại bằng `READ COMMITTED` hoặc một locking read phù hợp trong cùng giao dịch trước khi ghi. Khóa này tuần tự hóa cả các khoản cùng kỳ–phí. Nếu thao tác lấy thêm khóa trên kỳ hoặc loại phí, giữ thứ tự khóa của billing hiện hành. Kiểm số còn nợ sau khi lấy khóa và ghi trong cùng giao dịch. Cách khóa cuối cùng, tính nhất quán của số cộng dồn và hành vi HTTP đồng thời thuộc phần Chấn và Tiến Nam đối chiếu. Khóa trực tiếp `receivables` bằng `FOR UPDATE` cần quyền cao hơn quyền đang cấp trên bảng snapshot.

## Dựng mới, nâng cấp và bàn giao fixture

| Tình huống | Cách áp dụng |
| --- | --- |
| Dựng mới | Chạy `01 → 05 → 07 → 08 → 10` trên schema được chọn. Với MySQL Docker dùng một lần, [script provision](../../scripts/provision-docker-demo.sh) ở chế độ `payments` cũng nạp seed 02, 06, tạo tài khoản thử bằng `DemoAccountSql` và áp fixture 09. |
| Nâng từ Sprint 2 | Xác nhận 05 và 07 đã có, ghi lại snapshot trước khi chạy `08` trên đúng schema. Giữ migration cũ và snapshot nguyên trạng. MySQL tự commit DDL. Nếu phải đổi schema đã tạo, dùng migration kế tiếp sau khi rà. Quay về image cũ theo runbook và giữ bảng mới để bảo toàn lịch sử. |
| Fixture giao Tiến Nam | Trên DB thử riêng có seed 02, 06 và tài khoản `demo_ketoan` đang hoạt động, chạy [seed 09](../../database/09_seed_sprint3_demo.sql). Script thêm khoản đã phát hành A101 kỳ `2026-10`, phí `DEMO-AREA`, diện tích 70 m² × 7.000 đ. Trên DB mới, đã thu 0 và còn nợ 490.000 đ. Chạy lại giữ snapshot và các giao dịch đã có. Dùng DB mới cho mỗi lượt E2E. |

Từ gốc repo, dùng `bash scripts/smoke-image.sh <image> payments-db` để tái hiện nâng cấp và kiểm bằng tài khoản ứng dụng trên MySQL 8.4. Chế độ `api` và `browser` cấp schema mới cho DB sạch, vẫn để bộ hồi quy Sprint 1–2 tự phát hành khoản. Các lượt thử nghiệm dùng DB riêng và tự dọn.
Xem [log kiểm nâng cấp và hồi quy 3.2.1](../lich-su/sprint-3/migration-thanh-toan-3.2.1.md).

Truy vấn đối soát chỉ đếm và cộng các lần thu chưa hủy. Khoản chưa có lần thu còn
hiệu lực vẫn xuất hiện với số đã thu bằng 0.

```sql
SELECT r.id, r.amount_vnd AS due_vnd, COUNT(pay.id) AS payment_count,
       COALESCE(SUM(pay.amount_vnd), 0) AS paid_vnd,
       r.amount_vnd - COALESCE(SUM(pay.amount_vnd), 0) AS remaining_vnd
FROM receivables r
JOIN apartments a ON a.id = r.apartment_id
JOIN billing_periods p ON p.id = r.billing_period_id
JOIN fee_types f ON f.id = r.fee_type_id
LEFT JOIN receivable_payments pay ON pay.receivable_id = r.id
    AND NOT EXISTS (SELECT 1 FROM payment_voids v WHERE v.payment_id = pay.id)
WHERE a.code = 'A101' AND p.period_code = '2026-10' AND f.code = 'DEMO-AREA'
GROUP BY r.id, r.amount_vnd;
```

## HT3 · Migration 10

HT3.02 dùng [mẫu thiết kế trong tracker](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1326118567&range=A79:J79) và các quyết định [Q-S2-03, Q-S2-04, Q-S2-07, Q-S3-01 và Q-S3-02](decision-log.md#quyết-định).

| Bảng | Cột và ràng buộc |
| --- | --- |
| `receivable_payments` | `payment_method VARCHAR(16) NOT NULL DEFAULT 'CASH'`. CHECK chỉ chấp nhận `CASH` hoặc `TRANSFER`. Các dòng cũ nhận giá trị mặc định, giữ nguyên số tiền và biên nhận. HT3.03 kiểm trường bắt buộc ở API. |
| `payment_voids` | `payment_id BIGINT` vừa là PK vừa là FK tới lần thu. `reason TEXT NOT NULL` phải có nội dung. `voided_by BIGINT NOT NULL` tham chiếu tài khoản và `voided_at_utc DATETIME(6) NOT NULL` ghi thời gian UTC. Mỗi lần thu có tối đa một dòng hủy. App user có `SELECT` và `INSERT` trên bảng hủy. |
| `residents` | `is_head BOOLEAN NOT NULL DEFAULT FALSE`, `phone VARCHAR(20) NULL`, `status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE'`, `moved_out_on DATE NULL`. Trạng thái `MOVED_OUT` có ngày chuyển đi. Unique index chỉ tính chủ hộ có trạng thái `ACTIVE` để một căn có tối đa một chủ hộ đang ở. Cư dân đã chuyển đi giữ lịch sử. |
| `billing_periods` | `closed_at_utc DATETIME(6) NULL` và `closed_by BIGINT NULL` tham chiếu tài khoản. HT3.03 ghi trạng thái `CLOSED`, người và thời điểm trong cùng giao dịch. Hai cột mới giữ NULL cho bản ghi cũ. |
| `receivables` | Thay `ck_receivables_snapshot` trong một lệnh ALTER. Nhánh `per_m2` dùng `ROUND(area_m2 * unit_price_vnd, 0)` trên DECIMAL dương, tương ứng HALF_UP về đồng. Nhánh phí cố định vẫn bằng đơn giá. A102 62,50 × 7.001 ra 437.563 đ. Không cập nhật dòng đã phát hành. |

Chạy [migration 10](../../database/10_ht3_completion.sql) bằng tài khoản quản trị trên MySQL 8.4 sau 05, 07 và 08. Chạy tuần tự trên đúng schema. MySQL tự commit DDL theo từng lệnh. Nếu bị ngắt, chạy lại 10 sau khi xử lý lỗi. Các lệnh đã áp dụng được bỏ qua. Với bản chạy cũ, có thể giữ bảng và cột mới khi quay lại image cũ.

Chế độ Docker `ht3` và PowerShell `-Ht3DemoData` nạp [seed 11](../../database/11_seed_ht3_20_apartments.sql) sau migration 12 cho DB demo. Seed đưa bộ dữ liệu chuẩn lên 20 căn dựa trên mã trong 02 và 04. Căn đã có giữ diện tích hiện tại. Seed thêm cư dân giả cho căn chưa có hồ sơ và có thể đánh dấu một chủ hộ đang ở cho căn còn thiếu chủ hộ. Căn từng có người bị bỏ chủ hộ hoặc chuyển đi thì chạy lại seed không tự đặt chủ hộ mới. [Seed 14](../../database/14_seed_ht3_bluemoon_demo.sql) ghi lịch sử cho khai báo tạm vắng mẫu ở A102, kể cả khi khai báo do lượt seed trước tạo. Fixture A101 dùng seed 09. A102 giữ 62,50 m². Đơn giá 7.001 đ là dữ liệu đầu vào của ca kiểm làm tròn, còn seed 06 vẫn giữ giá 7.000 đ cho fixture A101.

Chạy `bash tests/db/verify-ht3-resident-seeds.sh` để kiểm hồi quy hai seed trên
container MySQL 8.4 mới, cô lập mạng và tự dọn khi kết thúc.

Chạy `bash scripts/smoke-image.sh ancu:ci ht3-db` để kiểm DB sạch và chạy lại seed, hoặc dùng `payments-db` để kiểm nâng cấp DB đã có giao dịch và các ràng buộc mới. [Minh chứng HT3.02](../lich-su/sprint-3/migration-10-va-du-lieu-demo-ht3-02.md)

## B-07 · Khóa kỹ thuật biển số

[Migration 16](../../database/16_v2_vehicle_plate_key.sql) thêm hai cột sinh tự động,
không sửa `plate_number`, trạng thái hay ngày của hồ sơ đã có. `plate_key` viết hoa và
bỏ `-`, `.` cùng khoảng trắng để đối chiếu kỹ thuật; `active_plate_key` chỉ có giá trị
cho xe `ACTIVE`. UNIQUE trên `active_plate_key` chặn hai request đồng thời nhưng vẫn cho
nhiều xe đạp không biển và cho đăng ký lại biển sau khi hồ sơ cũ thôi gửi.

Trước khi nâng cấp, đối chiếu các xe `ACTIVE` có cùng `plate_key`. Nếu có xung đột,
bước tạo UNIQUE dừng và giữ nguyên dữ liệu nghiệp vụ; không được tự chọn một hồ sơ để
xóa hoặc chuyển trạng thái. Sau khi xử lý xung đột theo hồ sơ thực tế, chạy lại migration.
Phí `per_motor`/`per_car` đếm `DISTINCT plate_key` theo khoảng ngày đăng ký–thôi gửi để
dữ liệu legacy cùng một biển trong một căn không bị nhân đôi tại ngày phát hành.
