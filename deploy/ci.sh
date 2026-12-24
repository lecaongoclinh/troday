#!/usr/bin/env bash
# Run only on a fresh GitHub-hosted runner. No production configuration is read.
set -euo pipefail
: "${RUNNER_TEMP:?Expected a GitHub Actions runner}"
: "${GITHUB_RUN_ID:?Missing run ID}"
export COMPOSE_PROJECT_NAME="troday-ci-$GITHUB_RUN_ID"
work="$(mktemp -d "$RUNNER_TEMP/troday.XXXXXXXX")"
unzip -q .cache/deploy/troday-deploy.zip -d "$work"
cd "$work/troday"
python3 -m compileall -q AI deploy
python3 deploy/configure.py --domain ci.example.com
dc() { bash deploy/dc.sh "$@"; }
dc config --quiet
trap 'dc down --volumes --remove-orphans' EXIT
dc build db be web
dc up -d --no-build --wait --wait-timeout 420 db
sql() {
  dc exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --default-character-set=utf8mb4 -N -B -u root troday'
}
sql < deploy/lifestyle-criteria.sql
sql < deploy/lifestyle-criteria.sql
counts="$(sql <<'SQL'
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE';
SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema=DATABASE();
SELECT COUNT(*) FROM information_schema.routines WHERE routine_schema=DATABASE() AND routine_type='PROCEDURE';
SELECT COUNT(*) FROM lifestyle_criteria;
SQL
)"
expected=$'49\n36\n35\n8'
printf 'Tables, triggers, procedures and lifestyle criteria\n%s\n' "$counts"
if [[ "$counts" != "$expected" ]]; then
  printf '::error::Database counts (tables, triggers, procedures, lifestyle criteria) expected [%s], got [%s]\n' \
    "${expected//$'\n'/, }" "${counts//$'\n'/, }"
  exit 1
fi
dc up -d --no-build --wait --wait-timeout 300 be
dc exec -T be curl -fsS --max-time 10 'http://127.0.0.1:8081/api/v1/posts?pageSize=1' \
  | jq -e '.data.items | type == "array"'
dc run --rm --no-deps -T --entrypoint caddy web validate --config /etc/caddy/Caddyfile
