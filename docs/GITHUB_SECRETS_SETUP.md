# GitHub environments and secrets

Before publishing the workflows, create environments named `android-signing` and `google-play-internal` in the GitHub repository. Restrict each environment to the `main` branch. Require an owner or designated reviewer where the GitHub plan supports approvals. The environment settings enforce branch and approval restrictions independently of the workflow steps.

| Scope | Secret | Source |
| --- | --- | --- |
| `android-signing` | `ANDROID_KEYSTORE_BASE64` | Existing `android/app/storescan-upload.keystore` encoded as Base64 |
| `android-signing` | `ANDROID_KEYSTORE_PASSWORD` | Store password for that keystore |
| `android-signing` | `ANDROID_KEY_ALIAS` | `storescan-upload` |
| `android-signing` | `ANDROID_KEY_PASSWORD` | Password for the existing upload key |
| `google-play-internal` | `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Existing `android/playstorecredential.json` |
| Repository, optional | `NOTION_API_TOKEN` | Dedicated internal Notion integration token for CI/CD Activity |

Add the following under **Variables** on `android-signing`.

| Variable | Build profile | Value |
| --- | --- | --- |
| `INTERNAL_API_BASE_URL` | `internal` | Required HTTPS URL for the development backend, including `/api/v1` |
| `INTERNAL_CLERK_PUBLISHABLE_KEY` | `internal` | Required public Clerk development key beginning with `pk_test_` |
| `INTERNAL_CLERK_FRONTEND_API_URL` | `internal` | Required Clerk development Frontend API HTTPS origin for the same instance as the publishable key |
| `API_BASE_URL` | `production` | Required approved production HTTPS URL including `/api/v1` |
| `CLERK_PUBLISHABLE_KEY` | `production` | Required public production Clerk key beginning with `pk_live_` |
| `ANDROID_UPLOAD_CERT_SHA256` | Both | Required SHA-256 from the Play upload certificate, with or without colons |
| `WEB_APP_URL` | Both | Optional approved HTTPS website origin |
| `SETTINGS_SUPPORT_URL` | Both | Optional approved support HTTPS URL or support email link |
| `SETTINGS_PRIVACY_URL`, `SETTINGS_TERMS_URL` | Both | Optional published informational HTTPS pages |

The Android build job writes the selected profile's public app settings to a private runner-temporary environment file and selects it with `ENVFILE`. The `internal` profile is the default and uses `APP_ENV=development`. The `production` profile uses `APP_ENV=production`. Both set `APP_DISTRIBUTION=play` and `WEB_SETUP_HANDOFF_ENABLED=false`. Use plain variable values and pair each API backend with its Clerk instance. The certificate fingerprint is used separately to verify signing.

Add `PLAY_INTERNAL_RELEASE_STATUS` under **Variables** on `google-play-internal` if the Play listing needs draft releases. Supported values are `draft` and `completed`. The default is `completed`, appropriate after Play accepts the initial upload and the app can accept completed testing releases. Confirm the listing state before deployment.

Run the following owner setup from the repository root with an authenticated `gh` CLI and the GitHub repository configured. These commands transfer secret data through stdin.

```bash
base64 < android/app/storescan-upload.keystore | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 --env android-signing
printf '%s' storescan-upload | gh secret set ANDROID_KEY_ALIAS --env android-signing
gh secret set GOOGLE_PLAY_SERVICE_ACCOUNT_JSON --env google-play-internal < android/playstorecredential.json
```

Set the two passwords through the GitHub environment UI. If using Bash and `gh`, this keeps input hidden and avoids passing a password as an argument.

```bash
read -rsp 'Upload keystore password: ' storescan_store_password
printf '\n'
printf '%s' "$storescan_store_password" | gh secret set ANDROID_KEYSTORE_PASSWORD --env android-signing
unset storescan_store_password

read -rsp 'Upload key password: ' storescan_key_password
printf '\n'
printf '%s' "$storescan_key_password" | gh secret set ANDROID_KEY_PASSWORD --env android-signing
unset storescan_key_password
```

For optional Notion reporting, set the repository variable `NOTION_DATA_SOURCE_ID` to `430fd98b-6bf8-81a3-9367-000b87f25bd4`. The optional `NOTION_API_VERSION` variable defaults to `2026-12-01`. Add the integration token as the repository secret above. You can manually remove the retired Discord webhook secret from GitHub if it still exists. [Notion setup and verification](NOTION_DEVOPS_SETUP.md)

Build-only runs receive Android signing secrets and no Google Play credential. The Notion reporter receives only the Notion secret and read-only GitHub metadata access. Keep server-side keys and passwords in their protected secret scopes. [GitHub Actions secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
