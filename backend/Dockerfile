# syntax=docker/dockerfile:1

# --- Builder: install deps, generate Prisma client, compile TS ---
FROM node:20-alpine AS builder
WORKDIR /app
# OpenSSL is required by Prisma's engines on Alpine/musl.
RUN apk add --no-cache openssl libc6-compat
COPY package.json package-lock.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY src ./src
RUN npm run build
# Compile the seed script to CommonJS JS so the runtime needs no ts-node.
RUN npx tsc prisma/seed.ts --module commonjs --target ES2022 \
    --esModuleInterop --skipLibCheck --moduleResolution node

# --- Runner: production image ---
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# OpenSSL for Prisma's runtime engine; wget (busybox) serves the healthcheck.
RUN apk add --no-cache openssl libc6-compat

# node_modules carries the generated Prisma client + the prisma CLI and ts-node
# needed by the entrypoint (db push + seed). Copied from the builder to avoid a
# second install.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./
# From the builder so the compiled prisma/seed.js is included.
COPY --from=builder /app/prisma ./prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh && chown -R node:node /app

USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s --retries=5 \
  CMD wget -qO- http://localhost:3000/api/v1/health || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
