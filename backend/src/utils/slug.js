const crypto = require('crypto');

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'app',
  'login',
  'register',
  'dashboard',
  'onboarding',
  'pricing',
  'features',
  'about',
  'contact',
  'privacy',
  'terms',
  'help',
  'support',
  'how-it-works',
  'b',
  'q',
  'static',
  'assets',
]);

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

async function generateUniqueBusinessSlug(BusinessModel, name, excludeId = null) {
  let base = slugify(name);
  if (!base || base.length < 2 || RESERVED_SLUGS.has(base)) {
    base = `business-${crypto.randomBytes(3).toString('hex')}`;
  }

  let candidate = base;
  let counter = 1;
  while (counter < 200) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await BusinessModel.exists(query);
    if (!exists && !RESERVED_SLUGS.has(candidate)) {
      return candidate;
    }
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

function generateQrCodeKey() {
  return crypto.randomBytes(5).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toLowerCase();
}

module.exports = { slugify, generateUniqueBusinessSlug, generateQrCodeKey, RESERVED_SLUGS };
