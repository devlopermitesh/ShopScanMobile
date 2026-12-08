# ShopScan Backend & API Reference (for StoreScanMobile)

Source inspected: `/home/mitesh/vscode/ShopScan` (Next.js App Router + Prisma + Clerk + Razorpay). This is a practical mobile-integration reference based on the current codebase (routes/schemas/services), not a generated OpenAPI spec.

## 1) System architecture (current)

```text
StoreScanMobile (future)
  -> Clerk mobile SDK (sign-in/org session)
  -> Bearer-authenticated calls to ShopScan /api/v1/*
  -> Next.js route handlers (App Router)
  -> authorize()/authorizeWorkspace() (Clerk token + org + permission + subscription gate)
  -> feature services (stores/qr/analytics/billing/channels)
  -> Prisma
  -> PostgreSQL (Neon)

Public QR scan
  -> GET /r/{slug} (no auth)
  -> QR lookup (optional Redis cache) / DB fallback
  -> 302 redirect to approved destination (or public status page)
  -> best-effort scan telemetry (non-blocking)

Billing
  -> Mobile/Web calls billing API (owner only)
  -> Razorpay subscription/checkout
  -> Razorpay webhook -> verified raw-body HMAC + idempotent processing -> subscription/entitlement update
```

### Key backend boundaries
- **Identity/org**: Clerk is source of auth and org membership. Server resolves active `orgId` and maps to internal `Company` (`clerkOrgId` unique). Never trust client `companyId`.
- **AuthZ**: explicit permission matrix + tenant-scoped DB queries (`companyId`/composite keys). Cross-tenant access returns 404/403-style denial.
- **Data**: Postgres is system of record. Redis is optional cache only (QR redirect identity cache). No direct mobile access to DB/Redis/Razorpay secrets.
- **QR redirect**: public, immutable slug; validates destination policy; redirect is prioritized over telemetry.
- **Analytics**: tenant-scoped aggregates (Scan/ScanDaily), business-day range logic (Asia/Kolkata).
- **Billing**: server-side subscription creation/cancel; entitlements gate workspace APIs (`SUBSCRIPTION_REQUIRED` / 402 when no access).

## 2) Environment / base URLs

From `ShopScan/.env.example`:
- `NEXT_PUBLIC_APP_URL` (app base, e.g. `http://localhost:3000`)
- `NEXT_PUBLIC_QR_BASE_URL` (public redirect base, e.g. `http://localhost:3000/r`)
- Clerk: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`
- Razorpay (test mode): `RAZORPAY_KEY_ID` (`rzp_test_*`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- DB: `DATABASE_URL`, `DIRECT_URL`
- Optional: Upstash Redis (`UPSTASH_REDIS_REST_URL/TOKEN`, `QR_CACHE_*`), `SCAN_EVENTS_QUEUE_URL`, `CRON_SECRET`

Mobile should use:
- **API base**: `${APP_URL}/api/v1` (authenticated)
- **Public QR URL**: `${QR_BASE_URL}/{slug}` (from API response `shortUrl`)

## 3) Auth, tenancy, and permissions (mobile-relevant)

Confirmed by `src/lib/auth/context.ts`, `src/lib/auth/tenant.ts`, `src/features/auth/permissions.ts`.

- Auth uses Clerk server-side verification; mobile must send valid Clerk bearer credentials to protected endpoints (per blueprint: official Clerk mobile SDK; do not hand-roll token storage).
- Server derives tenant from session; requires an active/single company context.
- `authorize(permission)` checks config/auth/org/role permission.
- `authorizeWorkspace(permission)` also enforces **active subscription/access**; returns `402 SUBSCRIPTION_REQUIRED` when gated.

### Permission matrix
- `org:admin`: all permissions.
- `org:member`: `stores:write`, `links:read`, `links:write`, `reports:read`.
- `org:viewer`: `reports:read`, `links:read`.

Permissions used by routes:
- `reports:read`: overview/stores/compare/channel detail/store detail, list stores/qr.
- `reports:export`: CSV export.
- `stores:write`: create/update store.
- `links:read`: list/download QR.
- `links:write`: create/update QR.
- `channels:manage`: create/update channel.
- `billing:read/manage`: billing endpoints (subscribe/cancel require manage; `me` returns entitlements).

### Common auth/tenant failure modes
- `401 UNAUTHENTICATED` — sign in required.
- `403 UNAUTHORIZED` — no permission / org not ready (`"Create or activate your company first"` or multiple-company case).
- `402 SUBSCRIPTION_REQUIRED` — workspace access gated (no active entitlement).
- `503 NOT_CONFIGURED` — auth/tenant config unavailable.

## 4) API conventions

- JSON request/response; ISO timestamps in payloads.
- Validation via Zod (`parseJsonBody` / `parseQuery`); invalid input -> `400`.
- Standard error shape (`src/lib/api/response.ts`):
```json
{ "error": { "code": "BAD_REQUEST", "message": "...", "requestId": "uuid" } }
```
- Common codes: `BAD_REQUEST`, `UNAUTHENTICATED`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`, `SUBSCRIPTION_REQUIRED`, `STORE_LIMIT_REACHED`, `INVALID_DESTINATION`, `RATE_LIMITED`, `NOT_CONFIGURED`, `INTERNAL`.
- Cache: health/redirect/download/export set explicit cache headers (`no-store` on private/dynamic responses). No mobile caching contract beyond normal HTTP; treat analytics as fresh-on-request.
- Pagination: cursor-based for stores/analytics leaderboard (`cursor`, `limit`, `nextCursor` pattern in store list schema/service; analytics list follows same query shape).

