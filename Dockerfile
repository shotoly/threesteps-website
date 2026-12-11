FROM node:22-alpine

WORKDIR /app

# Copy only the runtime website and server files
COPY package.json server.mjs index.html ./
COPY css ./css
COPY js ./js
COPY assets ./assets

ENV NODE_ENV=production
ENV PORT=3000

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz >/dev/null 2>&1 || exit 1

CMD ["node", "server.mjs"]
