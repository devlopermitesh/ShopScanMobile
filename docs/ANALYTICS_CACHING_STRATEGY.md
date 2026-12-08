# Mobile analytics caching

TanStack Query holds the server responses in memory. Zustand holds the current preset, selected channel key and committed custom date range. The draft range stays in the picker until Apply. A disappeared active-list entry is reconciled to All before requesting that selection. Account and company changes reset filters, along with sign-out and confirmed access loss.

| Query | Key | Stale time | Garbage collection |
| --- | --- | --- | --- |
| Overview | `['workspace', userId, companyId, 'analytics', 'overview', filters]` | 30 seconds | 15 minutes |
| Store details | `['workspace', userId, companyId, 'analytics', 'store-detail', storeId, filters]` | 60 seconds | 15 minutes |
| Channel details | `['workspace', userId, companyId, 'analytics', 'channel-detail', channel, range]` | 60 seconds | 15 minutes |
| Store comparison | `['workspace', userId, companyId, 'analytics', 'compare', leftStoreId, rightStoreId, filters]` | 60 seconds | 15 minutes |
| Compare picker | `['workspace', userId, companyId, 'stores', 'picker', { search }]` | 2 minutes | 15 minutes |
| Active channels | `['workspace', userId, companyId, 'channels', 'active']` | 5 minutes | 15 minutes |

The existing `workspace` prefix keeps the data in the M4 cache-cleanup path. Custom dates participate only in custom keys. Requests use the relevant verified permission and a fresh Clerk token. The app uses a matching key's cache while it is valid and never substitutes results from another filter. TanStack Query passes an AbortSignal to transport and cancels obsolete requests when their observer is removed.

NetInfo drives the existing query client's online state. Reconnect and foreground close the verified scope and run workspace revalidation before protected feature requests resume. The authenticated branch then mounts again and queries the committed filters under TanStack Query freshness rules. Explicit refreshes deduplicate pending requests and update both eligible datasets. The dashboard has no polling or persistent analytics cache.

Transient transport and server failures can retry up to twice. HTTP 401 and 402 from either endpoint and 403 from Overview immediately hide the data and trigger one M4 verification. If the protected endpoint continues to deny access while `/me` allows it, the root displays the corresponding recovery state and waits for the user's next check. A channel metadata 403 restricts the optional filters independently from the analytics route. Confirmed workspace denial and sign-out cancel and remove protected query data, reset filters, and remove the authenticated navigation branch.

## M7 Stores

Stores shares the same account-scoped dates and channel as Overview and keeps its own search and sort. Its page cache uses the workspace prefix and 60-second freshness. Page cursors stay outside the base cache key. [Pagination and caching](STORES_PAGINATION_AND_CACHING.md)

## M8 Store Details

Store Details seeds its local selection from navigation and holds subsequent changes for the lifetime of its route. A store change or selection change uses a separate key without previous-query placeholders. A matching cached result can remain visible during a temporary error or offline use. A resource 404 suppresses the cached store view. Store analytics HTTP 401, 402 and 403 delegate to the shared workspace gate and immediately hide protected content. [Store Details architecture](STORE_DETAILS_ARCHITECTURE.md#cache-refresh-and-access)

## M9 Channel Analytics

Channel Analytics seeds its local date range from navigation and keeps the channel fixed in the route. Its key includes the workspace scope, channel key and date range; because the screen has no channel filter, the range object alone identifies the selection. A matching cached result remains visible during a temporary error or offline use, while a 404 suppresses it. Channel analytics HTTP 401, 402 and 403 delegate to the shared workspace gate. [Channel Analytics architecture](CHANNEL_ANALYTICS_ARCHITECTURE.md#cache-refresh-and-access)

## M10 Store Comparison

Store Comparison keeps the ordered pair in its key. Swapping stores therefore selects a separate cache entry and never reuses the reversed result. The pair IDs and filters are validated before the key is authorized; invalid, equal or unauthorized pairs use a non-fetching key. The picker uses an infinite query whose cursor pages live inside one search-scoped entry, so changing search selects a different entry and first-page data is not mixed with another term. A response whose left/right IDs do not match the ordered request is treated as a resource 404 and suppresses comparison content.

Comparison data has 60-second freshness and picker metadata 2-minute freshness; both inherit the workspace prefix and 15-minute garbage collection. A matching comparison remains visible during a recoverable error or offline use. HTTP 401, 402 and 403 delegate to the shared workspace gate, while channel metadata denial only disables filters. [Store Comparison architecture](STORE_COMPARISON_ARCHITECTURE.md#cache-refresh-and-access)

## M11 Links and QR assets

The existing workspace key prefix scopes QR lists and observed PNG previews by user and company. Lists use a two-minute stale time and 15-minute garbage collection. Preview query data expires when its last observer is removed. Exports use one cancellable request and keep binary data outside the query cache. [Links cache and access](LINKS_QR_ARCHITECTURE.md#query-keys-and-access)

M12 shares the verified workspace snapshot and the active channel metadata cache. CSV export is an explicit cancellable operation and the report body is held only until Android file publication. The existing workspace-cache prefix and sign-out cancellation remain in effect. [Settings architecture](SETTINGS_ARCHITECTURE.md)
