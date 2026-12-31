FROM node:20-alpine

WORKDIR /app

# Copy package manifest and install production dependencies.
COPY package*.json ./
RUN npm install --omit=dev

# Copy application source.
COPY src/ ./src/

ENV NODE_ENV=production
EXPOSE 3000

# Use Node's built-in HTTP client; curl is not installed in node:alpine.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3000/health', (r) => { r.resume(); if (r.statusCode !== 200) process.exit(1); }).on('error', () => process.exit(1))"

CMD ["node", "src/server.js"]
