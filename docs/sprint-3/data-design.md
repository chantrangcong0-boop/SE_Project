# Sprint 3 · Thiết kế dữ liệu thanh toán

**3.2.1 · Đoàn Công Minh · Người rà Lưu Thùy Dương**

Thiết kế dựa trên [snapshot khoản phải thu Sprint 2](../sprint-2/data-design.md) và [hướng dẫn 3.2.1](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=992152400&range=A48:J50). Chấn và Thái Minh đối chiếu tên trường với API ghi và API đọc, Dương rà schema và dữ liệu biên nhận.

## ERD

```mermaid
erDiagram
    RECEIVABLES ||--o{ RECEIVABLE_PAYMENTS : "thanh toán theo khoản đã phát hành"
    APP_USERS ||--o{ RECEIVABLE_PAYMENTS : "người ghi thu"
    RECEIVABLES {
        bigint id PK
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
        string note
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
| Dựng mới | Chạy `01 → 05 → 07 → 08` trên schema được chọn. Với MySQL Docker dùng một lần, [script provision](../../scripts/provision-docker-demo.sh) ở chế độ `payments` cũng nạp seed 02, 06, tạo tài khoản thử bằng `DemoAccountSql` và áp fixture 09. |
| Nâng từ Sprint 2 | Xác nhận 05 và 07 đã có, ghi lại snapshot trước khi chạy `08` trên đúng schema. Giữ migration cũ và snapshot nguyên trạng. MySQL tự commit DDL. Nếu phải đổi schema đã tạo, dùng migration kế tiếp sau khi rà. Quay về image cũ theo runbook và giữ bảng mới để bảo toàn lịch sử. |
| Fixture giao Tiến Nam | Trên DB thử riêng có seed 02, 06 và tài khoản `demo_ketoan` đang hoạt động, chạy [seed 09](../../database/09_seed_sprint3_demo.sql). Script thêm khoản đã phát hành A101 kỳ `2026-10`, phí `DEMO-AREA`, diện tích 70 m² × 7.000 đ. Trên DB mới, đã thu 0 và còn nợ 490.000 đ. Chạy lại giữ snapshot và các giao dịch đã có. Dùng DB mới cho mỗi lượt E2E. |

Từ gốc repo, dùng `bash scripts/smoke-image.sh <image> payments-db` để tái hiện nâng cấp và kiểm bằng tài khoản ứng dụng trên MySQL 8.4. Chế độ `api` và `browser` cấp schema mới cho DB sạch, vẫn để bộ hồi quy Sprint 1–2 tự phát hành khoản. Các lượt thử nghiệm dùng DB riêng và tự dọn.
Xem [log kiểm nâng cấp và hồi quy 3.2.1](verification-3.2.1.md).

```sql
SELECT r.id, r.amount_vnd AS due_vnd, COUNT(pay.id) AS payment_count,
       COALESCE(SUM(pay.amount_vnd), 0) AS paid_vnd,
       r.amount_vnd - COALESCE(SUM(pay.amount_vnd), 0) AS remaining_vnd
FROM receivables r
JOIN apartments a ON a.id = r.apartment_id
JOIN billing_periods p ON p.id = r.billing_period_id
JOIN fee_types f ON f.id = r.fee_type_id
LEFT JOIN receivable_payments pay ON pay.receivable_id = r.id
WHERE a.code = 'A101' AND p.period_code = '2026-10' AND f.code = 'DEMO-AREA'
GROUP BY r.id, r.amount_vnd;
```
