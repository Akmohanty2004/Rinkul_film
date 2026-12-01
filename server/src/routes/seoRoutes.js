import { Router } from 'express';
import { buildRobotsTxt, buildSitemapXml } from '../services/seoService.js';

const router = Router();

router.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(buildRobotsTxt());
});

router.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml').send(buildSitemapXml());
});

export default router;
