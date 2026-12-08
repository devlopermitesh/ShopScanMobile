# M12 Settings architecture

Settings uses the existing protected tab and native stack. Its root groups Account, Workspace, Appearance, Reports, About and Support, and Sign Out. The implementation uses the current StoreScan shell, M3 UI primitives, M6 date and channel filters, M4 workspace lifecycle and M11 Android export infrastructure.

```mermaid
flowchart TD
    Clerk["Existing Clerk snapshot and membership"] --> Gate["M4 workspace check"]
    Me["Verified /api/v1/me"] --> Gate
    Gate --> Context["In-memory verified workspace context"]
    Context --> Settings["Protected Settings stack"]
    Settings --> Company["Company Information"]
    Settings --> Plan["Subscription Information"]
    Settings --> Theme["Existing Zustand theme preference"]
    Settings --> Report["Permission-gated report export sheet"]
    Report --> Download["Authorized CSV and Android Downloads"]
    Settings --> Confirm["Sign Out confirmation"]
    Confirm --> Logout["Existing M4 sign-out and cache cleanup"]
```

## Routing and ownership

`SettingsHome`, `CompanyInformation` and `SubscriptionInformation` use the existing Settings native stack and branded header. Both detail routes read the same verified workspace context and take no account parameters. Android Back pops to Settings.

Clerk continues to own credentials and membership. The existing M4 verification checks Clerk identity, company binding and the parsed `/me` response before making the current profile, company name and entitlement details available. Settings performs no independent workspace, billing or plan query. Foreground checks and access loss follow the existing gate. Locally toggling appearance uses the current ThemeProvider and persists only the Light, Dark or System device preference. [Account and workspace data mapping](ACCOUNT_WORKSPACE_DATA_MAPPING.md)

The export sheet owns a temporary date and channel selection and one cancellable file operation. It reuses shared channel metadata and keeps CSV data outside TanStack Query and Zustand. Settings uses the same Android native module as Links for installed build metadata and export. [CSV export architecture](REPORT_EXPORT_ARCHITECTURE.md)

## Sign Out

Settings opens a confirmation sheet. Cancel or dismiss leaves the session intact. Confirmation invokes the existing M4 action once. M4 hides the protected branch, cancels and removes protected queries, resets account filters and invokes Clerk sign-out. The protected navigation history disappears. Active exports abort on unmount, and already published reports stay on disk. A Clerk failure follows the existing fail-safe recovery path. The local theme preference follows its existing persistence rules.

## Files and dependencies

| Area | Implementation |
| --- | --- |
| Settings | Root, company and subscription screens, shared Settings row and account compositions, report form and presentation mapping in `src/features/settings/` |
| Reports | `src/features/reports/` API, cancellable export hook and CSV validation |
| Workspace and native | Existing Clerk bridge, M4 verified workspace context, native file transport, installed version constants |
| Configuration | Optional build-time informational links with the existing Babel allowlist and environment configuration |
| Shared UI and navigation | Settings stack, existing date and channel chips, inline custom date editor and semantic danger button |
| Test cases | `__tests__/SettingsContract.test.ts` and Settings/Reports cases in `__tests__/App.test.tsx` |

This phase uses the existing dependency set. [Settings UI specification](SETTINGS_UI_SPEC.md)

## Owner’s Android acceptance checklist

1. Sign in with an authorized test account. Verify the name, verified primary email, avatar or initials, company and membership role. Open Company and Subscription and return with Android Back.
2. Compare the displayed status, trial dates and period end against the verified workspace response. Check trial, active, past due and cancellation with continuing access where available. Confirm the store limit matches the plan and the screen shows no estimated usage or payment details.
3. Select Light, Dark and System. Change system theme in System mode, restart and confirm preference persistence. Check large fonts, long account values and TalkBack.
4. With export permission, try preset and custom date ranges and a dynamic channel. Confirm PNG/SVG still work in Links and CSV saves to Downloads → StoreScan with the returned period in the filename. Open the saved CSV in a spreadsheet. Exercise cancellation, an offline device, file-write failure, and a workspace role without export permission.
5. Verify actual installed version name and code. Open the configured support and published legal destinations. Confirm Play builds offer informational subscription content and no payment actions.
6. Open Sign Out and cancel. Confirm the session is still active. Sign out for real, then exercise an auth failure and an in-flight export while signing out or switching test accounts. Confirm cache, overlays and history clear, and user-owned exported files remain available.

Owner commands are `npm start`, `npm run android` or the established Android install workflow, and `npm test -- --runInBand`. Native runtime and live backend acceptance remain owner checks. Published privacy and terms destinations, any required account-deletion workflow and store-distribution compliance remain release-readiness work for the product owner.
