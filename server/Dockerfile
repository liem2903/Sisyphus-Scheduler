FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

# Dependencies first: this layer is reused until package*.json changes.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

USER node
# Railway injects PORT; 4000 is the fallback in index.js.
EXPOSE 4000
CMD ["node", "index.js"]
