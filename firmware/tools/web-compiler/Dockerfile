ARG NODE_VERSION=26.1.0

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install --global --silent "$(node -p 'require("./package.json").packageManager')" \
 && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM scratch
COPY --from=build /app/dist/index.html /
