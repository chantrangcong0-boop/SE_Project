-- Bản H2 của phần thu phí trong database/13_ht3_bluemoon_alter.sql (bản gốc chỉ chạy trên MySQL).
ALTER TABLE fee_types DROP CONSTRAINT ck_fee_types_method;
ALTER TABLE fee_types ADD CONSTRAINT ck_fee_types_method
    CHECK (calculation_method IN ('fixed', 'per_m2', 'per_unit', 'per_motor', 'per_car'));
ALTER TABLE receivables ADD COLUMN IF NOT EXISTS quantity DECIMAL(10,2);
ALTER TABLE receivables DROP CONSTRAINT ck_receivables_snapshot;
ALTER TABLE receivables ADD CONSTRAINT ck_receivables_snapshot CHECK (
    unit_price_vnd > 0 AND amount_vnd > 0 AND (
        (calculation_method = 'fixed' AND area_m2 IS NULL AND quantity IS NULL AND amount_vnd = unit_price_vnd)
        OR (calculation_method = 'per_m2' AND area_m2 IS NOT NULL AND area_m2 > 0 AND quantity IS NULL
            AND amount_vnd = ROUND(area_m2 * unit_price_vnd, 0))
        OR (calculation_method IN ('per_unit', 'per_motor', 'per_car') AND area_m2 IS NULL
            AND quantity IS NOT NULL AND quantity > 0 AND amount_vnd = ROUND(quantity * unit_price_vnd, 0))));
