-- MySQL 8.4. QĐ-V2-07 · E-05: số phiên bản để phát hiện hai người cùng sửa một bản ghi.
-- Điều kiện tiên quyết: đã chạy 01, 05, 08, 10, 12, 13 (các bảng dưới đây đã tồn tại).
-- Chạy lại an toàn: mỗi cột chỉ được thêm khi chưa có. MySQL tự commit từng lệnh DDL.
--
-- Thao tác sửa gửi kèm `version` đã đọc. Server cập nhật bằng
-- UPDATE ... SET ..., version = version + 1 WHERE id = ? AND version = ?
-- và trả 409 STALE_DATA khi không khớp. Dòng có sẵn bắt đầu từ 0.
-- Bản ứng dụng có E-05 đọc cột này, nên phải chạy file này trước khi cập nhật ứng dụng.

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'apartments' AND column_name = 'version'),
    'DO 0',
    'ALTER TABLE apartments ADD COLUMN version INT NOT NULL DEFAULT 0'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'residents' AND column_name = 'version'),
    'DO 0',
    'ALTER TABLE residents ADD COLUMN version INT NOT NULL DEFAULT 0'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'fee_types' AND column_name = 'version'),
    'DO 0',
    'ALTER TABLE fee_types ADD COLUMN version INT NOT NULL DEFAULT 0'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'billing_periods' AND column_name = 'version'),
    'DO 0',
    'ALTER TABLE billing_periods ADD COLUMN version INT NOT NULL DEFAULT 0'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;
SET @v2_ddl = NULL;
