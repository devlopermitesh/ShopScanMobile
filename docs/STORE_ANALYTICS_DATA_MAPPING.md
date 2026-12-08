# M8 Store Details data mapping

The source of truth for this contract is ShopScan’s `src/app/api/v1/analytics/stores/[id]/route.ts`, `src/features/analytics/{schemas,service,repository,date-range}.ts`, and `src/lib/auth/context.ts`. Mobile’s base URL already includes `/api/v1`.

## Request

`GET /api/v1/analytics/stores/{storeId}` authenticates a Clerk bearer token, checks company membership and subscription entitlement, and requires `reports:read`. The company comes from the session. The store lookup uses both the requested store ID and authorized company ID. Mobile safely encodes the ID as one path segment.

| Parameter | Values |
| --- | --- |
| `range` | `today`, `7d`, `30d` or `custom`. The mobile default is `30d`. |
| `channel` | `all` or a verified lowercase channel key, up to 40 characters, using letters, digits and underscores. |
| `from`, `to` | Calendar dates in `YYYY-MM-DD`, sent for Custom only. The start is inclusive and the end is exclusive. The maximum span is 366 days. |

The picker shows an inclusive last day and converts it on Apply. It uses `/me`’s company timezone for its initial dates. ShopScan’s current analytics implementation resolves business periods and hourly buckets in `Asia/Kolkata`. The response period and timezone label describe the returned chart data.

The analytics response supplies all required store metadata. The separate `GET /api/v1/stores/{id}` endpoint includes QR records and is unnecessary for the detail screen. The shared `GET /api/v1/channels` list provides active channel names, icons and accents when `links:read` permits it.

## Response and display

The Zod schema validates each section before caching. With the exception of optional channel display metadata, the keys below are required. Arrays may be empty. Nullable fields are required to be present. Count values are nonnegative integers.

| Response field | Display and semantics |
| --- | --- |
| `store` | `id`, `name`, nullable `city`, `isActive`, nullable ISO timestamp `deletedAt`. Shows the name and city, and shows an inactive badge when appropriate. The API adapter excludes soft-deleted rows and rejects a response ID that differs from the request. |
| `period` | `from`, exclusive `to` and `timezone`. The visible interval is based on the server response. |
| `totals` | `rawHits` and `humanScans`. Store KPIs and breakdowns display human scans. |
| `comparison` | `current` and `previous` each contain totals. `rawHitChangePct` and `humanScanChangePct` carry percentage points. The UI uses the human comparison, labels growth from zero as **No baseline**, and preserves a genuine 0% change. The backend sends comparison as a required object. An omitted or malformed object fails validation. |
| `rank` | Positive integer or null. The backend ranks company stores by descending human scans for the chosen date and channel, then breaks ties with descending raw hits and store name. Zero human scans produce null. The detail badge uses this scope independently of the leaderboard’s displayed position. |
| `channels` | Each row has `channel`, `rawHits`, `humanScans` and optional `name`, `accent`, `icon`. Active metadata is preferred and historical labels, icons and accents fall back to values in the response. Top channel uses human scans and labels ties as shared. Cards divide their human scans by the response total for the selection. The donut divides each channel by the sum of returned channel slices. Both omit percentages when their denominator is zero. |
| `dailySeries`, `channelTrends` | Dates and counts per business day. Each channel trend includes `channel`, `scans` (daily counts), and `changePct`. Backend daily series explicitly fill quiet dates with zeros. The plot uses a shared ordered calendar, keeps explicit zeros, and leaves absent observations as gaps. It uses daily aggregate data when per-channel series are empty, including a single daily point for Today. |
| `byHour` | `hour` (0–23), `rawHits` and `humanScans`. ShopScan groups matching raw scan records by local clock hour across the selected days. The chart preserves 24-hour ordering, shows returned zero buckets and leaves missing buckets unplotted. Daily aggregates and retained raw scan events can cover different historical data. |
| `deviceSplit` | `deviceType`, `rawHits` and `humanScans`. The server returns MOBILE, DESKTOP, TABLET and OTHER in that order, with zero-filled categories. The UI can label additional categories and calculates shares over returned device human scans. Counts are scan events. |

## Limits and follow-ups

- The channel trend carries `changePct` without prior channel counts. The backend uses `100` both for a true doubling and as a sentinel after a zero baseline. The channel card omits the percentage in that case. A future backend change could return previous human scans or a baseline flag.
- The response has store city, activity and deletion status. Address and active QR count are outside this analytics contract.
- Hourly distribution describes scan activity. Coverage depends on retained raw events. Device data describes broad device categories and does not measure users, footfall, sales or operating-system market share.
- The current backend uses a fixed analytics timezone. Per-company timezone resolution would require a backend change across range resolution, daily aggregation and hourly bucketing.

## Error behavior

The route returns a structured `{ error: { code, message, requestId } }` error. `400` covers malformed query or missing path values. `404 NOT_FOUND` applies to absent and foreign stores. `401 UNAUTHENTICATED`, `402 SUBSCRIPTION_REQUIRED` and workspace `403 UNAUTHORIZED` use the M4 access flow. Mobile shows generic unavailable copy for missing resources and retryable messages for temporary network, timeout, server and response errors. The mobile client does not echo server error bodies in the interface.
