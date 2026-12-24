const Razorpay = require('razorpay');
const crypto = require('crypto');
const env = require('./env');

let client = null;

function isConfigured() {
  return Boolean(env.RAZORPAY.keyId && env.RAZORPAY.keySecret);
}

function getClient() {
  if (!isConfigured()) return null;
  if (!client) {
    client = new Razorpay({
      key_id: env.RAZORPAY.keyId,
      key_secret: env.RAZORPAY.keySecret,
    });
  }
  return client;
}

function verifyPaymentSignature({ orderId, paymentId, signature }) {
  if (!env.RAZORPAY.keySecret) return false;
  const payload = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY.keySecret)
    .update(payload)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signature, 'utf8'));
  } catch {
    return false;
  }
}

function verifyWebhookSignature(rawBody, signature) {
  if (!env.RAZORPAY.webhookSecret) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY.webhookSecret)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signature, 'utf8'));
  } catch {
    return false;
  }
}

module.exports = {
  isConfigured,
  getClient,
  verifyPaymentSignature,
  verifyWebhookSignature,
  publicKeyId: env.RAZORPAY.keyId || '',
};
