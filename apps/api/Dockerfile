FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
RUN pnpm --filter @kiiro/api deploy --prod --legacy /out

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production WEB_ROOT=web SQLITE_PATH=/data/kiiro.db
COPY --from=build /out .
COPY --from=build /app/apps/web/dist web
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3001
CMD ["node", "dist/node.js"]
