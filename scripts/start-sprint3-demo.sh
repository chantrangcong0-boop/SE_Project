#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
image=${1:?Usage: bash scripts/start-sprint3-demo.sh IMAGE [PORT] [payments|ht3]}
port=${2:-18080}
mode=${3:-payments}
case "$mode" in
  payments|ht3) ;;
  *) echo 'Choose payments or ht3.' >&2; exit 2 ;;
esac
if [[ ! "$port" =~ ^[1-9][0-9]{0,4}$ ]] || (( port > 65535 )); then
  echo 'Choose a local port from 1 to 65535.' >&2
  exit 2
fi
docker image inspect "$image" >/dev/null

if [[ -z "${AN_CU_BQL_PASSWORD:-}" ]]; then
  read -rsp 'Mật khẩu demo BQL: ' AN_CU_BQL_PASSWORD; printf '\n'
fi
if [[ -z "${AN_CU_ACCOUNTANT_PASSWORD:-}" ]]; then
  read -rsp 'Mật khẩu demo Kế toán: ' AN_CU_ACCOUNTANT_PASSWORD; printf '\n'
fi
export AN_CU_BQL_PASSWORD AN_CU_ACCOUNTANT_PASSWORD

ANCU_DB_ROOT_PASSWORD=$(openssl rand -hex 24)
ANCU_DB_APP_PASSWORD=$(openssl rand -hex 24)
export ANCU_DB_ROOT_PASSWORD ANCU_DB_APP_PASSWORD
network=$(docker network create "ancu-s3-local-$(openssl rand -hex 6)")
db='' app=''

cleanup() {
  if [[ -n "$app" ]]; then docker rm -f "$app" >/dev/null || true; fi
  if [[ -n "$db" ]]; then docker rm -fv "$db" >/dev/null || true; fi
  docker network rm "$network" >/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

db=$(MYSQL_ROOT_PASSWORD="$ANCU_DB_ROOT_PASSWORD" docker run -d --network "$network" --network-alias mysql \
  -e MYSQL_ROOT_PASSWORD mysql:8.4)
for ((attempt = 1; attempt <= 40; attempt++)); do
  if docker exec -e "MYSQL_PWD=$ANCU_DB_ROOT_PASSWORD" "$db" \
    mysql --host=127.0.0.1 --user=root --execute='SELECT 1' >/dev/null 2>&1; then
    break
  fi
  if (( attempt == 40 )); then echo 'MySQL did not start.' >&2; exit 1; fi
  sleep 2
done

bash scripts/provision-docker-demo.sh "$image" "$db" "$mode"
url="http://127.0.0.1:$port"
app=$(DB_PASSWORD="$ANCU_DB_APP_PASSWORD" APP_AUTH_ALLOWED_ORIGINS="$url" docker run -d \
  --network "$network" -p "127.0.0.1:$port:8080" \
  -e DB_URL=jdbc:mysql://mysql:3306/an_cu_sprint1 -e DB_USER=ancu_ci \
  -e DB_PASSWORD -e APP_AUTH_ALLOWED_ORIGINS "$image")
unset AN_CU_BQL_PASSWORD AN_CU_ACCOUNTANT_PASSWORD ANCU_DB_ROOT_PASSWORD ANCU_DB_APP_PASSWORD

for ((attempt = 1; attempt <= 30; attempt++)); do
  if curl -fsS --max-time 3 "$url/" >/dev/null 2>&1; then break; fi
  if (( attempt == 30 )); then echo 'Demo app did not start.' >&2; exit 1; fi
  sleep 2
done

printf 'RUNNING %s · image %s · BQL demo_bql · Kế toán demo_ketoan\n' "$url" "$image"
printf 'Nhấn Enter hoặc Ctrl+C để dừng và dọn môi trường demo.\n'
read -r || true
