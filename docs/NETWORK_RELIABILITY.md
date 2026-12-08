# Network reliability

The protected JSON transport validates the destination and then applies a request deadline with the TanStack or caller cancellation signal. File requests include credential retrieval and native I/O in the deadline. The default is 15 seconds, configurable up to 60 seconds. Native file I/O also has connect/read limits and a bounded response reader. Completion clears JS timers and listeners. An abandoned native token lookup cannot send a delayed authenticated request through the JS transport.

| Result | Handling |
| --- | --- |
| 401 or 402 from a protected endpoint | Close the scope and run one centralized workspace recheck. If `/me` succeeds after the denial, the user explicitly checks again to resume. |
| 403 in `/me` or required analytics | Access denied through the workspace gate. |
| 403 from optional channels, QR and reports | Hide or disable the affected feature. |
| 404 | Resource unavailable. The app makes no inference about another tenant. |
| 400, 429, invalid response or cancellation | No automatic retry. Rate-limited users can retry after the server's limit window. |
| Network failure, deadline or 5xx | Up to two TanStack retries for queries using temporary-failure policy. |
| User-triggered file publication | No automatic retry. The user sees success after native publication. |

The backend does not currently expose a verified mobile `Retry-After` policy. The app leaves 429 responses to explicit retry. An authentication denial is not a transport retry. One Clerk token flight serves overlapping calls in a verified scope. A later account or access scope starts a new flight.

NetInfo drives online state from the auth lifecycle. Reconnect initiates access revalidation before resuming feature queries. Foreground performs the same gate check. Cold start and revalidation require current workspace authorization. An already verified foreground session may show matching in-memory results offline with an offline label. QR and report downloads require connectivity. [Owner offline scenarios](MANUAL_REGRESSION_TEST_PLAN.md)
