# Playwright base image ships Node and Chromium; its version must match the "playwright" package version.
FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY public ./public
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
USER pwuser
EXPOSE 7900
CMD ["node", "dist/server.js"]
