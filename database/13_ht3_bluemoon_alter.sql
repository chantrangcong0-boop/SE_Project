-- MySQL 8.4. HT3.11 · Sửa bảng cũ cho phạm vi BlueMoon. Chạy sau 12_ht3_bluemoon_tables.sql.
-- Chạy tuần tự. Mỗi bước kiểm information_schema trước nên chạy lại không ghi đè dữ liệu cũ.
-- Test H2 không chạy file này: các lớp test tự tạo hình dạng tương đương.

-- 1. Hồ sơ nhân khẩu: giới tính, ngày sinh, CCCD, quan hệ với chủ hộ, ngày chuyển đến.
SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'residents' AND column_name = 'id_number'),
    'DO 0',
    'ALTER TABLE residents
        ADD COLUMN gender VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NULL,
        ADD COLUMN date_of_birth DATE NULL,
        ADD COLUMN id_number VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NULL,
        ADD COLUMN relationship VARCHAR(40) NULL,
        ADD COLUMN moved_in_on DATE NULL,
        ADD CONSTRAINT ck_residents_gender CHECK (gender IS NULL OR gender IN (''MALE'', ''FEMALE'', ''OTHER'')),
        ADD CONSTRAINT ck_residents_id_number CHECK (id_number IS NULL OR CHAR_LENGTH(id_number) = 12),
        ADD UNIQUE INDEX uq_residents_active_id_number
            ((CASE WHEN status = ''ACTIVE'' THEN id_number END))'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

-- 2. Cách tính phí mới: per_unit (thu hộ theo chỉ số), per_motor và per_car (phí gửi xe theo số xe).
SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.check_constraints
        WHERE constraint_schema = DATABASE() AND constraint_name = 'ck_fee_types_method'
          AND LOCATE('per_unit', check_clause) > 0),
    'DO 0',
    'ALTER TABLE fee_types
        DROP CHECK ck_fee_types_method,
        ADD CONSTRAINT ck_fee_types_method
            CHECK (calculation_method IN (''fixed'', ''per_m2'', ''per_unit'', ''per_motor'', ''per_car''))'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

-- 3. Khoản phải thu lưu số lượng (chỉ số hoặc số xe) tại lúc phát hành.
SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'receivables' AND column_name = 'quantity'),
    'DO 0',
    'ALTER TABLE receivables ADD COLUMN quantity DECIMAL(10,2) NULL'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

-- Thay CHECK trong một ALTER: nếu dữ liệu cũ không đạt, ràng buộc cũ được giữ nguyên.
SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.check_constraints
        WHERE constraint_schema = DATABASE() AND constraint_name = 'ck_receivables_snapshot'
          AND LOCATE('quantity', LOWER(check_clause)) > 0),
    'DO 0',
    'ALTER TABLE receivables
        DROP CHECK ck_receivables_snapshot,
        ADD CONSTRAINT ck_receivables_snapshot CHECK (
            unit_price_vnd > 0 AND amount_vnd > 0 AND (
                (calculation_method = ''fixed'' AND area_m2 IS NULL AND quantity IS NULL
                    AND amount_vnd = unit_price_vnd)
                OR (calculation_method = ''per_m2'' AND area_m2 IS NOT NULL AND area_m2 > 0 AND quantity IS NULL
                    AND amount_vnd = ROUND(area_m2 * unit_price_vnd, 0))
                OR (calculation_method IN (''per_unit'', ''per_motor'', ''per_car'') AND area_m2 IS NULL
                    AND quantity IS NOT NULL AND quantity > 0
                    AND amount_vnd = ROUND(quantity * unit_price_vnd, 0))
            )
        )'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

-- 4. Một biển số chỉ thuộc một xe đang đăng ký.
SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND index_name = 'uq_vehicles_active_plate'),
    'DO 0',
    'ALTER TABLE vehicles ADD UNIQUE INDEX uq_vehicles_active_plate
        ((CASE WHEN status = ''ACTIVE'' THEN plate_number END))'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;
SET @ht3_ddl = NULL;
