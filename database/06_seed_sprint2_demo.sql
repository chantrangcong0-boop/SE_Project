-- Synthetic data. Use only on a selected demo DB after 02 and 05.
START TRANSACTION;

INSERT INTO fee_types (code, name, calculation_method) VALUES
    ('DEMO-AREA', 'Phí quản lý mẫu theo diện tích', 'per_m2'),
    ('DEMO-FIXED', 'Phí cố định mẫu', 'fixed')
ON DUPLICATE KEY UPDATE id = fee_types.id;

INSERT INTO fee_rates (fee_type_id, unit_price_vnd, effective_from)
SELECT f.id, CASE f.code WHEN 'DEMO-AREA' THEN 7000 ELSE 120000 END, '2026-10-01'
FROM fee_types f WHERE f.code IN ('DEMO-AREA', 'DEMO-FIXED') ORDER BY f.id
ON DUPLICATE KEY UPDATE id = fee_rates.id;

INSERT INTO billing_periods (period_code, starts_on, ends_before, status) VALUES
    ('2026-10', '2026-10-01', '2026-11-01', 'OPEN'),
    ('2026-11', '2026-11-01', '2026-12-01', 'OPEN')
ON DUPLICATE KEY UPDATE id = billing_periods.id;

INSERT INTO billing_period_fees (billing_period_id, fee_type_id)
SELECT p.id, f.id FROM billing_periods p JOIN fee_types f
ON (p.period_code = '2026-10' AND f.code IN ('DEMO-AREA', 'DEMO-FIXED'))
OR (p.period_code = '2026-11' AND f.code = 'DEMO-AREA')
ON DUPLICATE KEY UPDATE fee_type_id = billing_period_fees.fee_type_id;

INSERT INTO billing_targets (billing_period_id, fee_type_id, apartment_id)
SELECT pf.billing_period_id, pf.fee_type_id, a.id
FROM billing_period_fees pf
JOIN billing_periods p ON p.id = pf.billing_period_id
JOIN fee_types f ON f.id = pf.fee_type_id
JOIN apartments a ON (p.period_code = '2026-10' AND f.code = 'DEMO-AREA' AND a.code IN ('A101', 'A102'))
    OR (p.period_code = '2026-10' AND f.code = 'DEMO-FIXED' AND a.code = 'A101')
    OR (p.period_code = '2026-11' AND f.code = 'DEMO-AREA' AND a.code = 'A101')
ON DUPLICATE KEY UPDATE apartment_id = billing_targets.apartment_id;

COMMIT;
