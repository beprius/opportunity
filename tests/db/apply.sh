#!/usr/bin/env bash
# Recreates a disposable test database: Supabase shim + all migrations + seed.
# Usage: DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres tests/db/apply.sh
set -euo pipefail
ADMIN_URL="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
DB="${TEST_DB_NAME:-opportunity_test}"
BASE="${ADMIN_URL%/*}"
psql "$ADMIN_URL" -q -v ON_ERROR_STOP=1 -c "drop database if exists $DB with (force)" -c "create database $DB"
URL="$BASE/$DB"
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
psql "$URL" -q -v ON_ERROR_STOP=1 -f "$DIR/tests/db/supabase-shim.sql"
for f in "$DIR"/supabase/migrations/*.sql; do
  psql "$URL" -q -v ON_ERROR_STOP=1 -f "$f"
done
if [ "${WITH_SEED:-0}" = "1" ]; then psql "$URL" -q -v ON_ERROR_STOP=1 -f "$DIR/supabase/seed.sql"; fi
echo "$URL"
