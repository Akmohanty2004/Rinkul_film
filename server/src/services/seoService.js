import { env } from '../config/env.js';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildRobotsTxt() {
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /pass',
    'Allow: /story',
    'Allow: /why-watch',
    'Allow: /cast',
    'Allow: /how-to-watch',
    'Allow: /shg-booking',
    'Allow: /about',
    'Allow: /contact',
    'Allow: /privacy',
    'Allow: /terms',
    'Allow: /refund-policy',
    'Disallow: /watch',
    'Disallow: /payment-status',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${env.publicBaseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml() {
  const today = new Date().toISOString().split('T')[0];
  const pages = [
    { loc: '/', priority: '1.0', changefreq: 'daily' },
    { loc: '/pass', priority: '0.9', changefreq: 'weekly' },
    { loc: '/story', priority: '0.8', changefreq: 'monthly' },
    { loc: '/why-watch', priority: '0.7', changefreq: 'monthly' },
    { loc: '/cast', priority: '0.7', changefreq: 'monthly' },
    { loc: '/how-to-watch', priority: '0.7', changefreq: 'monthly' },
    { loc: '/shg-booking', priority: '0.8', changefreq: 'weekly' },
    { loc: '/about', priority: '0.6', changefreq: 'monthly' },
    { loc: '/contact', priority: '0.6', changefreq: 'monthly' },
    { loc: '/privacy', priority: '0.4', changefreq: 'yearly' },
    { loc: '/terms', priority: '0.4', changefreq: 'yearly' },
    { loc: '/refund-policy', priority: '0.4', changefreq: 'yearly' },
  ];

  const urls = pages
    .map(
      (p) => `  <url>
    <loc>${env.publicBaseUrl}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

const ROUTE_META = {
  '/': {
    title:
      'Mission Shakti ra Maa (ମିଶନ୍ ଶକ୍ତି ର ମା) | Watch Official Odia Docu-Drama — Rinkulraj Films',
    description:
      'Watch Rinkulraj Films presents Mission Shakti ra Maa (ମିଶନ୍ ଶକ୍ତି ର ମା) starring Ashrumochan Mohanty & Isha Bebarta. Pay ₹10 via UPI for a protected one-time online screening.',
  },
  '/pass': {
    title: '₹10 Watch Pass & Community Goal | Mission Shakti ra Maa — Rinkulraj Films',
    description:
      'Unlock a one-time ₹10 UPI Pay-Per-View ticket to watch Mission Shakti ra Maa online with a 12-hour network resume window.',
  },
  '/story': {
    title: 'Story Journey (Kahani) | Mission Shakti ra Maa — Rinkulraj Films',
    description:
      'Explore the 4 inspiring chapters of Mission Shakti ra Maa — from village struggle to SHG self-reliance across Odisha.',
  },
  '/why-watch': {
    title: 'Why Watch Mission Shakti ra Maa | Rinkulraj Films',
    description:
      'Discover why families, daughters, and Self-Help Group mothers across Odisha connect with Mission Shakti ra Maa.',
  },
  '/cast': {
    title: 'Cast & Production Credits | Mission Shakti ra Maa — Rinkulraj Films',
    description:
      'Meet the cast and production team behind Mission Shakti ra Maa, produced by Anju Mohanta and directed by Nirmal Mohanta.',
  },
  '/how-to-watch': {
    title: 'How to Watch Online in 3 Steps | Mission Shakti ra Maa — Rinkulraj Films',
    description:
      'Email OTP login, ₹10 UPI payment via Razorpay, and encrypted single-view theater playback explained in 3 easy steps.',
  },
  '/shg-booking': {
    title: 'Gaon-wise SHG Group Booking | Mission Shakti ra Maa — Rinkulraj Films',
    description:
      'Book an official Gaon & SHG group screening for Mission Shakti ra Maa across Odisha districts via UPI.',
  },
  '/about': {
    title: 'About Rinkulraj Films | Mission Shakti ra Maa',
    description:
      'Official digital cinema platform of Rinkulraj Films, produced by Anju Mohanta and directed by Nirmal Mohanta.',
  },
  '/contact': {
    title: 'Contact & Support | Rinkulraj Films',
    description: 'Viewer support, SHG screening assistance, and producer contact for Rinkulraj Films.',
  },
  '/privacy': {
    title: 'Privacy Policy | Rinkulraj Films',
    description: 'Privacy and data protection policy for Rinkulraj Films Pay-Per-View OTT.',
  },
  '/terms': {
    title: 'Terms & Anti-Piracy Policy | Rinkulraj Films',
    description: 'One-time streaming ticket terms, copyright, and anti-download policy.',
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy | Rinkulraj Films',
    description: 'Digital Pay-Per-View ₹10 ticket refund and technical failure support policy.',
  },
};

export function buildHeadTags({ reqPath, movie }) {
  const cleanPath = reqPath.split('?')[0] || '/';
  const meta = ROUTE_META[cleanPath] || ROUTE_META['/'];
  const canonicalUrl = `${env.publicBaseUrl}${cleanPath === '/' ? '' : cleanPath}`;
  const posterAbs = `${env.publicBaseUrl}${movie?.posterUrl || '/assets/mission-shakti-ra-maa-poster.jpg'}`;
  const logoAbs = `${env.publicBaseUrl}/assets/rinkulraj-films-logo.jpg`;

  const movieSchema = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie?.titles?.en || 'Mission Shakti ra Maa',
    alternateName: [movie?.titles?.or || 'ମିଶନ୍ ଶକ୍ତି ର ମା', movie?.titles?.hi || 'मिशन शक्ति की माँ'],
    image: posterAbs,
    description: meta.description,
    duration: 'PT2H12M',
    inLanguage: ['or', 'hi', 'en'],
    genre: movie?.genre || 'Docu-Drama',
    director: { '@type': 'Person', name: 'Nirmal Mohanta' },
    producer: { '@type': 'Person', name: 'Anju Mohanta' },
    productionCompany: {
      '@type': 'Organization',
      name: 'Rinkulraj Films',
      logo: logoAbs,
    },
    actor: (movie?.cast || []).map((c) => ({ '@type': 'Person', name: c.nameEn })),
    potentialAction: {
      '@type': 'WatchAction',
      actionStatus: 'PotentialActionStatus',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${env.publicBaseUrl}/pass`,
        actionPlatform: [
          'http://schema.org/DesktopWebPlatform',
          'http://schema.org/MobileWebPlatform',
        ],
      },
      expectsAcceptanceOf: {
        '@type': 'Offer',
        price: String(movie?.individualPriceInr || 10),
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
      },
    },
  };

  const trailerId = movie?.trailerYoutubeId || 'uheYhjOlJkw';
  const videoSchema = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: 'Mission Shakti ra Maa — Official Trailer | Rinkulraj Films',
    description: meta.description,
    thumbnailUrl: `https://i.ytimg.com/vi/${trailerId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube.com/embed/${trailerId}`,
    contentUrl: `https://youtu.be/${trailerId}`,
    uploadDate: '2025-02-01T00:00:00+05:30',
  };

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Rinkulraj Films',
    url: env.publicBaseUrl,
    logo: logoAbs,
  };

  return `
    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <meta name="robots" content="${
      cleanPath.startsWith('/watch') || cleanPath.startsWith('/admin')
        ? 'noindex, nofollow'
        : 'index, follow'
    }" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:type" content="video.movie" />
    <meta property="og:site_name" content="Rinkulraj Films" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(posterAbs)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
    <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
    <meta name="twitter:image" content="${escapeHtml(posterAbs)}" />
    <script type="application/ld+json">${JSON.stringify(movieSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(videoSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(orgSchema)}</script>
  `;
}

export function injectSeoIntoHtml(templateHtml, { ssrHtml = '', reqPath = '/', movie = null }) {
  const headTags = buildHeadTags({ reqPath, movie });
  return templateHtml
    .replace('<!--SSR_HEAD-->', headTags)
    .replace('<!--SSR_APP-->', ssrHtml);
}
