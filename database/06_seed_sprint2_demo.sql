-- Synthetic data. Run once in a demo DB after 02_seed_demo.sql and 05_sprint2_receivables.sql.
START TRANSACTION;

INSERT INTO fee_types (id, code, name, calculation_method) VALUES
    (1, 'DEMO-AREA', 'Phí quản lý mẫu theo diện tích', 'per_m2'),
    (2, 'DEMO-FIXED', 'Phí cố định mẫu', 'fixed');

INSERT INTO fee_rates (id, fee_type_id, unit_price_vnd, effective_from) VALUES
    (1, 1, 7000, '2026-10-01'), (2, 2, 120000, '2026-10-01');

INSERT INTO billing_periods (id, period_code, starts_on, ends_before, status) VALUES
    (1, '2026-10', '2026-10-01', '2026-11-01', 'OPEN'),
    (2, '2026-11', '2026-11-01', '2026-12-01', 'OPEN');

INSERT INTO billing_period_fees (billing_period_id, fee_type_id) VALUES (1, 1), (1, 2), (2, 1);

INSERT INTO billing_targets (billing_period_id, fee_type_id, apartment_id)
SELECT 1, 1, id FROM apartments WHERE code IN ('A101', 'A102')
UNION ALL SELECT 1, 2, id FROM apartments WHERE code = 'A101'
UNION ALL SELECT 2, 1, id FROM apartments WHERE code = 'A101';

COMMIT;
