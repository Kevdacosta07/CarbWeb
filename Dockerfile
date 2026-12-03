# Étape de build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .
RUN npm run build

# Étape de production
FROM node:20-alpine

# Chromium mesure le reste de la page en la faisant défiler (utils/fullPage.ts). Il tourne sans bac à sable,
# Docker bloquant les espaces de noms qu'il utilise ; son trafic passe par le proxy anti-réseau interne.
RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont
ENV CHROMIUM_PATH=/usr/bin/chromium CHROMIUM_NO_SANDBOX=1

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --only=production

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

EXPOSE 3000

CMD ["npm", "start"]
