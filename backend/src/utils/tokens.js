const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion || 0,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
      issuer: env.APP_NAME,
    }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { issuer: env.APP_NAME });
}

function generateOpaqueToken(bytes = 32) {
  const raw = crypto.randomBytes(bytes).toString('hex');
  const hash = hashOpaqueToken(raw);
  return { raw, hash };
}

function hashOpaqueToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateOpaqueToken,
  hashOpaqueToken,
};
