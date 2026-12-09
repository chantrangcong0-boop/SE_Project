#!/usr/bin/env bash
# Invoked by smoke-image.sh payments-db on its disposable Sprint 2 database.
set -euo pipefail

db=${1:?Missing disposable MySQL container}
root_mysql() {
  docker exec -i -e "MYSQL_PWD=$ANCU_DB_ROOT_PASSWORD" "$db" mysql \
    --user=root --database=an_cu_sprint1 --default-character-set=utf8mb4 --batch --skip-column-names "$@"
}
app_mysql() {
  docker exec -i -e "MYSQL_PWD=$ANCU_DB_APP_PASSWORD" "$db" mysql \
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
