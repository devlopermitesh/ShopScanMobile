# Clerk Android setup

StoreScan uses React Native Community CLI and `com.clerk:clerk-android-api:1.5.1`. The `android/clerkbridge` module compiles as Java 17 and accesses the SDK's published JVM API. The app keeps its existing React Native, Android Gradle plugin, Kotlin, SDK and NDK versions. The Android runtime aligns OkHttp's companion artifacts to the SDK's version. The SDK AAR provides the `clerk://com.storescanmobile.callback` callback receiver.

1. Use the same Clerk instance as the target ShopScan deployment. Enable Native API and register Android package `com.storescanmobile` for the build. Configure signing fingerprints and production provider credentials where required by the enabled strategies.
2. Keep Organizations enabled and membership optional so a newly verified account can establish a session with zero organizations. Keep automatic organization creation off. StoreScan's authenticated backend still requires exactly one active organization before granting workspace access. [Clerk organization settings](https://clerk.com/docs/guides/organizations/configure)
3. Copy `.env.example` to `.env`. Set `CLERK_PUBLISHABLE_KEY` to the matching `pk_…` key and `API_BASE_URL` to the matching HTTPS API root ending in `/api/v1`. Shell variables take priority over the file. Restart Metro with `--reset-cache` after environment changes and regenerate bundled builds. Only the public variables allowlisted in Babel enter the JavaScript bundle.
4. Confirm in an authorized Android build that Clerk Account Portal opens for both actions, verifies the configured factors, and returns to StoreScan. Background and restart the app to confirm native session restoration. Verify sign-out online and offline, including protected data removal and preserved theme preference.

Jest exercises the app using mocked Clerk sessions and API responses. The Java bridge was compiled against the published Clerk and React Native classes without invoking Gradle. End-to-end verification still requires an Android build, the configured Clerk instance, and authorized existing and new test accounts.

See [Clerk Android configuration](https://clerk.com/docs/android/reference/native-mobile/configuration) and [hosted authentication](https://clerk.com/docs/android/guides/account-portal/hosted-auth).
