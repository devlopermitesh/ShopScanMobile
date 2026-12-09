# Clerk Android setup

StoreScan uses React Native Community CLI and `com.clerk:clerk-android-api:1.5.1`. The `android/clerkbridge` module compiles as Java 17 and accesses the SDK's published JVM API. The app keeps its existing React Native, Android Gradle plugin, Kotlin, SDK and NDK versions. The Android runtime aligns OkHttp's companion artifacts to the SDK's version. The SDK AAR provides the `clerk://com.storescanmobile.callback` callback receiver.

1. Use the same Clerk instance as the target ShopScan deployment. Enable Native API and register Android package `com.storescanmobile` for the build. Configure signing fingerprints and production provider credentials where required by the enabled strategies.
2. Keep Organizations enabled and membership optional so a newly verified account can establish a session with zero organizations. Keep automatic organization creation off. StoreScan's authenticated backend still requires exactly one active organization before granting workspace access. [Clerk organization settings](https://clerk.com/docs/guides/organizations/configure)
3. Select the environment file for the target ShopScan deployment and rebuild the native app. Use a `pk_test_` key with the matching development backend, or a `pk_live_` key with the approved production backend. Both use an HTTPS API root ending in `/api/v1`. See [native build configuration](#native-build-configuration).
4. Confirm in an authorized Android build that Clerk Account Portal opens for both actions, verifies the configured factors, and returns to StoreScan. Background and restart the app to confirm native session restoration. Verify sign-out online and offline, including protected data removal and preserved theme preference.

Jest exercises the app using mocked Clerk sessions and API responses. The Java bridge was compiled against the published Clerk and React Native classes without invoking Gradle. End-to-end verification still requires an Android build, the configured Clerk instance, and authorized existing and new test accounts.

See [Clerk Android configuration](https://clerk.com/docs/android/reference/native-mobile/configuration) and [hosted authentication](https://clerk.com/docs/android/guides/account-portal/hosted-auth).

## Native build configuration

Use Node 24 and install the pinned native dependency from the repository root.

```sh
npm install --save-exact react-native-config@1.7.2
```

Commit the generated `package-lock.json` change with `package.json` so GitHub Actions can use `npm ci`. React Native 0.88.1 autolinks the module on Android and with CocoaPods on iOS. The Android app enables `BuildConfig` and resource values under `com.storescanmobile` and keeps the reflected class if R8 minification is enabled. The installed React Native Gradle plugin enables `BuildConfig` for React libraries and uses AGP 9.2.1 with the Gradle 9.4.1 wrapper and JDK 17. [Dependency release](https://github.com/react-native-config/react-native-config/releases/tag/v1.7.2) [Android integration](https://github.com/react-native-config/react-native-config/blob/v1.7.2/README.md#android) [AGP compatibility](https://developer.android.com/build/releases/agp-9-2-0-release-notes)

| File | Intended use | Required values |
| --- | --- | --- |
| `.env.example` | Tracked template and list of public keys | Empty placeholders for API and Clerk values |
| `.env` | Default when `ENVFILE` is unset | Use the development/internal values below for ordinary local debug builds |
| `.env.development` | Explicit local development and signed internal APKs | `APP_ENV=development`, `APP_DISTRIBUTION=internal`, matching HTTPS API root and `pk_test_` key |
| `.env.production` | Explicit local Play AABs | `APP_ENV=production`, `APP_DISTRIBUTION=play`, approved production HTTPS API root and matching `pk_live_` key, `WEB_SETUP_HANDOFF_ENABLED=false` |

Keep existing environment files and fill in the missing values locally. On a fresh checkout, create starter files without replacing any existing ones.

```sh
[ -e .env ] || cp .env.example .env
[ -e .env.development ] || cp .env.example .env.development
[ -e .env.production ] || sed -e 's/^APP_ENV=development$/APP_ENV=production/' \
  -e 's/^APP_DISTRIBUTION=internal$/APP_DISTRIBUTION=play/' .env.example > .env.production
```

Use one single-line `KEY=value` assignment per setting. The files support blank lines, full-line comments and optional quotes around public values. `ENVFILE` accepts repository-relative or absolute paths. Clear conflicting public app keys exported in your shell and remove legacy Gradle env-file selectors. API credentials, Clerk secret keys, signing passwords, keystores and Play service account JSON belong in their existing private stores. Native configuration is recoverable from shipped binaries. [Release credentials](RELEASE_SIGNING.md)

The API timeout defaults to 15,000 ms and accepts integers from 1 to 60,000 ms. The website setup handoff is opt-in for nonproduction internal builds with the approved website origin and `/app/billing/start`. The runtime requires a verified workspace for protected navigation and keeps the backend in charge of access.

### Android debug

Start Metro from the repository root in one terminal. In a second terminal, run the app with the default file or select the development file explicitly.

```sh
npm start
```

```sh
npm run android
# Or select the development file explicitly.
ENVFILE=.env.development npm run android
```

### Android signed internal APK

Use the existing upload signing configuration, and configure the matching Clerk test instance for the release signing fingerprint. Set the desired version properties through the established signing and release setup. [Signing and Clerk fingerprints](RELEASE_SIGNING.md)

```sh
ENVFILE=.env.development node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/app-env.mjs check internal
(cd android && ENVFILE=.env.development ./gradlew :app:assembleRelease --no-configuration-cache)
```

The output is `android/app/build/outputs/apk/release/app-release.apk`. Signed production AAB and GitHub release commands are in the [Play deployment guide](GOOGLE_PLAY_DEPLOYMENT.md).

### iOS

On a Mac, install the pod after updating npm dependencies. The normal React Native iOS command uses `.env`. To select another file explicitly, pass `ENVFILE` as an Xcode build setting.

```sh
bundle install
(cd ios && bundle exec pod install)
npm run ios
```

```sh
xcodebuild -workspace ios/StoreScanMobile.xcworkspace -scheme StoreScanMobile \
  -configuration Debug -destination 'generic/platform=iOS Simulator' \
  ENVFILE=.env.development build
```

This preserves iOS configuration loading through CocoaPods. The existing Clerk bridge supports Android.

### Check configuration safely

```sh
ENVFILE=.env.development node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/app-env.mjs check internal
ENVFILE=.env.production bash scripts/validate-release-config.sh play
```

The validator prints only the environment, distribution, Clerk key mode and handoff availability. Gradle checks the parsed native values against the selected file and prints the same summary. Rebuild and reinstall after changing a file. Metro reloads JavaScript independently of the installed native configuration.

On a device, confirm the expected Clerk instance can sign in and that a verified workspace opens. For a Play build, confirm the website setup button is absent. **StoreScan configuration problem** identifies missing or invalid embedded configuration before sign-in. **Could not check workspace access** points to the Clerk session or workspace access flow after configuration has passed. Share validator field names and safe request IDs during troubleshooting.
