/** 入口：监听 HTTP 服务 */
import { buildApp } from './app.js';
import { HOST, PORT } from './config.js';

const { app, db } = await buildApp();

try {
  await app.listen({ host: HOST, port: PORT });
  const s = db
    .prepare('SELECT (SELECT COUNT(*) FROM juan) a, (SELECT COUNT(*) FROM block) b')
    .get() as { a: number; b: number };
  app.log.info(`库内 ${s.a} 卷 / ${s.b} 段`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    await app.close();
    process.exit(0);
  });
}