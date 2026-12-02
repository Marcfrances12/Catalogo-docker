FROM node:22-alpine
LABEL org.opencontainers.image.source=https://github.com/Marcfrances12/catalogo-docker
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 4200
CMD ["node", "server.js"]