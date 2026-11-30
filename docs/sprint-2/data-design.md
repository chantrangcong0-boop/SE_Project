# SDD · Dữ liệu phí, kỳ thu và khoản phải thu

<a id="s2-schema-review"></a>

## 2.3.1 · Schema Sprint 1 và tác động

[Schema Sprint 1](../../database/01_schema.sql) hiện có `apartments(id, code, area_m2)`, `residents(id, apartment_id, full_name)`, `app_users(id, username, password_hash, role_code)` và `roles(code, label)`. Các dòng A101 (101, 70,00 m²), A102 (102, 62,50 m²) và B201 (103, 82,00 m²) đến từ [seed Sprint 1](../../database/02_seed_demo.sql). Sprint 1 liên kết cư dân trực tiếp đến căn hộ, vì thế mẫu Sprint 2 dùng căn hộ làm chủ thể khoản phải thu. [Thiết kế và điểm nối Sprint 1](../sprint-1/data-design.md#s1-to-s2) · [Q-S2-07](question-log.md#q-s2-07)

Migration 05 bổ sung bảng, khóa ngoại và ràng buộc cho Sprint 2. Migration 07 thêm `active` và `session_changed_at` vào `app_users` để API kiểm tra hiệu lực phiên khi trạng thái, quyền hoặc mật khẩu đổi. Căn hộ nằm trong phạm vi tính phí được bảo vệ khỏi xóa. API trả `409 APARTMENT_HAS_BILLING_TARGETS`. Khoản phải thu liên kết người phát hành qua ID tài khoản. [BR05](business-rules.md#br05) · [Migration 07](../../database/07_account_active.sql)

## ERD

```mermaid
erDiagram
    FEE_TYPES ||--o{ FEE_RATES : has
    BILLING_PERIODS ||--o{ BILLING_PERIOD_FEES : enables
    FEE_TYPES ||--o{ BILLING_PERIOD_FEES : configured
    BILLING_PERIOD_FEES ||--o{ BILLING_TARGETS : scopes
    APARTMENTS ||--o{ BILLING_TARGETS : applies_to
    BILLING_TARGETS ||--o| RECEIVABLES : issues
    FEE_RATES ||--o{ RECEIVABLES : snapshots
    APP_USERS ||--o{ RECEIVABLES : issues
```

<a id="s2-fees-and-rates"></a>

## 2.3.2 · Danh mục phí và đơn giá

Mọi trường trong bảng từ điển bắt buộc, trừ dòng ghi tùy chọn.

| Bảng · Trường | Kiểu, khóa và ý nghĩa |
| --- | --- |
| `fee_types.id` | `BIGINT` tự tăng, PK |
| `fee_types.code` · `name` | `VARCHAR(32)` duy nhất · `VARCHAR(120)` tên hiển thị |
| `fee_types.calculation_method` | `VARCHAR(12)`, `fixed` tính VNĐ/căn, `per_m2` tính VNĐ/m². Đơn vị suy ra từ cách tính. |
| `fee_types.active` | `BOOLEAN`, mặc định true |
| `fee_rates.id` · `fee_type_id` | `BIGINT` tự tăng, PK · `BIGINT` FK đến danh mục. Cặp `(fee_type_id, id)` duy nhất cho FK của khoản phải thu. |
| `fee_rates.unit_price_vnd` | `DECIMAL(12,0)`, giá trị dương |
| `fee_rates.effective_from` · `effective_to` | `DATE` bao gồm · `DATE` loại trừ, tùy chọn. Bắt đầu duy nhất theo loại phí. API cấu hình chặn khoảng chồng lấn; API phát hành kiểm đúng một giá tại ngày tính. |

<a id="s2-periods"></a>

## 2.3.3 · Kỳ thu và phạm vi căn hộ

| Bảng · Trường | Kiểu, khóa và ý nghĩa |
| --- | --- |
| `billing_periods.id` | `BIGINT` tự tăng, PK |
| `billing_periods.period_code` | `CHAR(7)` duy nhất. Contract tạo kỳ kiểm `YYYY-MM`. |
| `billing_periods.starts_on` · `ends_before` | Hai `DATE`, đầu khoảng bao gồm và cuối khoảng loại trừ, bắt đầu nhỏ hơn kết thúc |
| `billing_periods.status` | `VARCHAR(10)`, `OPEN` hoặc `CLOSED`. Quyền chuyển trạng thái còn Pending. |
| `billing_period_fees.billing_period_id` · `fee_type_id` | Hai `BIGINT`, PK kép và FK đến kỳ/loại phí, khóa dùng để tuần tự hóa lần phát hành cùng cặp |
| `billing_targets.billing_period_id` · `fee_type_id` · `apartment_id` | Ba `BIGINT`, PK kép ba cột. Hai cột đầu FK đến cặp kỳ–phí và cột cuối FK đến căn hộ. |

Ví dụ kỳ `1 / 2026-10` từ 2026-10-01 đến trước 2026-11-01 áp dụng phí diện tích cho A101 và A102, và phí cố định cho A101. Kỳ `2 / 2026-11` có cặp phí diện tích riêng. [Seed demo](../../database/06_seed_sprint2_demo.sql) · [Q-S2-04](question-log.md#q-s2-04) · [Q-S2-05](question-log.md#q-s2-05)

<a id="s2-receivables"></a>

## 2.3.4 · Khoản phải thu

| Trường `receivables` | Kiểu, khóa và nguồn |
| --- | --- |
| `id` | `BIGINT` tự tăng, PK |
| `billing_period_id` · `fee_type_id` · `apartment_id` | Ba `BIGINT`, unique và FK đến `billing_targets` |
| `fee_rate_id` | `BIGINT`. Với `fee_type_id`, FK đến đúng giá của loại phí |
| `calculation_method` | `VARCHAR(12)`, chụp từ danh mục phí |
| `area_m2` | `DECIMAL(8,2)`, chụp từ căn hộ nếu tính theo diện tích, null nếu phí cố định |
| `unit_price_vnd` · `amount_vnd` | `DECIMAL(12,0)` đơn giá đã áp dụng · `DECIMAL(18,0)` số tiền hệ thống tính. DB kiểm công thức theo snapshot. |
| `issued_at_utc` · `issued_by` | `DATETIME(6)` theo UTC · `BIGINT` FK đến tài khoản phát hành |
| `status` | `VARCHAR(16)` nhận `UNPAID` trong Sprint 2. Luồng chuyển sang trạng thái thanh toán cần thiết kế khi phần ghi nhận thu được triển khai. |

<a id="s2-migration-review"></a>

## 2.3.5 · Ràng buộc và review migration

- [Migration 05](../../database/05_sprint2_receivables.sql) thêm sáu bảng với PK/FK, khóa duy nhất của kỳ, khóa trùng khoản phải thu, điều kiện dương, khoảng ngày và kiểm tra snapshot.
- `UNIQUE (billing_period_id, fee_type_id, apartment_id)` áp dụng ở DB. API cấu hình khóa dòng loại phí khi ghi giá. Sửa phạm vi và phát hành đều khóa dòng kỳ trước khi khóa loại phí. Phát hành khóa tiếp dòng kỳ–phí, kiểm tập mục tiêu và giá, rồi ghi trong một giao dịch. Sửa phạm vi kiểm trạng thái kỳ, lịch sử phát hành và phiên bản phạm vi trước khi thay tập phí và căn hộ trong cùng giao dịch. FK hạn chế xóa/cập nhật khóa cha đã tham chiếu.
- Chạy migration một lần sau DDL Sprint 1. Với MySQL DDL tự commit, kiểm tra máy đích trước khi chạy và xem các bảng đã tạo nếu có lỗi giữa chừng. Seed demo chạy riêng trong giao dịch và dùng dữ liệu tổng hợp.
- MySQL 8.0.45 đã áp dụng thứ tự 01 → 02 → 05 → 06, giữ ba bản ghi căn hộ Sprint 1 và tạo bốn dòng phạm vi tính phí. Đối chiếu ràng buộc từ kết quả [kiểm thử thực tế](test-results.md).
- Rà lại DDL đã merge ở [PR #4](https://github.com/chantrangcong0-boop/SE_Project/pull/4) trên DB thử ngày 30/11. MySQL trả 1452 cho FK căn không tồn tại và 1062 cho khóa khoản trùng; hai dòng gốc giữ nguyên. Phần kỹ thuật đã xác minh; khóa nghiệp vụ cần Huy/Dương chốt theo [Q-S2-07](question-log.md#q-s2-07). [Minh chứng](integration.md#kết-quả)
