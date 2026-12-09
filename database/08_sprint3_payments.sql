-- MySQL 8.0.16+. Apply to the selected database after migrations 05 and 07.
-- Additive and re-runnable. The existing receivables snapshot stays read-only.
CREATE TABLE IF NOT EXISTS receivable_payments (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    receivable_id BIGINT NOT NULL,
    receipt_code VARCHAR(64) COLLATE utf8mb4_0900_bin NOT NULL,
    amount_vnd DECIMAL(18,0) NOT NULL,
    paid_after_vnd DECIMAL(18,0) NOT NULL,
    client_request_id VARCHAR(128) COLLATE utf8mb4_0900_bin NOT NULL,
    recorded_at_utc DATETIME(6) NOT NULL,
    recorded_by BIGINT NOT NULL,
    note TEXT,
    CONSTRAINT uq_payments_receipt UNIQUE (receipt_code),
    CONSTRAINT uq_payments_request UNIQUE (receivable_id, client_request_id),
    KEY ix_payments_history (receivable_id, recorded_at_utc, id),
    KEY ix_payments_recorder (recorded_by),
    CONSTRAINT fk_payments_receivable FOREIGN KEY (receivable_id) REFERENCES receivables(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_payments_recorder FOREIGN KEY (recorded_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_payments_amount CHECK (amount_vnd > 0 AND paid_after_vnd >= amount_vnd),
    CONSTRAINT ck_payments_identifiers CHECK (
        CHAR_LENGTH(TRIM(receipt_code)) > 0 AND receipt_code = TRIM(receipt_code)
        AND CHAR_LENGTH(TRIM(client_request_id)) > 0 AND client_request_id = TRIM(client_request_id)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
