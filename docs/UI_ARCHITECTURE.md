# StoreScan Mobile UI architecture

`src/app` composes the native gesture root, safe-area context, existing TanStack Query provider, theme provider and Gorhom modal host. The toast host uses the same resolved theme and safe-area insets. Navigation and the status bar use semantic colors. The existing animated splash runs while AsyncStorage loads the theme preference. The navigator mounts after hydration settles. The root navigator selects the auth, workspace recovery, or protected main tabs after hydration. Overview opens once the workspace is verified. [Navigation architecture](NAVIGATION_ARCHITECTURE.md)

`src/features/<name>` owns screen composition and domain adapters. Shared primitives live in `src/components/{ui,layout,analytics,charts,feedback,overlays,branding}`. Shared components import React Native, UI libraries, design tokens and other appropriate shared components. Keep feature and navigation imports at the composition boundary. Shared analytics visuals accept props and callbacks. Future feature hooks own query lifecycles, data normalization and interaction decisions. Feature code owns store-specific cards, QR cards and comparison flows.

Compose `ScreenContainer` at the screen level. The authenticated feature stacks render `AppHeader` and apply the top inset. The tab bar handles the bottom inset. Use `SectionHeader`, `AppCard` and `TwoColumnGrid` for content, then compose the appropriate metric, chart or feedback primitive. Use controlled input, filter, switch and overlay props. Keep temporary interaction state near its owner. Use the native date picker at the calling feature when a custom date is needed.

## Theme

`src/theme` exports semantic light and dark colors, typography, spacing, corner radii and shadows. `src/providers/ThemeProvider.tsx` resolves the stored preference against the React Native Appearance subscription exposed by `useColorScheme` and exposes it through `useAppTheme()`. `src/store/theme.store.ts` persists only `preference` under `storescan.theme`. Missing or invalid persisted preferences use the system setting, with light as the fallback when the system supplies no scheme. A storage read failure lets startup proceed. Keep authentication and business data outside this store.

## Libraries

| Libraries                                | Responsibility                                            |
| ---------------------------------------- | --------------------------------------------------------- |
| Lucide React Native and React Native SVG | Icon components with theme-supplied color                 |
| Gesture Handler, Reanimated and Worklets | Native gesture handling and UI-thread animation           |
| Safe Area Context                        | Insets for screens, sheets and toast placement            |
| Gorhom Bottom Sheet                      | Themed scrollable sheet, backdrop and dismissal           |
| Victory Native and Shopify Skia          | Cartesian and polar canvases                              |
| React Native Date Picker                 | Native date input for custom analytics and report ranges |
| React Native Toast Message               | Global UI notifications                                   |
| AsyncStorage and existing Zustand        | Durable theme preference                                  |
| Existing React Navigation                | Native stacks and authenticated tabs |

The Worklets Babel plugin runs last, after the `@/` alias transform. Metro keeps the existing configuration. React Native CLI autolinks native packages.

## Accessibility

Allow system text scaling. Use a minimum 44-unit target for actions, wrap labels where practical and supply accessible names for icon-only controls. Give screen and section headings a header role. Announce selected, busy, disabled and progress states. Pair color with copy or directional icons. Give chart canvases a useful text summary and expose optional drill-down through labeled native controls. Check both themes with TalkBack, large fonts, landscape and gesture navigation on Android.

## Component reference

The component preview source remains available as a reference for shared controls, theme behavior and fixture data. [Component preview source](../src/features/dev-preview/screens/ComponentPreviewScreen.tsx)

## Manual Android checks

Use a debug build that includes the native dependencies added in Phase M3.

1. Cold launch. Check the launcher icon, native splash, branded transition and authenticated Overview. Open **Settings**, visit **Company information**, and return using the header or Android Back.
2. Try Light, Dark and System. With System selected, change the device theme. Relaunch after choosing a different explicit preference and check that it persists.
3. Increase display font size and use TalkBack. Check heading order, focus, accessible names, interactive target sizes and visible input validation. Rotate the device and check KPI columns and long labels.
4. Exercise search clearing, the switch, date and channel chips, and the custom date modal. Confirm and cancel the modal.
5. Inspect all charts, including the zero baseline, the missing Thursday point, the empty trend and the zero-total donut. Check axis readability and tap the line chart's point controls.
6. Dismiss the sheet by dragging, tapping the backdrop, tapping Close, and pressing Android Back. Check navigation-bar clearance and TalkBack focus. Open success and error toasts, inspect their placement and dismiss one.

The authenticated Overview uses the shared M3 filter, KPI, chart, status and navigation primitives. The feature owns loading, refresh and data mapping. [Overview dashboard](OVERVIEW_DASHBOARD_ARCHITECTURE.md)
