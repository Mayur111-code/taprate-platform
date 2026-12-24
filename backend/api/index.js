/**
 * Vercel serverless entry point.
 *
 * Vercel never listens on a port — it invokes this exported handler once per
 * request (and reuses the module instance across warm invocations). The same
 * Express application is served here and by the local server in
 * src/server.js, so routing, middleware, auth, integrations and error handling
 * behave identically locally and in production.
 *
 * vercel.json routes requests to this single function. Two delivery shapes are
 * possible:
 *   - Vercel routes using the destination path ("/api"): the original path is
 *     available in the `x-matched-path` header and is restored here before the
 *     Express app sees the request.
 *   - Vercel routes using the original path: req.url already matches the
 *     original URL and is left untouched.
 */
const app = require('../src/app');
const { connectDB } = require('../src/config/db');

const FUNCTION_ONLY_PATHS = new Set([
  '/api',
  '/api/',
  '/api/index',
  '/api/index.js',
  '/api/index.ts',
  '/api/index.mjs',
  '/api/index.cjs',
]);

function resolveOriginalUrl(req) {
  const current = new URL(req.url || '/', 'http://localhost').pathname;
  if (!FUNCTION_ONLY_PATHS.has(current)) {
    // Already the original path — nothing to do.
    return req.url;
  }
  const matched = req.headers && req.headers['x-matched-path'];
  if (!matched) {
    return req.url;
  }
  // Restore the original path, keeping the (already-forwarded) query string.
  const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  return matched + query;
}

module.exports = async (req, res) => {
  try {
    const original = resolveOriginalUrl(req);
    if (original !== req.url) {
      req.url = original;
      req.originalUrl = original;
    }

    const pathname = new URL(req.url || '/', 'http://localhost').pathname.replace(/\/+$/, '');
    const isLiveness = pathname === '/health' || pathname === '/api/health';

    // Liveness probes and CORS preflight requests stay up even when the
    // database is unavailable: neither touches the database, and blocking a
    // browser OPTIONS request here would make every cross-origin fetch fail
    // before it can even be sent.
    const isPreflight = req.method === 'OPTIONS';
    if (!isLiveness && !isPreflight) {
      await connectDB();
    }

    app(req, res);
  } catch (err) {
    // Use only plain Node response APIs — the runtime wraps req/res and does
    // not guarantee the full Express response API when this handler itself fails.
    console.error('[Vercel] Request failed:', err);
    if (!res.headersSent) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          success: false,
          code: 'SERVICE_UNAVAILABLE',
          message: 'The TAPRATE API is temporarily unavailable. Please try again shortly.',
        })
      );
    } else {
      res.end();
    }
  }
};
