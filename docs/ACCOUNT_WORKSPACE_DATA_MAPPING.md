# M12 account and workspace data mapping

## Account and company

| Display information | Verified source |
| --- | --- |
| Account name | First and last names from the active Clerk Android SDK user in the existing native snapshot. |
| Primary email | `User.getPrimaryEmailAddress()` when Clerk supplies a `VERIFIED` verification status. |
| Profile image | Clerk profile image flag and a trusted HTTPS Clerk image host. The UI falls back to initials or a generic user icon. |
| Role | The role slug from the single verified membership. `org:admin`, `org:member` and `org:viewer` display Administrator, Member and Viewer. An unknown or absent slug has no label. |
| Company name and timezone | Existing authenticated `GET /api/v1/me` company record from the M4 check. |
| Permission decisions | `/me.permissions` and verified entitlement, kept separate from the display role. |
| Installed version | Android package metadata for the installed package. `versionName` and package version code come from PackageManager. |

The workspace check matches the backend user ID to the active Clerk identity and uses the verified organization for the bearer token. Profile and entitlement display data live in the verified navigation context only for the authorized scope. Internal IDs, billing credentials and report data stay out of the settings presentation and preference store.

## Subscription fields

`GET /api/v1/me` supplies `hasAccess`, `status`, nullable `planId`, `trialEndsAt`, `currentPeriodEnd`, source and the verified capability fields including `limits.stores` and `features.customChannels`. Settings keeps the lifecycle label separate from effective access. Backend access can continue through the current period for a cancelled subscription or a grace window for a past-due subscription.

| Lifecycle value | Label |
| --- | --- |
| `NONE` | No subscription |
| `PENDING` | Pending |
| `TRIALING` | Trial |
| `ACTIVE` | Active |
| `PAST_DUE` | Past due |
| `CANCELED` | Cancelled |
| `EXPIRED` | Expired |
| `PAUSED` | Paused |
| Unknown | Status unavailable |

Dates are formatted in the company timezone with a UTC fallback. Current period end describes the subscription period. A plan ID is an internal identifier. The capability contract supplies an integer store limit with zero representing the actual value. The API exposes no unlimited flag and the cursor-paged store list exposes no company-wide total. Settings shows the limit with no usage bar. Custom channels are displayed as included or unavailable based on the plan capability. Report export depends on workspace entitlement and the signed-in user’s separate report permission.

## Unsupported fields and distribution

The mobile read endpoints expose no report email, verified plan display name, live price, billing interval, next charge, payment history or billing email. Company Information and Subscription use the available verified fields. There is no separate billing route because the only relevant field from this contract is the subscription period.

Support and legal destinations are deployment configuration. `SETTINGS_SUPPORT_URL`, `SETTINGS_PRIVACY_URL` and `SETTINGS_TERMS_URL` are optional public values and must point to reviewed informational pages. Support also accepts a plain `mailto:` address. The ShopScan repository’s privacy and terms pages are drafts and are not defaults. The existing M4 Play/internal setup policy remains the sole website billing handoff. Settings adds no payment destination. Account deletion requires a separate verified product flow before any applicable release acceptance.
