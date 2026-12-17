import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

process.env.NODE_ENV = 'test';
process.env.EMAIL_PROVIDER = 'dev';
process.env.RAZORPAY_KEY_ID = '';
process.env.RAZORPAY_KEY_SECRET = '';

const { env } = await import('../src/config/env.js');
const { connectDb, disconnectDb } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedDatabase } = await import('../scripts/seedMovieAndShg.js');
const { generateEncryptedHls } = await import('../scripts/encodeHlsSample.js');
const { WatchPass } = await import('../src/models/WatchPass.js');
const { PaymentOrder } = await import('../src/models/PaymentOrder.js');
const { ShgBooking } = await import('../src/models/ShgBooking.js');
const { signCheckoutPayload, verifyCheckoutSignature } = await import(
  '../src/services/razorpayService.js'
);
const { createR2Client } = await import('../src/services/streamingService.js');

const TEST_MONGO_PORT = 27099;
let mongodProc = null;
let tmpDbDir = null;
let app = null;

async function waitForMongodReady(uri) {
  for (let i = 0; i < 30; i += 1) {
    try {
      await connectDb(uri);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw new Error('Timed out waiting for temporary mongod test instance');
}

describe('Rinkulraj Films — Mission Shakti ra Maa PPV MERN Suite', () => {
  before(async () => {
    tmpDbDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rrf-mongo-test-'));
    mongodProc = spawn(
      'mongod',
      ['--port', String(TEST_MONGO_PORT), '--dbpath', tmpDbDir, '--bind_ip', '127.0.0.1'],
      { stdio: 'ignore' }
    );

    const testUri = `mongodb://127.0.0.1:${TEST_MONGO_PORT}/rinkulraj_test`;
    await waitForMongodReady(testUri);
    await generateEncryptedHls();
    await seedDatabase();
    app = createApp();
  });

  after(async () => {
    await disconnectDb();
    if (mongodProc && !mongodProc.killed) {
      mongodProc.kill();
      await new Promise((r) => setTimeout(r, 500));
    }
    if (tmpDbDir) {
      await fs.rm(tmpDbDir, { recursive: true, force: true });
    }
  });

  it('serves Google-ready SSR HTML across all separated pages, Movie/WatchAction JSON-LD, sitemap.xml, and robots.txt', async () => {
    const homeRes = await request(app).get('/').expect(200);
    assert.match(homeRes.text, /ମିଶନ୍ ଶକ୍ତି ର ମା/);
    assert.match(homeRes.text, /hero-title/);
    assert.match(homeRes.text, /explore-sections-grid/);
    assert.match(homeRes.text, /<meta property="og:image"/);
    assert.match(homeRes.text, /<link rel="canonical"/);
    assert.match(homeRes.text, /"@type":"Movie"/);
    assert.match(homeRes.text, /"@type":"WatchAction"/);
    assert.match(homeRes.text, /"@type":"VideoObject"/);

    const passRes = await request(app).get('/pass').expect(200);
    assert.match(passRes.text, /ticket-stub/);
    assert.match(passRes.text, /section-tabs-bar/);

    const posterRes = await request(app).get('/assets/mission-shakti-ra-maa-poster.jpg').expect(200);
    assert.ok(posterRes.body.length > 50000);

    const logoRes = await request(app).get('/assets/rinkulraj-films-logo.jpg').expect(200);
    assert.ok(logoRes.body.length > 50000);
    assert.match(homeRes.text, /rinkulraj-films-logo\.jpg/);

    const movieApi = await request(app).get('/api/watch/movie').expect(200);
    assert.equal(movieApi.body.movie.slug, 'mission-shakti-ra-maa');
    assert.equal(movieApi.body.movie.privateStreamSlug, undefined);

    for (const p of [
      '/pass',
      '/story',
      '/why-watch',
      '/cast',
      '/how-to-watch',
      '/shg-booking',
      '/about',
      '/contact',
      '/privacy',
      '/terms',
      '/refund-policy',
    ]) {
      await request(app).get(p).expect(200);
    }

    const robotsRes = await request(app).get('/robots.txt').expect(200);
    assert.match(robotsRes.text, /Disallow: \/watch/);
    assert.match(robotsRes.text, /Sitemap: .*\/sitemap\.xml/);

    const sitemapRes = await request(app).get('/sitemap.xml').expect(200);
    assert.match(sitemapRes.text, /<urlset/);
    assert.match(sitemapRes.text, /\/pass/);
    assert.match(sitemapRes.text, /\/story/);
    assert.match(sitemapRes.text, /\/shg-booking/);
  });

  it('rejects unauthenticated access to playback and stream resources', async () => {
    await request(app).post('/api/watch/start').expect(401);
    await request(app).get('/api/stream/000000000000000000000000/key').expect(401);
  });

  it('enforces Email OTP auth, server ₹10 pricing, HMAC verification, webhook idempotency, single-device lock, and one-time watch consumption', async () => {
    const agent = request.agent(app);
    const email = 'viewer.test@gmail.com';

    // Invalid email rejected
    await agent.post('/api/auth/send-otp').send({ email: 'not-an-email' }).expect(400);

    // 1. Send & verify Email OTP
    const sendRes = await agent.post('/api/auth/send-otp').send({ email, lang: 'or' }).expect(200);
    assert.equal(sendRes.body.ok, true);
    assert.match(sendRes.body.devOtp, /^\d{6}$/);

    // Wrong OTP rejected
    await agent.post('/api/auth/verify-otp').send({ email, otp: '000000' }).expect(401);

    // Valid OTP sets HttpOnly cookie
    const verifyRes = await agent
      .post('/api/auth/verify-otp')
      .send({ email, otp: sendRes.body.devOtp })
      .expect(200);
    assert.equal(verifyRes.body.ok, true);
    assert.equal(verifyRes.body.user.email, email);
    assert.equal(verifyRes.body.user.maskedEmail, 'vie***@gmail.com');

    // Unpaid user cannot start watch
    await agent.post('/api/watch/start').expect(403);

    // 2. Create order — server ignores tampered client amount
    const orderRes = await agent
      .post('/api/payments/create-order')
      .send({ orderType: 'INDIVIDUAL_PPV', amountPaise: 1 })
      .expect(201);
    assert.equal(orderRes.body.order.amountPaise, 1000);

    const razorpayOrderId = orderRes.body.order.razorpayOrderId;

    // 3. Forged signature fails
    await agent
      .post('/api/payments/verify')
      .send({
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_forged_123',
        razorpay_signature: 'invalid_hex_sig',
      })
      .expect(400);

    // 4. Signed Razorpay webhook activates pass & handles duplicate webhook idempotently
    const paymentId = `pay_wh_${crypto.randomBytes(4).toString('hex')}`;
    const webhookPayload = JSON.stringify({
      event: 'order.paid',
      payload: {
        order: { entity: { id: razorpayOrderId } },
        payment: { entity: { id: paymentId, order_id: razorpayOrderId, method: 'upi' } },
      },
    });
    const webhookSig = crypto
      .createHmac('sha256', env.razorpayWebhookSecret)
      .update(webhookPayload)
      .digest('hex');

    await request(app)
      .post('/api/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_test_001')
      .send(webhookPayload)
      .expect(200);

    // Duplicate webhook replay must not create a second WatchPass
    await request(app)
      .post('/api/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_test_001')
      .send(webhookPayload)
      .expect(200);

    const orderDoc = await PaymentOrder.findOne({ razorpayOrderId });
    assert.equal(orderDoc.status, 'PAID');
    const passCount = await WatchPass.countDocuments({ paymentOrderId: orderDoc._id });
    assert.equal(passCount, 1);

    // 5. Start playback session 1 and fetch encrypted HLS master -> variant -> key -> segment
    const start1 = await agent.post('/api/watch/start').expect(200);
    assert.equal(start1.body.pass.status, 'IN_PROGRESS');
    assert.equal(start1.body.watermark.maskedEmail, 'vie***@gmail.com');
    const passId = start1.body.pass.id;
    const session1 = start1.body.sessionId;

    const masterRes = await agent.get(start1.body.streamUrl).expect(200);
    assert.match(masterRes.headers['cache-control'], /no-store/);
    const variantLine = masterRes.text
      .split(/\r?\n/)
      .find((l) => l.includes('/variant/720p/index.m3u8'));
    assert.ok(variantLine, '720p variant URL must be present in rewritten master.m3u8');

    const variantRes = await agent.get(variantLine).expect(200);
    const keyUriMatch = variantRes.text.match(/URI="([^"]+)"/);
    assert.ok(keyUriMatch, 'Signed key URI must be present in variant playlist');

    const keyRes = await agent.get(keyUriMatch[1]).expect(200);
    assert.equal(keyRes.body.length, 16);
    assert.match(keyRes.headers['cache-control'], /no-store/);

    const segLine = variantRes.text.split(/\r?\n/).find((l) => l.includes('/segment/720p/'));
    assert.ok(segLine, 'Signed segment URL must be present');
    const segRes = await agent.get(segLine).expect(200);
    assert.ok(segRes.body.length > 1000);

    // 6. Single-device enforcement: starting session 2 invalidates session 1
    const start2 = await agent.post('/api/watch/start').expect(200);
    const session2 = start2.body.sessionId;
    assert.notEqual(session1, session2);

    await agent
      .post('/api/watch/heartbeat')
      .send({ passId, sessionId: session1, positionSeconds: 10, durationSeconds: 24 })
      .expect(409);

    // Stale key token from session 1 is now rejected!
    await agent.get(keyUriMatch[1]).expect(409);

    // 7. Reaching >= 92% permanently marks pass CONSUMED and locks playback & keys
    const completeHb = await agent
      .post('/api/watch/heartbeat')
      .send({ passId, sessionId: session2, positionSeconds: 23, durationSeconds: 24 })
      .expect(200);
    assert.equal(completeHb.body.consumed, true);

    const relockRes = await agent.post('/api/watch/start').expect(403);
    assert.equal(relockRes.body.reason, 'CONSUMED');
  });

  it('filters Odisha SHG groups across all 30 districts, persists bookings, and exposes full Admin controls', async () => {
    const districtsRes = await request(app).get('/api/shg/districts').expect(200);
    assert.equal(districtsRes.body.districts.length, 30);
    assert.ok(districtsRes.body.districts.includes('Khordha'));
    assert.ok(districtsRes.body.districts.includes('Puri'));
    assert.ok(districtsRes.body.districts.includes('Angul'));

    const listRes = await request(app).get('/api/shg/centers?district=Balasore').expect(200);
    assert.ok(listRes.body.centers.length >= 1);
    assert.equal(listRes.body.centers[0].district, 'Balasore');

    const createRes = await request(app)
      .post('/api/shg/bookings')
      .send({
        groupName: 'Maa Sarala SHG',
        village: 'Jagatsinghpur',
        block: 'Tirtol',
        district: 'Jagatsinghpur',
        leaderName: 'Sabita Swain',
        mobile: '9123456789',
        womenCount: 35,
        showDate: '2026-12-10',
        venue: 'Panchayat Ghar',
      })
      .expect(201);

    const bookingId = createRes.body.booking.id;
    assert.equal(createRes.body.booking.groupName, 'Maa Sarala SHG');
    assert.equal(createRes.body.booking.paymentStatus, 'PENDING');

    // Unauthenticated / non-admin cannot access /api/admin/overview
    await request(app).get('/api/admin/overview').expect(401);

    // Login as Admin using configured ADMIN_EMAILS or Passcode unlock
    const adminEmail = env.adminEmails[0] || 'admin@rinkulrajfilms.com';
    const adminAgent = request.agent(app);
    const adminOtp = await adminAgent
      .post('/api/auth/send-otp')
      .send({ email: adminEmail, lang: 'en' })
      .expect(200);
    const adminVerify = await adminAgent
      .post('/api/auth/verify-otp')
      .send({ email: adminEmail, otp: adminOtp.body.devOtp })
      .expect(200);
    assert.equal(adminVerify.body.user.role, 'admin');

    // Also verify passcode unlock endpoint rejects bad passcode & accepts valid passcode
    await request(app)
      .post('/api/admin/unlock')
      .send({ email: 'other@rinkulrajfilms.com', passcode: 'wrong' })
      .expect(401);
    const unlockAgent = request.agent(app);
    const unlockRes = await unlockAgent
      .post('/api/admin/unlock')
      .send({ email: 'other@rinkulrajfilms.com', passcode: env.adminPasscode })
      .expect(200);
    assert.equal(unlockRes.body.user.role, 'admin');
    await unlockAgent.get('/api/admin/overview').expect(200);

    const overview = await adminAgent.get('/api/admin/overview').expect(200);
    assert.ok(overview.body.payments.length >= 1);
    assert.ok(overview.body.passes.length >= 1);
    assert.ok(overview.body.shgBookings.some((b) => b.groupName === 'Maa Sarala SHG'));
    assert.ok(overview.body.users.length >= 2);
    assert.equal(overview.body.districts.length, 30);

    // Admin marks PENDING SHG booking as PAID
    const patchRes = await adminAgent
      .patch(`/api/admin/shg/${bookingId}`)
      .send({ paymentStatus: 'PAID', statusTag: 'OPEN' })
      .expect(200);
    assert.equal(patchRes.body.booking.paymentStatus, 'PAID');

    // Paid booking now appears dynamically in public Jagatsinghpur search!
    const publicJag = await request(app).get('/api/shg/centers?district=Jagatsinghpur').expect(200);
    assert.ok(publicJag.body.centers.some((c) => c.groupName === 'Maa Sarala SHG'));

    // Admin adds official Khordha center
    await adminAgent
      .post('/api/admin/shg')
      .send({
        groupName: 'Maa Ugratara SHG',
        village: 'Tangi',
        block: 'Tangi',
        district: 'Khordha',
        showDate: '2026-12-20',
        venue: 'Community Hall',
      })
      .expect(201);

    const khordhaRes = await request(app).get('/api/shg/centers?district=Khordha').expect(200);
    assert.ok(khordhaRes.body.centers.some((c) => c.groupName === 'Maa Ugratara SHG'));
  });

  it('verifies /api/payments/verify HMAC flow for ₹100 SHG Pass, /api/health flags, and Cloudflare R2 presigned URLs', async () => {
    const health = await request(app).get('/api/health').expect(200);
    assert.equal(health.body.ok, true);
    assert.equal(health.body.dbConnected, true);
    assert.ok(['razorpay', 'simulator'].includes(health.body.paymentMode));
    assert.equal(typeof health.body.r2Configured, 'boolean');

    // Login user via Email OTP
    const userAgent = request.agent(app);
    const otpRes = await userAgent
      .post('/api/auth/send-otp')
      .send({ email: 'shg.payer@gmail.com', lang: 'en' })
      .expect(200);
    await userAgent
      .post('/api/auth/verify-otp')
      .send({ email: 'shg.payer@gmail.com', otp: otpRes.body.devOtp })
      .expect(200);

    // Create SHG Booking + linked ₹100 SHG_GROUP_PASS order
    const bookingRes = await userAgent
      .post('/api/shg/bookings')
      .send({
        groupName: 'Maa Ambika SHG',
        village: 'Basta',
        block: 'Basta',
        district: 'Balasore',
        leaderName: 'Minati Jena',
        mobile: '9876543210',
        womenCount: 30,
        showDate: '2026-12-25',
        venue: 'Community Hall',
      })
      .expect(201);

    const shgBookingId = bookingRes.body.booking.id;
    const orderRes = await userAgent
      .post('/api/payments/create-order')
      .send({ orderType: 'SHG_GROUP_PASS', shgBookingId })
      .expect(201);
    assert.equal(orderRes.body.order.amountPaise, 10000);
    assert.equal(orderRes.body.order.amountInr, 100);

    const orderId = orderRes.body.order.razorpayOrderId;
    const paymentId = 'pay_verify_shg_001';
    const sig = signCheckoutPayload({
      orderId,
      paymentId,
      providerMode: orderRes.body.order.providerMode,
    });
    assert.equal(
      verifyCheckoutSignature({
        orderId,
        paymentId,
        signature: sig,
        providerMode: orderRes.body.order.providerMode,
      }),
      true
    );

    const verifyPay = await userAgent
      .post('/api/payments/verify')
      .send({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig,
        paymentMethod: 'upi',
      })
      .expect(200);
    assert.equal(verifyPay.body.ok, true);
    assert.equal(verifyPay.body.watchPass.passType, 'SHG_GROUP');

    const updatedShg = await ShgBooking.findById(shgBookingId).lean();
    assert.equal(updatedShg.paymentStatus, 'PAID');

    // Verify Cloudflare R2 client configuration + presigned URL without S3 CRC32 checksum headers
    const r2 = createR2Client({
      streamProvider: 'cloudflare_r2',
      cloudflareAccountId: 'acct123demo',
      r2AccessKeyId: 'r2keydemo',
      r2SecretAccessKey: 'r2secretdemo',
    });
    assert.ok(r2, 'R2 S3 client should initialize when all R2 keys exist');
    const signedSegUrl = await getSignedUrl(
      r2,
      new GetObjectCommand({
        Bucket: 'rinkulraj-private',
        Key: 'movies/mission-shakti-ra-maa/720p/seg_000.ts',
      }),
      { expiresIn: 3600 }
    );
    assert.match(signedSegUrl, /acct123demo\.r2\.cloudflarestorage\.com/);
    assert.match(signedSegUrl, /X-Amz-Signature=/);
    assert.equal(signedSegUrl.includes('x-amz-checksum'), false);
  });
});
