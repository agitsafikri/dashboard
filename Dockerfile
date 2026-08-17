# syntax=docker/dockerfile:1

# ============================================================
# Stage 1 — Build the Vite bundle
# ============================================================
FROM node:20-alpine AS build
WORKDIR /app

# pnpm 9 (lockfileVersion 9.0)
RUN npm install -g pnpm@9

# Build-time env: Vite BAKES VITE_* into the bundle, so the backend URL
# is fixed at build time. Override per environment with --build-arg.
ARG NODE_ENV=production
ARG VITE_PATH=/
ARG VITE_BASE_URL=http://103.13.206.34:8080/

# Install dependencies first for better layer caching.
# --prod=false forces devDependencies (vite, plugins, vue-tsc) to install even
# though NODE_ENV=production — they are required to build the bundle.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

# Copy the source
COPY . .

# vite.config.ts reads env via loadEnv() from a .env file — generate it from the build args
RUN printf 'NODE_ENV=%s\nVITE_PATH=%s\nVITE_OUTPUT_DIR=./dist\nVITE_BASE_URL=%s\n' \
    "$NODE_ENV" "$VITE_PATH" "$VITE_BASE_URL" > .env

# Build only with Vite. `pnpm build` also runs `vue-tsc -b`; type errors that are
# unrelated to the bundle would break the image, so the type-check is run in CI instead.
RUN pnpm exec vite build

# ============================================================
# Stage 2 — Serve the static bundle with nginx on port 3001
# ============================================================
FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3001/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]

# FROM node:22-alpine

# WORKDIR /app

# COPY package.json pnpm-lock.yaml* ./

# RUN corepack enable
# RUN pnpm install

# COPY . .

# RUN pnpm build

# EXPOSE 3001

# CMD ["pnpm","preview","--host","0.0.0.0","--port","3001"]