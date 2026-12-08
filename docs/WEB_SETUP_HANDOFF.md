# Web workspace setup handoff

Users register and complete required verification in Clerk Account Portal. The mobile app checks the resulting session for an existing workspace. A verified user with zero organization memberships sees **Set up your business workspace**, **Check access again**, and **Sign out**.

Eligible builds open the existing setup entry point in the device browser. The deployed route returned a `307` to sign-in with its return URL preserved when checked without browser credentials. In the ShopScan source, the billing plan page redirects a signed-in user without an organization to the company setup page. The existing website collects business details, creates the Clerk organization, activates it, and handles plans, trials and Razorpay. The backend resolves the database company and processes signed Clerk and Razorpay webhooks. [Existing setup entry point](https://shopscan-beta.vercel.app/app/billing/start)

Clerk's Account Portal session transfer establishes the app session. The device browser can have a separate web session. If prompted, users sign in with the same StoreScan account. The handoff opens a plain HTTPS URL with no app credentials. On foreground or **Check access again**, the app refreshes the Clerk session and memberships, activates the single organization if needed, fetches a fresh token, and revalidates `GET /api/v1/me`. A browser redirect or checkout callback cannot grant access.

## Deployment configuration

| Variable | Default | Effect |
| --- | --- | --- |
| `WEB_APP_URL` | `https://shopscan-beta.vercel.app` | HTTPS website origin |
| `WEB_WORKSPACE_SETUP_PATH` | `/app/billing/start` | Existing ShopScan setup path |
| `WEB_SETUP_HANDOFF_ENABLED` | `false` | Enables the action for eligible internal builds |
| `APP_DISTRIBUTION` | `play` | Use `internal` for local or privately distributed non-Play builds |

For local or internal non-Play testing, set `APP_DISTRIBUTION=internal` and `WEB_SETUP_HANDOFF_ENABLED=true`. The subscription screen shows the action only if the account also has `billing:manage`. With the handoff disabled, the access screens explain the account state and offer an access check and sign-out.

## Google Play

Google Play's Payments policy covers links and sign-up flows that lead users to another payment method for digital subscriptions. External purchase navigation can require region-specific program enrollment, user disclosures, APIs and reporting. The app disables the website setup action for Play distributions, including internal Play testing tracks. Recheck the policy and the program requirements for the target markets before changing that gate. [Google Play Payments](https://support.google.com/googleplay/android-developer/answer/9858738) · [US external content links](https://support.google.com/googleplay/android-developer/answer/16470497) · [EEA external offers](https://support.google.com/googleplay/android-developer/answer/14372887)

## Authorized manual verification

- Sign in with an existing entitled account, reopen the app, and verify Home remains available after a fresh backend check.
- Sign up with a new account, complete required verification, and check that the initial state requires workspace setup.
- On an internal non-Play build, open setup, return before finishing, and confirm the setup state remains. Open setup again with the same account, create the company, and confirm mobile sees the new membership on return.
- Use authorized billing test fixtures for pending, active, trial, access-code and expired states. Confirm the app only opens Home with backend access and analytics permission.
- Repeat the missing-workspace and expired-entitlement checks with a Play-configured build, then test network failure and sign-out. Confirm the website action stays hidden and the app can recover with **Check access again**.

M12 Settings preserves the M4 setup handoff and adds no billing action. Its optional informational support and legal URLs come from `SETTINGS_SUPPORT_URL`, `SETTINGS_PRIVACY_URL` and `SETTINGS_TERMS_URL` at build time. Configure only reviewed published destinations. The repository privacy and terms template pages are drafts. [Account data and Play scope](ACCOUNT_WORKSPACE_DATA_MAPPING.md)
