# ---------- Stage 1: build the static site ----------
FROM node:22-alpine AS build
WORKDIR /app

# Dependencies first: this layer is reused until package*.json changes.
COPY package.json package-lock.json ./
RUN npm ci

# Vite bakes these into the bundle at build time, so they must be build args.
# Railway passes service variables with matching names as build args automatically.
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_REDIRECT_URI
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    VITE_REDIRECT_URI=$VITE_REDIRECT_URI

COPY . .
RUN npm run build

# ---------- Stage 2: serve it with nginx (no Node in the final image) ----------
FROM nginx:alpine
# Defaults suit docker-compose; Railway overrides PORT and API_UPSTREAM via service variables.
ENV PORT=80 \
    API_UPSTREAM=http://server:4000 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
# The image renders templates/*.template into conf.d/ (replacing its default.conf) at startup.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
