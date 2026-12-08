# M13 owner verification plan

All scenarios are pending. Use an owner-managed Android build, authorized test accounts and a non-production ShopScan workspace. Exercise public QR redirects only with dedicated test links whose scan records can be inspected separately. Record device model, Android version, build variant, account role and the expected/observed result. Keep sample logs free of credentials, private URLs and complete report contents.

## Owner commands

In the project root, the owner can run `npm test -- --runInBand`. Use `npm start` and `npm run android` for the debug device workflow. After setting reviewed release configuration, use the Android Studio or established owner signing workflow to build and inspect the release artifact. The source release configuration intentionally leaves the signing key unspecified.

## Security, lifecycle and network

| Scenario | Procedure | Expected result |
| --- | --- | --- |
| Clean start | Launch with no Clerk session. Cancel hosted sign-in once, then sign in. Repeat registration with configured verification. | Login remains until the SDK completes, then verified workspace opens Overview. |
| Warm start and expiry | Background and return. Force a session expiration or revocation in the controlled Clerk instance. Repeat while loading analytics. | One verification per transition. Old content closes and auth/recovery state reflects the verified result. |
| Membership and subscription | Try zero and multiple memberships, a mismatched active organization, missing `reports:read`, pending billing and lost entitlement. | Each gate is distinct. Protected routes remain closed. Play exposes informational billing only. |
| Account and role transition | Open Store Details or Links with one account, start a slow query, then revoke access or switch accounts. Use another user from the same company and another company where available. | Previous account, company, selected resource and file jobs disappear. Late responses never replace new content. |
| Foreground and reconnect | In an established session, switch to airplane mode. Observe same-filter cache labels. Change filters, reconnect and return to foreground during a delayed `/me`. | New filter data waits for network, scopes remain closed during revalidation and rechecks coalesce. An offline cold start never bypasses the gate. |
| Auth/HTTP behavior | Use the controlled staging service to exercise 401, 402, analytics 403, QR/report 403, 404, 429, 503, malformed JSON and timeout. Check request counts and diagnostic fields. | Scope-level denials gate the app. Optional permissions remain local. Temporary retries are bounded. Stale or malformed payloads never appear as zero or a different selection. |
| Origin protections | Inspect release config and exercise controlled JSON and binary redirect responses. Record whether a follow-up request reached the redirect destination using owner tooling. | The app refuses the response. No follow-up with the bearer reaches the destination. |
| Sign-out | Sign out with cached charts, a non-default theme, an open sheet and pending file/network work. Repeat offline and with a simulated Clerk failure. | Protected screens close immediately. Verified sign-out returns to login. Failure stays locked with retry. Theme and published exports survive. |
| Android package | Inspect final certificate, debuggable flag, TLS settings, exported activities, SDK callback, data extraction rules, permissions and device-transfer behavior. | Settings and auth remain available according to policy. Restored data cannot authenticate the app on a new device. |

## Feature and accessibility regression

| Feature | Procedure and expected behavior |
| --- | --- |
| Overview | Compare Human scans and Raw hits with an authorized backend fixture. Switch presets and dates. Zero, empty and missing series remain distinct. Pull refresh repeatedly and confirm one current request per key. |
| Stores | Search quickly, clear search, change sort and paginate to the limit. Verify result identity, no duplicate pages and current filter labels. Open a store, use Back and confirm stack behavior. |
| Store Details | Open from Overview, Stores and Links. Check inherited IDs/filters, subsequent local edits, historical channels, vanished stores and back navigation to the originating stack. |
| Channel Analytics | Open a dynamic active and historical channel through Overview and Store Details. Verify series, metadata, date selection and unavailable channels. |
| Store Comparison | Compare distinct stores, swap sides and rapidly change the selected store or time window. Verify per-side data, human/raw separation, aligned channels and same-period selection. |
| Links | Expand groups, search and filter, inspect active/paused/archived records, open preview and share with permission. No preview loads the public redirect. Compare full clipboard values and verify Android 13+ sensitive clipboard display. |
| Settings | Validate profile, company, subscription, theme and sign-out. Test approved informational links, role-limited report options and the absence of Component Preview. |
| Accessibility | Use TalkBack, largest practical font scale, dark/light themes and reduced motion. Navigate tabs, charts, QR groups, pickers, retry actions and bottom sheets. Verify names, selection, focus order, dialog dismissal, readable states and touch targets. |
| Error recovery | Exercise a controlled unexpected render failure in an owner debug fixture. Confirm the safe fallback, announcement and retry through workspace verification. |

## File and performance verification

- Save valid PNG, SVG and CSV on Android 10+ and inspect names, format, expected dates and contents in shared Downloads. Confirm older Android remains usable with file export unavailable.
- Try a wrong MIME, expired authorization, an oversized response, a formula-like stored value, low storage, repeated taps, cancellation during download and sign-out during file publication. Confirm no success message or partial row when publication fails. Export one completed file and confirm logout leaves it visible.
- Measure cold and warm startup, foreground recovery, 200-result Links scrolling, multi-page leaderboard, longest supported chart range, dynamic channels and repeated export/preview. Compare like-for-like builds, record request counts and peak/recovered memory, and review JS/UI frame timing. Keep the production asset and backend acceptance runs separate from debug profiling.
