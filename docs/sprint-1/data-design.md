# Thiết kế dữ liệu Sprint 1

T4/T5 dùng MySQL cho một chung cư. [Schema 01](../../database/01_schema.sql) tạo bốn bảng gốc, [seed 02](../../database/02_seed_demo.sql) nạp dữ liệu giả lập và [queries 03](../../database/03_queries.sql) đối chứng bằng truy vấn. [Business Rules](business-rules.md) · [Cách dựng demo](integration.md#s1-run)

<a id="s1-relations"></a>

## Bảng và quan hệ

```mermaid
erDiagram
    ROLES ||--o{ APP_USERS : assigns
    APARTMENTS ||--o{ RESIDENTS : houses
    ROLES {
        varchar code PK
        varchar label
    }
    APP_USERS {
        bigint id PK
        varchar username UK
        varchar password_hash
        varchar role_code FK
    }
    APARTMENTS {
        bigint id PK
        varchar code UK
        decimal area_m2
    }
    RESIDENTS {
        bigint id PK
        bigint apartment_id FK
        varchar full_name
    }
```

| Bảng | Ràng buộc và cách sử dụng | Triển khai và test |
| --- | --- | --- |
| `roles` | Khóa chính `code`, tập mã `BQL` và `ACCOUNTANT`. | [Schema 01](../../database/01_schema.sql) · [Phân quyền](business-rules.md#br-s1-02) |
| `app_users` | `username` duy nhất, phân biệt hoa/thường. `role_code` liên kết `roles.code`. `password_hash` lưu BCrypt. Tài khoản demo được tạo riêng với mật khẩu cấp lúc dựng môi trường. | [AppUser.java](../../backend/src/main/java/com/example/backend/auth/AppUser.java) · [DemoAccountSql.java](../../backend/src/main/java/com/example/backend/auth/DemoAccountSql.java) · [TC-S1-01](test-results.md#tc-s1-01) |
| `apartments` | `code` tối đa 32 ký tự, duy nhất không phân biệt hoa/thường. `area_m2 DECIMAL(8,2)` dương. Web đọc diện tích qua trường `areaM2`. | [Apartment.java](../../backend/src/main/java/com/example/backend/apartment/Apartment.java) · [ApartmentService.java](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java) · [TC-S1-07](test-results.md#tc-s1-07) · [TC-S1-08](test-results.md#tc-s1-08) |
| `residents` | `apartment_id` bắt buộc, có chỉ mục `(apartment_id, id)`. `full_name` tối đa 120 ký tự, không rỗng. FK đặt `ON DELETE RESTRICT` và `ON UPDATE RESTRICT`. | [ResidentRepository.java](../../backend/src/main/java/com/example/backend/apartment/ResidentRepository.java) · [TC-S1-09](test-results.md#tc-s1-09) · [TC-S1-10](test-results.md#tc-s1-10) |

## Fixture dùng xuyên suốt

| ID căn | Mã | Diện tích | ID cư dân | Mục đích |
| --- | --- | --- | --- | --- |
| `101` | `A101` | `70.00` m² | `1001`, `1002` | Luồng chính và đối chiếu quyền PATCH của Kế toán. |
| `102` | `A102` | `62.50` m² | `[]` | Căn hợp lệ có danh sách cư dân rỗng. |
| `103` | `B201` | `82.00` m² | `1003` | Kiểm tra cư dân B201 không lẫn vào A101. |
| `999` | — | — | — | ID đối chứng không tồn tại trong seed chuẩn. |

Dùng [seed 02](../../database/02_seed_demo.sql) trên DB mới để tái lập các giá trị trên. [Seed mở rộng 04](../../database/04_seed_demo_extended.sql) phục vụ bản demo có nhiều hồ sơ. Ca kiểm thử chuẩn có giả định đúng ba căn hộ gốc.

<a id="s1-to-s2"></a>

## Điểm nối Sprint 2

[Migration 05](../../database/05_sprint2_receivables.sql) liên kết phạm vi tính phí bằng ID căn hộ. Sprint 2 lấy diện tích căn hộ gốc khi tính theo m² và lưu snapshot lúc phát hành. Bản hiện hành từ chối xóa căn đã gắn phạm vi kỳ thu. [Thiết kế Sprint 2](../sprint-2/data-design.md#s2-schema-review) · [TC-S1-10](test-results.md#tc-s1-10)

[Migration 07](../../database/07_account_active.sql) bổ sung `active` và `session_changed_at` để bản backend hiện hành kiểm tra hiệu lực phiên khi tài khoản thay đổi. Token phiên nằm trong bộ nhớ backend. Khi nâng DB cũ, migration chạy một lần và khóa các tài khoản demo cũ đến khi đổi mật khẩu. [Hợp đồng Auth](apartment-api.md#s1-api-auth) · [TC-S1-03](test-results.md#tc-s1-03)
