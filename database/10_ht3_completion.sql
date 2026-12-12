-- MySQL 8.4. Apply as a schema administrator on the selected DB after 05, 07 and 08.
-- Run migrations serially. Each ALTER is atomic in InnoDB. The checks let a
-- subsequent run resume after a completed statement without rewriting old records.

SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'receivable_payments'
          AND column_name = 'payment_method'),
    'DO 0',
    'ALTER TABLE receivable_payments
        ADD COLUMN payment_method VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT ''CASH'',
        ADD CONSTRAINT ck_payments_method CHECK (payment_method IN (''CASH'', ''TRANSFER''))'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

CREATE TABLE IF NOT EXISTS payment_voids (
    payment_id BIGINT NOT NULL PRIMARY KEY,
    reason TEXT NOT NULL,
    voided_by BIGINT NOT NULL,
    voided_at_utc DATETIME(6) NOT NULL,
    CONSTRAINT fk_payment_voids_payment FOREIGN KEY (payment_id) REFERENCES receivable_payments(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_payment_voids_actor FOREIGN KEY (voided_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_payment_voids_reason CHECK (CHAR_LENGTH(TRIM(reason)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'residents' AND column_name = 'is_head'),
    'DO 0',
    'ALTER TABLE residents
        ADD COLUMN is_head BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN phone VARCHAR(20) NULL,
        ADD COLUMN status VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT ''ACTIVE'',
        ADD COLUMN moved_out_on DATE NULL,
        ADD CONSTRAINT ck_residents_head_flag CHECK (is_head IN (FALSE, TRUE)),
        ADD CONSTRAINT ck_residents_status CHECK (status IN (''ACTIVE'', ''MOVED_OUT'')),
        ADD CONSTRAINT ck_residents_move_out CHECK (
            (status = ''ACTIVE'' AND moved_out_on IS NULL)
            OR (status = ''MOVED_OUT'' AND moved_out_on IS NOT NULL)
        ),
        ADD UNIQUE INDEX uq_residents_active_head
            ((CASE WHEN is_head = TRUE AND status = ''ACTIVE'' THEN apartment_id END))'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'billing_periods' AND column_name = 'closed_at_utc'),
    'DO 0',
    'ALTER TABLE billing_periods
        ADD COLUMN closed_at_utc DATETIME(6) NULL,
        ADD COLUMN closed_by BIGINT NULL,
        ADD CONSTRAINT fk_billing_periods_closer FOREIGN KEY (closed_by) REFERENCES app_users(id)
            ON UPDATE RESTRICT ON DELETE RESTRICT'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;

-- Replacing the CHECK in one ALTER leaves the old constraint in place if validation fails.
SET @ht3_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.check_constraints
        WHERE constraint_schema = DATABASE() AND constraint_name = 'ck_receivables_snapshot'
          AND LOCATE('round(', LOWER(check_clause)) > 0),
    'DO 0',
    'ALTER TABLE receivables
        DROP CHECK ck_receivables_snapshot,
        ADD CONSTRAINT ck_receivables_snapshot CHECK (
            unit_price_vnd > 0 AND amount_vnd > 0 AND (
                (calculation_method = ''fixed'' AND area_m2 IS NULL AND amount_vnd = unit_price_vnd)
                OR (calculation_method = ''per_m2'' AND area_m2 IS NOT NULL AND area_m2 > 0
                    AND amount_vnd = ROUND(area_m2 * unit_price_vnd, 0))
            )
        )'
);
PREPARE ht3_statement FROM @ht3_ddl;
EXECUTE ht3_statement;
DEALLOCATE PREPARE ht3_statement;
SET @ht3_ddl = NULL;
