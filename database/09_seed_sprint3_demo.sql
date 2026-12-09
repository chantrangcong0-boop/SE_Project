-- Synthetic A101 fixture for an isolated Sprint 3 database only.
-- Run after seed 06 and provisioning demo_ketoan. Existing snapshots and payments stay intact.
INSERT INTO receivables (
    billing_period_id, fee_type_id, apartment_id, fee_rate_id, calculation_method,
    area_m2, unit_price_vnd, amount_vnd, issued_at_utc, issued_by, status
)
SELECT p.id, f.id, a.id, r.id, f.calculation_method,
       a.area_m2, r.unit_price_vnd, a.area_m2 * r.unit_price_vnd,
       '2026-10-15 03:00:00.000000', u.id, 'UNPAID'
FROM billing_periods p
JOIN billing_targets t ON t.billing_period_id = p.id
JOIN fee_types f ON f.id = t.fee_type_id
JOIN apartments a ON a.id = t.apartment_id
JOIN fee_rates r ON r.fee_type_id = f.id AND r.effective_from = p.starts_on
JOIN app_users u ON u.username = 'demo_ketoan' AND u.role_code = 'ACCOUNTANT' AND u.active = TRUE
WHERE p.period_code = '2026-10' AND f.code = 'DEMO-AREA' AND a.code = 'A101'
  AND f.calculation_method = 'per_m2' AND a.area_m2 = 70.00 AND r.unit_price_vnd = 7000
  AND NOT EXISTS (
      SELECT 1 FROM receivables existing
      WHERE existing.billing_period_id = p.id AND existing.fee_type_id = f.id AND existing.apartment_id = a.id
  );
