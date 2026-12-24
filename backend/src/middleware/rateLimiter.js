const rateLimit = require('express-rate-limit');
const env = require('../config/env');

// Preflight requests and liveness probes must never be rate-limited: blocking
// a browser OPTIONS probe causes the fetch to fail before it can even be sent.
const skipPreflightAndLiveness = (req) => {
  if (env.NODE_ENV === 'test') return true;
  if (req.method === 'OPTIONS') return true;
  const path = (req.path || '').replace(/\/+$/, '');
  return path === '/health' || path === '/api/health';
};

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProd ? 300 : 2000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipPreflightAndLiveness,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProd ? 25 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipPreflightAndLiveness,
  message: {
    success: false,
    code: 'AUTH_RATE_LIMITED',
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

const feedbackLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: env.isProd ? 15 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipPreflightAndLiveness,
  message: {
    success: false,
    code: 'FEEDBACK_RATE_LIMITED',
    message: 'Too many feedback submissions from this device. Please wait a few minutes.',
  },
});

const scanLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: env.isProd ? 60 : 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipPreflightAndLiveness,
  message: {
    success: false,
    code: 'SCAN_RATE_LIMITED',
    message: 'Too many requests. Please retry shortly.',
  },
});

module.exports = { apiLimiter, authLimiter, feedbackLimiter, scanLimiter };
