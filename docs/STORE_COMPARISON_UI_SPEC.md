# Store comparison UI spec

Store Comparison extends the M8 Store Details shell and the M3/M6 design system. The Figma comparison frames were not accessible through MCP during implementation; layout follows the supplied mobile references and the existing StoreScan visual language. All values are provisional until owner review on a physical Android device.

```text
Store comparison                         [theme]
Verified Harbor vs Dock
Store A · Verified Harbor     VS     Store B · Dock
[ Change store ]                     [ Change store ]
[ Swap stores ]
Comparison insight
Human scans    12 | 8
Raw hits       15 | 9
Channel-wise comparison
Instagram
  Verified Harbor  12  [bar]
  Dock              8  [bar]
```

## Composition

| Area | Component | Notes |
| --- | --- | --- |
| Header | `AppHeader` | **Store comparison** title, verified names as subtitle, Back and theme toggle. Owns top safe area. |
| Filters | `AnalyticsFilterControls` | Shared date preset/custom controls and channel chips. Defaults to 30 days · All. |
| Pair | `ComparisonStoreSelector` | Two bordered cards with series color rail, A/B label, verified name and city when available. Change actions and one Swap action. |
| Insight | `ComparisonInsight` | `InsightCard` with the server totals statement and the right-store baseline. |
| Metrics | `ComparisonMetrics` | `ChannelLegend` plus four `MetricCard`s: human scans and raw hits for each side. Cards open Store Details. |
| Channels | `ChannelComparisonSection` | `AppCard` with one row per returned channel and two labeled `ProgressBar`s. |
| Picker | `CompareStorePicker` | Non-scrolling `AppBottomSheet` shell with a virtualized `BottomSheetFlatList`, search, states and pagination. |

## Visual and interaction rules

- Left series uses `theme.colors.primary`. Right series uses `#64748B` in light mode and `#94A3B8` in dark mode. Colors follow the side, so swapping moves each store into the other side’s color.
- Both pair cards have a 3-unit left rail in their series color. Labels **Store A** and **Store B** identify the side independently of the store name.
- The pair row stays side by side for normal font scales and stacks when the device font scale reaches 1.4. The VS badge remains centered.
- Change store and Swap actions use 44-unit targets. Swap keeps the current filtering and only exchanges the ordered pair.
- Metric cards show human scans first, then raw hits. The store name is the card description. The whole card is pressable and opens that side’s Store Details with the current filters.
- Channel rows preserve backend order. Each row has the channel icon/name when resolved, then one labeled bar per store. Bars share one maximum across both stores and all channels. Numeric zero renders an empty bar, not a missing row. A selection with no breakdown rows shows a text fallback.
- The insight avoids percentages against a zero baseline. Both-zero shows a zero-state card with a reset action when the selection differs from the default.
- The picker uses the sheet’s keyboard-aware input and a virtualized list. Search updates immediately and the query commits after 350 ms. Current and opposite pair members are disabled with **Current store** and **Already selected**. Inactive stores show an **Inactive store** caption and remain selectable. Empty search, no eligible alternatives and offline states have distinct feedback.
- Picker rows are at least 44 units plus vertical padding, stack name/city when narrow, and keep disabled opacity plus text, not color alone.

## States

| State | Presentation |
| --- | --- |
| Workspace check | Shared `LoadingState` while access resolves. |
| Initial load | `ComparisonSkeleton` with pair, metric and channel placeholders. |
| Picker initial load | Three skeleton rows. |
| Picker next page | Footer loading state; retry action on failure. |
| Picker empty | `EmptyState` with search or workspace copy. |
| Offline | `OfflineBanner`; cached comparison remains visible. |
| Recoverable error | `ErrorState` with retry; last loaded result remains for refresh errors. |
| Resource unavailable | `EmptyState` with Back for invalid pair, equal IDs, 404 or identity mismatch. |
| No scans | Empty card with reset action when filters differ from 30 days · All. |
| Channel filter failure | Comparison available with a caption that channel filters are unavailable. |

## Accessibility

- Pair cards expose side labels and store names. Buttons have explicit labels such as **Change Store A** and **Swap stores**.
- Metric cards announce label, count, store and that they open Store Details through the shared card press behavior.
- Channel rows expose one summary per row: channel, left store count and right store count in human scans. Progress bars keep their existing labeled semantics.
- Picker rows announce name, city, inactive state and the disabled reason. Search has a label and placeholder. The list supports TalkBack scrolling and keeps scroll position while paging.
- Dynamic type, Light/Dark/System, focus states and safe-area clearance follow existing tokens and primitives. The bottom sheet owns safe-area padding.

## Provisional values

| Token | Value |
| --- | --- |
| Pair border rail | 3 units |
| Pair gap | `spacing.sm` |
| Series dot | 8 units, pill radius |
| Picker row icon tile | 40 units, `radius.md` |
| Pair stack threshold | Device font scale ≥ 1.4 |
| Right light series | `#64748B` |
| Right dark series | `#94A3B8` |

Document any owner-approved visual changes in `docs/DESIGN_SYSTEM.md`.
