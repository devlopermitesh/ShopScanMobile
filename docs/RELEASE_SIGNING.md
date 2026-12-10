# StoreScan release signing

The existing local upload key is `android/app/storescan-upload.keystore`. The local configuration uses the existing Gradle property names and the alias `storescan-upload`. The current application ID is `com.storescanmobile` and the source defaults remain version name `1.0` and version code `1`.

Configure local signing in the owner's protected `~/.gradle/gradle.properties`. The relative file path is resolved from `android/app`. Use the actual passwords in the protected local file.

```properties
STORESCAN_UPLOAD_STORE_FILE=storescan-upload.keystore
STORESCAN_UPLOAD_KEY_ALIAS=storescan-upload
STORESCAN_UPLOAD_STORE_PASSWORD=<store-password>
STORESCAN_UPLOAD_KEY_PASSWORD=<key-password>
```

A release build requires a readable upload keystore, the expected alias and both passwords. Gradle receives the same property names in CI through `ORG_GRADLE_PROJECT_…` variables. Missing or invalid credentials fail the release before an artifact can be published. Debug retains its development keystore and runs without these credentials.

## Credential findings

Both the upload keystore and `android/playstorecredential.json` are present and ignored. Neither path appears in the current index or in reachable local Git history. `.env` and `android/local.properties` are also ignored and untracked. The checked-in debug keystore is intentional. The inspected local credential files had file mode `0664`. Restrict access to your account if your filesystem supports Unix permissions.

```bash
chmod 600 android/playstorecredential.json android/app/storescan-upload.keystore
chmod 600 ~/.gradle/gradle.properties
git check-ignore -v -- android/playstorecredential.json android/app/storescan-upload.keystore
git ls-files -- android/playstorecredential.json android/app/storescan-upload.keystore
```

If either file ever becomes tracked, `git rm --cached -- <path>` removes it from the index while keeping the local file. Review the exposed history with the repository owner. Revoke and replace an exposed Play service account key through Google Cloud. For an exposed upload key, use Google Play's upload-key reset process and coordinate the stored certificate and secrets. [Play App Signing and upload-key recovery](https://support.google.com/googleplay/android-developer/answer/9842756)

## Certificate identities

| Identity | Purpose |
| --- | --- |
| Debug certificate | Identifies a locally installed debug app and its Clerk development registration. |
| Upload certificate | Identifies the owner-signed AAB to Google Play. CI compares the bundle signer against this SHA-256 fingerprint. |
| Play App Signing certificate | Google Play signs distributed APKs with this key. Register this certificate's SHA-256 for the Play-installed `com.storescanmobile` app in the Clerk instance used by the selected build profile. |

Use the **Upload key certificate** SHA-256 listed under Play Console **App integrity**. The following owner command can independently display the upload certificate's public fingerprint and will prompt for the keystore password.

```bash
keytool -list -v -keystore android/app/storescan-upload.keystore -alias storescan-upload
```

Configure the hosted callback `clerk://com.storescanmobile.callback` in the selected Clerk instance. The production build profile uses the production instance. Complete these owner checks prior to installing from Play. [Clerk Android production setup](https://clerk.com/docs/guides/development/deployment/production)
