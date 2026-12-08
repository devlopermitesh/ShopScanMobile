# M9 Channel Analytics architecture

Channel Analytics is a read-only screen in the Channels feature. Overview’s top-channel metric and channel breakdown, plus Store Details’ channel cards, open it inside their own protected native stacks. The screen supports every active or historical company channel by key, with inherited date context and no hardcoded channel list.

```mermaid
flowchart TD
    Auth["Clerk and verified workspace"] --> Nav["Protected tabs and native stacks"]
    Nav --> Overview["Overview top channel / breakdown"]
    Nav --> Stores["Store Details channel cards"]
    Overview --> Detail["Channel Analytics · channel key and initial date"]
    Stores --> Detail
    Detail --> Query["Channel and range scoped TanStack Query"]
    Auth --> Query
    Query --> API["GET /api/v1/analytics/channels/{channel}"]
    API --> Schema["Zod validation and channel identity check"]
    Schema --> UI["Identity, metrics, highlights, trend and store ranking"]
    Channels["Shared active channel metadata"] --> UI
    Detail --> StoreDetail["Store Details · store ID, range and channel"]
    Query -->|Session, entitlement or workspace denial| Auth
```

## Navigation and filters

- `ChannelDetailsParams` carries `channel: string` and optional `initialFilters: AnalyticsFilters`. Entry points pass the channel `key` and their canonical filters. The screen uses only the date range from the inherited filters; the channel is fixed by the route.
- Overview’s top-channel metric opens the channel named by `topChannel.channel`; the donut legend opens the pressed slice’s key. Store Details channel cards open their card’s key. All three push within the originating stack.
- The destination validates its inherited range, defaults to **30 days**, and owns subsequent date changes in memory for the route. The shared custom-range picker keeps its draft until **Apply**; committed custom intervals are half-open.
- Back pops the native stack. The channel selector uses shared active metadata and changes the channel within the current route while retaining the date range.
- Store ranking rows and highlights push `StoreDetails` with `{ storeId, initialFilters: { ...range, channel } }`, including historical channels when the backend returns them. Tapping the same channel with the same dates from that store drill-down returns to the preceding Channel Analytics route.

## Data and presentation

`channel-analytics.api.ts` validates the channel key with the shared token schema, encodes it into the path, and serializes only the date range with `analyticsDateParams`; the channel is never duplicated as a query parameter. It calls the authenticated client with the verified token provider and Query AbortSignal, validates the JSON with `channel-analytics.schema.ts`, and rejects a response whose `channel` does not match the requested key.

- `useChannelDetails.ts` resolves the verified workspace, optional active channel metadata, online state and local range, then builds a `reports:read`-guarded query with `skipToken` when unauthorized or invalid.
- The response supplies the canonical `channelName`, `channelAccent`, `period`, `totals`, `comparison`, `dailySeries`, `bestStore`, `lowestStore` and ordered `stores`. Store rows include previous totals, change percentage and channel mix.
- The mapper resolves the icon through shared `channelPresentation` metadata and falls back safely. It computes one shared bar maximum from the returned store scans, ranks rows in response order, and builds daily chart points with `null` for missing days and preserved numeric zero.
- `bestStore` is the top store with positive scans and `lowestStore` is the lowest positive store; the screen does not relabel them as best/worst overall.
- Channel insight divides the leading store’s human scans by the selected channel’s total human scans for the same period. Company-wide all-channel share would require a matching denominator from the backend.

The feature composes AppHeader, AppCard, MetricCard, GrowthIndicator, TwoColumnGrid, InsightCard, ProgressBar, AreaChart and the shared date controls. Existing theme tokens, font scaling and Light, Dark and System preferences carry over.

## Cache, refresh and access

The key is `['workspace', userId, companyId, 'analytics', 'channel-detail', channel, range]`. Analytics are fresh for 60 seconds and inactive entries expire after 15 minutes. Preset keys contain `range`; custom keys contain `range`, `from` and exclusive `to`. A changed channel or range gets its own request and result. Requests from superseded keys are abortable when the last observer detaches. The cache stays in memory.

Pull-to-refresh runs one channel refetch and refreshes active channel metadata when `links:read` is present. Stored results for the same selection remain visible on recoverable refresh errors and while offline. The screen provides initial skeletons, exact zero metrics, empty and unavailable states, retryable transport or schema errors, and a Back action for an unavailable channel.

The backend authenticates Clerk and resolves tenant, membership, entitlement and the `reports:read` permission before resolving the channel in that company. An invalid or non-canonical token returns a bad request; an unknown or foreign channel returns the same resource response. Detail HTTP 401, 402 and 403 hide protected content and delegate to the M4 gate. Channel metadata HTTP 403 affects only icon resolution. Logout and account changes follow M4 cache cancellation and cleanup.

## Implementation files

| Area | Files |
| --- | --- |
| Channel Analytics | `screens/ChannelDetailsScreen.tsx`, `api/channel-analytics.api.ts`, `hooks/useChannelDetails.ts`, `schemas/channel-analytics.schema.ts`, `utils/channel-analytics.mapper.ts`, and the summary, metric, highlight, trend and ranking components under `components/` in `src/features/channels/`. |
| Navigation and entry points | Overview and Stores native stacks, `routes.ts`, `navigation.types.ts`, `OverviewScreen.tsx`, `OverviewMetrics.tsx`, `ChannelBreakdownSection.tsx`, `StoreDetailsScreen.tsx`, and `StoreDetailsMetrics.tsx`. |
| Shared analytics | Canonical `analytics-params.ts`, `AnalyticsFilters.tsx`, `channel-presentation.ts`, `channel-slices.ts`, `analytics-format.ts`, `calendar.ts`, and `query-keys.ts`. |
| Automated verification | `ChannelDetailsContract.test.ts` and navigation, drill-down and unavailable scenarios in `App.test.tsx`. |
| Documentation | This guide, the data mapping and UI spec guides, `AGENTS.md`, and updates to navigation, analytics API and caching guides. |

M9 uses the existing React Native, Clerk, React Navigation, TanStack Query, Zod, Victory Native and Skia dependencies. The Figma MCP connection was unavailable. The supplied Instagram, Facebook, Google Review and Website exports and existing M6–M8 screens informed the composition.

## Owner acceptance checklist

1. Sign in on physical Android with an authorized workspace. Open Channel Analytics from the Overview top-channel metric, a donut legend item and a Store Details channel card. Confirm the channel identity, counts, period and store ranking against the authenticated response.
2. Change presets and a custom range. Confirm the request uses only channel-in-path and date parameters, that the source filters survive Back, and that reopening a selection uses fresh or cached data appropriately.
3. Open a store from the ranking and confirm Store Details receives the originating channel and range. Return and verify the channel route keeps its own range.
4. Exercise pull-to-refresh, airplane mode, cached and uncached views, zero scans, a channel with one store and a channel with many stores. Verify rank bar scaling and inactive-store labels.
5. Verify Light, Dark and System, TalkBack chart and list summaries, large fonts and bottom clearance. Use authorized identities to confirm same-company access, missing or foreign channel handling, session expiry, permission loss, subscription revocation, logout and account changes.
