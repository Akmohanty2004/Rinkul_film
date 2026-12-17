# Rinkulraj Films — *Mission Shakti ra Maa* (`ମିଶନ୍ ଶକ୍ତି ର ମା`)

Official MERN Pay-Per-View OTT platform for **Rinkulraj Films**, built with MongoDB Atlas, Express (SSR + Serverless API), React 19 + Vite, and Node.js.

## Features
- **Email OTP Authentication:** 6-digit HMAC-hashed Email OTP login (`dev` preview auto-fill or real `nodemailer` SMTP via Gmail/Resend/Brevo).
- **Pay Once (₹10) → Watch Once:** Razorpay UPI/Card Checkout + HMAC SHA-256 verification + idempotent raw-body webhooks, single-device session lock, moving masked-email forensic watermark, and AES-128 encrypted HLS streaming locked permanently at ≥92% watched.
- **All 30 Odisha Districts & Dynamic SHG Bookings:** Full district filter/form + ₹100 Group Screening checkout.
- **Full Producer Admin Panel (`/admin`):** View & manage all Payments, SHG Bookings, Watch Passes, Users, and Film Pricing/Goal settings.
- **Vercel Serverless + SSR Ready:** Configured via [vercel.json](file:///d:/Rinkul_Website/vercel.json) and [api/index.js](file:///d:/Rinkul_Website/api/index.js) with bundled encrypted HLS preview (`server/assets/sample-hls/`) and full SEO (`Movie` / `WatchAction` JSON-LD, `sitemap.xml`, `robots.txt`).

---

## Stage 1: Deploy to Vercel for Client Preview (Free Public URL)

1. **Confirm MongoDB Atlas Network Access:**
   - In **MongoDB Atlas → Security → Network Access**, add **`0.0.0.0/0`** so Vercel's serverless IPs can connect.
2. **Push Code to a GitHub Repo:**
   ```powershell
   cd d:\Rinkul_Website
   git init
   git add .
   git commit -m "Rinkulraj Films PPV — Email OTP + Vercel ready"
   git branch -M main
   git remote add origin https://github.com/Akmohanty2004/Rinkul_film.git
   git push -u origin main
   ```
3. **Import Project in [Vercel](https://vercel.com/new):**
   - Select your repository (Vercel automatically detects `vercel.json`: `buildCommand = npm install && npm run build`, `outputDirectory = client/dist/client`, serverless entry `api/index.js`).
   - Add these **Environment Variables** in Vercel Project Settings (copying exact values from your local `.env`):
     ```env
     NODE_ENV=production
     DEMO_PREVIEW_MODE=true
     MONGODB_URI=mongodb+srv://<DB_USER>:<DB_PASSWORD>@<CLUSTER_HOST>/rinkulraj_films?retryWrites=true&w=majority
     JWT_SECRET=<random_32+_character_secret>
     STREAM_SIGNING_SECRET=<random_32+_character_secret>
     OTP_HASH_SECRET=<random_32+_character_secret>
     RAZORPAY_WEBHOOK_SECRET=<random_32+_character_secret>
     EMAIL_PROVIDER=smtp
     SMTP_HOST=smtp.gmail.com
     SMTP_PORT=587
     SMTP_SECURE=false
     SMTP_USER=<your_gmail_address>
     SMTP_PASS=<your_16_char_gmail_app_password>
     SMTP_FROM=<your_gmail_address>
     ADMIN_EMAILS=<your_admin_email>
     ADMIN_PASSCODE=<your_admin_passcode>
     STREAM_PROVIDER=local
     ```
4. **Click Deploy & Share with Your Client:**
   - Vercel gives you `https://<your-project>.vercel.app`.
   - Everything works out of the box on first boot: `ମିଶନ୍ ଶକ୍ତି ର ମା` opening reveal, poster hero, 30 Odisha districts, Email OTP login, ₹10 / ₹100 test checkout, encrypted 24s HLS preview stream, and `/admin`.

---

## Stage 2: Store Full Movie in Cloudflare R2 (10 GB Free Tier) & Enable Live Razorpay Payments

1. **Encode Your Full Movie (AES-128 Encrypted 360p + 720p HLS, ~2–3 GB total):**
   ```powershell
   npm run encode:movie -- "D:\path\to\mission-shakti-ra-maa.mp4"
   ```
   This writes `master.m3u8`, `enc.key`, `360p/`, and `720p/` into `server/storage/private/mission-shakti-ra-maa/`.
2. **Create a Free Private Bucket in Cloudflare R2 (10 GB Free Storage / Zero Egress Fees):**
   - Cloudflare Dashboard → **R2 Object Storage → Create Bucket** (keep Public Access **disabled** / private).
   - **Manage R2 API Tokens → Create API Token** with **Object Read & Write** on that bucket.
   - Add `CLOUDFLARE_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` to `.env`, then run:
     ```powershell
     npm run upload:r2
     ```
     This automatically applies the R2 CORS policy (`GET`/`HEAD`) and uploads all encoded files under `movies/mission-shakti-ra-maa/`.
3. **Configure Live Razorpay Payments & Webhook:**
   - In Razorpay Dashboard (**Test Mode** first, then **Live Mode** after KYC): **Account & Settings → API Keys → Generate Key** (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
   - Go to **Account & Settings → Webhooks → Add New Webhook**:
     - URL: `https://<your-vercel-or-custom-domain>/api/webhooks/razorpay`
     - Secret: strong random secret matching `RAZORPAY_WEBHOOK_SECRET`
     - Active Events: **`order.paid`** and **`payment.captured`**.
4. **Update Vercel Environment Variables & Redeploy:**
   ```env
   DEMO_PREVIEW_MODE=false
   PUBLIC_BASE_URL=https://yourdomain.com
   CLIENT_DEV_URL=https://yourdomain.com

   RAZORPAY_KEY_ID=rzp_live_...
   RAZORPAY_KEY_SECRET=...
   RAZORPAY_WEBHOOK_SECRET=...

   EMAIL_PROVIDER=smtp
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=<your_gmail_or_smtp_user>
   SMTP_PASS=<your_app_password>
   SMTP_FROM=no-reply@yourdomain.com

   STREAM_PROVIDER=cloudflare_r2
   CLOUDFLARE_ACCOUNT_ID=...
   R2_ACCESS_KEY_ID=...
   R2_SECRET_ACCESS_KEY=...
   R2_BUCKET_NAME=...

   ADMIN_PASSCODE=<new_strong_private_passcode>
   ```
   - Click **Redeploy** on Vercel and verify `/api/health` returns `paymentMode: "razorpay"`, `streamProvider: "cloudflare_r2"`, `r2Configured: true`.
5. **Custom Domain & Google Search Indexing:**
   - Vercel Project → **Settings → Domains** → add `yourdomain.com`, then submit `https://yourdomain.com/sitemap.xml` in Google Search Console.
