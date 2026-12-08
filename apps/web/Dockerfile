# syntax=docker/dockerfile:1.7
# ResolVida Web — Next.js standalone. Build a partir da raiz do monorepo.
FROM node:22-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci --no-audit --no-fund

FROM deps AS build
ARG API_INTERNAL_URL=http://api:4000
ARG APP_PUBLIC_URL=http://localhost:3000
ENV API_INTERNAL_URL=$API_INTERNAL_URL
ENV APP_PUBLIC_URL=$APP_PUBLIC_URL
ENV NEXT_STANDALONE=true
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/web apps/web
RUN npm run build -w @resolvida/shared && npm run build -w @resolvida/web

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public

EXPOSE 3000
CMD ["node", "apps/web/server.js"]
