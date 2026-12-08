# M4 workspace access

The app refreshes the current Clerk session and requests up to two organization memberships. A successful empty list gives `company_required`. More than one membership gives `permission_denied`. If the user has one organization, the app activates it when necessary and bypasses Clerk's token cache for the `GET /api/v1/me` request.

The API validates the active organization against its own current membership lookup, resolves the company from that organization, and derives permissions from the Clerk organization role. The app parses the actual response with Zod and matches its user ID to the current session. The authenticated tabs require `reports:read` and `entitlements.hasAccess`. The verified response includes the company ID, name and timezone, plan status, access source and periods. The app uses the server's access decision for trials, access codes, canceled subscriptions still within their valid period, and past-due grace periods.

| Result | Screen |
| --- | --- |
| Valid Clerk session with zero memberships | Workspace setup required |
| Single company with `PENDING` status and no entitlement | Subscription confirmation pending |
| Single company with no active entitlement | Workspace access unavailable |
| Multiple companies, missing `reports:read`, or API 403 | Workspace access denied |
| Network, tenant service, malformed response, or identity mismatch | Recoverable error |
| Valid identity, permission and entitlement | Authenticated tabs opening at Overview |

`PENDING` indicates a pending checkout or subscription confirmation in ShopScan. A Razorpay event or the browser returning to the app has no effect on access until `/me` reports an entitlement. A generic `UNAUTHORIZED` response cannot tell missing and inactive organizations apart, so the app uses a successful Clerk membership lookup for the setup screen.

TanStack Query uses `['workspace', userId, 'me']` with zero stale time, in-memory cache, and a fresh token per request. Temporary HTTP server and transport failures can retry twice. Confirmed permission or billing denials resolve without retry. The same verification runs after auth, on session restoration, on foregrounding or reconnecting with an existing session, and on **Check access again**. Organization activation precedes the query. Sign-out and session changes cancel protected requests and remove the workspace cache. No query data is persisted.

See the [backend API reference](BACKEND_API_REFERENCE.md) and [browser handoff](WEB_SETUP_HANDOFF.md).

M12 uses the existing verified `/me` result for the current company and subscription information. The same in-memory workspace snapshot makes display fields available to Settings and keeps `hasAccess` separate from the subscription lifecycle label. Report export requires `reports:export` and effective entitlement. A 403 from that report-only endpoint remains a Settings feature denial, while 401 or 402 goes through M4 revalidation. [Account data contract](ACCOUNT_WORKSPACE_DATA_MAPPING.md)

Permission or workspace identity changes clear the previous cache before reopening the app. [Session and cache lifecycle](SESSION_AND_CACHE_LIFECYCLE.md)
