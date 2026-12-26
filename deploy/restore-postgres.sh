#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
file="${1:-}"
[ -n "$file" ] && [ -s "$file" ] || { echo "Usage: $0 backups/backup.dump" >&2; exit 2; }
echo "WARNING: this replaces objects in the target database."
printf "Type RESTORE to continue: "
read answer
[ "$answer" = "RESTORE" ] || exit 1
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < "$file"
