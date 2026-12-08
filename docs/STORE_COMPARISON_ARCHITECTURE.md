# M10 Store Comparison architecture

Store Comparison is a read-only feature in `src/features/compare/`. Store Details opens it inside the same protected native stack, and the screen can switch either side through the shared Compare Store Picker. The screen compares the verified company’s human scans and raw hits for two stores over one date range and optional channel.

```mermaid
flowchart TD
    Auth["Clerk and verified workspace"] --> Nav["Protected tabs and native stacks"]
    Nav --> Detail["Store Details · selected store and filters"]
    Detail --> Picker["Compare Store Picker · paged company stores"]
    Picker --> Compare["StoreComparison · left and right store IDs plus initial filters"]
    Compare --> Query["Ordered pair and selection-scoped TanStack Query"]
    Query --> API["GET /api/v1/analytics/compare"]
    Picker --> Stores["GET /api/v1/stores"]
    API --> Schema["Zod validation and ordered-identity check"]
    Stores --> StoreSchema["Zod validation and company/page guards"]
    Schema --> UI["Side-by-side metrics, insight and channel bars"]
    StoreSchema --> Picker
    Channels["Shared active channel metadata"] --> UI
    Query -->|Session, entitlement or workspace denial| Auth
    Compare -->|Metric card| Detail
```

## Navigation and filters

- `StoreCompareParams` carries `leftStoreId: string`, `rightStoreId: string` and optional `initialFilters: AnalyticsFilters`. `StoreDetailsParams` keeps the same initial filters; the Compare action pushes `StoreComparison` with the current store as the left side and the current filters.
- `StoreComparison` is registered in both the Overview and Stores native stacks with `headerShown: false`. It owns its header and top safe-area inset. Back returns to the originating Store Details scene; Android Back and header Back use the native stack.
- The route validates both store IDs and rejects equal IDs without a request. A resource 404 or a response whose left/right identity does not match the ordered request maps to the feature-level **Store comparison unavailable** state.
- The route seeds its local filters from navigation, defaults to **30 days · All**, and owns subsequent changes in memory. Preset changes keep the selected channel, including an inherited historical channel. Custom changes use the shared half-open date serializer.
- Store selection stays in the route. **Change store** opens the picker for that side. **Swap stores** exchanges the ordered pair, so the left store and its primary color move together. Choosing the current store or the opposite pair member is disabled in the picker.
- Tapping a metric card pushes the corresponding `StoreDetails` in the same stack with the current comparison filters. The comparison screen itself does not own store metadata beyond the verified names in the response.

## Data and authorization

`GET /api/v1/analytics/compare` requires `reports:read` and active workspace entitlement. Mobile sends `left`, `right`, `range`, `channel` and, for Custom, `from` and `to`. `compareRequestSchema` rejects equal stores before transport. `comparePath` places `left` and `right` before the shared analytics parameters so the ordered pair is stable.

`compareResponseSchema` validates `period`, `left` and `right` store identities with totals, and the channel `breakdown`. The response must keep distinct store IDs and distinct channel keys, and the period must be positive and at most 366 days. `getStoreComparison` verifies that the returned left and right IDs match the request order. A mismatch is treated as an unavailable comparison.

The picker uses `GET /api/v1/stores` with `sort=name&limit=20`, optional server-side `search` and an opaque `cursor`. The picker adapter validates each page, rejects more rows than requested, and rejects rows outside the verified company. Store rows expose identity, city and active state. Inactive stores remain selectable. Search commits after 350 ms. Closing the sheet or changing the draft detaches the current request. An invalid or repeated cursor offers to reload from the first page.

Both APIs delegate authentication and tenant resolution to the existing backend. Mobile never requests another company’s stores and never treats picker metadata as analytics authority.

## Cache, refresh and access

The comparison key is `['workspace', userId, companyId, 'analytics', 'compare', leftStoreId, rightStoreId, filters]`. The ordered pair is intentional: swapping stores is a different comparison and must not reuse the reversed result. Comparison data is fresh for 60 seconds and inactive entries expire after 15 minutes. The picker key is `['workspace', userId, companyId, 'stores', 'picker', { search }]` with 2-minute freshness and 15-minute garbage collection; cursor pages stay inside that infinite-query entry.

Queries require a verified workspace, `reports:read` and a fresh Clerk token. Comparison also requires a valid ordered pair. The picker query runs only while open with a committed search. Ineligible queries use `skipToken`. Superseded observers pass an AbortSignal to transport. The workspace prefix keeps both caches in the M4 cleanup path.

Pull-to-refresh refetches the comparison and shared active channels when permitted. A matching cached result remains visible during a recoverable error or offline use. A 404, invalid pair or mismatched identity suppresses comparison content. HTTP 401, 402 and 403 delegate to the M4 gate; channel metadata failure only disables filters. Logout and account changes follow M4 cancellation and cache removal.

## Backend limitations reflected in the UI

The comparison response omits previous-period totals, growth percentages, daily series, city, rank and channel presentation metadata. The screen resolves channel presentation from shared active metadata with a neutral fallback. The insight uses the right store as the percentage baseline and switches to an absolute statement when that baseline is zero. Channel order and zero rows are preserved. Positive raw hits remain visible when both stores have zero human scans. The picker excludes soft-deleted stores through the metadata route. The comparison route itself can still return a previously selected soft-deleted store in the same company and supplies no deletion flag. A backend change is needed to exclude that case consistently.

## Implementation files

| Area | Files |
| --- | --- |
| Comparison feature | `schemas/compare.schema.ts`, `api/compare.api.ts`, `hooks/useStoreComparison.ts`, `hooks/useCompareStorePicker.ts`, `utils/compare.mapper.ts`, and screens/components under `src/features/compare/`. |
| Entry point | `StoreDetailsScreen.tsx`, `StoreCompareAction`, picker wiring, and the comparison push with the current store and filters. |
| Navigation | `routes.ts`, `navigation.types.ts`, `OverviewStack.tsx` and `StoresStack.tsx`. |
| Shared UI | `AppBottomSheet` non-scroll mode, `SearchInput`, `AppCard`, `MetricCard`, `InsightCard`, `ProgressBar`, `ChannelLegend`, skeletons and feedback states. |
| Automated verification | `StoreComparisonContract.test.ts` and comparison scenarios in `App.test.tsx`. |

## Owner acceptance checklist

1. Open Store Details from both tabs, tap **Compare with another store**, and confirm the picker lists only company stores. Search by name, load another page, and select an inactive store.
2. Compare a preset range, a custom range and an active channel. Confirm both names, counts and the period against the authenticated response. Tap a metric card and verify Store Details opens with the current filters.
3. Use **Change store** for both sides, then **Swap stores**. Confirm the ordered pair, labels, colors and requests change together, and that the current and opposite rows are disabled.
4. Verify equal-store, foreign-store, soft-deleted store, 404, zero-scan, offline, cached and recovery states. Check TalkBack labels, large fonts, Light/Dark/System and bottom-sheet scrolling on a physical Android device.
