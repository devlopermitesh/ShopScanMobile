# M7 Stores leaderboard

```mermaid
flowchart LR
    Gate["Clerk and verified workspace"] --> Query["Stores infinite query"]
    Filters["Shared analytics dates and channel"] --> Query
    Search["Stores search and sort"] --> Query
    Query --> API["GET /api/v1/analytics/stores"]
    API --> Schema["Zod page and store row"]
    Schema --> List["Virtualized store cards"]
    Channels["Shared channel metadata"] --> List
    List --> Detail["Store Details in the Stores stack"]
    Query -->|Access revoked| Gate
```

Stores replaces the placeholder in the existing Stores tab and native stack. The feature owns the endpoint adapter, page schema, infinite query, search debounce, and leaderboard components. The feature uses the existing M4 workspace gate and M6 date picker, channel metadata, filter state, number formatting, growth presentation, offline handling and query retry policy.

## Design and cards

The Figma file and frame `50:321` were unavailable through MCP. The supplied Stores Leaderboard PNG was inspected at 390 × 844, with Overview, Store Detail and Compare Picker exports used for context. M7 uses the branded header and theme toggle, filter order, search, outlined sort control, channel legend and compact cards. The existing bottom navigation remains in place.

Store names, city, totals, comparison and channel mix come from the validated page. Numbered rows represent positions in the visible ordered results for the current filters and sort. The API omits total count, global rank, response period metadata and per-store trend series. The UI reports how many stores are loaded and retains zero-scan rows. Cards have no sparklines because the endpoint returns no trend. A future batch trend addition to the leaderboard response could support the existing SparklineChart with one series per returned row.

The shared SegmentedBar uses human scan counts for the per-store proportions and exposes accessible channel counts. The dynamic header legend includes the active company channels and any historical channels returned in loaded rows. An active channel selection limits the visual distribution to that channel. Empty breakdowns display an unavailable message and zero counts render a neutral track. Positive, negative and neutral growth use the backend comparison. A positive result after zero prior scans displays **No baseline**.

## Read contract

`GET /api/v1/analytics/stores` requires a verified workspace with `reports:read` and an active entitlement. The request takes `range`, `channel`, optional custom `from` and exclusive `to`, optional `search`, `sort`, `limit`, and an optional opaque `cursor`. The backend uses the same calendar and channel rules as Overview. Search matches store name or city with a case-insensitive substring. Trimmed search is limited to 80 characters. Page size is 1–50 and mobile requests 20.

The response shape is `{ items, nextCursor }`, with `nextCursor` a nonempty string or null. Each row returns `storeId`, `storeName`, nullable `city`, `isActive`, `rawHits`, `humanScans`, `previous` totals, `changePct`, `channelMix`, and optional `activeQrCount`. Mix entries carry `channel` and scan totals, with optional name, accent and icon metadata. Page and row validation reuse M6's analytics primitives. Invalid responses fail the query.

The backend orders **Most scans** by descending human scans, then raw hits and name. **Least scans** uses ascending human scans and name. **Fastest growing** uses descending backend change percentage, then human scans and name. The client keeps backend ordering across pages.

## Android manual verification

1. Sign in with a workspace authorized for reports. Open Stores through the tab and through Overview **View all** with a custom date or channel selected. Check that the same date and channel are active.
2. Search by name and city, clear search, change all three sorts, and switch tabs. Check returned order against an authorized backend response. Try a selection with zero scans and a search with no matches.
3. On a workspace with more than 20 stores, scroll and use **Load more stores**. Verify the next page, stable result positions and end of the list. Disconnect during paging and refresh after reconnection.
4. Verify Light, Dark and System, large text, TalkBack, keyboard focus, and bottom-bar clearance in landscape and portrait. Compare the accessible channel counts with the analytics response.
5. Sign out or revoke entitlement while the list is open. Verify cards disappear and the next account starts with its own settings and data.

Store cards open the read-only `StoreDetails` route with the tapped store ID and current date and channel. Back returns to the same leaderboard selection and its loaded pages. Live authenticated and device verification remain owner acceptance checks. [Paging and cache behavior](STORES_PAGINATION_AND_CACHING.md) [Store Details architecture](STORE_DETAILS_ARCHITECTURE.md)
