# syntax=docker/dockerfile:1.7
# ResolVida API — NestJS + Prisma. Build a partir da raiz do monorepo.
FROM node:22-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @resolvida/shared \
  && npm run prisma:generate -w @resolvida/api \
  && npm run build -w @resolvida/api

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=4000

# Copia do estágio de build para incluir o Prisma Client gerado.
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/src/demo ./apps/api/src/demo
COPY --from=build /app/apps/api/src/common ./apps/api/src/common
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json

EXPOSE 4000
CMD ["node", "apps/api/dist/src/main.js"]
