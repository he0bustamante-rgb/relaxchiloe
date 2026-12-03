import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { createApp, startCronJobs } from './server/index.js';
import { injectSeoIntoHtml, resolveSeoRoute } from './server/seo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const INDEX_HTML_PATH = path.resolve(__dirname, 'index.html');

const STATIC_EXT_REGEX = /\.[a-zA-Z0-9]{1,8}$/;

async function startDevServer() {
  const PORT = Number(process.env.PORT || 3000);
  startCronJobs();

  const app = createApp({ serveProductionStatic: false });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });

  app.use(vite.middlewares);

  // Dev SSR HTML handler: mirrors production dynamic SEO injection & strict 404 responses
  app.get('*', async (req, res, next) => {
    const reqPath = req.path || '/';
    if (
      reqPath.startsWith('/api/') ||
      reqPath.startsWith('/@') ||
      reqPath.startsWith('/src/') ||
      reqPath.startsWith('/node_modules/') ||
      STATIC_EXT_REGEX.test(reqPath)
    ) {
      next();
      return;
    }

    try {
      const rawTemplate = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
      const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
      const seo = resolveSeoRoute(reqPath);
      if ('xRobotsHeader' in seo && seo.xRobotsHeader) {
        res.setHeader('X-Robots-Tag', seo.xRobotsHeader);
      }
      res.setHeader('Cache-Control', 'no-cache');
      const html = injectSeoIntoHtml(transformed, seo);
      res.status(seo.status).type('text/html; charset=utf-8').send(html);
    } catch (err) {
      vite.ssrFixStacktrace(err as Error);
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RelaxChiloé full-stack dev server listening on http://0.0.0.0:${PORT}`);
  });
}

startDevServer();
