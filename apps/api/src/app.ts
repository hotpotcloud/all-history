/** Fastify 应用装配：CORS、压缩、路由、前端静态托管（存在 dist 时） */
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import compress from '@fastify/compress';
import fastifyStatic from '@fastify/static';
import fs from 'node:fs';
import { WEB_DIST, BOOKS, HOST, PORT } from './config.js';
import { open, upsertBook, type DB } from './lib/db.js';
import { registerRoutes } from './routes/index.js';

export interface BuiltApp {
  app: FastifyInstance;
  db: DB;
}

export async function buildApp(): Promise<BuiltApp> {
  const db = open();
  for (const b of BOOKS) upsertBook(db, b);

  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? 'info' },
    trustProxy: true,
    bodyLimit: 2 * 1024 * 1024
  });

  await app.register(cors, { origin: true });
  await app.register(compress, { global: true, threshold: 1024 });

  registerRoutes(app, db);

  // 生产部署：前端构建产物由同一进程托管，省掉一层 nginx 静态配置
  if (fs.existsSync(WEB_DIST)) {
    await app.register(fastifyStatic, { root: WEB_DIST, prefix: '/' });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith('/api/')) return reply.code(404).send({ error: 'no such api', path: req.url });
      // SPA 回退（Next/Vite 产物 index.html）
      return reply.sendFile('index.html');
    });
  }

  app.log.info(`全史库 API · http://${HOST}:${PORT} · ${BOOKS.length} 部书目`);
  return { app, db };
}