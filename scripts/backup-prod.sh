#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

# Carga POSTGRES_USER / POSTGRES_DB del archivo de producción.
if [ -f .env.production ]; then
  set -a
  . ./.env.production
  set +a
fi

COMPOSE_FILE="docker-compose.prod.yml"
STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
DEST="backups/$STAMP"

mkdir -p "$DEST"

echo "Respaldando base de datos..."
docker compose --env-file .env.production -f "$COMPOSE_FILE" exec -T db \
  pg_dump -U "${POSTGRES_USER:-vetsoft}" "${POSTGRES_DB:-vetsoft}" \
  > "$DEST/vetsoft.sql"

echo "Respaldando uploads..."
docker compose --env-file .env.production -f "$COMPOSE_FILE" cp \
  app:/app/public/uploads "$DEST/uploads"

echo "✔ Respaldo en $DEST"
