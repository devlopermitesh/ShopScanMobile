# Project Structure

## Project directory tree

```text
StoreScanMobile/
├── android/                         # Native Android project (RN CLI)
├── ios/                             # Native iOS project (untouched in this phase)
├── assets/
│   └── bootsplash/                  # Generated native splash assets (bootsplash)
├── src/
│   ├── app/
│   │   ├── App.tsx                  # App composition (providers + nav + startup stage)
│   │   └── AppProviders.tsx         # Global providers (SafeArea, Query)
│   ├── assets/
│   │   ├── branding/                # StoreScan logo/brand image assets
│   │   ├── fonts/                   # (empty) custom fonts when needed
│   │   ├── icons/                   # (empty) app SVG/icon assets
│   │   └── images/                  # (empty) non-brand images
│   ├── config/
│   │   ├── api.config.ts            # API base URL/timeout/headers
│   │   ├── app.config.ts            # App metadata/env flags
│   │   ├── env.config.ts            # Central env boundary/defaults
│   │   ├── query.config.ts          # TanStack Query defaults
│   │   └── index.ts
│   ├── api/
│   │   ├── client/
│   │   │   ├── api-client.ts        # Shared fetch client
│   │   │   ├── api-error.ts         # ApiError + backend error-body guard
│   │   │   └── api-types.ts         # Request options/types
│   │   ├── endpoints/
│   │   │   └── index.ts             # Shared endpoint path constants/reference
│   │   └── index.ts
│   ├── navigation/
│   │   ├── RootNavigator.tsx        # Session and workspace gate
│   │   ├── AuthNavigator.tsx        # Login and sign-up stack
│   │   ├── WorkspaceNavigator.tsx   # Workspace access and recovery stack
│   │   ├── MainTabNavigator.tsx     # Authenticated bottom tabs
│   │   ├── components/             # Stack header and bottom tab bar
│   │   ├── stacks/                 # One native stack per feature tab
│   │   ├── navigation.config.ts    # Tab labels, icons and shared options
│   │   ├── navigation.types.ts      # Typed route params
│   │   ├── routes.ts                # Route name constants
│   │   └── index.ts
│   ├── features/
│   │   ├── startup/                 # Existing animated splash/startup experience
│   │   │   ├── screens/SplashScreen.tsx
│   │   │   ├── components/.gitkeep
│   │   │   ├── hooks/.gitkeep
│   │   │   └── index.ts
│   │   ├── auth/                    # Clerk auth screens and service
│   │   ├── workspace/               # Workspace access and /me integration
│   │   ├── dashboard/               # Overview dashboard and analytics query
│   │   ├── stores/                  # Stores leaderboard and Store Details
│   │   ├── channels/                # Channel Analytics
│   │   ├── compare/                 # Store Comparison and Compare Store Picker
│   │   ├── analytics/               # Shared analytics filters, API and presentation
│   │   ├── qr-codes/                # Links scaffold
│   │   └── settings/                # Settings scaffold and appearance controls
│   ├── components/
│   │   ├── branding/                # Shared StoreScan branding components
│   │   ├── ui/.gitkeep              # Shared UI primitives
│   │   ├── layout/.gitkeep          # Shared layout wrappers
│   │   ├── charts/.gitkeep          # Shared chart components
│   │   └── feedback/.gitkeep        # Shared loading/empty/error states
│   ├── providers/
│   │   ├── QueryProvider.tsx        # TanStack Query provider
│   │   └── index.ts
│   ├── lib/
│   │   ├── query/
│   │   │   ├── query-client.ts      # QueryClient factory/default instance
│   │   │   ├── query-keys.ts        # Scoped query key convention
│   │   │   └── index.ts
│   │   ├── storage/.gitkeep         # Future secure/local storage adapters
│   │   ├── network/.gitkeep         # Future NetInfo/app-state helpers
│   │   └── validation/.gitkeep      # Future Zod/shared validation helpers
│   ├── store/
│   │   ├── filters.store.ts         # Minimal client filter state
│   │   ├── ui.store.ts              # Minimal client UI state
│   │   └── index.ts
│   ├── hooks/.gitkeep               # Shared cross-feature hooks
│   ├── constants/.gitkeep           # Shared constants
│   ├── types/
│   │   ├── api.ts                   # Shared backend API error contract
│   │   └── index.ts
│   ├── utils/.gitkeep               # Shared pure utilities
│   └── theme/
│       ├── colors.ts
│       ├── typography.ts
│       ├── spacing.ts
│       ├── radius.ts
│       ├── shadows.ts
│       └── index.ts
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PROJECT_STRUCTURE.md
│   ├── DEVELOPMENT_GUIDELINES.md
│   ├── BACKEND_API_REFERENCE.md
│   └── SHOPSCAN_BACKEND_API.md
├── __tests__/App.test.tsx
├── .env.example
├── AGENTS.md
├── App.tsx                          # Thin root entry (re-exports src/app/App)
├── index.js
├── package.json
├── tsconfig.json
├── babel.config.js
├── metro.config.js
└── jest.config.js
```

## Where future code belongs
- New business screen -> `src/features/<feature>/screens/` and wire route in `src/navigation/`.
- Feature API call -> `src/features/<feature>/api/` (uses shared `src/api/client`).
- Feature schema/type -> `src/features/<feature>/schemas|types/`.
- Feature query hook -> `src/features/<feature>/hooks/` using TanStack Query + feature API.
- Shared visual primitive -> `src/components/<group>/`.
- App-wide config -> `src/config/` only.
- Shared technical utility -> `src/lib/` (only if truly cross-feature).
- Client-only UI/filter state -> `src/store/` (or local feature state when possible).

## Notes
- Empty future folders use `.gitkeep` intentionally; no fake feature screens/business logic added.
- Startup flow is preserved: native bootsplash -> animated `SplashScreen` -> verified navigation branch. [Navigation architecture](NAVIGATION_ARCHITECTURE.md)
