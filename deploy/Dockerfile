FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server/ ./
RUN addgroup -S talkzy && adduser -S talkzy -G talkzy && chown -R talkzy:talkzy /app
USER talkzy
EXPOSE 3000
CMD ["node", "server.js"]
