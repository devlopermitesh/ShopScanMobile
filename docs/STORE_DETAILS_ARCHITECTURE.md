# M8 Store Details architecture

Store Details is a read-only screen in the Stores feature. Both Overview’s Top Performing Stores and the Stores leaderboard open it within their own protected native stacks. The screen uses the Store Detail layout from the supplied 390 × 844 export. The supporting Overview, Stores Leaderboard, Channel Analytics, Store Comparison and Compare Picker PNGs were reviewed for context. The live Figma frame and layer details were inaccessible through MCP. [Store Details frame 50:940](https://www.figma.com/design/jVe8Kcaym22HLDAgQTQDpB/shop-scan-website?node-id=50-940)

```mermaid
flowchart TD
    Auth["Clerk and verified workspace"] --> Nav["Protected tabs and native stacks"]
    Nav --> Overview["Overview top stores"]
    Nav --> Stores["Stores leaderboard"]
    Overview --> Detail["Store Details · store ID and initial filters"]
    Stores --> Detail
    Detail --> Query["Store ID and filter-scoped TanStack Query"]
    Auth --> Query
    Query --> API["GET /api/v1/analytics/stores/{id}"]
    API --> Schema["Zod validation and resource identity check"]
    Schema --> UI["Identity, metrics, trends and breakdowns"]
    Channels["Shared active channel metadata"] --> UI
    Query -->|Session, entitlement or workspace denial| Auth
```

## Navigation and filters

- `StoreDetailsParams` carries `storeId: string` and optional `initialFilters: AnalyticsFilters`. Both lists push the same screen with the tapped item’s ID and the source’s canonical date and channel filters. Overview’s **View all** still opens the Stores tab.
- The destination validates its initial filters, defaults to **30 days · All**, and owns subsequent changes in memory for that route. The shared picker holds the custom draft until **Apply**. The committed custom interval is half-open. Entering Custom from a preset seeds the picker with the default calendar interval. A selected historical channel stays applied when it is absent from the active metadata list.
- Header Back and Android Back pop the current native stack. List search, sort and shared date/channel selection stay with the source. The Stores observer keeps its key and loaded pages while blurred, and focus gates new list fetching. The native stack retains the source scene and its scroll position. Physical Android scrolling and gestures are owner checks.
- The detail header uses the API’s verified store name, city and rank. The screen shows its generic header while loading. Navigation carries identifiers and filters only.

## Data and presentation

`store-details.api.ts` validates the encoded resource ID, serializes filters with the same helper as Overview and Stores, and calls the authenticated client with the verified token provider and Query AbortSignal. It validates the JSON with `store-details.schema.ts` before returning data. The fetched account must have a verified user and company and `reports:read`. The analytics response contains the required identity, so the screen performs one store analytics request per selection and uses the shared active channel query when permitted. [Backend fields and presentation rules](STORE_ANALYTICS_DATA_MAPPING.md)

The feature composes AppHeader, AppCard, MetricCard, GrowthIndicator, TwoColumnGrid and the shared date and channel filters. It uses MultiLineChart or AreaChart for daily activity, DonutChart and the accessible legend for channels, BarChart for hourly activity, and ProgressBar for device shares. Existing theme tokens, text scaling and theme controls carry over to this screen.

## Cache, refresh and access

The key is `['workspace', userId, companyId, 'analytics', 'store-detail', storeId, filters]`. Analytics are fresh for 60 seconds and inactive entries expire after 15 minutes. The canonical preset keys contain `range` and `channel`. Custom keys also contain `from` and exclusive `to`. A changed store or filter gets its own request and result. Requests from superseded keys are abortable when the last observer detaches. The query cache is in memory.

Pull-to-refresh runs one detail refetch and refreshes shared active channel metadata when eligible. Stored results for the same selection remain visible on recoverable refresh errors and while offline. The screen provides initial skeletons, exact zero metrics, section-level unavailability, filter reset, and retryable transport or schema errors. A locally invalid ID or resource 404 suppresses any previous detail content and offers Back. A soft-deleted or mismatched returned ID follows the same generic path.

The backend authenticates Clerk and resolves the tenant, membership, entitlement and reports permission before it fetches a store in that company. A missing store and a foreign store both produce the same resource response. Detail HTTP 401, 402 and 403 hide protected content and delegate to the M4 gate. The gate rechecks access and clears protected query data and navigation. Channel metadata HTTP 403 leaves authorized analytics available and disables channel selection. Logout and account changes follow M4 cache cancellation and cleanup.

## Comparison and channel drill-down

`StoreCompareAction` stays in the reference position and is enabled once the store analytics response is available. It opens the M10 Compare Store Picker with the current store disabled as **Current store** and pushes `StoreComparison` with the current store as the left side and the current date/channel filters. M9 opens Channel Analytics from the verified channel cards using the current range and channel. [Store Comparison architecture](STORE_COMPARISON_ARCHITECTURE.md) [Channel Analytics architecture](CHANNEL_ANALYTICS_ARCHITECTURE.md)

## Implementation files

| Area | Files |
| --- | --- |
| Store Details | `screens/StoreDetailsScreen.tsx`, `api/store-details.api.ts`, `hooks/useStoreDetails.ts`, `schemas/store-details.schema.ts`, `utils/store-details.mapper.ts`, and the metric, trend and distribution components under `components/details/` in `src/features/stores/`. |
| Navigation and entry points | Overview and Stores native stacks, `routes.ts`, `navigation.types.ts`, `OverviewScreen.tsx`, `TopStoresSection.tsx`, `StoresLeaderboardScreen.tsx`, `StoreLeaderboardCard.tsx`, and `useStoresLeaderboard.ts`. |
| Shared analytics | Canonical `analytics-params.ts`, Overview and Stores API adapters, `AnalyticsFilters.tsx`, `useAnalyticsFilters.ts`, `channel-slices.ts`, and `query-keys.ts`. |
| Shared presentation | `AppHeader.tsx`, `MetricCard.tsx`, `CartesianPlot.tsx`, and `chart.types.ts`. |
| Automated verification | `StoreDetailsContract.test.ts` and additional navigation, refresh and authorization scenarios in `App.test.tsx`. |
| Documentation | This architecture guide, the data mapping guide, `AGENTS.md`, and updates to the navigation, analytics API, caching, leaderboard, pagination, design system and backend reference guides. |

M8 uses the existing React Native, Clerk, React Navigation, TanStack Query, Zod, Victory Native and Skia dependencies.

## Owner acceptance checklist

1. Sign in on physical Android with an authorized workspace. Open the same store from both lists with a preset, a custom date window and a dynamic channel. Confirm the correct store, selection, counts and period against the authenticated response. Exercise native Back, gesture Back and header Back after scrolling a paginated leaderboard.
2. Change filters on Store Details. Confirm Back restores the source filters, list position, search and sort. Reopen a recently visited selection. Verify pull-to-refresh, airplane mode, cached and uncached views, zero scans and recovery after reconnecting.
3. Check a store with a long name, an inactive store, a historical channel, a 366-day range, and a store with many channels. On device, inspect chart scrolling and touch responsiveness, date controls, hourly labels, and device percentages.
4. Verify Light, Dark and System, TalkBack chart summaries and date-step controls, large fonts, and bottom bar clearance on the device. Confirm Compare is disabled until analytics load, then opens the picker with the current store disabled and pushes the comparison with the current filters.
5. Use authorized test identities to verify same-company access, removed or foreign store handling, session expiry, permission loss, subscription revocation, logout and account changes. Confirm previously loaded detail disappears on revoked access and the next session opens at Overview.
