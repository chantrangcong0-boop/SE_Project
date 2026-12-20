#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
image=${1:?Usage: bash scripts/smoke-image.sh IMAGE [api|browser|payments-db|payments-flow|payments-race|payments-browser|ht3-db|residents-browser]}
suite=${2:-api}
case "$suite" in
  api|browser) mode=billing ;;
  payments-db) mode=upgrade-check ;;
  payments-flow|payments-race|payments-browser) mode=payments ;;
  ht3-db|residents-browser) mode=ht3 ;;
  *) echo 'Choose api, browser, payments-db, payments-flow, payments-race, payments-browser, ht3-db or residents-browser.' >&2; exit 2 ;;
esac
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

db=$(MYSQL_ROOT_PASSWORD="$root_password" docker run -d --network "$network" --network-alias mysql \
  -e MYSQL_ROOT_PASSWORD mysql:8.4)

for ((attempt = 1; attempt <= 40; attempt++)); do
  if MYSQL_PWD="$root_password" docker exec -e MYSQL_PWD "$db" \
    mysql --host=127.0.0.1 --user=root --execute='SELECT 1' >/dev/null 2>&1; then
    break
  fi
  if (( attempt == 40 )); then echo 'MySQL did not start.' >&2; exit 1; fi
  sleep 2
done

export ANCU_DB_ROOT_PASSWORD="$root_password" ANCU_DB_APP_PASSWORD="$app_password"
bash scripts/provision-docker-demo.sh "$image" "$db" "$mode"

case "$suite" in
  payments-db|ht3-db)
    bash tests/db/verify-sprint3-payments.sh "$db" "$suite"
    exit 0
    ;;
esac

app=$(DB_PASSWORD="$app_password" docker run -d --network "$network" -p 127.0.0.1::8080 \
  -e DB_URL='jdbc:mysql://mysql:3306/an_cu_sprint1' \
  -e DB_USER=ancu_ci -e DB_PASSWORD "$image")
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

case "$suite" in
  payments-flow|payments-race)
    ANCU_DISPOSABLE_DEMO=1 AN_CU_API_URL="$url" S3_MYSQL_CONTAINER="$db" S3_MYSQL_PORT=3306 \
      S3_DATABASE=an_cu_sprint1 DB_USER=ancu_ci DB_PASSWORD="$app_password" \
      python3 -B tests/api/sprint3_payments.py "${suite#payments-}"
    ;;
  residents-browser)
    ANCU_DISPOSABLE_DEMO=1 AN_CU_API_URL="$url" \
      node tests/api/ht305-residents-browser.mjs
    ;;
  payments-browser)
    ANCU_DISPOSABLE_DEMO=1 ANCU_SPRINT3_UI_FLOW=1 AN_CU_API_URL="$url" node tests/api/sprint3-issued-browser.mjs
    ;;
  api|browser)
    AN_CU_API_URL="$url" python3 -B tests/api/test_sprint1.py
    if [[ "$suite" == browser ]]; then
      ANCU_DISPOSABLE_DEMO=1 ANCU_SPRINT2_UI="$url" node tests/api/sprint2-browser.mjs
    else
      ANCU_DISPOSABLE_DEMO=1 ANCU_SPRINT2_URL="$url" python3 -B tests/api/test_sprint2.py
    fi
    ;;
esac
