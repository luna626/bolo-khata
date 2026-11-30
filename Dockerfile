FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
# No npm dependencies – the server uses only Node built-ins.
COPY package.json server.js ./
COPY public ./public
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/api/health || exit 1
CMD ["node", "server.js"]
