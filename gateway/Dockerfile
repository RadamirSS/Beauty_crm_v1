FROM node:22-bookworm-slim
WORKDIR /app
COPY gateway/ ./
RUN mkdir -p /data && chown node:node /data
USER node
ENV NODE_ENV=production
CMD ["node","server.mjs"]
