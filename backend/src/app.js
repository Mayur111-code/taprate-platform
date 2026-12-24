const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const sanitizeInput = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { getDBInfo } = require('./config/db');
const imagekit = require('./config/imagekit');
const razorpay = require('./config/razorpay');
const mailer = require('./config/mailer');

const app = express();

// Trust proxy for Render / Vercel / reverse-proxy preview environments
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false, // API server returns JSON; frontend CSP configured on host
  })
);

const allowedOrigins = new Set(env.CORS_ORIGINS);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin)) return callback(null, true);
      // Allow sandbox e2b.app preview hosts in development only
      if (!env.isProd && /\.e2b\.app$/.test(origin)) return callback(null, true);
      if (!env.isProd && /^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Preserve raw body for Razorpay webhook signature verification
app.use(
  express.json({
    limit: '1mb',
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith('/api/subscriptions/webhook/')) {
        req.rawBody = buf.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}

app.use(sanitizeInput);

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: `${env.APP_NAME} API`,
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    db: getDBInfo(),
    integrations: {
      imagekit: imagekit.isConfigured(),
      razorpay: razorpay.isConfigured(),
      smtp: mailer.isConfigured(),
    },
  });
});

// Lightweight liveness endpoint, served before the rate limiter so that
// monitoring / uptime probes always get a fast, static response. Must stay
// free of any network or database calls.
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: `${env.APP_NAME} API is running`,
  });
});

app.use('/api', apiLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
