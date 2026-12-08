# StoreScanMobile Agent Guidelines

## Purpose
StoreScanMobile is the React Native (Community CLI) mobile companion for the StoreScan web platform. It is a **read-only business monitoring** app (analytics/visibility), not an admin surface.

## Product constraints (must preserve)
- One user belongs to one company. One company can have multiple stores.
- Support Clerk account registration and sign-in. Company onboarding and payments stay on the website. Mobile has no company switching or organization selector.
- Mobile must not create/manage companies, subscriptions, stores, or QR codes. Those stay on web/backend.
- Backend is source of truth for tenant authorization, permissions, and subscription access.

## Current phase boundaries
- Preserve Clerk-hosted Android authentication, verified workspace access, the native splash and animated StoreScan branding. Overview, Stores leaderboard, Store Details, Channel Analytics and Store Comparison provide read-only analytics inside the gated application shell.
- Overview and Stores may read their verified analytics endpoints and share active channel metadata. Store Details opens in the originating stack with a store ID and optional initial date and channel filters. Channel Analytics opens from Overview or Store Details with a channel key and optional initial date filters; the route owns its channel and date selection. Store Comparison opens from Store Details with ordered left/right store IDs and optional initial filters; the route owns store changes, swap order and date/channel selection. Keep subsequent detail filters local to the route and scope results by user, company, store, channel or ordered pair and selection. Follow `docs/STORE_DETAILS_ARCHITECTURE.md`, `docs/CHANNEL_ANALYTICS_ARCHITECTURE.md` and `docs/STORE_COMPARISON_ARCHITECTURE.md`. Keep protected navigation in React Navigation memory and mount it only for a verified workspace.
- Use the existing website setup route through centralized web configuration. Keep it disabled in Play distributions. Company creation, payment and subscription management belong to web/backend.
- Links & QR Codes reads existing authorized QR records and supports preview, copy, native sharing and Android export. QR and store mutations stay on the website. Follow `docs/LINKS_QR_ARCHITECTURE.md` and `docs/QR_DOWNLOAD_SECURITY.md`.
- Settings uses the existing verified Clerk workspace for account and subscription information. Reports use the verified `reports:export` permission and approved Android file export. Keep subscription, company and billing information read-only. Follow `docs/SETTINGS_ARCHITECTURE.md` and `docs/REPORT_EXPORT_ARCHITECTURE.md`.
- Do not use Expo/EAS. Do not upgrade RN/Android/Gradle/Kotlin/SDK/NDK without explicit request.

## Architecture (feature-first)
- `src/app/` — app composition/providers/bootstrap (`App.tsx`, `AppProviders.tsx`). Root `App.tsx` stays thin.
- `src/config/` — centralized config only (env, api base URL, timeouts, query defaults). No hardcoded URLs in features.
- `src/api/` — shared HTTP transport only (client, errors, request options). No feature business calls here.
- `src/features/<name>/` — domain modules own screens/components/api/hooks/schemas/types. Keep feature logic inside its feature.
- `src/components/` — reusable presentational components shared across features.
- `src/navigation/` — typed root, access, tab and feature navigators. Screens live in features. Follow `docs/NAVIGATION_ARCHITECTURE.md` for registration and safe-area ownership.
- `src/lib/` — technical infrastructure (query client/keys, storage/network/validation).
- `src/store/` — Zustand client/UI state only. **Never** store server responses, tokens, passwords, or subscription authority in Zustand.
- `src/theme/` — design tokens. Preserve StoreScan branding.
- `src/types/` — shared app-wide types only.

## State/data rules
- TanStack Query = server state. Zustand = local/client UI state.
- Query keys must be scoped for safe session/account transitions (`workspace/user/company/feature/filters`).
- Bootstrap access uses `['workspace', userId, 'me']` with zero stale time. Scope analytics and channel queries by user and company. Clerk owns secure session storage. Logout cancels protected queries, clears account caches and resets dashboard filters while retaining theme preferences.

## API/config rules
- API base URL is configured once in `src/config/env.config.ts` / `api.config.ts`; endpoint paths are relative (base includes `/api/v1`).
- Do not duplicate `/api/v1` in endpoint paths.
- Backend error contract: `{ error: { code, message, requestId } }`.
- Use `docs/SHOPSCAN_BACKEND_API.md` as backend reference; do not invent endpoints/schemas.
- Preserve the verified workspace cancellation scope, explicit HTTPS production API configuration, and credential-free external handoffs. Follow `docs/SECURITY_ARCHITECTURE.md` and `docs/SESSION_AND_CACHE_LIFECYCLE.md`.

## Code conventions
- TypeScript strict; avoid `any` and unsafe assertions.
- Import alias: `@/*` -> `src/*` (configured in tsconfig, Babel, Metro, Jest).
- Prefer small focused modules; avoid circular deps and barrel-export cycles.
- No comments unless requested. No secrets/keys in code.

## Verification
- The project owner runs the application, builds Android, and executes test suites. Agents may run `npm run typecheck`, `npm run lint` and `git diff --check` after inspecting script bodies.
- Agents may write tests. Do not execute Jest or other automated test suites, start or restart Metro, generate Metro bundles, run Gradle or ADB, generate APK/AAB files, launch an emulator, install on a device, or perform live backend, QR redirect or other runtime verification unless the project owner explicitly changes this policy.
- Agents may implement CI and release workflows and statically inspect their configuration. The owner performs dependency installation, builds, test execution, workflow dispatch, Google Play operations and release-secret setup. Do not run Fastlane lanes, trigger workflows, push release changes or read private credential files.
- Keep the upload keystore and Play service account local-only. CI signs one AAB on `main` and preserves it for optional Internal Testing deployment through the separately protected environment. Follow `docs/CI_CD_ARCHITECTURE.md` and `docs/RELEASE_SIGNING.md`.

## UI development
- Check `docs/COMPONENT_CATALOG.md` and `src/components/` before creating a shared component. Compose UI, layout, analytics, chart, feedback and overlay primitives before adding another variant or abstraction.
- Keep shared components independent of features, navigation routes, API calls and business stores. Feature hooks fetch and adapt data. Feature components compose shared primitives with typed props and callbacks.
- Use `useAppTheme()`, semantic text variants, and the shared spacing, radius and shadow tokens. Use existing StoreScan branding assets. Verify the design source and document provisional values in `docs/DESIGN_SYSTEM.md`.
- Preserve font scaling, labeled controls, 44-unit targets and readable focus, error and selection states. Communicate statuses through text or icons as well as color.
- Share channel descriptors across filters, legends and plots. Use `null` for missing chart values and preserve numeric zero. Follow `docs/CHART_ARCHITECTURE.md` for chart boundaries.
- Keep preview routes and fixtures behind `__DEV__`. Keep ThemeProvider's persisted preference limited to light, dark or system. Do not add feature data to AsyncStorage.
