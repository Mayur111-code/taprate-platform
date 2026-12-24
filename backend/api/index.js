/**
 * Vercel serverless entry point.
 *
 * Vercel never listens on a port — it invokes this exported handler once per
 * request (and reuses the module instance across warm invocations). The same
 * Express application is served here and by the local server in
 * src/server.js, so routing, middleware, auth, integrations and error handling
 * behave identically locally and in production.
 *
 * vercel.json rewrites every request path to this single function, which sees
 * the original URL — so the Express routes are unchanged.
 */
const app = require('../src/app');
const { connectDB } = require('../src/config/db');

function isLivenessPath(url) {
  // Liveness probes must stay up even when the database is unavailable.
  const pathname = new URL(url, 'http://localhost').pathname.replace(/\/+$/, '');
  return pathname === '/health' || pathname === '/api/health';
}

module.exports = async (req, res) => {
  try {
    // Skip the DB connection for liveness probes; everything else must have a
    // warm, reusable MongoDB connection (de-duplicated inside db.js).
    if (!isLivenessPath(req.url || '')) {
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
