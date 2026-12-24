# TAPRATE — Local Business Growth SaaS Platform

A production-ready, multi-tenant MERN SaaS platform built for local businesses across India — salons, clinics, cafes, gyms, coaching institutes, retail shops, and service providers.

Combines:
1. **Smart QR Code Management** (dynamic routing, multiple named placements, PNG/SVG downloads, printable A5 stand templates, scan analytics)
2. **Digital Business Profile / Bio Link Hub** (`/b/:slug`, mobile-first, live preview editor, custom branding & colors, opening hours, services & INR pricing)
3. **Customer Feedback Collection** (1–5 rating/emoji flow, private feedback inbox, status workflow, internal notes)
4. **Policy-Compliant Google Review Integration** (zero review gating — Google Review CTA is always visible identically for all ratings 1–5)
5. **Privacy-Conscious Business Analytics** (Recharts daily/weekly/monthly trends, rotating daily session hashes, deduplication, QR-wise performance)
6. **Business Owner Dashboard** (11 modules wired directly to MongoDB)
7. **Super Admin Dashboard** (9 modules with audited access, plan builder, revenue ledger, support desk, platform settings & audit log)
8. **Subscription & Plan Management** (Free ₹0, Starter ₹199/mo or ₹1,999/yr, Growth ₹399/mo or ₹3,999/yr — Razorpay-ready with clearly labelled dev test mode)

---

## Architecture

```
/
├── backend/       # Express.js + Mongoose + JWT + Zod + ImageKit + Nodemailer + Razorpay
├── frontend/      # React 18 + Vite + TypeScript + Tailwind CSS + Recharts + Framer Motion
├── render.yaml    # Render backend deployment blueprint
└── API_DOCS.md    # Complete REST API reference
```

### Demo Accounts (Development Only)
When seeded with `npm run seed:demo`, the platform creates **5 clearly labelled demo businesses**:

| Business | Slug | Plan | Owner Email | Password |
|---|---|---|---|---|
| Royal Salon | `/b/royal-salon` | Growth | `royal@demo.taprate.in` | `Demo@12345` |
| Smile Dental Clinic | `/b/smile-dental-clinic` | Growth | `smile@demo.taprate.in` | `Demo@12345` |
| Urban Cafe | `/b/urban-cafe` | Starter | `urban@demo.taprate.in` | `Demo@12345` |
| Fitness Zone Gym | `/b/fitness-zone-gym` | Starter | `fitness@demo.taprate.in` | `Demo@12345` |
| Bright Future Academy | `/b/bright-future-academy` | Free | `bright@demo.taprate.in` | `Demo@12345` |

**Super Admin (default dev seed):** `admin@taprate.in` / `Admin@TAPRATE2026!` *(change via env in production)*

---

## Local Development

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment
Copy `.env.example` to `.env` inside both `backend/` and `frontend/`:
- **MongoDB Atlas:** Set `MONGODB_URI`. In local dev, leaving `MONGODB_URI` blank with `USE_IN_MEMORY_DB=true` boots a real embedded MongoDB 7 server persisted at `backend/.mongodb-data`.
- **ImageKit:** Set `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, and `IMAGEKIT_URL_ENDPOINT`. Images are **never** written to local server disk.
- **Razorpay:** Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. When unset in development, checkout uses a clearly labelled Test Mode (strictly disabled when `NODE_ENV=production`).
- **SMTP:** Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.

### 3. Seed Data
```bash
# Production-safe (plans + initial Super Admin only)
npm run seed:plans

# Development demo dataset (includes 5 Indian businesses + 45 days analytics)
npm run seed:demo
```

### 4. Run Servers
```bash
# Terminal 1 — Backend API (port 5000)
npm run dev:backend

# Terminal 2 — Frontend Vite App (port 5173)
npm run dev:frontend
```

### 5. Run Automated Security & Integration Tests
```bash
npm run test:backend
```

---

## Production Deployment

### Backend (Render)
1. Deploy `render.yaml` (or create a Node Web Service with Root Directory `backend` and runtime Node.js).
2. Build Command: `npm install` — do **not** use `npm run build`; there is no build script (the app is plain Node.js + Express with no compile step) and a `build` script will fail with `Missing script: "build"`.
3. Start Command: `npm start` (entry point `backend/src/server.js`).
4. Health check path: `/api/health` (lightweight liveness, no DB dependency; expected body `{"success": true, "message": "TAPRATE API is running"}`).
5. Let Render inject `PORT` — do not hardcode it. `process.env.PORT` is read by the app (default 5000 locally).
6. Configure `NODE_ENV=production`, `MONGODB_URI` (Atlas), `JWT_SECRET` (≥32 chars), `ANALYTICS_HASH_SALT`, `FRONTEND_URL`, `PUBLIC_QR_BASE_URL`, `CORS_ORIGINS` (comma-separated frontend origins), ImageKit, SMTP, Razorpay, and `SEED_ADMIN_PASSWORD` environment variables. `ALLOW_DEV_SEED_ON_BOOT` and `USE_IN_MEMORY_DB` must be false.
7. Run `npm run seed:plans` once against MongoDB Atlas (or rely on the boot-time plan seed). Never run demo seeding in production.

### Frontend (Vercel)
1. Import repository with Root Directory set to `frontend`.
2. Framework preset: `Vite` (`frontend/vercel.json` handles SPA rewrites).
3. Set `VITE_API_URL` to your deployed Render API URL (e.g., `https://taprate-api.onrender.com/api`).

---

## Security & Compliance Highlights
- Strict multi-tenant isolation (`businessId` resolved server-side from verified DB ownership)
- Instant JWT revocation on logout/password reset via `tokenVersion`
- bcrypt (12 salt rounds), Helmet, strict CORS, rate limiting, NoSQL `$`/`.` sanitization, XSS stripping
- Image uploads handled strictly via `multer.memoryStorage()` straight to ImageKit
- SHA-256 hashed password reset & email verification tokens with MongoDB TTL expiry
- Rotating daily SHA-256 visitor session hashes — raw customer IPs are never stored in analytics
- Super Admin business inspections & plan modifications recorded in `AuditLog`
- **Zero Google review gating:** Google Review link is identically visible to every customer regardless of rating (1–5)
