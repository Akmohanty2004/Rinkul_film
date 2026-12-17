import { env } from '../server/src/config/env.js';
import { connectDb } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';
import { ensureBootstrapData } from '../server/src/config/bootstrap.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

let appInstance = null;
let initPromise = null;

async function getReadyApp() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDb(env.mongodbUri);
      await ensureBootstrapData();
      appInstance = createApp();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return appInstance;
}

export default async function handler(req, res) {
  const app = await getReadyApp();
  return app(req, res);
}
