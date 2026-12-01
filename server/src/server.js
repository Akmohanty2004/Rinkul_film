import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';
import { ensureBootstrapData } from './config/bootstrap.js';

async function bootstrap() {
  await connectDb(env.mongodbUri);
  await ensureBootstrapData();
  const app = createApp();
  app.listen(env.port, () => {
    console.info(
      `[Rinkulraj Films] Server running on ${env.publicBaseUrl} (mode=${env.nodeEnv}, preview=${env.demoPreviewMode}, gateway=${
        env.hasRealRazorpay ? 'razorpay' : 'simulator'
      }, stream=${env.streamProvider})`
    );
  });
}

bootstrap().catch((err) => {
  console.error('[Startup Failed]', err);
  process.exit(1);
});
