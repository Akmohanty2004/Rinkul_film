export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const rawMessage = err?.error?.description || err?.message || 'Something went wrong';
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : rawMessage;

  if (status >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(status).json({
    ok: false,
    message,
  });
}
