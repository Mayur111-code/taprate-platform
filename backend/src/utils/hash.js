const crypto = require('crypto');
const env = require('../config/env');

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function hashVisitorFingerprint(req, clientSessionId = '') {
  const dateKey = new Date().toISOString().slice(0, 10); // rotates daily for privacy
  const ip = getClientIp(req);
  const ua = String(req.headers['user-agent'] || '').slice(0, 120);
  const payload = `${env.ANALYTICS_HASH_SALT}|${dateKey}|${ip}|${ua}|${String(clientSessionId || '').slice(0, 64)}`;
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 32);
}

function detectDeviceType(userAgent = '') {
  const ua = String(userAgent).toLowerCase();
  if (/ipad|tablet/.test(ua)) return 'tablet';
  if (/mobile|android|iphone|ipod/.test(ua)) return 'mobile';
  return 'desktop';
}

function maskContact(val) {
  if (!val) return null;
  const s = String(val);
  if (s.includes('@')) {
    const [u, d] = s.split('@');
    return `${u.slice(0, 2)}***@${d}`;
  }
  if (s.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, s.length - 4))}${s.slice(-4)}`;
}

module.exports = { getClientIp, hashVisitorFingerprint, detectDeviceType, maskContact };
