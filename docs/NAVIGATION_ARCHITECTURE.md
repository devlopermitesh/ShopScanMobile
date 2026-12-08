# M5 navigation architecture

`src/app/App.tsx` owns the single `NavigationContainer` and supplies its theme from the M3 theme provider. The branded startup overlay runs while the app hydrates its theme and verifies access. `RootNavigator` registers one native-stack branch for the latest state from `useAppAccess`.

```mermaid
flowchart TD
    App["NavigationContainer"] --> Root["Root native stack"]
    Root -->|Initializing or checking| Startup["Splash or workspace loading"]
    Root -->|Signed out or signing in| Auth["Auth stack · Login and SignUp"]
    Root -->|Workspace denied or unavailable| Workspace["Workspace stack · setup, subscription, pending, denial or recovery"]
    Root -->|Verified session and workspace| Tabs["Authenticated bottom tabs"]
    Tabs --> Overview["Overview stack · OverviewHome"]
    Tabs --> Stores["Stores stack · StoresHome"]
    Tabs --> Links["Links stack · LinksHome"]
    Links --> Detail
    Tabs --> Settings["Settings stack · SettingsHome"]
    Overview --> Detail["StoreDetails"]
    Stores --> Detail
    Detail --> Compare["StoreComparison"]
    Compare --> Detail
    Overview --> Channel["ChannelDetails"]
    Stores --> Channel
```

## Access and route lifetime

The M4 Clerk bridge restores the active session and resolves or activates the single company organization. The workspace hook checks `GET /api/v1/me` for analytics permission and effective subscription entitlement. Auth and workspace screens still provide hosted sign-in and sign-up, setup handoff where permitted, **Check access again**, and sign-out.

The root screen key for the authenticated branch is the verified Clerk session ID. Signing out, a session change, or a new workspace check removes that branch from history. An authorized result mounts it again at Overview. Back cannot expose a previously removed login or protected screen. Settings calls the existing M4 sign-out, which cancels protected queries and removes the workspace cache. Navigation state lives in React Navigation and is held in memory. The theme preference stays in its existing store.

Clerk receives `clerk://com.storescanmobile.callback` through its SDK activity. There is no application business deep-link configuration. Future business deep links must enter through the verified session, workspace and permission gate.

## Tabs and headers

Overview is the initial tab. Stores, Links and Settings follow in that order. The tabs are lazy and have a native stack each. Android Back pops a nested screen first, returns to Overview from another tab root, and follows the system back behavior at Overview.

`AppStackHeader` adapts the existing `AppHeader` to React Navigation. Tab roots use a branded title and nested screens can show a back button. Store Details, Store Comparison and Channel Details own their headers and top safe-area insets. Store Details displays the identity and rank from its authorized analytics response. Channel Details displays the verified channel identity and period. Store Comparison displays the two verified store names.

The header owns the top safe area. `AppTabBar` stays in layout flow below the scene and owns the bottom safe area. `ScreenContainer` handles scene scrolling, keyboard taps, horizontal insets and content padding. Tabs use the semantic accent and muted text colors, a soft selected background, and minimum 44-unit press targets. Status bar styling and Light, Dark and System preferences use the existing theme provider. Changing the theme retains the current route and session.

## Route contracts

`routes.ts` defines route names. `navigation.types.ts` defines param lists and uses `NavigatorScreenParams` for nested navigators. Active tab roots take no business parameters. Overview opens the M6 dashboard, and its **View all** action opens the M7 leaderboard with the shared analytics filters. [Overview architecture](OVERVIEW_DASHBOARD_ARCHITECTURE.md) Route names use PascalCase, with `Home` as the suffix for each tab stack root.

Overview’s top-store items and the Stores leaderboard cards push `StoreDetails` in their own stacks with `{ storeId: string; initialFilters?: AnalyticsFilters }`. The shared screen validates the starting date and channel. Changes inside Store Details stay local. Back returns to the originating list or dashboard. [Store Details architecture](STORE_DETAILS_ARCHITECTURE.md#navigation-and-filters)

The Links QR preview opens the same Store Details screen within the Links stack when `reports:read` permits it. The destination starts with the default analytics selection. Back returns to the Links tab with its current search, channel and expansion state. Preview and download formats use one bottom sheet. [Links architecture](LINKS_QR_ARCHITECTURE.md)

Settings registers Company Information and Subscription Information in its existing protected native stack. The screens read the same verified workspace context and receive no account data in route parameters. Export analytics and Sign Out confirmation use the Settings bottom sheet. [Settings architecture](SETTINGS_ARCHITECTURE.md)

Store Details pushes `StoreComparison` with `{ leftStoreId: string; rightStoreId: string; initialFilters?: AnalyticsFilters }`. The current store is the left side. The route owns store changes, swap order and date/channel selection; metric cards push `StoreDetails` in the same stack with those filters. Back returns to the originating Store Details scene. [Store Comparison architecture](STORE_COMPARISON_ARCHITECTURE.md#navigation-and-filters)

Overview’s top-channel metric and donut legend, plus Store Details channel cards, push `ChannelDetails` with `{ channel: string; initialFilters?: AnalyticsFilters }`. The channel is fixed by the route key; only the inherited date range seeds the screen, and subsequent changes stay local. Back returns to the originating screen. [Channel Analytics architecture](CHANNEL_ANALYTICS_ARCHITECTURE.md#navigation-and-filters)

| Future route | Parameters |
| --- | --- |
| `QRCodeDetails` | `{ qrCodeId: string }` |

Register future contracts when their screens ship. Future parameters carry identifiers. Backend responses, company objects and credentials stay out of navigation state.

## Android manual verification

1. Cold-start Android and check both splash stages. Sign in with an entitled account and confirm Overview opens. Press Back and confirm the sign-in screen stays out of history. Repeat after a process restart.
2. Open all four tabs and retap the selected tab. From Settings, open Company information and press Android Back to return to Settings. Press Back again to return to Overview.
3. Try Light, Dark and System in Settings and confirm the active tab stays selected. Toggle the device theme in System mode. Test gesture navigation, three-button navigation, landscape, large fonts and TalkBack.
4. Verify missing company, pending subscription, subscription denial and permission denial with authorized accounts. Confirm the screens offer the M4 recovery actions. Check website setup and foreground revalidation in an eligible non-Play build. Confirm Play configuration omits the setup link.
5. Sign out from Settings. Confirm Back stays outside the protected tabs. Sign in with a different authorized account and confirm it starts at Overview. Revoke access using an authorized test account and foreground the app to verify the protected branch is removed.

Figma denied file, frame and screenshot access. M5 uses the existing M3 design system, including its documented tab order and active treatment. Pixel-level comparison and Android hardware, system-bar and accessibility checks require owner device verification. [Figma mobile page](https://www.figma.com/design/jVe8Kcaym22HLDAgQTQDpB/shop-scan-website?node-id=50-2)
