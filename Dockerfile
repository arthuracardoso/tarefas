FROM node:24-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web .
COPY src/types.ts /src/types.ts
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src src
COPY --from=web /web/dist web/dist
CMD ["node", "src/server.ts"]