## 5) Endpoint catalog (confirmed)

### Health / public
- `GET /api/health` (public)
  - 200: `{ status:"ok", timestamp, config: { demoMode, clerk, database, razorpay, redis, durableScanQueue } }` (booleans only; no secrets).

- `GET /r/{slug}` (public QR redirect; not under `/api/v1`)
  - 302 to destination with `cache-control: no-store`, `referrer-policy: no-referrer` when resolvable.
  - Non-redirect returns a public status page (unavailable/paused/not found/invalid destination handling in QR feature). Telemetry is best-effort.

### Session / tenant
- `GET /api/v1/me` (auth required; no workspace subscription gate in handler)
  - 200:
```json
{
  "user": { "id": "..." },
  "company": { "id": "...", "name": "...", "timezone": "Asia/Kolkata" },
  "permissions": ["reports:read", "..."],
  "entitlements": {
    "hasAccess": true,
    "status": "ACTIVE|TRIALING|PAST_DUE|CANCELED|NONE|...",
    "planId": "...|null",
    "capabilities": { "limits": {}, "features": {} },
    "limits": {},
    "features": {},
    "trialEndsAt": "ISO|null",
    "currentPeriodEnd": "ISO|null",
    "source": "RAZORPAY|ACCESS_CODE|null"
  }
}
```

### Stores
- `GET /api/v1/stores` (`reports:read`, workspace-gated)
  - Query: `search?`, `sort=recent|name` (default `recent`), `cursor?`, `limit=1..50` (default 20)
  - 200: `{ items: Store[], nextCursor: string|null }` (store list result)

- `POST /api/v1/stores` (`stores:write`)
  - Body: `{ "name": string(1..80), "city"?: string(1..80) }`
  - 201: store creation result (includes created store and its 4 default QR codes; transactional per architecture notes)
  - 409 on duplicate store name (`P2002`)

- `GET /api/v1/stores/{id}` (`reports:read`)
  - 200: `{ store, qrCodes: QrCodeView[] }`
  - 404 if not found in tenant

- `PATCH /api/v1/stores/{id}` (`stores:write`)
  - Body (>=1 field): `{ "name"?: string, "city"?: string|null, "isActive"?: boolean }`
  - 200: updated store

### Channels
- `GET /api/v1/channels` (`links:read`)
  - Query: `includeArchived=1` (optional)
  - 200: `{ items: Channel[] }`

- `POST /api/v1/channels` (`channels:manage`)
  - Body: `{ "key": "lowercase_underscores", "name": string(1..40), "icon"?: enum(default "generic"), "defaultDestinationUrl"?: string(max 2048) }`
  - 201: created channel

- `PATCH /api/v1/channels/{id}` (`channels:manage`)
  - Body (>=1 field): `{ "name"?: string, "icon"?: enum, "defaultDestinationUrl"?: string|null, "archived"?: boolean }`
  - 200: updated channel

