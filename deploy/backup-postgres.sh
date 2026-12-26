#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
[ -f .env ] || { echo "Missing deploy/.env" >&2; exit 1; }
mkdir -p backups
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "backups/talkzy-$stamp.dump"
test -s "backups/talkzy-$stamp.dump"
echo "Backup created: backups/talkzy-$stamp.dump"
