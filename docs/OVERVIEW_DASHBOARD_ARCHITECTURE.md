# M6 Overview dashboard

The authenticated Overview tab renders the date and channel filters, four scan metrics, a daily area chart, a channel donut, and the top performing stores. It uses the existing M5 shell and opens the Stores tab from **View all**. Store and channel detail routes belong to later feature phases.

```mermaid
flowchart LR
    Clerk["Clerk session and active organization"] --> Gate["M4 workspace gate and /me"]
    Gate --> Scope["Verified workspace context"]
    Scope --> Queries["Overview and channel queries"]
    Filters["Session-scoped Zustand filter preferences"] --> Queries
    API["ShopScan read endpoints"] --> Queries
    Queries --> Validation["Zod validation and presentation mapping"]
    Validation --> Screen["Metrics, charts and store ranking"]
    Queries -->|Access denial| Gate
```

## Design and composition

The live Figma file denied access to the Overview, Today, 7 days, empty and channel-reference frames. The matching PNG exports in `shop scan website(1).zip` were inspected at 390 × 844. The implementation uses their compact header, filter order, margins, KPI grid, area-chart treatment and empty-state composition. The M5 tab treatment remains in use. The server supplies the chart and KPI data.

`features/dashboard` owns the screen, filters, analytics query, schema and presentation adapters. `features/channels` owns reusable channel metadata. The existing `AppHeader`, `ScreenContainer`, `DateRangeFilter`, `ChannelFilter`, `TwoColumnGrid`, `MetricCard`, `GrowthIndicator`, `AreaChart`, `DonutChart`, `ProgressBar`, skeletons and states provide the UI. The chart additions are generic tap selection, a selected-point marker, donut center text and custom slice labels. `ScreenContainer` accepts a native refresh control.

The daily chart uses the server business dates as calendar keys. It preserves numeric zero and treats an absent observation inside the period as a gap. The plot limits axis labels based on available width and font scale. Tapping a point or using the accessible day controls shows its exact value. The donut percentages use the sum of returned channel scans as their denominator. Rank and ordering come from the backend, with store bars sharing a maximum across the returned rows.

## States

- The filters stay visible during initial loading. Skeletons reserve room for the metrics, charts and ranking.
- Filter changes render results for the new key only. Pull-to-refresh refreshes the current selection and eligible channel metadata, leaving existing same-filter data visible until replaced.
- The zero-scan state offers a reset for non-default filters and retains accurate zero counts. Missing leaders, missing chart data, and empty channel metadata have their own copy.
- Offline or unsuccessful refreshes identify previously loaded data. Confirmed analytics permission or entitlement denial hides results immediately and hands control to the M4 gate.

## Android manual verification

1. Sign in with an authorized company. Compare Overview, Today, 7 days and the no-scans state with the exported frames. Check shell clearance, portrait and landscape.
2. Change presets and choose an active custom channel. Verify a custom date range, cancel an edit, try an invalid range, and confirm the emitted dates against the backend period.
3. Check single-day, all-zero and long ranges. Tap the chart and use its day buttons. Compare the donut counts and ranking with an authenticated API response.
4. Switch Light, Dark and System. Increase the text size and use TalkBack to check filter selection, the chart summary, the day controls and stores.
5. Pull to refresh, reconnect after going offline, then sign out or revoke access. Verify the dashboard disappears and a different authorized account starts with its own data and default filters.

See [Analytics API integration](ANALYTICS_API_INTEGRATION.md) and [analytics caching](ANALYTICS_CACHING_STRATEGY.md).
