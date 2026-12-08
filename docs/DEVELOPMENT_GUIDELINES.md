# Development Guidelines

## Principles
- Keep the app read-only and one-company scoped. No company switching, onboarding, payment, or management flows in mobile.
- Preserve existing splash/branding/startup behavior unless explicitly requested.
- Prefer small, typed, feature-owned modules. Avoid `any`, duplicate config, and circular deps.

## Add a new feature
1. Create `src/features/<name>/` with only needed subfolders (`screens`, `components`, `api`, `hooks`, `schemas`, `types`).
2. Keep domain logic inside the feature; export only intentional public items via `index.ts`.
3. Add route/constants/types in `src/navigation/` only when a real screen exists.
4. Use shared layers (`api`, `config`, `lib`, `theme`, `components`, `types`) via aliases.

## Add a screen
- Place screen in `src/features/<feature>/screens/`.
- Export from feature `index.ts`.
- Add route name in `navigation/routes.ts` and param type in `navigation/navigation.types.ts`.
- Register in `RootNavigator.tsx` (or a feature navigator) without moving the screen out of the feature.

## Add a reusable component
- Put cross-feature presentational components in `src/components/<ui|layout|charts|feedback|branding>/`.
- Keep business/domain logic out of shared components; pass data via props.

## Add a feature API function
- Put it in `src/features/<feature>/api/` and use `apiClient` from `@/api`.
- Use relative paths (base URL already includes `/api/v1`).
- Do not hardcode URLs or duplicate fetch logic.
- Handle `ApiError` codes (401/402/403/404/429/5xx) at the caller/UI boundary.

## Add an API response schema (Zod)
- Define schema in `src/features/<feature>/schemas/`.
- Parse/validate external responses before use; infer TS type with `z.infer` when appropriate.
- Do not fabricate backend fields; confirm against `docs/SHOPSCAN_BACKEND_API.md` or real backend response.

## Add a TanStack Query hook
- Put in `src/features/<feature>/hooks/`.
- Use `queryKeys`/workspace-scoped keys including user/company and filters.
- Use `queryConfig` defaults unless a feature has a documented reason.
- Server state stays in Query; do not mirror API payloads into Zustand.

## Add Zustand state
- Use Zustand only for local/client UI state (filters, view prefs, transient UI).
- Put shared store in `src/store/`; keep feature-local state local when possible.
- Never store tokens, passwords, API responses, analytics payloads, or subscription authority.

## Add configuration
- Add value to `src/config/env.config.ts` (or relevant config module) and export via `src/config/index.ts`.
- Document new env keys in `.env.example`.
- Keep secrets server-side; mobile env values are public.

## Import & dependency rules
- Use `@/*` alias for `src/*`.
- No circular deps; no feature-to-feature private imports.
- Shared layers must not depend on feature implementations.

## Verification (lightweight)
Run:
```sh
npm run typecheck
npm run lint
npm test -- --runInBand
```
Do not run emulator/Gradle/device installs unless requested.
