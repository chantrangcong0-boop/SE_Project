#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
image=${1:?Usage: bash scripts/smoke-image.sh IMAGE [api|browser|payments-db]}
suite=${2:-api}
if [[ "$suite" != api && "$suite" != browser && "$suite" != payments-db ]]; then
  echo 'Choose api, browser or payments-db.' >&2
  exit 2
fi
root_password=$(openssl rand -hex 24)
app_password=$(openssl rand -hex 24)
AN_CU_BQL_PASSWORD=$(openssl rand -hex 24)
AN_CU_ACCOUNTANT_PASSWORD=$(openssl rand -hex 24)
export AN_CU_BQL_PASSWORD AN_CU_ACCOUNTANT_PASSWORD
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

mode=billing
if [[ "$suite" == payments-db ]]; then mode=upgrade-check; fi
export ANCU_DB_ROOT_PASSWORD="$root_password" ANCU_DB_APP_PASSWORD="$app_password"
bash scripts/provision-docker-demo.sh "$image" "$db" "$mode"

if [[ "$suite" == payments-db ]]; then
  bash tests/db/verify-sprint3-payments.sh "$db"
  exit 0
fi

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
