# Store comparison data mapping

Mobile reads two existing backend endpoints. Paths are relative to the configured `/api/v1` base. This mapping was verified against the compare route, analytics service and schemas, the stores list route and repository, and the Prisma `Store` model.

## Comparison request

`GET /analytics/compare?left={leftStoreId}&right={rightStoreId}&range={range}&channel={channel}`

| Mobile field | Backend query | Rules |
| --- | --- | --- |
| `left` | `left` | Non-empty store ID with no path separators or control characters. |
| `right` | `right` | Same validation as `left`; must differ. |
| `filters.range` | `range` | `today`, `7d`, `30d` or `custom`. |
| `filters.channel` | `channel` | `all` or a channel key. |
| `filters.from` / `filters.to` | `from` / `to` | Custom only; ISO dates, `from < to`, at most 366 days. `to` is exclusive. |

The adapter validates the pair before serialization, then appends shared analytics parameters. Equal IDs throw locally. The backend requires `reports:read`.

## Comparison response

```ts
{
  period: { from: string; to: string; timezone: string };
  left: { storeId: string; storeName: string; totals: Totals };
  right: { storeId: string; storeName: string; totals: Totals };
  breakdown: Array<{
    channel: string;
    left: Totals;
    right: Totals;
  }>;
}
type Totals = { rawHits: number; humanScans: number };
```

Mobile validates the response, requires distinct store IDs and channel keys, and checks a positive period of at most 366 days. It also verifies that `left.storeId` and `right.storeId` match the ordered request. A mismatch becomes a local `NOT_FOUND` resource error and the feature’s unavailable state.

| Present | Absent |
| --- | --- |
| Period, ordered store identity, raw hits and human scans per store | Previous-period totals or growth percentages |
| Per-channel totals for both stores | Daily trend series |
| Channel keys | Channel display name, icon or accent |
| | Store city, active state, rank or total store count |

The mapper resolves channel descriptors from the shared active channel list. Unknown historical keys use the channel presentation fallback label and the theme’s muted text color. Breakdown order is kept as returned. The shared bar maximum is the highest human-scan value across both stores and every returned channel.

## Insight rules

- Human scans are the comparison metric.
- The right store is the percentage baseline.
- Equal positive totals produce a shared-total statement.
- A zero right-store baseline produces an absolute statement and explicitly says a percentage is unavailable.
- Zero on both sides prompts **No scans in this period**. A specific channel produces **No scans for the selected channel**. Both human-scan counts, raw-hit counts and returned channel rows stay visible.
- Raw hits are displayed but do not drive the insight.

## Store picker request

`GET /stores?sort=name&limit=20&search={term}&cursor={opaque}`

| Mobile field | Backend query | Rules |
| --- | --- | --- |
| Search | `search` | Trimmed, at most 80 characters; omitted when empty; server-side case-insensitive contains. |
| Sort | `sort` | Always `name` for alphabetical selection. |
| Limit | `limit` | Always 20. |
| Cursor | `cursor` | Opaque backend cursor; omitted for the first page. |

The backend requires `reports:read`, excludes soft-deleted stores, and orders by name and ID. Response:

```ts
{
  items: Array<{
    id: string;
    companyId: string;
    name: string;
    city: string | null;
    isActive: boolean;
  }>;
  nextCursor: string | null;
}
```

Mobile validates each row, rejects pages larger than 20, and rejects any row whose `companyId` differs from the verified company. Store `createdAt`, `updatedAt` and `deletedAt` are not needed by the picker. Inactive stores are shown as selectable because no backend filter excludes them.

## Error mapping

| Condition | UI behavior |
| --- | --- |
| Invalid or equal store IDs | **Store comparison unavailable** without a request. |
| Compare 404 or ordered identity mismatch | **Store comparison unavailable**; cached comparison content is hidden. |
| Comparison schema failure | Retryable feature error without suppressing workspace identity. |
| Picker schema, company or page-size failure | Picker error state with retry. |
| Compare or picker 401/402/403 | Shared M4 workspace access gate. |
| Channel metadata failure | Comparison remains available; channel filter is unavailable. |
| Offline with cached comparison | Banner and last loaded comparison. |

## Formatting

Counts use the shared integer formatter. Human-scan statements use the shared scan formatter, including singular/plural handling. Percentages use the shared locale percentage formatter with one fraction digit. Chart and bar values keep numeric zero and never substitute missing values.
