# Backend API Reference

The detailed StoreScan backend/mobile integration reference (derived from `/home/mitesh/vscode/ShopScan`) is in:

- [`SHOPSCAN_BACKEND_API.md`](./SHOPSCAN_BACKEND_API.md)

Use that document as the source for endpoint names, auth/tenant rules, request/response shapes, and integration constraints.

Do not invent backend endpoints or response schemas in mobile code. If an endpoint/shape is not confirmed there or by a real backend response, mark it as unverified before implementing.

## M4 workspace access

`GET /api/v1/me` uses the standard Clerk session bearer token and requires a single, active Clerk organization. The endpoint returns workspace and entitlement details even when the company has no active subscription. A missing, inactive, or ambiguous organization returns the same `403 UNAUTHORIZED` code as a permission failure. Mobile determines the no-company state from a successful Clerk membership lookup.

The response includes `entitlements.hasAccess`, `status`, `planId`, `trialEndsAt`, `currentPeriodEnd` and `source`. The source may be `RAZORPAY`, `ACCESS_CODE` or `null`. `PENDING` is a real subscription status for pending checkout or confirmation. `hasAccess` reflects the effective entitlement. The endpoint excludes Razorpay subscription IDs. Capabilities contain `limits.stores` and `features.customChannels`, also returned as top-level entitlement `limits` and `features`.


## M6 analytics reads

`GET /api/v1/analytics/overview` requires `reports:read` and an active entitlement. `GET /api/v1/channels` requires `links:read` and an active entitlement. Overview uses half-open calendar dates and its current preset resolver is fixed to `Asia/Kolkata`. It returns daily buckets for Today and omits total store count. The channel endpoint returns active channels by default and analytics can include archived channel history. [Verified mobile analytics contracts](ANALYTICS_API_INTEGRATION.md)

## M10 store comparison

`GET /api/v1/analytics/compare` requires `reports:read` and active entitlement. It accepts an ordered `left`/`right` store pair, the shared `range`/`channel` filters and optional custom `from`/`to`. The response is `{ period, left, right, breakdown }`, where each side is `{ storeId, storeName, totals }` with raw-hit and human-scan totals, and each breakdown row is `{ channel, left, right }`. It has no previous totals, growth, trend series, city, rank or channel display metadata.

`GET /api/v1/stores` requires `reports:read` and returns `{ items, nextCursor }` for the verified company. The picker sends `sort=name`, `limit=20`, optional trimmed `search` (maximum 80 characters) and an opaque `cursor`. Store rows include `id`, `companyId`, `name`, nullable `city`, `isActive` and timestamps; soft-deleted stores are excluded. [Verified comparison mapping](STORE_COMPARISON_DATA_MAPPING.md#comparison-request)

## M11 links and QR codes

`GET /api/v1/qr-codes` requires `links:read`. It returns `{ items }` for optional `storeId`, `channelId`, store-name `search` and a `limit` of up to 200. There is no cursor. `GET /api/v1/qr-codes/{id}/download` uses the same permission and returns authorized PNG or SVG. Request `preview=1` for inline disposition. [Verified QR fields and permissions](LINKS_QR_API_CONTRACT.md)

## M12 Settings and report export

Settings reads the existing `/me` workspace fields and Clerk profile and membership. `/me` provides company name, timezone, user ID, permissions and verified entitlements with a plan ID, status, capability limits and optional period timestamps. No mobile read endpoint provides current pricing, purchase details or plan usage totals.

`GET /api/v1/reports/export` requires `reports:export` and effective workspace entitlement and returns UTF-8 CSV with a period-based attachment filename. The backend supports analytics ranges and channel keys, plus optional store-name search and sort. [Report export contract](REPORT_EXPORT_ARCHITECTURE.md)
