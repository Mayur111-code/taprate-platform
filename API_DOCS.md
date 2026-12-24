# TAPRATE REST API Documentation

Base URL: `/api`  
Health Check: `GET /health`  
Auth Header: `Authorization: Bearer <JWT>`

---

## 1. Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register business owner, create workspace, assign Free plan & default QR |
| POST | `/auth/login` | Public | Authenticate user, return JWT + safe user + business |
| POST | `/auth/logout` | User | Increment `tokenVersion` to immediately revoke active JWT |
| GET | `/auth/me` | User | Fetch authenticated user profile & workspace |
| PATCH | `/auth/profile` | User | Update name, phone, notification preferences |
| POST | `/auth/change-password` | User | Change password and revoke older sessions |
| POST | `/auth/forgot-password` | Public | Generate hashed reset token & email (enumeration-safe) |
| POST | `/auth/reset-password` | Public | Reset password using token |
| POST | `/auth/verify-email` | Public | Verify email using token |
| POST | `/auth/resend-verification` | User | Re-send verification email |

---

## 2. Public Marketing, Profiles & QR (`/api/public`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/public/plans` | Public | List enabled subscription plans |
| GET | `/public/showcase` | Public | List sample published showcase businesses |
| GET | `/public/profiles/:slug` | Public | Public digital business profile + available services + deduplicated `profile_view` |
| GET | `/public/qr/:code` | Public | Resolve dynamic QR code, track deduplicated `qr_scan`, return hub data |
| POST | `/public/events` | Public | Track link click events (`whatsapp_click`, `phone_click`, `google_review_click`, etc.) |
| POST | `/public/profiles/:slug/feedback` | Public | Submit private feedback (1–5 rating). **Always returns `googleReviewUrl` equally for all ratings (no review gating).** |
| POST | `/public/contact` | Public | Submit public contact form enquiry |

---

## 3. Business Workspace (`/api/business`) — Tenant-Isolated
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/business/me` | Owner/Staff | Get own business, plan limits & counts |
| PATCH | `/business/me` | Owner/Staff | Update profile, onboarding step, branding, opening hours, Google links |
| GET | `/business/check-slug?slug=` | Owner/Staff | Check availability of profile URL slug |

---

## 4. Smart QR Codes (`/api/qr`) — Tenant-Isolated
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/qr` | Owner/Staff | List workspace QR codes + unique scan counts + plan quota |
| POST | `/qr` | Owner/Staff | Create new dynamic QR code (enforces subscription quota!) |
| PATCH | `/qr/:id` | Owner/Staff | Rename, restyle, change target mode, pause/activate |
| DELETE | `/qr/:id` | Owner/Staff | Delete QR code |

---

## 5. Customer Feedback (`/api/feedback`) — Tenant-Isolated
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/feedback` | Owner/Staff | Paginated inbox with `rating`, `status`, `from`, `to`, `search` + rating distribution |
| PATCH | `/feedback/:id/status` | Owner/Staff | Update status (`new`, `reviewed`, `resolved`) |
| POST | `/feedback/:id/notes` | Owner/Staff | Append private internal note |
| DELETE | `/feedback/:id` | Owner/Staff | Delete feedback entry |

---

## 6. Services (`/api/services`) — Tenant-Isolated
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/services` | Owner/Staff | List workspace services |
| POST | `/services` | Owner/Staff | Add service/menu item |
| PATCH | `/services/:id` | Owner/Staff | Update service |
| DELETE | `/services/:id` | Owner/Staff | Delete service & clean up ImageKit fileId |

---

## 7. Analytics (`/api/analytics`) — Tenant-Isolated
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/analytics/overview?range=7d\|30d` | Owner/Staff | 6 KPIs, daily trend, weekly growth %, top QRs, recent feedback |
| GET | `/analytics/detailed?range=&granularity=` | Owner/Staff | Daily/weekly/monthly series, channel breakdown, devices, QR-wise table, ratings (enforces plan retention days!) |

---

## 8. Subscriptions & Billing (`/api/subscriptions`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/subscriptions/me` | Owner/Staff | Current subscription, plan catalog, gateway status |
| POST | `/subscriptions/create-order` | Owner/Staff | Create Razorpay order (or dev Test Mode order when keys unset in non-prod) |
| POST | `/subscriptions/verify-payment` | Owner/Staff | Verify HMAC-SHA256 Razorpay signature and activate plan |
| POST | `/subscriptions/cancel` | Owner/Staff | Schedule cancellation at period end |
| POST | `/subscriptions/webhook/razorpay` | Razorpay | Signature-verified webhook receiver |

---

## 9. ImageKit Uploads (`/api/uploads`) — Zero Local Disk Storage
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/uploads/status` | Owner/Staff | Check ImageKit readiness, MIME & size limits |
| GET | `/uploads/imagekit-auth` | Owner/Staff | Server-signed ImageKit client auth params |
| POST | `/uploads/image` | Owner/Staff | Multipart upload (`memoryStorage` buffer → ImageKit folder `/vistar/{businessId}/{category}`) |
| DELETE | `/uploads/:fileId` | Owner/Staff | Delete asset from ImageKit |

---

## 10. Support & Notifications
- `GET /api/support`, `POST /api/support`, `POST /api/support/:id/reply`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read` (`all` supported)

---

## 11. Super Admin (`/api/admin`) — `super_admin` Role Only (Audit-Logged)
- `GET /admin/overview`
- `GET /admin/businesses`, `GET /admin/businesses/:id` *(audit-logged; excludes private feedback contact PII)*, `PATCH /admin/businesses/:id`
- `GET /admin/users`, `PATCH /admin/users/:id/status`
- `GET /admin/subscriptions`, `POST /admin/subscriptions/:businessId/assign`
- `GET /admin/plans`, `POST /admin/plans`, `PATCH /admin/plans/:id`
- `GET /admin/revenue`
- `GET /admin/analytics`
- `GET /admin/support`, `POST /admin/support/:id/reply`
- `GET /admin/settings` *(returns integration health + recent `AuditLog` entries)*
