# Dockerfile iahome.fr - build Next.js dans l image Linux, sans .next Windows.

FROM node:20-bookworm AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS=--max-old-space-size=8192

COPY package.json package-lock.json ./
RUN npm ci

COPY public ./public
COPY src ./src
COPY scripts ./scripts
COPY next.config.ts tsconfig.json postcss.config.mjs ./
COPY env.production.local ./.env.production
COPY env.production.local ./.env.local

ENV NODE_ENV=production
RUN rm -rf .next && npm run build && test -f .next/BUILD_ID

FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat curl
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache curl

COPY env.production.local ./.env.production
COPY env.production.local ./.env.local
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./package.json
COPY public ./public
COPY --from=builder /app/.next ./.next

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && mkdir -p /app/logs \
  && chown -R nextjs:nodejs /app

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=3 \
  CMD curl -sf http://127.0.0.1:3000/ || exit 1

CMD ["npm", "start"]
