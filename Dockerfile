# syntax=docker/dockerfile:1

FROM node:24-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY angular.json ngsw-config.json tsconfig*.json .postcssrc.json ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

LABEL org.opencontainers.image.title="time-tracker-web-app"

# Coolify teste la santé avec curl : l'image alpine n'en a pas par défaut.
USER root
RUN apk add --no-cache curl
USER nginx

COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=nginx:nginx docker/securite.inc /etc/nginx/conf.d/securite.inc
COPY --chown=nginx:nginx --chmod=755 docker/40-config.sh /docker-entrypoint.d/40-config.sh
COPY --from=builder --chown=nginx:nginx /app/dist/time-tracker-web-app/browser /usr/share/nginx/html

ENV API_URL=""
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null || exit 1
