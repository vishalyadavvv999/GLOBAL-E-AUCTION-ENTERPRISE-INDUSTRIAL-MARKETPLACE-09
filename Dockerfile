FROM node:24-bookworm-slim AS build
WORKDIR /build
COPY . .
RUN npm ci --include=dev --no-audit --no-fund && npm run build && \
    mkdir -p /runtime/src /runtime/uploads server/data && \
    mv node_modules dist server server.ts tsconfig.json package.json /runtime/ && \
    mv src/data src/types /runtime/src/

FROM node:24-bookworm-slim
ENV NODE_ENV=production PORT=8080
COPY --from=build --chown=node:node /runtime/ /app/
WORKDIR /app
USER node
CMD ["node", "--import", "tsx", "server.ts"]
