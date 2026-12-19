# Meu Liso: compila o app e roda o servidor próprio (API + site) em Node 22.
# Dados (banco SQLite, fotos, cópias) ficam em /data: monte um volume ali.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV VITE_API_URL=/api
RUN npm run build

FROM node:22-alpine
WORKDIR /app
# só as dependências de produção (o servidor usa o SDK da Anthropic na assistente)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server ./server
ENV PORT=80 DATA_DIR=/data DIST=/app/dist
VOLUME /data
EXPOSE 80
CMD ["node", "server/index.mjs"]
