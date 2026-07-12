#!/bin/sh
set -e

echo "→ Applying database schema (prisma db push)..."
npx prisma db push --skip-generate --accept-data-loss

# Seed only when the database is empty, so restarts don't wipe user-created data.
# The seed script is destructive (deleteMany + recreate), hence the guard.
if node -e "const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.user.count().then(c=>process.exit(c>0?0:1)).catch(()=>process.exit(1))"; then
  echo "→ Database already seeded, skipping."
else
  echo "→ Seeding database..."
  node prisma/seed.js
fi

echo "→ Starting server..."
exec node dist/index.js