### QR codes / links
- `GET /api/v1/qr-codes` (`links:read`)
  - Query: `storeId?`, `channelId?`, `search?` (max 80), `limit=1..200` (default 200)
  - 200: `{ items: QrCodeView[] }`

- `POST /api/v1/qr-codes` (`links:write`)
  - Body (strict): `{ "storeId": string, "channelId": string, "destinationUrl"?: string(1..2048), "reuseQrId"?: string }`
  - Rule: provide **either** `destinationUrl` or `reuseQrId` (not both / not neither).
  - 201: `QrCodeView`
  - Errors: 404 store/channel/source QR missing, 400 archived channel, 422 invalid destination.

- `PATCH /api/v1/qr-codes/{id}` (`links:write`)
  - Body (strict, >=1): `{ "destinationUrl"?: string, "status"?: "ACTIVE"|"PAUSED"|"ARCHIVED" }`
  - 200: `QrCodeView`

- `GET /api/v1/qr-codes/{id}/download` (`links:read`)
  - Query: `format=svg|png` (default svg), `preview=1` (optional)
  - 200: image bytes (`image/svg+xml` or png) with `content-disposition` inline/attachment.

- `GET /api/v1/qr-codes/download` (`links:read`)
  - Query: `storeId?`
  - 200: `application/zip` of SVG QR assets (`storescan-qr-assets.zip`); 404 if none.

#### `QrCodeView` shape (actual)
```json
{
  "id": "...",
  "storeId": "...",
  "storeName": "...",
  "city": "...|null",
  "storeActive": true,
  "channelId": "...",
  "channel": "google_review",
  "channelName": "Google Review",
  "channelIcon": "google",
  "channelAccent": "#...",
  "slug": "immutable-slug",
  "shortUrl": "https://host/r/immutable-slug",
  "destinationUrl": "https://...",
  "status": "ACTIVE|PAUSED|ARCHIVED",
  "isDemoDestination": false
}
```

### Analytics (all `reports:read`, workspace-gated)
Common query (`analyticsQuerySchema`): `range=today|7d|30d|custom` (default 30d), `channel` (token, default `all`; accepts lowercase/underscore), `from=YYYY-MM-DD` & `to=YYYY-MM-DD` for custom (`from < to`, max 366 days).

- `GET /api/v1/analytics/overview`
  - 200: `{ period, totals, comparison, topStore, topChannel, dailySeries, channelSplit, topStores, ... }` (numbers are tenant-filtered aggregates).

- `GET /api/v1/analytics/stores`
  - Query: common + `search?`, `sort=most|least|fastest` (default most), `cursor?`, `limit=1..50`
  - 200: paged leaderboard/list payload.

- `GET /api/v1/analytics/stores/{id}`
  - Query: common analytics range and channel.
  - 200: `{ store, period, totals, comparison, rank, dailySeries, channels, channelTrends, byHour, deviceSplit }`. `store` includes `id`, `name`, nullable `city`, `isActive` and nullable `deletedAt`. `rank` is nullable and uses the selected dates and channel.
  - 404: generic `NOT_FOUND` if the store ID is absent from the authorized company. [Mobile data mapping](STORE_ANALYTICS_DATA_MAPPING.md)

- `GET /api/v1/analytics/compare?left=storeId&right=storeId&...`
  - Query: common + `left`, `right` (required, different)
  - 200: comparison payload.

- `GET /api/v1/analytics/channels/{channel}`
  - Path `channel` is a single channel token (not `all`).
  - Query: common analytics range/channel filters as supported.
  - 200: channel-specific analytics.

### Reports
- `GET /api/v1/reports/export` (`reports:export`)
  - Query: common + `search?`, `sort=most|least|fastest`
  - 200: CSV file (`content-type` from service, `content-disposition: attachment`, `no-store`).

### Billing
- `POST /api/v1/billing/subscribe` (`billing:manage`, admin/owner role)
  - Body: `{ "planId": string }`
  - 200: `{ keyId, subscriptionId }` (Razorpay checkout identifiers for client-side checkout flow)
  - 400 unavailable plan, 409 existing access/open checkout/conflicting state, 502 provider error.

- `POST /api/v1/billing/cancel` (`billing:manage`, admin/owner role)
  - Origin check enforced (same-origin).
  - 200: `{ cancellationRequested: true }` (or already requested/canceled path)
  - 404 no Razorpay subscription.

