#!/usr/bin/env bash
# Invoked by smoke-image.sh payments-db or ht3-db on disposable MySQL.
set -euo pipefail

db=${1:?Missing disposable MySQL container}
suite=${2:-payments-db}
root_mysql() {
  MYSQL_PWD="$ANCU_DB_ROOT_PASSWORD" docker exec -i -e MYSQL_PWD "$db" mysql \
    --user=root --database=an_cu_sprint1 --default-character-set=utf8mb4 --batch --skip-column-names "$@"
}
app_mysql() {
  MYSQL_PWD="$ANCU_DB_APP_PASSWORD" docker exec -i -e MYSQL_PWD "$db" mysql \
    --protocol=TCP --host=127.0.0.1 --user=ancu_ci --database=an_cu_sprint1 \
    --default-character-set=utf8mb4 --batch --skip-column-names "$@"
}
expect_error() {
  local expected=$1 sql=$2 error
  if error=$(app_mysql --execute="$sql" 2>&1) || [[ "$error" != *"ERROR $expected "* ]]; then
    printf 'Expected MySQL error %s, got: %s\n' "$expected" "$error" >&2
    exit 1
  fi
}

snapshot_query="SELECT r.* FROM receivables r
  JOIN apartments a ON a.id = r.apartment_id
  JOIN billing_periods p ON p.id = r.billing_period_id
  JOIN fee_types f ON f.id = r.fee_type_id
  WHERE a.code = 'A101' AND p.period_code = '2026-10' AND f.code = 'DEMO-AREA'"

