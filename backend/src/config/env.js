const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

if (isProd) {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in production environment.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('A strong JWT_SECRET (>=32 chars) is required in production.');
  }
}

const parseList = (val, fallback = []) => {
  if (!val) return fallback;
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

module.exports = {
  NODE_ENV,
  isProd,
  PORT: Number(process.env.PORT || 5000),
  APP_NAME: process.env.APP_NAME || 'TAPRATE',
  FRONTEND_URL: (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  PUBLIC_QR_BASE_URL: (process.env.PUBLIC_QR_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  CORS_ORIGINS: parseList(process.env.CORS_ORIGINS, ['http://localhost:5173', 'http://127.0.0.1:5173']),
  MONGODB_URI: process.env.MONGODB_URI || '',
  USE_IN_MEMORY_DB: process.env.USE_IN_MEMORY_DB === 'true',
  ALLOW_DEV_SEED_ON_BOOT: process.env.ALLOW_DEV_SEED_ON_BOOT === 'true',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-production-0000',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  ANALYTICS_HASH_SALT: process.env.ANALYTICS_HASH_SALT || 'dev-analytics-salt-change-me',
  SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL || 'admin@taprate.in',
  SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD || 'Admin@TAPRATE2026!',
  SEED_ADMIN_NAME: process.env.SEED_ADMIN_NAME || 'TAPRATE Super Admin',
  IMAGEKIT: {
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY || '',
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY || '',
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || '',
  },
  SMTP: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'TAPRATE <no-reply@taprate.in>',
  },
  RAZORPAY: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
};
