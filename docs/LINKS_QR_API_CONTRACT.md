# M11 Links and QR API contract

Verified against ShopScan’s QR list and single-asset route handlers, QR schemas, Prisma repository, serializers and auth permission sources. The mobile API base already includes `/api/v1`.

| Read route | Permission | Response and scope |
| --- | --- | --- |
| `GET /api/v1/qr-codes` | `links:read` | `{ items: QrCodeView[] }` for the verified company. |
| `GET /api/v1/qr-codes/{id}/download` | `links:read` | PNG or SVG for one authorized QR ID. |
| `GET /api/v1/channels` | `links:read` | Shared active company channels with database ID and key. |
| `GET /api/v1/stores` | `reports:read` | Store listing. The QR DTO already supplies the Links screen’s store identity. |
| `GET /api/v1/stores/{id}` | `reports:read` and `links:read` | Store metadata and its QR codes. The handler first checks reports access, then delegates the QR list to the service that checks links access. |
| `GET /api/v1/analytics/stores/{id}` | `reports:read` | Existing Store Details analytics drill-down. |
| `GET /api/v1/me` | Authenticated company membership | Workspace identity, permissions and entitlement used by the M4 gate. |

The protected routes require active workspace entitlement in addition to the named permission.

## List request and result window

`storeId` and `channelId` are optional nonempty database identifiers. `search` is optional, trimmed, and up to 80 characters. It matches a case-insensitive substring of the **store name**. `limit` is 1–200 and defaults to 200. Mobile requests 200 and surfaces a possible cap when the backend returns 200. The list has no cursor, total or status filter. Counts describe the displayed result only. Rows are ordered by creation time then QR ID. The repository excludes soft-deleted stores and includes inactive stores and multiple QR records. QR list queries send a channel database ID. The analytics routes use a channel key.

## QR response

| Record fields | Type and use |
| --- | --- |
| `id`, `storeId`, `storeName` | Strings. `id` identifies the asset. `storeId` identifies the group and analytics route. |
| `city` | Nullable string. |
| `storeActive` | Boolean derived from store activity and deletion state. |
| `channelId`, `channel`, `channelName`, `channelIcon`, `channelAccent` | Strings. `channel` is the canonical key. The record’s display fields also support channels absent from the active filter list. |
| `slug`, `shortUrl` | Strings. The backend builds its immutable short-link URL from the configured QR base and slug. |
| `destinationUrl` | Required non-null string from storage. |
| `status` | `ACTIVE`, `PAUSED` or `ARCHIVED`. Redirect eligibility also depends on store state and backend rules. |
| `isDemoDestination` | Boolean set for the backend’s `example.com/demo/` placeholder destinations. |

Zod validates the list envelope, its entries and status values. The adapter checks requested store/channel filters against returned rows. The server enforces tenant scope and the DTO has no company ID. The mobile CTA layer validates web schemes and authority before exposing a URL to clipboard or Share. The app copies exact values and labels unavailable values. It does not fetch destination metadata.

## Single QR asset

`GET /api/v1/qr-codes/{id}/download?format=png|svg` requires `links:read` and checks the verified company and nondeleted store at lookup. PNG returns `image/png`; SVG returns `image/svg+xml`. The default is SVG. `preview=1` requests inline disposition; otherwise the backend uses attachment. The backend renders the QR for its immutable short URL and sets no-store and nosniff. Mobile never uses the server-supplied filename as a path.

Missing/deleted and foreign QR IDs produce an indistinguishable `404 NOT_FOUND`. Malformed queries produce 400. Session expiry, entitlement denial and permission loss use 401, 402 and 403 with the existing structured error. The app delegates denials to M4 and treats 404 as resource unavailability. [Binary and export handling](QR_DOWNLOAD_SECURITY.md)
