# 全史库 · 生产镜像
#   docker build -t all-history:2.0 .
#   docker run -d -p 127.0.0.1:8787:8787 -v /srv/quanshi/data:/app/apps/api/data all-history:2.0

FROM node:22-alpine AS build
WORKDIR /app

# 只拷清单，先装依赖以吃到层缓存
COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN npm install --no-audit --no-fund

# 再拷源码并构建（shared → api → web）
COPY packages ./packages
COPY apps ./apps
COPY tsconfig*.json* ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    DATA_DIR=/app/apps/api/data

# 运行时只需产物、清单、书目
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/books.json ./apps/api/books.json
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/apps/web/dist ./apps/web/dist

RUN mkdir -p /app/apps/api/data && chown -R node:node /app/apps/api/data
VOLUME ["/app/apps/api/data"]

USER node
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/stats').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "apps/api/dist/server.js"]