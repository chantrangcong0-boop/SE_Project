-- MySQL 8.4. B-07 · Khóa kỹ thuật cho tính duy nhất của biển số đang gửi.
-- Điều kiện tiên quyết: đã chạy 12_ht3_bluemoon_tables.sql và 13_ht3_bluemoon_alter.sql.
-- Chạy lại an toàn: mỗi cột/chỉ mục chỉ được thêm khi chưa tồn tại.
--
-- plate_number tiếp tục giữ dạng hiển thị và dữ liệu lịch sử. plate_key chỉ là khóa sinh tự động:
-- viết hoa rồi bỏ dấu gạch ngang, dấu chấm và khoảng trắng ASCII. active_plate_key chỉ có giá trị
-- khi xe đang gửi, vì vậy biển số được dùng lại sau khi xe cũ thôi gửi và nhiều xe đạp NULL vẫn hợp lệ.
--
-- Nếu có từ hai xe ACTIVE trở lên trùng plate_key, bước tạo UNIQUE sẽ dừng. Không tự sửa/xóa dữ liệu;
-- cần đối chiếu các hồ sơ xung đột rồi chạy lại migration. MySQL tự commit từng lệnh DDL.

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'plate_key'),
    'DO 0',
    'ALTER TABLE vehicles ADD COLUMN plate_key VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin
        GENERATED ALWAYS AS (
            CASE WHEN plate_number IS NULL THEN NULL
                 ELSE REPLACE(REPLACE(REPLACE(UPPER(plate_number), ''-'', ''''), ''.'', ''''), '' '', '''')
            END
        ) STORED'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'active_plate_key'),
    'DO 0',
    'ALTER TABLE vehicles ADD COLUMN active_plate_key VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin
        GENERATED ALWAYS AS (
            CASE WHEN status = ''ACTIVE'' AND plate_number IS NOT NULL
                 THEN REPLACE(REPLACE(REPLACE(UPPER(plate_number), ''-'', ''''), ''.'', ''''), '' '', '''')
                 ELSE NULL
            END
        ) STORED'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;

SET @v2_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'vehicles'
          AND index_name = 'uq_vehicles_active_plate_key'),
    'DO 0',
    'ALTER TABLE vehicles ADD UNIQUE INDEX uq_vehicles_active_plate_key (active_plate_key)'
);
PREPARE v2_statement FROM @v2_ddl;
EXECUTE v2_statement;
DEALLOCATE PREPARE v2_statement;
SET @v2_ddl = NULL;
