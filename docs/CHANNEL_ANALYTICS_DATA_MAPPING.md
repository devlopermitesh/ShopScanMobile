# M9 Channel analytics data mapping

The channel analytics contract was verified against `GET /api/v1/analytics/channels/{channel}`, the analytics service and types, and the channel repository and metadata. Mobile reads only; there is no channel mutation.

## Request

- Path: `/api/v1/analytics/channels/{channel}`. The key is normalized server-side (`trim`, lowercase, `-` to `_`) and validated against `^[a-z][a-z0-9_]*$`, up to 40 characters, excluding `all`. Mobile validates the canonical key before encoding it.
- Query: `range=today|7d|30d|custom`. Custom requires `from` and `to` in `YYYY-MM-DD`, with `from < to` and a span of 1–366 days. Mobile sends custom dates as the API’s half-open interval.
- The backend determines the channel from the path and ignores the shared query schema’s channel value for analytics. Mobile sends only dates and the range with `analyticsDateParams`.
- Authority: `reports:read`. Invalid tokens return `BAD_REQUEST`; unknown or foreign channels return `NOT_FOUND`.

## Response

| Field | Shape | Mobile use |
| --- | --- | --- |
| `channel` | channel key | Must equal the requested key; identity check. |
| `channelName` | non-empty string | Header, summary card and chart labels. |
| `channelAccent` | string | Validated hex accent with a muted fallback. |
| `period` | `{ from, to, timezone }` | Authoritative period label; `to` is exclusive. |
| `totals` | `{ rawHits, humanScans }` | Human scans and raw hits metrics. |
| `comparison` | current/previous totals and change percentages | Growth indicator and change description. |
| `bestStore` | `{ storeId, storeName, humanScans } \| null` | Top-store highlight when positive. |
| `lowestStore` | same \| null | Lowest positive store highlight. |
| `dailySeries` | `{ date, rawHits, humanScans }[]` | Daily AreaChart points. |
| `stores` | store rows | Ranked store list and optional drill-down. |

Store rows contain `storeId`, `storeName`, nullable `city`, `isActive`, current `rawHits`/`humanScans`, `previous` totals, numeric `changePct`, `channelMix` slices, and optional `activeQrCount`.

## Presentation rules

- The mapper uses shared `channelPresentation`. Authorized active metadata supplies name, accent and icon when present. Historical channels fall back to the analytics response identity and the shared link icon.
- Store rows keep the backend order and receive a one-based displayed position. The public route returns up to 50 rows and has no cursor. The ranking bar scale is the maximum returned store `humanScans`, so all rows share one axis. Best and lowest are selected by the service before truncation and consider stores with positive human scans, independently of their operational activity status.
- `dailySeries` is expanded across the returned `period`. Dates with no row become `null`; explicit zero stays `0`.
- Per-store growth reuses `presentGrowth`: a positive count after a zero baseline shows the count change and no percentage; otherwise it shows the signed percentage and scan delta.
- `bestStore` and `lowestStore` are backend semantics, not a re-ranked best/worst list. When they point to the same store, only the top highlight renders.
- Channel insight uses the leading store’s positive human scans divided by the verified channel human-scan total for the same period. The company-wide all-channel total is unavailable in this response.

## Validation

Zod enforces non-negative integer scans, non-empty names, ISO dates, a non-empty timezone, a single row per daily date within `[from, to)`, and a single row per store. A mismatched channel key, unreadable payload, HTTP 404, or malformed response becomes a recoverable or unavailable state rather than rendering partial data.
