#!/usr/bin/env bash
# Daily automated PostgreSQL backup for BALDOUR SaaS Platform (keeps 14 days retention)
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/baldour}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%d_%H%M%S)"
OUT_FILE="$BACKUP_DIR/baldour_prod_${STAMP}.sql.gz"

echo "[BALDOUR Backup] Dumping PostgreSQL to $OUT_FILE ..."
docker compose exec -T postgres pg_dump -U baldour -d baldour_prod | gzip > "$OUT_FILE"
find "$BACKUP_DIR" -name "baldour_prod_*.sql.gz" -mtime +14 -delete
echo "[BALDOUR Backup] Complete: $(du -h "$OUT_FILE" | cut -f1)"
