FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --include=dev
COPY . .
RUN VITE_READ_ONLY_DEMO=false npm run build && npm prune --omit=dev --legacy-peer-deps

FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends imagemagick ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json /app/server.ts ./
COPY --from=build --chown=node:node /app/server ./server
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/src ./src
COPY --from=build --chown=node:node /app/dist ./dist
RUN mkdir -p uploads server/data && chown node:node uploads server/data
USER node
ENV NODE_ENV=production PORT=3000 CMS_IMAGE_COMMAND=convert
EXPOSE 3000
CMD ["node", "server.ts"]
