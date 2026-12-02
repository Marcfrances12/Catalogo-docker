FROM node:22-alpine
LABEL org.opencontainers.image.source=https://github.com/Marcfrances12/catalogo-docker
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]