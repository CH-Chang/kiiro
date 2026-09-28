FROM node:22-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@11.1.2

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @kiiro/shared build
RUN pnpm --filter @kiiro/api build

FROM node:22-alpine AS runner

WORKDIR /app
RUN npm install -g pnpm@11.1.2

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/shared/dist ./packages/shared/dist
COPY apps/api/package.json ./apps/api/package.json
COPY apps/api/dist ./apps/api/dist

RUN pnpm install --prod --frozen-lockfile

EXPOSE 3001
ENV PORT=3001
ENV NODE_ENV=production

CMD ["node", "apps/api/dist/main.js"]
