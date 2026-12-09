FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
COPY server.mjs ./
USER node

EXPOSE 3000
CMD ["node", "server.mjs"]