- Webhooks (server-to-server, not mobile): `POST /api/webhooks/razorpay` (signed raw-body HMAC, idempotent), `POST /api/webhooks/clerk`.

## 6) Data model summary (Prisma)

Core entities:
- `Company` (tenant; `clerkOrgId` unique, timezone default `Asia/Kolkata`)
- `Store` (belongs to company; soft active flag; unique per company+name)
- `Channel` (per-company channel key/name/icon/default destination)
- `QRCode` (immutable `slug` unique; belongs to store+channel; status `ACTIVE|PAUSED|ARCHIVED`; destination URL)
- `Scan` (raw hit; device/os/city/isBot/ipHash optional; UTC `scannedAt`; best-effort ingestion)
- `ScanDaily` (Asia/Kolkata business-day rollup; keyed by qrCode+date+deviceType+isBot; rawHits/humanScans)
- `Plan` / `Subscription` (one current subscription per company; Razorpay fields; statuses incl. `NONE/PENDING/TRIALING/ACTIVE/PAST_DUE/CANCELED/EXPIRED/PAUSED`)
- `PaymentEvent` (webhook inbox/idempotency), `AuditLog`, `Integration`

Important invariants:
- Tenant isolation via `companyId` + composite unique/FK constraints.
- QR slug is immutable and never recycled.
- `ScanDaily.date` is business-day (Asia/Kolkata), not UTC day.
- Bot/raw vs human metrics separated.

## 7) Mobile integration guidance (from code + blueprint)

- Use Clerk-supported React Native/Expo SDK for auth; obtain session/bearer token via SDK and call `/api/v1`.
- Do **not** send `companyId` from client for authorization; server derives it.
- Handle `401/402/403/503` explicitly:
  - 401 -> sign-in
  - 403 + org-required message -> onboarding/select-org/activate-company flow
  - 402 -> paywall/plan selection (owner) or "ask owner" (member)
- Store QR destination validation is strict HTTPS (public). Localhost/http only for dev contexts; IP literals/local/internal hosts rejected.
- QR download endpoints return binary (SVG/PNG/ZIP) with `no-store`; handle as file/share-sheet data.
- Analytics queries use `range/channel/from/to`; keep date format `YYYY-MM-DD` and custom-range limits.
- No realtime sockets; refresh/poll sparingly (30-60s max if needed).
- Public scan links open `shortUrl` (`/r/{slug}`), not an authenticated API.

## 8) Notable gaps / risks to account for in mobile

- No generated OpenAPI spec in repo; this doc is code-derived (verify against staging before relying on edge cases).
- Some response payloads are service-shaped (not fully enumerated here for analytics detail/compare) — confirm with real responses during integration.
- `Scan` ingestion is documented as best-effort (`after()` path); dashboards may lag slightly.
- Redis/queue are optional; behavior degrades/falls back but perf characteristics change.
- Billing is Razorpay test-mode oriented in env template; mobile checkout UX must align with server-created subscription IDs.
- CORS/mobile-origin behavior is not separately configured in inspected API routes (Next.js same-origin defaults); confirm when running mobile against local/staging host.
- There are existing workspace changes in ShopScan (see git status there) unrelated to this doc; this reference reflects code currently present.

## 9) Quick endpoint map (for implementation)

- Session: `GET /api/v1/me`
- Stores: `GET/POST /api/v1/stores`, `GET/PATCH /api/v1/stores/:id`
- Channels: `GET/POST /api/v1/channels`, `PATCH /api/v1/channels/:id`
- QR: `GET/POST /api/v1/qr-codes`, `PATCH /api/v1/qr-codes/:id`, `GET /api/v1/qr-codes/:id/download`, `GET /api/v1/qr-codes/download`
- Analytics: `GET /api/v1/analytics/overview`, `GET /api/v1/analytics/stores`, `GET /api/v1/analytics/stores/:id`, `GET /api/v1/analytics/compare`, `GET /api/v1/analytics/channels/:channel`
- Export: `GET /api/v1/reports/export`
- Billing: `POST /api/v1/billing/subscribe`, `POST /api/v1/billing/cancel`
- Public: `GET /r/:slug`, `GET /api/health`
