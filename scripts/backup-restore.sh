#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="${BACKUP_DIR:-$ROOT/var/backups}"
mkdir -p "$OUT_DIR"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

export PGPASSWORD="${PGPASSWORD:-casec}"
DUMP="$OUT_DIR/casec-$STAMP.sql"
pg_dump "$DATABASE_URL" --no-owner --format=plain > "$DUMP"
# Newer dump clients emit SET transaction_timeout, which PostgreSQL 16 rejects.
sed -i '/^SET transaction_timeout/d' "$DUMP"
echo "Wrote $DUMP"

if [[ "${1:-}" == "--restore-test" ]]; then
  RESTORE_DB="${RESTORE_DATABASE_URL:-postgresql://casec:casec@127.0.0.1:5432/casec_restore}"
  dropdb --if-exists -h 127.0.0.1 -U casec casec_restore
  createdb -h 127.0.0.1 -U casec casec_restore
  psql "$RESTORE_DB" -v ON_ERROR_STOP=1 < "$DUMP" >/dev/null
  COUNT="$(psql "$RESTORE_DB" -tAc "SELECT count(*) FROM accounts")"
  echo "Restore test recovered ${COUNT} account rows"
  echo "$STAMP restore_ok accounts=$COUNT dump=$DUMP" >> "$OUT_DIR/restore-log.txt"
fi
