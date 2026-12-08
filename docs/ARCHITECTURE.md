# StoreScanMobile Architecture

## Purpose
StoreScanMobile is a React Native (Community CLI) companion app for the StoreScan web platform. It provides **read-only business monitoring** (workspace/analytics visibility) for store owners/managers on mobile.

## Product & business constraints
- One user belongs to one company.
- One company can have multiple stores; stores have channels/QR codes.
- Mobile is read-only monitoring. No company/store/QR/subscription management flows in mobile.
- Company creation/management, subscription/payment (Razorpay), store/QR creation and modification happen on the web dashboard/backend workflows.
- No company switching, org selector, multi-company UI, onboarding, or payment flows.
- Backend is the source of truth for tenant authorization, permission enforcement, subscription/entitlement access.

## Technology
- React Native Community CLI + TypeScript (strict)
- React Navigation native stacks and bottom tabs. [Navigation architecture](NAVIGATION_ARCHITECTURE.md)
- TanStack Query for workspace server state
- Zustand (local/client UI state only)
- Zod runtime validation for workspace responses
- React Native Safe Area Context
- React Native NetInfo (installed for future connectivity handling)
- Jest for tests

Clerk-hosted Android authentication and workspace verification feed the M5 navigation shell. Business analytics, QR/store management, offline sync and push notifications are outside M5.

## Feature-first structure
- `src/app/` — app composition/bootstrap. `App.tsx` wires providers/navigation/startup stage; root `App.tsx` is a thin re-export.
- `src/features/<name>/` — domain modules. Each owns screens/components/hooks/api/schemas/types for that domain.
- `src/components/` — shared presentational components only (branding/ui/layout/charts/feedback).
- `src/navigation/` — route names/types/root navigator; screens remain in features.
- `src/api/` — shared HTTP transport only (client, errors, request options, endpoint constants). No feature business calls.
- `src/config/` — centralized env/app/api/query config.
- `src/lib/` — technical infrastructure (query client/keys, storage/network/validation).
- `src/store/` — Zustand client-state stores.
- `src/theme/` — design tokens / StoreScan branding.
- `src/types/` — shared app-wide types (e.g. backend error contract).

Dependency direction:
```text
app -> providers/navigation/features
features -> api/components/config/lib/theme/types/store
shared layers must not import feature internals
```

## Configuration strategy
- All runtime config flows through `src/config/*`.
- `env.config.ts` receives the build configuration allowlisted by Babel.
- `api.config.ts` defines `baseUrl` (includes `/api/v1`) + timeout/default headers.
- `query.config.ts` defines TanStack Query defaults.
- `.env.example` documents keys: `APP_ENV`, `API_BASE_URL`, `CLERK_PUBLISHABLE_KEY`, `API_TIMEOUT_MS`.
- No secrets in mobile config. Clerk secret, DB, Redis, Razorpay/webhook secrets stay server-side only.

## API architecture
- Fetch-based typed client (`createApiClient`) with:
  - centralized base URL + relative endpoint paths (no duplicated `/api/v1`)
  - JSON request/response handling
  - timeout via AbortController
  - request cancellation via caller signal
  - auth token injection (`authTokenProvider`) without SDK coupling
  - structured `ApiError` mapping
- Backend error contract preserved: `{ error: { code, message, requestId } }`.
- Feature-specific API functions/hooks/schemas belong in `src/features/<name>/api|hooks|schemas`.
- The workspace access check calls `GET /api/v1/me`. M5 feature screens add no business API calls.

## Server state vs client state
- **TanStack Query** owns server state: caching, retries, invalidation, request dedupe.
- **Zustand** owns local/client UI state only (e.g. selected filters/preferences).
- Never store API responses, auth tokens, passwords, or subscription authority in Zustand.
- Query keys are scoped as `workspace -> userId -> companyId -> feature -> filters` to avoid cross-session stale data.
- Logout cancels and removes protected query data and removes protected navigation.

## Authentication integration
- The official Clerk Android SDK manages session restoration and secure credential storage.
- Mobile sends Clerk bearer credentials to ShopScan `/api/v1`. ShopScan derives tenant and permissions.
- The workspace feature obtains the token through the Clerk bridge and passes it to the API client.
- Handle `401` (sign-in), `403` (org/permission), `402` (subscription required), `503` (not configured) per backend contract.

## Security principles
- Treat mobile config/storage as publicly inspectable; no server secrets.
- Clerk owns sensitive credential storage.
- Do not log secrets/tokens/PII.
- Keep tenant/permission/subscription enforcement on backend.
- Validate external API payloads with Zod before trusting in UI/business logic.

## M13 references

See the [M13 audit](M13_AUDIT_REPORT.md), [session and cache lifecycle](SESSION_AND_CACHE_LIFECYCLE.md) and [production readiness checklist](PRODUCTION_READINESS_CHECKLIST.md).
