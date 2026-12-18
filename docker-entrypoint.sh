#!/bin/sh
set -e

echo "VetSoft: aplicando migraciones..."
npx prisma migrate deploy

echo "VetSoft: iniciando servidor en :3004..."
exec npm start -- -p 3004
