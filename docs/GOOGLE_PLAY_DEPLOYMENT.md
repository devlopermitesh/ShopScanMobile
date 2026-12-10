# Google Play Internal Testing deployment

StoreScan uses `com.storescanmobile` and builds one signed Android App Bundle per release run. The owner reported that the package is registered. First-upload readiness and service-account permissions require confirmation in Play Console.

## Play Console prerequisites

1. Enable the Google Play Developer API in the Google Cloud project used by the existing service account. Invite the service account email under **Users and permissions** in Play Console. Limit access to StoreScan and testing-track releases. A separate developer-account-to-cloud-project link is unnecessary. [Google Play Developer API setup](https://developers.google.com/android-publisher/getting_started)
2. Complete Play App Signing setup and check the upload and app-signing certificates under **App integrity**. Confirm that Play received the first AAB. Upload the first verified bundle manually in Play Console if it has not been accepted yet. [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756) [Fastlane Supply setup](https://docs.fastlane.tools/actions/supply/)
3. Confirm the app supports completed internal-track releases before using the default release status. Use draft mode when the listing still requires it. Set up the Internal Testing tester list and opt-in link. Confirm Clerk configuration for the selected build profile and sign-in on the Play-installed app before expanding tester access. [Signing and Clerk fingerprints](RELEASE_SIGNING.md)

## Owner-triggered GitHub release

1. Configure `android-signing` for the selected build profile and commit the npm lockfile updated by installing `react-native-config`. For deployment, also configure `google-play-internal` and commit the generated `android/Gemfile.lock`. Ensure the workflows and chosen release commit are on the protected `main` branch. [GitHub setup](GITHUB_SECRETS_SETUP.md) [Native dependency setup](CLERK_ANDROID_SETUP.md#native-build-configuration) [Fastlane lockfile setup](FASTLANE_SETUP.md)
2. In GitHub select **Actions → Android release → Run workflow**, choose `main`, and select `internal` for the development backend and Clerk `pk_test_` key or `production` for the production backend and `pk_live_` key. Enter the version name and an unused positive version code up to `2100000000`. Use a code higher than releases that a corrective update must supersede. Play Console is the source of truth for used codes. [Android versioning](https://developer.android.com/studio/publish/versioning)
3. Keep **Upload to Google Play Internal Testing** off for Build Only with either profile. Approve the signing environment after quality checks. Download the verified AAB, checksum and manifest from the run. Build Only also prepares the artifact for a manual initial upload.
4. Turn on **Upload to Google Play Internal Testing** when Play is ready. Enter optional release notes. Approve both protected environments at their corresponding jobs. The deployment downloads the already verified AAB from that run and uploads to the Internal Testing track. Production-track deployment remains disabled.
5. Confirm the actual Internal Testing release state in Play Console. A successful upload confirms the Play edit was accepted. Drafts need completion and tester availability needs separate verification.

When configured, Notion records the CI, Build and Deploy job results. A Build Only run records Deploy as Skipped. An accepted upload records Draft or Completed according to the status used by Fastlane. [Notion activity setup](NOTION_DEVOPS_SETUP.md)

The equivalent owner CLI command dispatches Build Only with the internal profile. Use an unused version code and set `deploy_to_internal_testing=true` when you intend to upload to Internal Testing.

```sh
gh workflow run android-release.yml --ref main \
  -f version_name=1.0.1 -f version_code=2 -f build_profile=internal \
  -f deploy_to_internal_testing=false
```

## Owner local build and verification

From the repository root, configure `.env.production` with the approved HTTPS API root and matching production Clerk publishable key. Set `APP_ENV=production`, `APP_DISTRIBUTION=play` and `WEB_SETUP_HANDOFF_ENABLED=false` in that file. Use the existing local Gradle signing configuration, replace the example version and supply the upload fingerprint. [Native build configuration](CLERK_ANDROID_SETUP.md#native-build-configuration) [Release signing](RELEASE_SIGNING.md)

```bash
export ANDROID_UPLOAD_CERT_SHA256='<Play upload certificate SHA-256>'
export RELEASE_VERSION_NAME=1.0.1 RELEASE_VERSION_CODE=2
export ORG_GRADLE_PROJECT_STORESCAN_RELEASE_VERSION_NAME="$RELEASE_VERSION_NAME"
export ORG_GRADLE_PROJECT_STORESCAN_RELEASE_VERSION_CODE="$RELEASE_VERSION_CODE"

bash scripts/validate-release-config.sh version
ENVFILE=.env.production bash scripts/validate-release-config.sh play
npm ci
(cd android && ENVFILE=.env.production ./gradlew :app:bundleRelease --no-daemon --no-configuration-cache --no-build-cache)
mkdir -p android/release-artifacts
RELEASE_BUILD_PROFILE=production ENVFILE=.env.production bash scripts/verify-release-artifact.sh build \
  android/app/build/outputs/bundle/release/app-release.aab \
  "android/release-artifacts/$RELEASE_VERSION_CODE"
```

Use the verified artifact and existing local credential with the owner Fastlane command.

```bash
(cd android && RBENV_VERSION=3.3.14 bundle exec fastlane android deploy_internal \
  "aab:release-artifacts/$RELEASE_VERSION_CODE/storescan-android-$RELEASE_VERSION_NAME-$RELEASE_VERSION_CODE.aab" \
  credentials:local)
```

## Release recovery

- A signing failure calls for checking the upload key file, alias, passwords and expected certificate. Use the same existing upload key and review the failed job before dispatching again.
- A missing or altered artifact blocks upload. Dispatch a new Build Only run if the artifact expired or the build needs correction.
- A duplicate version code, API permission denial or draft/completed state conflict calls for checking Play Console and correcting the configuration. Inspect whether Play already accepted an ambiguous upload before retrying.
- Use previously verified source where appropriate for corrections and assign a higher unused version code. Rebuild and verify the corrective AAB and deploy it to Internal Testing. Check the M13 release blockers and run the owner Android regression plan before any broader release. [Production readiness](PRODUCTION_READINESS_CHECKLIST.md)
