# Notion CI/CD activity reporting

StoreScan reports main-branch CI and Android release stages to the existing [CI/CD Activity database](https://app.notion.com/p/430fd98b6bf881328951eb0c2f5e4bbc) in the [StoreScan Engineering & DevOps dashboard](https://app.notion.com/p/430fd98b6bf88000a679ce573f3f17a7). Its existing views are All activity, Failures, CI checks, Android builds and Internal releases.

| Notion object | ID |
| --- | --- |
| Dashboard page | `430fd98b-6bf8-8000-a679-ce573f3f17a7` |
| CI/CD Activity database | `430fd98b-6bf8-8132-8951-eb0c2f5e4bbc` |
| CI/CD Activity data source | `430fd98b-6bf8-81a3-9367-000b87f25bd4` |

## Owner setup

1. Create or select a dedicated internal Notion integration with **Read content**, **Insert content** and **Update content**. Grant the integration access through **Add connections** on the existing CI/CD Activity database. [Connection capabilities](https://developers.notion.com/reference/capabilities) · [Sharing a database with a connection](https://developers.notion.com/guides/data-apis/working-with-databases)
2. In GitHub, open **Settings → Secrets and variables → Actions** and set the repository secret and variables below. Store the token through the secret UI. [GitHub configuration](GITHUB_SECRETS_SETUP.md)

| GitHub setting | Value |
| --- | --- |
| Repository secret `NOTION_API_TOKEN` | The dedicated Notion integration token |
| Repository variable `NOTION_DATA_SOURCE_ID` | `430fd98b-6bf8-81a3-9367-000b87f25bd4` |
| Optional repository variable `NOTION_API_VERSION` | `2026-12-01` by default. `2026-03-11` is also supported. |

The reporter reads the source schema, queries its records and creates or updates pages under that source using the official versioned REST API. It writes selects using option IDs bound to the existing schema. The dashboard, database and views require no setup changes. [Version header](https://developers.notion.com/reference/versioning) · [Query data source](https://developers.notion.com/reference/query-a-data-source) · [Create page](https://developers.notion.com/reference/post-page.md) · [Update page](https://developers.notion.com/reference/patch-page)

## Property mapping

| Property | API type | Value |
| --- | --- | --- |
| Name | `title` | Stage title with branch or validated Android version |
| Record Key | `rich_text` | `owner/repository:run-id:attempt:job-id` |
| Repository | `rich_text` | GitHub repository slug |
| Workflow | `rich_text` | CI or Android release |
| Stage | `select` | CI, Build, Deploy |
| Status | `select` | Success, Failure, Cancelled, Skipped, Unknown |
| Run ID | `rich_text` | GitHub workflow run ID |
| Attempt | `number` | GitHub workflow run attempt |
| Job | `rich_text` | Stable GitHub job ID `quality`, `build` or `deploy` |
| Branch | `rich_text` | `main` for eligible runs |
| Commit SHA | `rich_text` | Triggering GitHub commit SHA |
| Actor | `rich_text` | GitHub actor login |
| Trigger | `rich_text` | `push` or `workflow_dispatch` |
| Version Name | `rich_text` | Validated Android version name from a release workflow |
| Version Code | `number` | Validated Android version code from a release workflow |
| Mode | `select` | CI, Build Only, Build and Deploy |
| Track | `select` | Internal for a selected deployment job that was not skipped |
| Release Status | `select` | Draft or Completed for a successful Fastlane upload |
| Finished At | `date` | GitHub job completion timestamp in UTC ISO-8601 |
| Duration Seconds | `number` | Whole seconds from the observed start and completion timestamps |
| GitHub Logs | `url` | GitHub Actions run URL |
| Artifact Link | `url` | The actual GitHub artifact URL returned by the verified AAB upload step |
| Failure Summary | `rich_text` | An approved one-line summary for the failed step or stage |

The reporter omits unavailable optional fields. Job outcome comes from the workflow dependency result. GitHub Actions REST job metadata provides completion times and failed step names when available. Full logs and release notes stay out of the payload. The authenticated artifact link can expire after the workflow's seven-day retention period. A successful Fastlane upload records its accepted Draft or Completed status. Tester availability is a separate Play Console check. [GitHub workflow jobs API](https://docs.github.com/en/rest/actions/workflow-jobs)

## Retry and access behavior

The reusable reporter runs separately from CI, signing and deployment. It checks out the exact trusted main commit without persisting checkout credentials. It receives the Notion token only at the reporting step, and its GitHub token has read-only access to contents and Actions metadata. The reporting path is skipped for all pull requests, including forks. GitHub cancellation can prevent a reporting job from running, so a cancelled run may have no record. Reporting errors and missing configuration leave the CI, build and deployment outcomes intact.

The reporter serializes the same record key within GitHub Actions, then queries Notion before creating a row. One matching row is updated. Multiple matches are flagged without writing. Notion does not enforce uniqueness, so this is best-effort deduplication across writers. A GitHub rerun increments the attempt and deliberately gets a new record key.

HTTP requests use a five-second deadline. Reads and updates retry transient failures within fixed bounds. The reporter respects rate-limit delays up to 15 seconds and stops if Notion asks for a longer wait. A definitively rate-limited create rechecks its record key before retrying. After an ambiguous create timeout or server failure, it looks up the key and updates a match. If it cannot confirm a match, it stops to avoid a second creation. [Notion request limits](https://developers.notion.com/reference/request-limits)

## First authorized verification

1. Configure the integration, repository secret and data-source variable above.
2. Land these workflow changes on `main` through your normal approved push or merge. In **Actions → CI**, open that run and check **report-quality → record** after its quality job finishes.
3. In Notion, open **All activity** and confirm a **CI Checks — main** row for that exact run ID and attempt. Check the status, commit SHA and GitHub Logs URL against the run. Verify completion time and duration when GitHub returned job timing.
4. For Android reporting, dispatch **Android release** on `main` with Build Only selected when signing is ready. Confirm the Build row reflects the verified artifact result and the Deploy row shows Skipped. An accepted internal upload can be checked after Play access is configured. [Android release procedure](GOOGLE_PLAY_DEPLOYMENT.md)

The owner can run the offline fixture suite separately using `node --test scripts/tests/notion-devops.test.mjs`. It uses mocked HTTP responses.
