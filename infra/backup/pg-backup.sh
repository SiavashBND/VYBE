#!/usr/bin/env bash
# Daily logical backup (cron: 0 3 * * *). Point-in-time recovery uses the archived WAL in /opt/vybe/wal
# plus a weekly base backup (pg_basebackup). Ship both to off-site S3-compatible storage.
set -euo pipefail
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT=/opt/vybe/backups/vybe-$STAMP.dump
mkdir -p /opt/vybe/backups
docker exec vybe-infra-postgres-1 pg_dump -U vybe -Fc vybe > "$OUT"
if [ "$(date -u +%u)" = 7 ]; then
  docker exec vybe-infra-postgres-1 pg_basebackup -U vybe -D - -Ft -z > "/opt/vybe/backups/base-$STAMP.tar.gz"
fi
# Upload (configure an S3 alias with `mc alias set offsite ...`):
mc cp "$OUT" "offsite/vybe-backups/" && find /opt/vybe/backups -mtime +14 -delete
