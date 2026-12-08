# StoreScan Android CI and release architecture

| Workflow/job | Trigger and access | Output |
| --- | --- | --- |
| [CI](../.github/workflows/ci.yml) | Push to main, PR targeting main, or a call from the release workflow. Checks the event commit, with superseded ordinary CI runs cancelled. | `npm ci`, TypeScript, ESLint and Jest with coverage. Coverage is retained for seven days when available. |
| [Android release](../.github/workflows/android-release.yml) validation | Manual dispatch from `refs/heads/main`. Checks version inputs and requires a committed Android Gemfile lock when deployment is selected. | Read-only release preflight and reusable CI for the exact dispatch commit. |
| Android build | Successful preflight and CI, followed by the protected `android-signing` environment. | One signed and verified AAB, its SHA-256 file and `release-manifest.json`. Artifact retention is seven days. |
| Internal deploy | Explicit deployment selection and successful build, followed by `google-play-internal` approval. | Same-run artifact ID and independent build checksum are checked before Fastlane receives credentials. Fastlane uploads the same AAB to the Internal Testing track. |
| [Notion activity reporter](../.github/workflows/report-notion.yml) | Optional reporting for main pushes and manual Android releases from main, including skipped stages where GitHub makes them observable. | Best-effort CI, Build and Deploy records with actual dependency results, optional timing and a run link. Pull request runs skip reporting. |

Ordinary CI uses Node 24, which satisfies the package's Node >=22.11.0 requirement. The project has no formatting-check or postinstall script. Android release uses Temurin 17, the Gradle 9.4.1 wrapper and the existing React Native 0.88.1 setup. The installed RN Gradle plugin declares AGP 9.2.1 and Kotlin 2.2.0. SDK setup reads compile SDK 37, build tools 37.0.0 and NDK 27.1.12297006 from the checked-out `android/build.gradle`. The installed SDK identifies API 37 as `platforms;android-37.0`, and existing Android build metadata uses SDK CMake 3.22.1. Existing target SDK 36 and min SDK 24 stay in Gradle. Local and GitHub deployment use Ruby 3.3.14, Bundler 2.5.22 and Fastlane 2.242.0. [AGP 9.2 compatibility](https://developer.android.com/build/releases/agp-9-2-0-release-notes) [Fastlane toolchain setup](FASTLANE_SETUP.md) [Ruby 3.3.14 runner binaries](https://github.com/ruby/ruby-builder/releases/tag/ruby-3.3.14)

GitHub Actions uses immutable action commits from upstream releases. npm tarballs and Gradle dependencies are cached. The build disables Gradle configuration and build-output caches while signing. The key exists in a private runner temporary directory for one shell step. The service account exists in a private temporary file for one Fastlane call. Public build variables go through the existing Babel allowlist. The deployment job installs locked Ruby dependencies and needs neither Android SDK setup nor Node dependency installation.

The release pins Google bundletool 1.18.3 and verifies the publisher's SHA-256 before executing the tool. Bundletool checks bundle structure and reads package/version information. Java verifies signed JAR entries against the pinned upload certificate. Deployment verifies the copied file against the build job's SHA-256, the checksum file and the manifest's package, version, commit and run. [Google bundletool release asset and digest](https://github.com/google/bundletool/releases/expanded_assets/1.18.3)

Release concurrency is shared with cancellation disabled. GitHub can replace an older pending run when another run queues. The owner should dispatch releases in order, one at a time.

The reusable reporter validates the existing Notion data source schema and upserts by repository, run ID, attempt and job. The release quality call allows the read permission needed by its reusable CI definition. Its actual quality job limits the token to contents read, and its internal reporter runs only on pushes. Separate reporters handle manual release job results. [Notion permissions, schema and retry behavior](NOTION_DEVOPS_SETUP.md)

## Repository and acceptance record

Reviewed the existing Android manifest and build/linking setup, version defaults, npm lock and scripts, Babel and Jest configuration, and the local Fastlane template. The template's test, beta and deploy lanes were replaced by `deploy_internal`. The existing upload signing properties under the owner's Gradle User Home are preserved. The signing files and credentials themselves were checked through filesystem and Git metadata.

New files include the three workflow YAML files, the release validation and verification scripts and Java verifier under `scripts/`, configuration tests, the Fastlane input helper and README, and the five M14 documents. Existing changes are to `android/app/build.gradle`, `android/Gemfile`, `android/fastlane/Appfile`, `android/fastlane/Fastfile`, `.gitignore`, `AGENTS.md` and the root README. Android runtime and app feature code are outside the release changes.

M14 static configuration is in the workspace. The owner sets up a GitHub repository and protected environments, generates and checks in `android/Gemfile.lock`, and performs the first build-only run. Actual Gradle signing, runner SDK setup, Play track edits, test results and device behavior remain owner acceptance checks. [Owner release sequence](GOOGLE_PLAY_DEPLOYMENT.md)

The fixture tests cover version and signing inputs, credential-source selection, artifact path and checksum failures, release job conditions and Notion reporting. Test execution remains with the owner. [Notion verification](NOTION_DEVOPS_SETUP.md#first-authorized-verification)
