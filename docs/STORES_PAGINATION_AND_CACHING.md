# M7 Stores pagination and caching

The Stores tab uses TanStack Infinite Query with this base key:

```text
['workspace', userId, companyId, 'analytics', 'stores', { range, channel, from?, to?, search?, sort, limit }]
```

New leaderboard requests run while the leaderboard is focused and the workspace and request are verified. The observer keeps its key and loaded pages while Store Details is open so the list can resume on Back. Overview and Stores share the same committed date and channel state in memory. Search input and sort belong to Stores. The text input updates immediately, the trimmed search term commits after 350 ms, and clearing search applies immediately. Results from an earlier term disappear during the debounce. Query observers detach from superseded filters, so the shared API client can cancel their requests. Changing sort or filters starts at the first page of the matching key or reuses that key's own fresh cache.

Page size is 20. The initial page parameter is null and omits the cursor from the request. Subsequent page parameters are the opaque values returned by the server. The client stops when the cursor is null or repeats, keeps first occurrences of duplicate store IDs, and preserves the remaining server order. FlatList requests a page near the end of the visible data. A footer also offers **Load more stores** for short or duplicate-heavy pages. An operation guard and TanStack's `cancelRefetch: false` prevent overlapping pagination and refresh requests.

Pagination errors keep previously loaded cards visible. Retry can repeat a transient failure. An invalid or repeated cursor offers a reload beginning with a fresh first-page response. Pull-to-refresh refreshes existing pages and eligible channel metadata. The next page parameters are recomputed from newly returned cursors. The screen renders only a bounded list window and uses no per-store requests.

Cache freshness is 60 seconds and garbage collection is 15 minutes. The shared active channel list retains its five-minute policy. NetInfo resumes stale eligible requests on reconnect. The M4 foreground workspace check remains authoritative. Confirmed analytics authorization failure hides the rows immediately and delegates recovery to the existing M4 gate. Logout, a changed account or organization, and confirmed access loss cancel and remove protected workspace data and reset both shared analytics and Stores preferences. No leaderboard state is persisted to disk.
