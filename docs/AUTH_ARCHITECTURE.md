# M4 authentication architecture

StoreScan Mobile uses the official Clerk Android SDK with Clerk-hosted sign-in and sign-up. Clerk renders account forms, email verification, and other challenges enabled on the StoreScan instance. The mobile auth screens start the corresponding hosted flow and wait for Clerk to activate a session. The hosted flow reports completion or cancellation. Individual factors, including email verification, stay inside Account Portal and have no separate native progress event.

The Android SDK receives and validates the Account Portal callback through its own activity. React Native receives session identity and the result of the auth operation. Clerk owns credential persistence via its native storage. The app requests short-lived session bearer tokens through the protected transport and keeps the token out of app state, query data, and browser URLs. Its Java-only Android module keeps the SDK's Kotlin metadata outside the app's Kotlin compilation classpath. The iOS target displays the unavailable state until an iOS integration is added.

`useAppAccess` waits for Clerk to restore its client, verifies the current session, and delegates workspace evaluation. React Navigation adds the protected main tabs after access checks pass. [Navigation architecture](NAVIGATION_ARCHITECTURE.md) Account changes invalidate in-flight checks and discard protected queries. A workspace check in progress blocks entry to protected screens.

Sign-out removes protected navigation immediately, cancels and removes protected queries, and calls Clerk's device sign-out operation. The Clerk SDK handles revocation and local credential removal. Native offline behavior remains an owner verification case. If local sign-out cannot be confirmed, the app stays locked and offers a retry. Theme preferences continue to use their existing storage.

See [Clerk Android setup](CLERK_ANDROID_SETUP.md), [workspace access](WORKSPACE_ACCESS.md), and [Clerk's hosted Android authentication guide](https://clerk.com/docs/android/guides/account-portal/hosted-auth).

M12 extends the installed Clerk snapshot with optional first/last name, a verified primary email and an approved profile image. Its membership adapter provides the role slug when exactly one company membership is verified. These values are used only within the M4 verified workspace context. Settings confirmation delegates to the existing sign-out lifecycle. [Settings architecture](SETTINGS_ARCHITECTURE.md)

M13 adds scope cancellation, concurrent token retrieval and active organization change events. [Session and cache lifecycle](SESSION_AND_CACHE_LIFECYCLE.md)
