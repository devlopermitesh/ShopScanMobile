# M9 Channel Analytics UI spec

Channel Analytics is a single reusable screen for any company channel. It uses the existing StoreScan design system and the M8 screen composition. The Figma MCP connection was unavailable; this spec documents the implemented composition so it can be reconciled against the source design later.

## Layout

The screen uses a fixed header above one scrolling scene.

- Header: `AppHeader` with the channel name, a period-and-scan subtitle, Back and the theme toggle. It owns the top safe area and a surface background with a hairline border, matching Store Details.
- Scene: `ScreenContainer` with `gap: spacing.md`, horizontal insets and pull-to-refresh.

Order of content:

1. Date controls.
2. Offline banner, refresh error, or loading skeleton.
3. Channel summary card.
4. Metrics grid.
5. Empty state, or highlights, trend card and store ranking.

## Components

| Region | Component | Notes |
| --- | --- | --- |
| Channel and date controls | `ChannelFilter`, `AnalyticsDateControls` | Switch among verified active channels in the same route. Presets Today / 7 days / 30 days and a validated custom sheet retain the selected channel. |
| Summary | `ChannelSummaryCard` | Channel icon in a secondary surface, name, period, total human scans. Accent colors the icon only so text keeps contrast. |
| Metrics | `ChannelDetailsMetrics` | `TwoColumnGrid` of `MetricCard`s for Human scans, Raw hits, vs previous period and Stores shown. Growth uses `presentGrowth` and `GrowthIndicator`. |
| Highlights | `ChannelHighlights` | `InsightCard`s for top store and lowest positive store, with scan counts. |
| Trend | `ChannelTrendSection` | `AreaChart` of daily human scans with `null` gaps and numeric zero preserved; period subtitle and accessible summary. |
| Ranking | `ChannelStoreRanking` | Ranked store cards with name, city, scans, a channel-accent `ProgressBar` scaled to the max store, inactive label and per-store growth. Rows are pressable. |

All shared components are presentational. The feature hook fetches and adapts data; components receive typed props and callbacks.

## States

- Access pending or denied: `LoadingState`.
- Channel key invalid or resource 404: `EmptyState` titled “Channel unavailable” with a Back action.
- Offline: `OfflineBanner`; cached results stay visible when present.
- Refresh error with cached data: `ErrorState` noting the last loaded results. No cached data: retryable error message from `analyticsErrorMessage`.
- Initial load: `ChannelDetailsSkeleton` (summary, four metric cards and a chart block).
- Zero human scans: exact zero metrics plus a “No scans in this period” empty card. Returned zero-valued ranking and chart observations remain visible.
- Populated: summary, metrics, highlights, trend and ranking.

## Accessibility and theming

- Uses `useAppTheme`, semantic text variants and spacing/radius tokens.
- The Back control, theme toggle, date chips, Apply/Cancel and store rows meet the shared 44-unit targets.
- Ranking bars expose `progressbar` labels; store cards expose rank, name and scans and a hint that they open store analytics.
- Status is communicated through text and icons as well as color. Growth direction includes a label and description.
- Font scaling is preserved via `AppText` and `TwoColumnGrid`; charts provide an accessible summary.

## Entry points

- Overview top-channel `MetricCard` — opens the `topChannel.channel` key.
- Overview donut legend — opens the pressed slice key.
- Store Details channel cards — open the card’s channel key.
- Store ranking rows — push Store Details with the originating channel and range.

## Out of scope

Channel creation, editing, archiving, QR codes, comparison and a share-of-all-scans metric are not part of M9.
