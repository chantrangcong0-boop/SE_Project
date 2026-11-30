-- MySQL 8.0.16+. Apply to the selected An Cư database after 01_schema.sql.
-- Additive migration. Run once before starting the Sprint 2 backend.
CREATE TABLE IF NOT EXISTS fee_types (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    calculation_method VARCHAR(12) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_fee_types_method CHECK (calculation_method IN ('fixed', 'per_m2'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS fee_rates (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    fee_type_id BIGINT NOT NULL,
    unit_price_vnd DECIMAL(12,0) NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE,
    CONSTRAINT fk_fee_rates_type FOREIGN KEY (fee_type_id) REFERENCES fee_types(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT uq_fee_rates_type_id UNIQUE (fee_type_id, id),
    CONSTRAINT uq_fee_rates_start UNIQUE (fee_type_id, effective_from),
    CONSTRAINT ck_fee_rates_price CHECK (unit_price_vnd > 0),
    CONSTRAINT ck_fee_rates_dates CHECK (effective_to IS NULL OR effective_from < effective_to)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS billing_periods (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    period_code CHAR(7) NOT NULL UNIQUE,
    starts_on DATE NOT NULL,
    ends_before DATE NOT NULL,
    status VARCHAR(10) NOT NULL,
    CONSTRAINT ck_billing_periods_dates CHECK (starts_on < ends_before),
    CONSTRAINT ck_billing_periods_status CHECK (status IN ('OPEN', 'CLOSED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS billing_period_fees (
    billing_period_id BIGINT NOT NULL,
    fee_type_id BIGINT NOT NULL,
    PRIMARY KEY (billing_period_id, fee_type_id),
    CONSTRAINT fk_period_fees_period FOREIGN KEY (billing_period_id) REFERENCES billing_periods(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_period_fees_type FOREIGN KEY (fee_type_id) REFERENCES fee_types(id) ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS billing_targets (
    billing_period_id BIGINT NOT NULL,
    fee_type_id BIGINT NOT NULL,
    apartment_id BIGINT NOT NULL,
    PRIMARY KEY (billing_period_id, fee_type_id, apartment_id),
    CONSTRAINT fk_billing_targets_period_fee FOREIGN KEY (billing_period_id, fee_type_id)
        REFERENCES billing_period_fees(billing_period_id, fee_type_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_billing_targets_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id) ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS receivables (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    billing_period_id BIGINT NOT NULL,
    fee_type_id BIGINT NOT NULL,
    apartment_id BIGINT NOT NULL,
    fee_rate_id BIGINT NOT NULL,
    calculation_method VARCHAR(12) NOT NULL,
    area_m2 DECIMAL(8,2),
    unit_price_vnd DECIMAL(12,0) NOT NULL,
    amount_vnd DECIMAL(18,0) NOT NULL,
    issued_at_utc DATETIME(6) NOT NULL,
    issued_by BIGINT NOT NULL,
    status VARCHAR(16) NOT NULL,
    CONSTRAINT uq_receivables_target UNIQUE (billing_period_id, fee_type_id, apartment_id),
    CONSTRAINT fk_receivables_target FOREIGN KEY (billing_period_id, fee_type_id, apartment_id)
        REFERENCES billing_targets(billing_period_id, fee_type_id, apartment_id) ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_receivables_rate FOREIGN KEY (fee_type_id, fee_rate_id)
        REFERENCES fee_rates(fee_type_id, id) ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_receivables_issuer FOREIGN KEY (issued_by) REFERENCES app_users(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_receivables_snapshot CHECK (
        unit_price_vnd > 0 AND amount_vnd > 0 AND (
            (calculation_method = 'fixed' AND area_m2 IS NULL AND amount_vnd = unit_price_vnd)
            OR (calculation_method = 'per_m2' AND area_m2 IS NOT NULL AND area_m2 > 0
                AND amount_vnd = area_m2 * unit_price_vnd)
        )
    ),
    CONSTRAINT ck_receivables_status CHECK (status = 'UNPAID')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
