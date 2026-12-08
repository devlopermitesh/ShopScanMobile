# Mobile analytics API integration

The contract below was verified against the existing ShopScan route handlers, analytics service and tests, channel repository, and tenant authorization code. The mobile API base already ends in `/api/v1`.

| Read endpoint | Authority and behavior |
| --- | --- |
| `/me` | Verifies active Clerk organization and resolves the company, timezone, permissions and subscription entitlements. |
| `/analytics/overview` | Requires `reports:read` and active workspace entitlement. The backend derives the company from the Clerk session. |
| `/analytics/stores` | Returns cursor-paged leaderboard results for the verified company and requires `reports:read`. |
| `/analytics/stores/{id}` | Returns a single store’s authorized analytics and identity and requires `reports:read`. |
| `/analytics/channels/{channel}` | Returns a single channel’s authorized analytics for the verified company and requires `reports:read`. The channel key is taken from the path. |
| `/analytics/compare` | Returns authorized totals and channel breakdown for an ordered pair of company stores and requires `reports:read`. |
| `/stores` | Returns cursor-paged company store metadata for the compare picker and requires `reports:read`. |
| `/channels` | Requires `links:read` and active workspace entitlement. The default list returns active company channels in creation order. |

## Overview parameters

Pass `range=today`, `7d`, `30d` or `custom`. Pass `channel=all` or the channel's backend `key` rather than its database ID. The validated token starts with a lowercase letter and uses letters, digits and underscores up to 40 characters. Presets omit custom dates. Custom requests use `from` and `to` in `YYYY-MM-DD`, with `from < to` and at most 366 days.

The UI presents inclusive calendar dates. It advances the selected end date by one day when serializing the API's half-open range. The picker round-trips calendar dates in UTC to avoid device offset shifts and seeds its default range using the verified company's timezone. The current backend resolves every preset in `Asia/Kolkata` regardless of the company timezone stored by `/me`. The returned `period` is authoritative for the chart.

## Overview response

- `period` includes `from`, exclusive `to`, and `timezone`.
- `totals` and comparison `current` and `previous` contain `rawHits` and `humanScans`. Comparison also returns `rawHitChangePct` and `humanScanChangePct`. The dashboard shows human scans. When a positive current count follows a zero baseline, the UI shows the count change and omits a percentage. If both periods are zero, it shows no change.
- `topStore` and `topChannel` are explicitly nullable and `topChannelLabel` is optional. `dailySeries` has one row per business date in the current backend, including Today and zero-filled dates.
- `channelSplit` contains scan totals with channel keys and optional display metadata. A channel-filtered response contains that channel's split. `deviceSplit` returns scan totals by device type.
- `topStores` contains up to five ordered store rows with identity, activity, totals, previous totals, change, and channel mix. The backend omits the total number of stores and the overview does not infer it from the ranking.

The channel response is `{ items: [...] }` with `id`, `companyId`, `key`, `name`, `icon`, `accent`, nullable `defaultDestinationUrl`, and nullable ISO `archivedAt`. Mobile validates the company ID and uses only active channels as filters. Historical channel results supplied by the analytics endpoint retain the returned label, accent and scans even when absent from the active list.

Zod validates both payloads before they enter TanStack Query. Invalid responses become recoverable errors.

## Contract limitations

Per-company preset timezones, hourly Today data and an accurate workspace store count would need separate backend changes. M6 uses the existing fields and resolution. An authenticated live check requires an authorized test session. Mocked requests and source inspection cover the implementation checks documented here.

## M7 leaderboard

`GET /api/v1/analytics/stores` requires `reports:read` and workspace entitlement. It returns `{ items, nextCursor }`. Rows carry store identity, nullable city, current and previous totals, change percentage and the per-store channel mix. The response omits global rank, total store count and trend series. The leaderboard uses server-side name and city search, sorting and cursor pagination. [Full leaderboard contract](STORES_LEADERBOARD_ARCHITECTURE.md#read-contract)

## M8 Store Details

`GET /api/v1/analytics/stores/{id}` uses the same canonical date and channel serializer and supplies store identity, scoped rank, totals, comparison, daily scans, channel trends and distribution, hourly buckets and device counts. There is no separate store metadata fetch. The adapter checks the returned store ID and uses the generic unavailable state for soft-deleted records. Resource 404 stays within the current feature. Authentication, subscription and workspace permission denial use the shared M4 gate. [Store analytics data mapping](STORE_ANALYTICS_DATA_MAPPING.md)

## M9 Channel Analytics

`GET /api/v1/analytics/channels/{channel}` takes the normalized channel key from the path and the date range from query parameters. The adapter validates the key, uses `analyticsDateParams` so no `channel` query parameter is sent, and checks that the returned `channel` matches the request. The response supplies `channelName`, `channelAccent`, `period`, `totals`, `comparison`, `bestStore`, `lowestStore`, `dailySeries` and ordered store rows with previous totals, change and channel mix. The contract has no all-channel total, so the screen does not compute a share of all scans. Best and lowest are backend semantics over positive scans. Resource 404 maps to the feature’s unavailable state; authentication, subscription and workspace denial use the shared M4 gate. [Channel analytics data mapping](CHANNEL_ANALYTICS_DATA_MAPPING.md)

## M10 Store Comparison

`GET /api/v1/analytics/compare` requires `reports:read` and takes `left`, `right`, `range`, `channel` and optional custom `from`/`to`. The adapter rejects equal stores before transport, uses the shared analytics parameter serializer, and verifies that the response keeps the requested ordered pair. The response supplies `period`, verified left/right identity with raw-hit and human-scan totals, and per-channel totals for both stores. It has no previous totals, growth, trend series, city, rank or channel display metadata.

`GET /api/v1/stores` supplies the picker with `sort=name&limit=20`, optional `search` and an opaque `cursor`. The response is `{ items, nextCursor }`; mobile validates each row, rejects pages over the limit, and rejects rows outside the verified company. Soft-deleted stores are excluded by the backend, while inactive stores are returned and remain selectable. [Store comparison data mapping](STORE_COMPARISON_DATA_MAPPING.md#comparison-request)

## M11 Links drill-down

Links reads QR operational metadata under `links:read` and uses the shared active channel query. The Store Details action requires `reports:read` and opens the existing analytics endpoint with the standard date range. QR search and channel database IDs are confined to the Links list. [Links and QR API contract](LINKS_QR_API_CONTRACT.md)

## M12 CSV reports

`GET /api/v1/reports/export` requires `reports:export` and effective workspace entitlement. Settings uses the canonical range and channel key, plus half-open calendar dates for Custom. The response is an authorized UTF-8 CSV attachment. [Report export contract](REPORT_EXPORT_ARCHITECTURE.md)
