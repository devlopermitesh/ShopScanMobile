# StoreScan Mobile chart architecture

Victory Native 42.0.1 renders Cartesian and polar charts with Shopify React Native Skia 2.14.0. This Victory series declares the `@shopify/react-native-skia` peer. The available Victory 43 and 44 releases instead declare the unscoped `react-native-skia` peer. Reanimated 4.8.1 and Worklets 0.14.1 list React Native 0.88 support with Fabric. Gesture Handler 2.33.1 satisfies Victory and Gorhom. The Android app uses New Architecture and Hermes with min SDK 24. Skia uses prebuilt native artifacts and also sets a default min SDK of 24.

## Interfaces

```ts
type ChartValue = number | null;
type ChartCategory = { id: string; label: string };
type ChartPoint = ChartCategory & { value: ChartValue };
type ChartSeries = {
  id: string;
  label: string;
  color: string;
  values: Readonly<Record<string, ChartValue | undefined>>;
};
type ChartSlice = {
  id: string;
  label: string;
  color: string;
  value: ChartValue;
};
```

Cartesian charts take a required chart label and either single-series `data` or `categories` and `series`. Distribution charts take `data` slices. All expose optional `height`, `accessibilitySummary` and `formatValue`. Cartesian charts optionally expose `onPointPress(id)`. Distribution charts optionally expose `onSlicePress(id)`. These callbacks use labeled native chips below the plot so the options also work with TalkBack. Use stable, unique IDs and order categories before handing them to the chart. Labels can repeat because identity comes from IDs. The progress bar accepts a numeric value or null, optional max and a readable label.

## Rendering

- Area, line, multi-line, bar and sparkline share a Cartesian adapter, responsive width, theme-aware axes and readable value summaries. Sparks omit the axes and visual legend to fit list cells.
- Donut charts render weighted slices with Victory's polar chart. Segmented and progress bars use native Views.
- The shared legend renders the caller's channel color and readable companion text. Cartesian charts default to the theme accent for single-series plots. For channel comparisons, reuse each channel's descriptor across filters, legends and plots.
- Cartesian plots preserve numeric zero. Missing and non-finite points become gaps. Isolated known points render with a marker. Empty or entirely missing datasets render an empty message.
- Distribution charts retain zero in their legends. They exclude negative or invalid values from the distribution. An all-zero donut shows a zero-total message, while an all-zero segmented bar keeps its neutral track. Missing items show “Unavailable.” Weights are normalized only across positive values.
- Axes sample category labels based on measured width and font scale. The default summary describes each series' count, range and latest known value. Pass a summary when the feature has additional context such as units or time windows.

Business queries, aggregation, time zones, units and series order belong in feature-level hooks or adapters. Pass chart-ready values as props. API responses, TanStack Query and Zustand business data stay outside chart dependencies.

Use compact series for mobile widths. Aggregate high-resolution measurements before passing them to a plot. For a busy list, use lightweight sparklines only where needed and limit optional controls to plots with bounded series. Shared charts use static paths without animated redraws or WebViews.

The M6 chart adapter uses returned business-date keys for the daily area chart, preserves numeric zero, and leaves omitted observations as gaps. The generic plot supports tapping a point and an optional controlled marker. The donut can show a center label and uses a formatter supplied with the sum of its entries. [Overview chart mapping](OVERVIEW_DASHBOARD_ARCHITECTURE.md#design-and-composition)
