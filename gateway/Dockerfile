FROM node:22-bookworm-slim
WORKDIR /app
COPY gateway/ ./
COPY site/messages.json site/i18n-core.js ./
RUN mkdir -p /data && chown node:node /data
USER node
ENV NODE_ENV=production
CMD ["node","server.mjs"]
