# Multi-stage production & uniform development image for M2 Intelligence AI
# Ensures identical Node runtime and dependency resolution across laptops and servers.

FROM node:26-alpine AS base
WORKDIR /app
ENV NODE_ENV=development
ENV PORT=3000

# Install dependencies cleanly from lockfile when present
FROM base AS deps
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

# Development container stage
FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Build production frontend bundle
FROM deps AS build
ENV NODE_ENV=production
COPY . .
RUN npm run build

# Minimal hardened production runtime image
FROM node:26-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Run as non-root user
RUN addgroup -S m2group && adduser -S m2user -G m2group

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev --no-audit --no-fund; else npm install --omit=dev --no-audit --no-fund; fi
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.ts ./server.ts
COPY --from=build /app/server ./server
COPY --from=build /app/src/core/security ./src/core/security
COPY --from=build /app/tsconfig.json ./tsconfig.json

RUN mkdir -p /app/data && chown -R m2user:m2group /app
USER m2user

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["npx", "tsx", "server.ts"]
