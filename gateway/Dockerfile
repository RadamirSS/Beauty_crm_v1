FROM node:22-bookworm-slim
WORKDIR /app
COPY gateway/ ./
COPY site/messages.json site/i18n-core.js ./
RUN mkdir -p /data && chown node:node /data
ARG BEAUTY_REVISION=local
LABEL org.opencontainers.image.revision=$BEAUTY_REVISION
RUN printf '%s' "$BEAUTY_REVISION" > REVISION
USER node
ENV NODE_ENV=production
CMD ["node","server.mjs"]
