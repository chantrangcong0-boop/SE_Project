#!/usr/bin/env bash
# Provision a new Docker demo database. Use only an empty MySQL container.
set -euo pipefail

cd "$(dirname "$0")/.."
image=${1:?Usage: bash scripts/provision-docker-demo.sh IMAGE MYSQL_CONTAINER [billing|payments|ht3|upgrade-check]}
db=${2:?Missing MySQL container}
mode=${3:-billing}
case "$mode" in
  billing|payments|ht3|upgrade-check) ;;
  *) echo 'Choose billing, payments, ht3 or upgrade-check.' >&2; exit 2 ;;
esac
: "${ANCU_DB_ROOT_PASSWORD:?Missing MySQL root password}"
: "${ANCU_DB_APP_PASSWORD:?Missing MySQL app password}"
if [[ ! "$ANCU_DB_APP_PASSWORD" =~ ^[[:xdigit:]]{48}$ ]]; then
  echo 'Generate the demo DB app password with openssl rand -hex 24.' >&2
  exit 2
fi

root_mysql() {
  MYSQL_PWD="$ANCU_DB_ROOT_PASSWORD" docker exec -i -e MYSQL_PWD "$db" \
    mysql --user=root --default-character-set=utf8mb4 "$@"
}

existing=$(root_mysql --batch --skip-column-names --execute="
  SELECT (SELECT COUNT(*) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = 'an_cu_sprint1')
       + (SELECT COUNT(*) FROM mysql.user WHERE User = 'ancu_ci');")
if [[ "$existing" != 0 ]]; then
  echo 'Use a fresh MySQL container with no an_cu_sprint1 database or ancu_ci user.' >&2
  exit 1
fi

account_sql=$(docker run --rm --network none --entrypoint java \
  -e AN_CU_BQL_PASSWORD -e AN_CU_ACCOUNTANT_PASSWORD "$image" \
  -Dloader.main=com.example.backend.auth.DemoAccountSql -cp app.jar \
  org.springframework.boot.loader.launch.PropertiesLauncher)

{
  cat database/01_schema.sql database/02_seed_demo.sql \
    database/05_sprint2_receivables.sql database/06_seed_sprint2_demo.sql database/07_account_active.sql
  if [[ "$mode" != upgrade-check ]]; then
    cat database/08_sprint3_payments.sql database/10_ht3_completion.sql \
      database/12_ht3_bluemoon_tables.sql database/13_ht3_bluemoon_alter.sql \
      database/15_v2_resident_event_detail.sql database/16_v2_vehicle_plate_key.sql \
      database/17_v2_row_version.sql
  fi
  printf '%s\n' "$account_sql"
  if [[ "$mode" == payments || "$mode" == ht3 ]]; then
    cat database/09_seed_sprint3_demo.sql
  fi
  if [[ "$mode" == ht3 ]]; then
    cat database/11_seed_ht3_20_apartments.sql database/14_seed_ht3_bluemoon_demo.sql
  fi
  cat <<SQL
CREATE USER 'ancu_ci'@'%' IDENTIFIED BY '$ANCU_DB_APP_PASSWORD';
GRANT SELECT ON an_cu_sprint1.* TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.apartments TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.residents TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.fee_types TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.fee_rates TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.billing_periods TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.billing_period_fees TO 'ancu_ci'@'%';
GRANT INSERT, DELETE ON an_cu_sprint1.billing_targets TO 'ancu_ci'@'%';
GRANT INSERT ON an_cu_sprint1.receivables TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.app_users TO 'ancu_ci'@'%';
SQL
  if [[ "$mode" != upgrade-check ]]; then
    cat <<SQL
GRANT INSERT ON an_cu_sprint1.receivable_payments TO 'ancu_ci'@'%';
GRANT INSERT ON an_cu_sprint1.payment_voids TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.resident_registrations TO 'ancu_ci'@'%';
GRANT INSERT ON an_cu_sprint1.resident_events TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.vehicles TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.donation_campaigns TO 'ancu_ci'@'%';
GRANT INSERT ON an_cu_sprint1.donations TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.utility_readings TO 'ancu_ci'@'%';
SQL
  fi
} | root_mysql

if [[ "$mode" == payments || "$mode" == ht3 ]]; then
  fixture=$(root_mysql --database=an_cu_sprint1 --batch --skip-column-names --execute="
    SELECT r.amount_vnd, COUNT(pay.id) FROM receivables r
    JOIN apartments a ON a.id = r.apartment_id
    JOIN billing_periods p ON p.id = r.billing_period_id
    JOIN fee_types f ON f.id = r.fee_type_id
    LEFT JOIN receivable_payments pay ON pay.receivable_id = r.id
    WHERE a.code = 'A101' AND p.period_code = '2026-10' AND f.code = 'DEMO-AREA'
    GROUP BY r.id, r.amount_vnd;")
  if [[ "$fixture" != $'490000\t0' ]]; then
    echo 'Expected A101 to have a 490000 VND receivable and zero payments.' >&2
    exit 1
  fi
  echo 'A101: 490000 VND due, zero payments.'
fi
