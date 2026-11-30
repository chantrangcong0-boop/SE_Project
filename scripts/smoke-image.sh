#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
image=${1:?Usage: bash scripts/smoke-image.sh IMAGE}
suite=${2:-api}
if [[ "$suite" != api && "$suite" != browser ]]; then
  echo 'Choose api or browser.' >&2
  exit 2
fi
root_password=$(openssl rand -hex 24)
app_password=$(openssl rand -hex 24)
AN_CU_BQL_PASSWORD=$(openssl rand -hex 24)
AN_CU_ACCOUNTANT_PASSWORD=$(openssl rand -hex 24)
export AN_CU_BQL_PASSWORD AN_CU_ACCOUNTANT_PASSWORD
account_sql=$(docker run --rm --network none --entrypoint java \
  -e AN_CU_BQL_PASSWORD -e AN_CU_ACCOUNTANT_PASSWORD "$image" \
  -Dloader.main=com.example.backend.auth.DemoAccountSql -cp app.jar \
  org.springframework.boot.loader.launch.PropertiesLauncher)
network=$(docker network create "ancu-ci-$(openssl rand -hex 6)")
db=''
app=''

cleanup() {
  local result=$?
  if (( result != 0 )); then
    if [[ -n "$app" ]]; then docker logs --tail 80 "$app" >&2 || true; fi
    if [[ -n "$db" ]]; then docker logs --tail 40 "$db" >&2 || true; fi
  fi
  if [[ -n "$app" ]]; then docker rm -f "$app" >/dev/null || true; fi
  if [[ -n "$db" ]]; then docker rm -fv "$db" >/dev/null || true; fi
  docker network rm "$network" >/dev/null || true
}
trap cleanup EXIT

db=$(docker run -d --network "$network" --network-alias mysql \
  -e "MYSQL_ROOT_PASSWORD=$root_password" mysql:8.4)

for ((attempt = 1; attempt <= 40; attempt++)); do
  if docker exec -e "MYSQL_PWD=$root_password" "$db" \
    mysql --host=127.0.0.1 --user=root --execute='SELECT 1' >/dev/null 2>&1; then
    break
  fi
  if (( attempt == 40 )); then echo 'MySQL did not start.' >&2; exit 1; fi
  sleep 2
done

{
  cat database/01_schema.sql database/02_seed_demo.sql \
    database/05_sprint2_receivables.sql database/06_seed_sprint2_demo.sql database/07_account_active.sql
  printf '%s\n' "$account_sql"
  cat <<SQL
CREATE USER 'ancu_ci'@'%' IDENTIFIED BY '$app_password';
GRANT SELECT ON an_cu_sprint1.* TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.apartments TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.residents TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.fee_types TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.fee_rates TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE ON an_cu_sprint1.billing_periods TO 'ancu_ci'@'%';
GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.billing_period_fees TO 'ancu_ci'@'%';
GRANT INSERT, DELETE ON an_cu_sprint1.billing_targets TO 'ancu_ci'@'%';
GRANT INSERT ON an_cu_sprint1.receivables TO 'ancu_ci'@'%';
SQL
} | docker exec -i -e "MYSQL_PWD=$root_password" "$db" mysql --user=root --default-character-set=utf8mb4

app=$(docker run -d --network "$network" -p 127.0.0.1::8080 \
  -e DB_URL='jdbc:mysql://mysql:3306/an_cu_sprint1' \
  -e DB_USER=ancu_ci -e "DB_PASSWORD=$app_password" "$image")
url="http://$(docker port "$app" 8080/tcp)"

html=$(curl -fsS --retry 25 --retry-all-errors --retry-delay 2 --max-time 4 "$url/")
asset=$(grep -oE '/assets/[^" ]+\.js' <<< "$html")
curl -fsS "$url$asset" >/dev/null
curl -fsS "$url/favicon.svg" >/dev/null

status=$(curl -sS -w '\n%{http_code}\n' -H "Origin: $url" \
  -H 'Content-Type: application/json' --data '{}' "$url/api/v1/auth/login" | tail -n 1)
if [[ "$status" != 400 ]]; then
  echo "Same-origin login validation returned $status, expected 400." >&2
  exit 1
fi

AN_CU_API_URL="$url" python3 -B tests/api/test_sprint1.py
if [[ "$suite" == browser ]]; then
  ANCU_DISPOSABLE_DEMO=1 ANCU_SPRINT2_UI="$url" node tests/api/sprint2-browser.mjs
else
  ANCU_DISPOSABLE_DEMO=1 ANCU_SPRINT2_URL="$url" python3 -B tests/api/test_sprint2.py
fi
