import 'dotenv/config';
import { createServer as createViteServer } from 'vite';
import { createApp, startCronJobs } from './server/index.js';

async function startDevServer() {
  const PORT = Number(process.env.PORT || 3000);
  startCronJobs();

  const app = createApp({ serveProductionStatic: false });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RelaxChiloé full-stack dev server listening on http://0.0.0.0:${PORT}`);
  });
}

startDevServer();
