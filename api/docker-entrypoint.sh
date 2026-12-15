#!/bin/sh
set -e

echo "Application des migrations..."
npx prisma migrate deploy

if [ "${SEED_ON_START}" = "true" ]; then
  echo "Remplissage de l'agenda de démonstration..."
  node dist/seed.js
fi

exec "$@"
