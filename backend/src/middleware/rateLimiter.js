const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const skipInTest = () => env.NODE_ENV === 'test';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProd ? 300 : 2000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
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
  skip: skipInTest,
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
  skip: skipInTest,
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
  skip: skipInTest,
  message: {
    success: false,
    code: 'SCAN_RATE_LIMITED',
    message: 'Too many requests. Please retry shortly.',
  },
});

module.exports = { apiLimiter, authLimiter, feedbackLimiter, scanLimiter };
