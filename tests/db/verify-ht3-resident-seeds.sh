#!/usr/bin/env bash
# Runs only against a new, network-isolated MySQL container.
set -euo pipefail
cd "$(dirname "$0")/../.."

db=$(docker run -d --rm --network none --tmpfs /var/lib/mysql:rw,size=800m \
  -e MYSQL_ALLOW_EMPTY_PASSWORD=yes mysql:8.4)
trap 'docker stop "$db" >/dev/null' EXIT
mysql() {
  docker exec -i "$db" mysql --user=root --default-character-set=utf8mb4 --batch --skip-column-names "$@"
}

for ((attempt = 0; attempt < 40; attempt++)); do
  if mysql --protocol=tcp --host=127.0.0.1 --execute='SELECT 1' >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

mysql < database/01_schema.sql
for step in 02 05 07 08 10 12 13 15; do
  mysql an_cu_sprint1 < database/"${step}"_*.sql
done
mysql an_cu_sprint1 --execute="
  INSERT INTO app_users(username, password_hash, role_code) VALUES ('seed-test', 'unused-test-fixture', 'BQL');"

mysql an_cu_sprint1 < database/11_seed_ht3_20_apartments.sql
result() { mysql an_cu_sprint1 --execute="$1"; }
test "$(result 'SELECT COUNT(*) FROM residents WHERE apartment_id=101 AND is_head=TRUE')" = 1
result "
  SET @resident = (SELECT id FROM residents WHERE apartment_id=101 AND is_head=TRUE);
  UPDATE residents SET is_head=FALSE WHERE id=@resident;
  INSERT INTO resident_events(resident_id, apartment_id, event_type, occurred_on, actor_id, recorded_at_utc)
  VALUES (@resident, 101, 'HEAD_REMOVED', '2026-12-20', (SELECT id FROM app_users), UTC_TIMESTAMP(6));"

# F-13: the head of B209 moves out, then BQL adds a member who is not the head.
new_member_query="SELECT is_head FROM residents WHERE full_name='Seed test member'"
result "
  SET @flat = (SELECT id FROM apartments WHERE code='B209');
  SET @head = (SELECT id FROM residents WHERE apartment_id=@flat AND is_head=TRUE);
  UPDATE residents SET status='MOVED_OUT', moved_out_on='2026-12-15' WHERE id=@head;
  INSERT INTO resident_events(resident_id, apartment_id, event_type, occurred_on, actor_id, recorded_at_utc)
  VALUES (@head, @flat, 'MOVED_OUT', '2026-12-15', (SELECT id FROM app_users), UTC_TIMESTAMP(6));
  INSERT INTO residents(apartment_id, full_name, is_head) VALUES (@flat, 'Seed test member', FALSE);"
test "$(result "$new_member_query")" = 0

mysql an_cu_sprint1 < database/11_seed_ht3_20_apartments.sql
head_count=$(result 'SELECT COUNT(*) FROM residents WHERE apartment_id=101 AND is_head=TRUE')
new_member_head=$(result "$new_member_query")
mysql an_cu_sprint1 < database/14_seed_ht3_bluemoon_demo.sql
event_query="
  SELECT COUNT(*) FROM resident_events e
  JOIN resident_registrations r ON r.resident_id=e.resident_id AND r.starts_on=e.occurred_on
  WHERE e.apartment_id=102 AND e.event_type='TEMP_ABSENCE' AND r.kind='TEMP_ABSENCE'
    AND e.actor_id=r.created_by AND e.detail=r.reason AND e.recorded_at_utc=r.created_at_utc"
first_events=$(result "$event_query")

result "DELETE FROM resident_events WHERE apartment_id=102 AND event_type='TEMP_ABSENCE';"
mysql an_cu_sprint1 < database/14_seed_ht3_bluemoon_demo.sql
repaired_events=$(result "$event_query")
mysql an_cu_sprint1 < database/14_seed_ht3_bluemoon_demo.sql
last_events=$(result "$event_query")

printf 'A101 active heads after replay: %s\n' "$head_count"
printf 'B209 new member is head after replay: %s\n' "$new_member_head"
printf 'A102 registration events after initial run, repair, replay: %s %s %s\n' "$first_events" "$repaired_events" "$last_events"
test "$head_count" = 0
test "$new_member_head" = 0
test "$first_events $repaired_events $last_events" = '1 1 1'
test "$(result 'SELECT COUNT(*) FROM resident_registrations')" = 1
