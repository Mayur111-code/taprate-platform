process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test-secret-key-with-sufficient-entropy-1234567890';
process.env.ANALYTICS_HASH_SALT = 'test-analytics-salt-1234567890';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { seedPlansAndAdmin } = require('../src/seeds/seed');
const { AuditLog, QrCode, Feedback } = require('../src/models');

let ms;
let server;
let baseUrl;

async function req(method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

test.before(async () => {
  ms = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(ms.getUri('vistar_test'));
  await seedPlansAndAdmin({ quiet: true });

  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (ms) await ms.stop();
});

test('Complete TAPRATE API security, multi-tenancy, QR, feedback & billing flow', async (t) => {
  let ownerAToken = '';
  let ownerBToken = '';
  let adminToken = '';
  let bizASlug = '';
  let bizAId = '';
  let qrACode = '';
  let fbAId = '';

  await t.test('1. Health check reports OK', async () => {
    const r = await req('GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.json.status, 'ok');
  });

  await t.test('2. Register Owner A & Owner B, create isolated workspaces', async () => {
    const regA = await req('POST', '/api/auth/register', {
      body: {
        name: 'Owner Alpha',
        email: 'alpha@test.in',
        phone: '+919800000001',
        password: 'Password123',
        businessName: 'Alpha Salon',
        category: 'Salon & Beauty Parlour',
      },
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.json.data.token);
    ownerAToken = regA.json.data.token;
    bizASlug = regA.json.data.business.slug;
    bizAId = regA.json.data.business._id;

    const regB = await req('POST', '/api/auth/register', {
      body: {
        name: 'Owner Beta',
        email: 'beta@test.in',
        phone: '+919800000002',
        password: 'Password123',
        businessName: 'Beta Clinic',
        category: 'Dental & Skin Clinic',
      },
    });
    assert.equal(regB.status, 201);
    ownerBToken = regB.json.data.token;
  });

  await t.test('3. Onboarding completes and publishes profile with Google Review URL', async () => {
    const upd = await req('PATCH', '/api/business/me', {
      token: ownerAToken,
      body: {
        tagline: 'Modern cuts & care',
        description: 'Premium local salon',
        googleBusiness: {
          profileUrl: 'https://g.page/r/alpha-salon',
          reviewUrl: 'https://g.page/r/alpha-salon/review',
        },
        location: { city: 'Pune', state: 'Maharashtra', pincode: '411001' },
        onboarding: { completed: true, currentStep: 6 },
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.data.business.isPublished, true);

    // Free plan cannot hide platform branding
    const brandLock = await req('PATCH', '/api/business/me', {
      token: ownerAToken,
      body: { branding: { hidePlatformBranding: true } },
    });
    assert.equal(brandLock.status, 403);
    assert.equal(brandLock.json.code, 'PLAN_FEATURE_LOCKED');
  });

  await t.test('4. Free plan limits QR codes to 1; upgrade unlocks more', async () => {
    const list = await req('GET', '/api/qr', { token: ownerAToken });
    assert.equal(list.status, 200);
    assert.equal(list.json.data.qrCodes.length, 1);
    qrACode = list.json.data.qrCodes[0].code;

    // Creating a 2nd QR on Free plan MUST fail with 403
    const denied = await req('POST', '/api/qr', {
      token: ownerAToken,
      body: { name: 'Billing Counter' },
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.json.code, 'PLAN_LIMIT_REACHED');

    // Dev test mode upgrade to Starter
    const order = await req('POST', '/api/subscriptions/create-order', {
      token: ownerAToken,
      body: { planSlug: 'starter', billingCycle: 'monthly' },
    });
    assert.equal(order.status, 200);
    assert.equal(order.json.data.isTestMode, true);

    const verify = await req('POST', '/api/subscriptions/verify-payment', {
      token: ownerAToken,
      body: {
        planSlug: 'starter',
        billingCycle: 'monthly',
        orderId: order.json.data.orderId,
        paymentId: 'pay_TEST_123456',
        isTestMode: true,
      },
    });
    assert.equal(verify.status, 200);

    // Now creating a 2nd QR succeeds!
    const created = await req('POST', '/api/qr', {
      token: ownerAToken,
      body: { name: 'Billing Counter', locationLabel: 'Checkout' },
    });
    assert.equal(created.status, 201);
  });

  await t.test('5. QR scan tracking & deduplication works', async () => {
    const scan1 = await req('GET', `/api/public/qr/${qrACode}?sid=sess123`);
    assert.equal(scan1.status, 200);
    assert.equal(scan1.json.data.business.name, 'Alpha Salon');

    // Immediate refresh by same session deduplicated
    await req('GET', `/api/public/qr/${qrACode}?sid=sess123`);
    const qrDoc = await QrCode.findOne({ code: qrACode });
    assert.equal(qrDoc.scanCount, 1);

    // Distinct visitor session increments scan count
    await req('GET', `/api/public/qr/${qrACode}?sid=sess456`);
    const qrDoc2 = await QrCode.findOne({ code: qrACode });
    assert.equal(qrDoc2.scanCount, 2);
  });

  await t.test('6. Customer feedback submits for 1-star AND 5-star with NO review gating', async () => {
    const low = await req('POST', `/api/public/profiles/${bizASlug}/feedback`, {
      body: { rating: 1, message: 'Wait time was too long', customerName: 'Test Low', qrCodeKey: qrACode },
    });
    assert.equal(low.status, 201);
    assert.equal(low.json.data.googleReviewUrl, 'https://g.page/r/alpha-salon/review');
    fbAId = low.json.data.feedbackId;

    const high = await req('POST', `/api/public/profiles/${bizASlug}/feedback`, {
      body: { rating: 5, message: 'Amazing cut!', customerName: 'Test High', qrCodeKey: qrACode },
    });
    assert.equal(high.status, 201);
    assert.equal(high.json.data.googleReviewUrl, 'https://g.page/r/alpha-salon/review');
  });

  await t.test('7. Strict multi-tenant isolation prevents Owner B reading/deleting Owner A data', async () => {
    const bList = await req('GET', '/api/feedback', { token: ownerBToken });
    assert.equal(bList.status, 200);
    assert.equal(bList.json.data.items.length, 0);

    const bDelete = await req('DELETE', `/api/feedback/${fbAId}`, { token: ownerBToken });
    assert.equal(bDelete.status, 404);

    // Confirm Owner A feedback still intact
    const stillExists = await Feedback.findById(fbAId);
    assert.ok(stillExists);

    // Owner B cannot access Admin endpoints
    const bAdmin = await req('GET', '/api/admin/overview', { token: ownerBToken });
    assert.equal(bAdmin.status, 403);
  });

  await t.test('8. Analytics overview reflects real DB records', async () => {
    const ov = await req('GET', '/api/analytics/overview?range=30d', { token: ownerAToken });
    assert.equal(ov.status, 200);
    assert.equal(ov.json.data.kpis.qrScans, 2);
    assert.equal(ov.json.data.kpis.feedbackCount, 2);
    assert.equal(ov.json.data.kpis.avgRating, 3);
  });

  await t.test('9. Separate Super Admin auth portal, strict RBAC & audit logging works', async () => {
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@taprate.in';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@TAPRATE2026!';

    // Admin must NOT sign in via normal business portal
    const wrongPortal = await req('POST', '/api/auth/login', {
      body: { email: adminEmail, password: adminPassword },
    });
    assert.equal(wrongPortal.status, 403);
    assert.equal(wrongPortal.json.code, 'USE_ADMIN_LOGIN');

    // Business owner must NOT sign in via Super Admin portal
    const ownerOnAdmin = await req('POST', '/api/auth/admin/login', {
      body: { email: 'alpha@test.in', password: 'Password123' },
    });
    assert.equal(ownerOnAdmin.status, 403);
    assert.equal(ownerOnAdmin.json.code, 'ADMIN_ACCESS_REQUIRED');

    const deniedAudit = await AuditLog.exists({ action: 'ADMIN_LOGIN_DENIED' });
    assert.ok(deniedAudit, 'Unauthorized admin portal attempt must be audited');

    // Valid Super Admin signs in via dedicated /api/auth/admin/login
    const login = await req('POST', '/api/auth/admin/login', {
      body: { email: adminEmail, password: adminPassword },
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.data.user.role, 'super_admin');
    assert.equal(login.json.data.business, null);
    adminToken = login.json.data.token;

    const adminMe = await req('GET', '/api/auth/me', { token: adminToken });
    assert.equal(adminMe.status, 200);
    assert.equal(adminMe.json.data.user.role, 'super_admin');

    const adminOv = await req('GET', '/api/admin/overview', { token: adminToken });
    assert.equal(adminOv.status, 200);
    assert.equal(adminOv.json.data.kpis.totalBusinesses, 2);

    const detail = await req('GET', `/api/admin/businesses/${bizAId}?reason=QA`, { token: adminToken });
    assert.equal(detail.status, 200);

    const audited = await AuditLog.exists({ action: 'ADMIN_VIEW_BUSINESS', businessId: bizAId });
    assert.ok(audited, 'Admin access to business detail must be audited');

    // Admin logout immediately invalidates JWT
    const adminLogout = await req('POST', '/api/auth/logout', { token: adminToken });
    assert.equal(adminLogout.status, 200);
    const adminAfter = await req('GET', '/api/admin/overview', { token: adminToken });
    assert.equal(adminAfter.status, 401);
  });

  await t.test('10. ImageKit upload status never falls back to local disk', async () => {
    const st = await req('GET', '/api/uploads/status', { token: ownerAToken });
    assert.equal(st.status, 200);
    assert.equal(st.json.data.provider, 'imagekit');

    const auth = await req('GET', '/api/uploads/imagekit-auth', { token: ownerAToken });
    assert.equal(auth.status, 503);
    assert.equal(auth.json.code, 'IMAGEKIT_NOT_CONFIGURED');
  });

  await t.test('11. Logout revokes JWT immediately', async () => {
    const lo = await req('POST', '/api/auth/logout', { token: ownerAToken });
    assert.equal(lo.status, 200);

    const after = await req('GET', '/api/auth/me', { token: ownerAToken });
    assert.equal(after.status, 401);
    assert.equal(after.json.code, 'SESSION_REVOKED');
  });

  await t.test('12. NoSQL injection payload is neutralized', async () => {
    const inj = await req('POST', '/api/auth/login', {
      body: { email: { $ne: '' }, password: { $gt: '' } },
    });
    assert.equal(inj.status, 400);
  });
});
