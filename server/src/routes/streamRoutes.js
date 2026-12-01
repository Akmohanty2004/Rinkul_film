import { Router } from 'express';
import { Movie } from '../models/Movie.js';
import {
  authorizeStreamToken,
  buildRewrittenMasterPlaylist,
  buildRewrittenVariantPlaylist,
  readAesKeyBytes,
  resolveLocalSegmentStream,
} from '../services/streamingService.js';

const router = Router();

function applyAntiDownloadHeaders(res, contentType) {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

router.get('/:passId/master.m3u8', async (req, res, next) => {
  try {
    const auth = await authorizeStreamToken(req.query.token, req.params.passId, ['master']);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, message: auth.message });
    }

    const movie = await Movie.findById(auth.pass.movieId).lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie stream missing' });
    }

    const result = await buildRewrittenMasterPlaylist({
      pass: auth.pass,
      movie,
      sessionId: auth.sessionId,
    });

    if (result.redirectUrl) {
      return res.redirect(302, result.redirectUrl);
    }

    applyAntiDownloadHeaders(res, 'application/vnd.apple.mpegurl');
    return res.send(result.manifest);
  } catch (err) {
    return next(err);
  }
});

router.get('/:passId/variant/:quality/index.m3u8', async (req, res, next) => {
  try {
    const { passId, quality } = req.params;
    const auth = await authorizeStreamToken(
      req.query.token,
      passId,
      ['variant'],
      quality
    );
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, message: auth.message });
    }

    const movie = await Movie.findById(auth.pass.movieId).lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie stream missing' });
    }

    const playlist = await buildRewrittenVariantPlaylist({
      pass: auth.pass,
      movie,
      sessionId: auth.sessionId,
      quality,
    });

    applyAntiDownloadHeaders(res, 'application/vnd.apple.mpegurl');
    return res.send(playlist);
  } catch (err) {
    return next(err);
  }
});

router.get('/:passId/key', async (req, res, next) => {
  try {
    const auth = await authorizeStreamToken(
      req.query.token,
      req.params.passId,
      ['key'],
      'enc.key'
    );
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, message: auth.message });
    }

    const movie = await Movie.findById(auth.pass.movieId).lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie stream missing' });
    }

    const keyBuffer = await readAesKeyBytes(movie.privateStreamSlug);
    applyAntiDownloadHeaders(res, 'application/octet-stream');
    return res.send(keyBuffer);
  } catch (err) {
    return next(err);
  }
});

router.get('/:passId/segment/:quality/:file', async (req, res, next) => {
  try {
    const { passId, quality, file } = req.params;
    const auth = await authorizeStreamToken(
      req.query.token,
      passId,
      ['segment'],
      `${quality}/${file}`
    );
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, message: auth.message });
    }

    const movie = await Movie.findById(auth.pass.movieId).lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie stream missing' });
    }

    const stream = resolveLocalSegmentStream(movie.privateStreamSlug, quality, file);
    if (!stream) {
      return res.status(404).json({ ok: false, message: 'Segment not found' });
    }

    applyAntiDownloadHeaders(res, 'video/mp2t');
    stream.pipe(res);
    return undefined;
  } catch (err) {
    return next(err);
  }
});

export default router;
