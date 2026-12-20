import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './server/app.ts';
import { createNodeDb } from './server/db-node.ts';

// Local / self-hosted entry (Node + SQLite). Production on Cloudflare uses functions/[[path]].ts instead.
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const db = createNodeDb();
  const { app } = createApp({
    db,
    auth: {
      sessionSecret: process.env.SESSION_SECRET,
      ownerEmail: process.env.OWNER_ADMIN_EMAIL,
      adminPasscode: process.env.ADMIN_PASSCODE,
      strict: isProd,
    },
  });

  if (isProd) {
    // Single process: API + built frontend with SPA fallback.
    app.use('*', serveStatic({ root: './dist' }));
    app.get('*', (c) => {
      const indexHtml = path.resolve(process.cwd(), 'dist', 'index.html');
      if (!fs.existsSync(indexHtml)) return c.text('Build output not found. Run npm run build first.', 404);
      return c.html(fs.readFileSync(indexHtml, 'utf8'));
    });
    const port = Number(process.env.PORT) || 3000;
    serve({ fetch: app.fetch, port, hostname: '0.0.0.0' });
    console.log(`FestiveLink running at http://localhost:${port}`);
    return;
  }

  // Dev: API on 8787, Vite (hot reload) on 3000 proxying /api and /uploads to it.
  const apiPort = Number(process.env.API_PORT) || 8787;
  serve({ fetch: app.fetch, port: apiPort, hostname: '127.0.0.1' });
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: {
      port: Number(process.env.PORT) || 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': `http://127.0.0.1:${apiPort}`,
        '/uploads': `http://127.0.0.1:${apiPort}`,
      },
    },
    appType: 'spa',
  });
  await vite.listen();
  vite.printUrls();
}

startServer().catch((err) => {
  console.error('Failed to start FestiveLink server:', err);
  process.exit(1);
});
