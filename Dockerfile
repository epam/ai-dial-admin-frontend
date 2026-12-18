FROM node:24.22.2-alpine3.24 AS busybox-build

ARG TARGETARCH
RUN mkdir /out \
 && if [ $TARGETARCH = arm64 ]; then \
      apk add --no-cache alpine-sdk git \
      && adduser -D builder \
      && addgroup builder abuild \
      && su builder -c 'abuild-keygen -a -n' \
      && cp /home/builder/.abuild/*.rsa.pub /etc/apk/keys/ \
      && su builder -c 'git init /home/builder/aports && git -C /home/builder/aports remote add origin https://github.com/alpinelinux/aports.git && git -C /home/builder/aports fetch --depth=1 --filter=blob:none origin 6886ccb041fe43c9cf0f1a76ad3d9a1f2a24785c && git -C /home/builder/aports sparse-checkout init --cone && git -C /home/builder/aports sparse-checkout set main/busybox && git -C /home/builder/aports checkout --detach FETCH_HEAD && cd /home/builder/aports/main/busybox && abuild -r' \
      && find /home/builder/packages -type f -name '*.apk' -exec cp '{}' /out/ \; \
      && cp /home/builder/.abuild/*.rsa.pub /out/; \
    fi

FROM node:24.22.2-alpine3.24 AS base

ARG TARGETARCH

# Pin npm for builds; remove its bundled dependencies from the final image below.
RUN --mount=type=bind,from=busybox-build,source=/out,target=/tmp/busybox-packages \
    apk upgrade --no-cache busybox busybox-binsh libcrypto3 libssl3 ssl_client zlib \
 && if [ $TARGETARCH = arm64 ]; then \
      cp /tmp/busybox-packages/*.rsa.pub /etc/apk/keys/ \
      && apk add --no-cache /tmp/busybox-packages/busybox-1.37.0-r35.apk /tmp/busybox-packages/busybox-binsh-1.37.0-r35.apk /tmp/busybox-packages/ssl_client-1.37.0-r35.apk \
      && rm /etc/apk/keys/$(basename /tmp/busybox-packages/*.rsa.pub); \
    else \
      apk add --no-cache 'busybox>=1.37.0-r35' 'busybox-binsh>=1.37.0-r35' 'ssl_client>=1.37.0-r35'; \
    fi \
 && npm install --global npm@12.1.0

FROM base AS deps
WORKDIR /app

COPY package*.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build
RUN rm -rf /app/dist/apps/ai-dial-admin/.next/cache

FROM deps AS prod-deps
WORKDIR /app
RUN npm prune --omit=dev

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# Runtime starts with node directly. Project overrides do not patch global npm's
# bundled dependencies, so remove npm/npx and its cache.
RUN npm cache clean --force \
 && rm -rf /usr/local/lib/node_modules/npm \
 && rm -f /usr/local/bin/npm /usr/local/bin/npx

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/dist/apps/ai-dial-admin ./
COPY --from=prod-deps --chown=nextjs:nodejs /app/node_modules ./node_modules

USER nextjs

EXPOSE 3000 9464

# Equivalent of the generated `npm run start` (`next start`), without npm.
CMD ["node", "node_modules/next/dist/bin/next", "start"]
