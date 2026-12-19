-- MySQL 8.4 (và tương thích H2 MODE=MySQL). B-01 · Nới cột resident_events.detail lên VARCHAR(500)
-- để khớp độ dài lý do khai báo tạm trú/tạm vắng (resident_registrations.reason VARCHAR(500)).
-- Điều kiện tiên quyết: đã chạy 12_ht3_bluemoon_tables.sql (và 13_ht3_bluemoon_alter.sql trên MySQL).
-- Chạy lại an toàn (idempotent): chỉ nới rộng kiểu cột, giữ nguyên toàn bộ dữ liệu cũ và cho phép NULL.
-- Lưu ý khôi phục: DDL trong MySQL tự commit; cần sao lưu nếu áp dụng lên CSDL đang dùng.

ALTER TABLE resident_events
    MODIFY COLUMN detail VARCHAR(500) NULL;
