import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { Movie } from './models/Movie.js';
import { ShgBooking } from './models/ShgBooking.js';
import { PaymentOrder } from './models/PaymentOrder.js';
import { injectSeoIntoHtml } from './services/seoService.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import watchRoutes from './routes/watchRoutes.js';
import streamRoutes from './routes/streamRoutes.js';
import shgRoutes from './routes/shgRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import seoRoutes from './routes/seoRoutes.js';

const FALLBACK_HTML = `<!doctype html>
<html lang="or">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <!--SSR_HEAD-->
  </head>
  <body>
    <div id="root"><!--SSR_APP--></div>
  </body>
</html>`;

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      contentSecurityPolicy: env.isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                'https://checkout.razorpay.com',
                'https://*.razorpay.com',
              ],
              frameSrc: [
                "'self'",
                'https://www.youtube.com',
                'https://www.youtube-nocookie.com',
                'https://api.razorpay.com',
                'https://checkout.razorpay.com',
                'https://*.razorpay.com',
              ],
              formAction: ["'self'", 'https://api.razorpay.com', 'https://*.razorpay.com'],
              imgSrc: ["'self'", 'data:', 'https://i.ytimg.com', 'https://*.razorpay.com'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              mediaSrc: ["'self'", 'blob:'],
              connectSrc: [
                "'self'",
                'https://api.razorpay.com',
                'https://checkout.razorpay.com',
                'https://lumberjack.razorpay.com',
                'https://*.razorpay.com',
                'https://*.r2.cloudflarestorage.com',
              ],
              workerSrc: ["'self'", 'blob:'],
            },
          }
        : false,
    })
  );

  const allowedOrigins = [env.publicBaseUrl, env.clientDevUrl].filter(Boolean);
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const sameOrigin = `${req.protocol}://${req.get('host')}`;
      const isAllowed =
        !origin || origin === sameOrigin || allowedOrigins.includes(origin);
      callback(null, { origin: isAllowed, credentials: true });
    })
  );

  // IMPORTANT: Webhook signature validation requires the exact raw body before express.json()
  app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'rinkulraj-films-api',
      dbConnected: mongoose.connection.readyState === 1,
      demoPreviewMode: env.demoPreviewMode,
      streamProvider: env.streamProvider,
      paymentMode: env.hasRealRazorpay ? 'razorpay' : 'simulator',
      r2Configured: Boolean(
        env.cloudflareAccountId && env.r2AccessKeyId && env.r2SecretAccessKey && env.r2BucketName
      ),
      emailProvider: env.emailProvider,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/watch', watchRoutes);
  app.use('/api/stream', streamRoutes);
  app.use('/api/shg', shgRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/', seoRoutes);

  const clientDistDir = path.join(env.clientDir, 'dist', 'client');
  const ssrEntryPath = path.join(env.clientDir, 'dist', 'server', 'entry-server.js');
  const clientPublicDir = path.join(env.clientDir, 'public');

  if (fsSync.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir, { index: false, maxAge: '7d' }));
  } else if (fsSync.existsSync(clientPublicDir)) {
    app.use(express.static(clientPublicDir, { index: false }));
  }

  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ ok: false, message: 'API route not found' });
    }

    try {
      const [movie, shgCenters, paidCount] = await Promise.all([
        Movie.findOne({ slug: 'mission-shakti-ra-maa' }).select('-privateStreamSlug').lean(),
        ShgBooking.find({ isShowcase: true }).select('-mobile').lean(),
        PaymentOrder.countDocuments({ status: 'PAID' }),
      ]);

      const initialData = {
        publicBaseUrl: env.publicBaseUrl,
        movie,
        shgCenters,
        stats: movie
          ? {
              verifiedOnlineTickets: paidCount,
              communityGoalTarget: movie.communityGoalTarget,
              communityGoalCurrent: movie.communityGoalCurrent + paidCount,
            }
          : null,
      };

      let template = FALLBACK_HTML;
      const distIndex = path.join(clientDistDir, 'index.html');
      const devIndex = path.join(env.clientDir, 'index.html');

      if (fsSync.existsSync(distIndex)) {
        template = await fs.readFile(distIndex, 'utf8');
      } else if (fsSync.existsSync(devIndex)) {
        template = await fs.readFile(devIndex, 'utf8');
      }

      let ssrHtml = '';
      if (fsSync.existsSync(ssrEntryPath)) {
        const { render } = await import(pathToFileURL(ssrEntryPath).href);
        ssrHtml = render(req.originalUrl, initialData);
      }

      const serialized = JSON.stringify(initialData).replace(/</g, '\\u003c');
      const htmlWithState = template.replace(
        '</body>',
        `<script>window.__INITIAL_DATA__=${serialized};</script></body>`
      );

      const finalHtml = injectSeoIntoHtml(htmlWithState, {
        ssrHtml,
        reqPath: req.originalUrl,
        movie,
      });

      return res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(finalHtml);
    } catch (err) {
      return next(err);
    }
  });

  app.use(errorHandler);
  return app;
}