verify_ht3_fixture() {
  local snapshot=$1 expected_payments=$2
  [[ $(app_mysql --execute="$snapshot_query") == "$snapshot" ]]
  [[ $(app_mysql --execute="SELECT COUNT(*) FROM receivable_payments
    WHERE receivable_id = ${snapshot%%$'\t'*};") == "$expected_payments" ]]
  [[ $(app_mysql --execute='SELECT COUNT(*) FROM apartments;') == 20 ]]
  [[ $(app_mysql --execute="SELECT COUNT(*) FROM (
    SELECT a.id FROM apartments a LEFT JOIN residents r ON r.apartment_id = a.id
    GROUP BY a.id HAVING COUNT(r.id) BETWEEN 1 AND 3
      AND SUM(r.is_head = TRUE AND r.status = 'ACTIVE') = 1
  ) AS seeded_apartments;") == 20 ]]
  [[ $(app_mysql --execute="SELECT area_m2 FROM apartments WHERE code = 'A102';") == 62.50 ]]
  printf 'HT3 fixture: 20 apartments with 1–3 residents and 1 active head each, A102 62.50 m², A101 490000 VND (%s payments).\n' "$expected_payments"
}

if [[ "$suite" == ht3-db ]]; then
  clean_snapshot=$(app_mysql --execute="$snapshot_query")
  [[ -n "$clean_snapshot" && "$clean_snapshot" == *$'\t490000\t'* ]]
  verify_ht3_fixture "$clean_snapshot" 0
  residents_before=$(root_mysql --execute='SELECT * FROM residents ORDER BY id;')
  root_mysql < database/10_ht3_completion.sql
  root_mysql < database/11_seed_ht3_20_apartments.sql
  [[ $(root_mysql --execute='SELECT * FROM residents ORDER BY id;') == "$residents_before" ]]
  verify_ht3_fixture "$clean_snapshot" 0
  printf 'PASS: MySQL %s | clean bootstrap 01 → 02 → 05 → 06 → 07 → 08 → 10, fixture 09 + 11 and replay.\n' "$(app_mysql --execute='SELECT VERSION()')"
  exit 0
fi

root_mysql < database/09_seed_sprint3_demo.sql
before=$(root_mysql --execute="$snapshot_query")
[[ -n "$before" ]]
root_mysql < database/08_sprint3_payments.sql
root_mysql --execute="GRANT INSERT ON an_cu_sprint1.receivable_payments TO 'ancu_ci'@'%';"
[[ $(app_mysql --execute="$snapshot_query") == "$before" ]]

receivable_id=${before%%$'\t'*}
recorder_id=$(app_mysql --execute="SELECT id FROM app_users WHERE username = 'demo_ketoan'")
[[ "$receivable_id" =~ ^[0-9]+$ && "$recorder_id" =~ ^[0-9]+$ ]]
balance_query="SELECT r.amount_vnd, COUNT(p.id), COALESCE(SUM(p.amount_vnd), 0),
  r.amount_vnd - COALESCE(SUM(p.amount_vnd), 0)
  FROM receivables r LEFT JOIN receivable_payments p ON p.receivable_id = r.id
  WHERE r.id = $receivable_id GROUP BY r.id, r.amount_vnd"
[[ $(app_mysql --execute="$balance_query") == $'490000\t0\t0\t490000' ]]
printf 'MySQL %s | ancu_ci | 05 + 07 -> 08\n' "$(app_mysql --execute='SELECT VERSION()')"
printf 'A101 before/after migration: same snapshot (ID %s, 490000 VND), 0 payments\n' "$receivable_id"

insert='INSERT INTO receivable_payments (receivable_id, receipt_code, amount_vnd, paid_after_vnd, client_request_id, recorded_at_utc, recorded_by) VALUES'
app_mysql --execute="$insert
  ($receivable_id, 'PT-DEMO-01', 300000, 300000, 'req-a101-01', '2026-10-15 03:01:00', $recorder_id),
  ($receivable_id, 'PT-DEMO-02', 190000, 490000, 'req-a101-02', '2026-10-15 03:01:00', $recorder_id);"
expect_error 1062 "$insert ($receivable_id, 'PT-DEMO-03', 1, 490001, 'req-a101-01', UTC_TIMESTAMP(6), $recorder_id);"
expect_error 1062 "$insert ($receivable_id, 'PT-DEMO-01', 1, 490001, 'req-a101-03', UTC_TIMESTAMP(6), $recorder_id);"
expect_error 3819 "$insert ($receivable_id, 'PT-DEMO-03', 0, 490000, 'req-a101-03', UTC_TIMESTAMP(6), $recorder_id);"
expect_error 1452 "$insert (-1, 'PT-DEMO-03', 1, 1, 'req-a101-03', UTC_TIMESTAMP(6), $recorder_id);"
expect_error 1452 "$insert ($receivable_id, 'PT-DEMO-03', 1, 490001, 'req-a101-03', UTC_TIMESTAMP(6), -1);"
expect_error 1142 "UPDATE receivable_payments SET amount_vnd = 1 WHERE receivable_id = $receivable_id;"
expect_error 1142 "DELETE FROM receivable_payments WHERE receivable_id = $receivable_id;"
expect_error 1142 "SELECT id FROM receivables WHERE id = $receivable_id FOR UPDATE;"
[[ $(app_mysql --execute="START TRANSACTION;
  SELECT pf.billing_period_id FROM billing_period_fees pf
    JOIN receivables r ON r.billing_period_id = pf.billing_period_id AND r.fee_type_id = pf.fee_type_id
    WHERE r.id = $receivable_id FOR UPDATE OF pf; ROLLBACK;") =~ ^[0-9]+$ ]]
echo 'App grants: SELECT/INSERT succeed, UPDATE/DELETE blocked. FOR UPDATE allowed on period-fee, denied on receivables.'

root_mysql < database/08_sprint3_payments.sql
root_mysql < database/09_seed_sprint3_demo.sql
[[ $(app_mysql --execute="$snapshot_query") == "$before" ]]
[[ $(app_mysql --execute="$balance_query") == $'490000\t2\t490000\t0' ]]
history=$(app_mysql --execute="SELECT p.receipt_code, p.amount_vnd, p.paid_after_vnd, r.amount_vnd - p.paid_after_vnd
  FROM receivable_payments p JOIN receivables r ON r.id = p.receivable_id
  WHERE p.receivable_id = $receivable_id ORDER BY p.recorded_at_utc, p.id")
[[ "$history" == $'PT-DEMO-01\t300000\t300000\t190000\nPT-DEMO-02\t190000\t490000\t0' ]]
printf 'A101 receipts (paid, cumulative, remaining):\n%s\n' "$history"
echo 'PASS: snapshot, fixture, constraints, app grants and replay on disposable MySQL.'

root_mysql < database/10_ht3_completion.sql
root_mysql < database/10_ht3_completion.sql
root_mysql --execute="GRANT INSERT ON an_cu_sprint1.payment_voids TO 'ancu_ci'@'%';"
[[ $(app_mysql --execute="$snapshot_query") == "$before" ]]
[[ $(app_mysql --execute="$balance_query") == $'490000\t2\t490000\t0' ]]
methods=$(app_mysql --execute="SELECT receipt_code, amount_vnd, paid_after_vnd, payment_method
  FROM receivable_payments WHERE receivable_id = $receivable_id ORDER BY id;")
[[ "$methods" == $'PT-DEMO-01\t300000\t300000\tCASH\nPT-DEMO-02\t190000\t490000\tCASH' ]]
printf 'Migration 10 replay: original A101 snapshot and 2 historical payments preserved; legacy method CASH.\n'

first_payment=$(app_mysql --execute="SELECT id FROM receivable_payments WHERE receipt_code = 'PT-DEMO-01';")
expect_error 3819 "INSERT INTO receivable_payments
  (receivable_id, receipt_code, amount_vnd, paid_after_vnd, client_request_id, recorded_at_utc, recorded_by, payment_method)
  VALUES ($receivable_id, 'HT3-METHOD', 1, 490001, 'ht3-method', UTC_TIMESTAMP(6), $recorder_id, 'cash');"
app_mysql --execute="START TRANSACTION;
  INSERT INTO receivable_payments
    (receivable_id, receipt_code, amount_vnd, paid_after_vnd, client_request_id, recorded_at_utc, recorded_by, payment_method)
    VALUES ($receivable_id, 'HT3-METHOD', 1, 490001, 'ht3-method', UTC_TIMESTAMP(6), $recorder_id, 'TRANSFER');
  ROLLBACK;"
void_insert='INSERT INTO payment_voids (payment_id, reason, voided_by, voided_at_utc) VALUES'
expect_error 3819 "$void_insert ($first_payment, '   ', $recorder_id, UTC_TIMESTAMP(6));"
expect_error 1452 "$void_insert (-1, 'Kiểm FK lần thu', $recorder_id, UTC_TIMESTAMP(6));"
expect_error 1452 "$void_insert ($first_payment, 'Kiểm FK người hủy', -1, UTC_TIMESTAMP(6));"
app_mysql --execute="$void_insert ($first_payment, 'Ghi nhầm căn', $recorder_id, UTC_TIMESTAMP(6));"
expect_error 1062 "$void_insert ($first_payment, 'Hủy lần hai', $recorder_id, UTC_TIMESTAMP(6));"
expect_error 1142 "UPDATE payment_voids SET reason = 'Khác' WHERE payment_id = $first_payment;"
expect_error 1142 "DELETE FROM payment_voids WHERE payment_id = $first_payment;"
[[ $(app_mysql --execute="SELECT COUNT(*) FROM payment_voids WHERE payment_id = $first_payment;") == 1 ]]
[[ $(app_mysql --execute="SELECT p.amount_vnd FROM receivable_payments p
  JOIN payment_voids v ON v.payment_id = p.id WHERE v.payment_id = $first_payment;") == 300000 ]]

# Seed 11 now checks resident history, which is absent in the upgrade-check bootstrap.
root_mysql < database/12_ht3_bluemoon_tables.sql
root_mysql < database/04_seed_demo_extended.sql
root_mysql < database/11_seed_ht3_20_apartments.sql
verify_ht3_fixture "$before" 2
expect_error 1062 "INSERT INTO residents (apartment_id, full_name, is_head) VALUES (101, 'Chủ hộ thứ hai', TRUE);"
expect_error 3819 "INSERT INTO residents (apartment_id, full_name, status) VALUES (101, 'Thiếu ngày chuyển đi', 'MOVED_OUT');"
[[ $(app_mysql --execute="START TRANSACTION;
  UPDATE residents SET status = 'MOVED_OUT', moved_out_on = '2026-12-01'
    WHERE apartment_id = 101 AND is_head = TRUE AND status = 'ACTIVE';
  INSERT INTO residents (apartment_id, full_name, is_head) VALUES (101, 'Chủ hộ mới', TRUE);
  SELECT COUNT(*) FROM residents WHERE apartment_id = 101 AND is_head = TRUE AND status = 'ACTIVE';
  ROLLBACK;") == 1 ]]
expect_error 1452 "UPDATE billing_periods SET closed_by = -1 WHERE period_code = '2026-10';"
[[ $(app_mysql --execute="START TRANSACTION;
  UPDATE billing_periods SET status = 'CLOSED', closed_by = $recorder_id, closed_at_utc = UTC_TIMESTAMP(6)
    WHERE period_code = '2026-10';
  SELECT COUNT(*) FROM billing_periods WHERE period_code = '2026-10' AND status = 'CLOSED'
    AND closed_by = $recorder_id AND closed_at_utc IS NOT NULL;
  ROLLBACK;") == 1 ]]

rounding_case="START TRANSACTION;
  INSERT INTO fee_rates (fee_type_id, unit_price_vnd, effective_from)
    SELECT id, 7001, '2026-12-01' FROM fee_types WHERE code = 'DEMO-AREA';
  SET @rounding_rate_id = LAST_INSERT_ID();
  INSERT INTO receivables (billing_period_id, fee_type_id, apartment_id, fee_rate_id,
    calculation_method, area_m2, unit_price_vnd, amount_vnd, issued_at_utc, issued_by, status)
  SELECT p.id, f.id, a.id, @rounding_rate_id, 'per_m2', a.area_m2, 7001, TEST_AMOUNT,
    UTC_TIMESTAMP(6), $recorder_id, 'UNPAID'
  FROM apartments a JOIN billing_targets t ON t.apartment_id = a.id
  JOIN billing_periods p ON p.id = t.billing_period_id
  JOIN fee_types f ON f.id = t.fee_type_id
  WHERE a.code = 'A102' AND f.code = 'DEMO-AREA' AND p.period_code = '2026-10';
  SELECT amount_vnd FROM receivables WHERE id = LAST_INSERT_ID();
  ROLLBACK;"
expect_error 3819 "${rounding_case/TEST_AMOUNT/437562}"
[[ $(app_mysql --execute="${rounding_case/TEST_AMOUNT/437563}") == 437563 ]]
echo 'PASS: migration 10 on populated Sprint 3 DB, replay, payment method, void audit, active heads, close metadata and A102 HALF_UP (437563 VND).'
