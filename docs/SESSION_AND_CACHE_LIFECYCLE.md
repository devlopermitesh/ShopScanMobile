# Session and cache lifecycle

1. Restore Clerk and resolve the active session and single membership. Activate the matched organization when necessary. Check `/api/v1/me` with zero stale time and validate its payload against the active user.
2. Open a verified in-memory scope only when both permission and entitlement allow access. The scope owns its abort controller and concurrent fresh-token lookup. Protected route parameters carry resource IDs or filter context.
3. Foreground, reconnect and explicit recheck close the scope and cancel in-flight workspace queries before checking. Clerk account/organization events close the previous scope. Pending or failed verification hides protected screens. A successful same-workspace check can reuse matching cache under regular freshness rules.
4. Logout, session or workspace change, confirmed denial and changed permissions or timezone cancel and remove the protected cache prefix. Account and workspace cleanup reset dashboard filters. The explicit theme preference remains in AsyncStorage. An incomplete sign-out keeps the process locked across navigation recovery until native sign-out succeeds.
5. Obsolete asynchronous checks cannot publish a new workspace because the gate checks its generation. Query cancellation and the scope guard prevent previous-session requests from repopulating a live account. Native file jobs listen for scope cancellation. Completed exports remain user files.

| Cache | Identity after workspace prefix | Freshness | Inactive retention |
| --- | --- | --- | --- |
| Workspace verification | User ID and `me` | Zero | 15 minutes, removed on invalidation of the account |
| Overview | User, company and canonical filters | 30 seconds | 15 minutes |
| Leaderboard and analytics details | User, company, resource and selection | 60 seconds | 15 minutes |
| Compare picker | User, company and debounced search | 2 minutes | 15 minutes |
| Active channels | User and company | 5 minutes | 15 minutes |
| QR list | User, company and search/channel selection | 2 minutes | 15 minutes |
| QR image | User, company and QR ID | 2 minutes | Zero after last observer |

Comparison uses ordered left/right identifiers. Pagination cursors remain page parameters. Guards use `skipToken` for invalid identities, requests or permissions. There is no previous-filter placeholder data or persistent protected cache. A same-key stale result can appear with the relevant refresh or offline label while that scope is still verified. [Analytics caching](ANALYTICS_CACHING_STRATEGY.md)
