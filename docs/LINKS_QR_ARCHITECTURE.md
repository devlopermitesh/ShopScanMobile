# M11 Links & QR Codes architecture

The Links tab is a read-only view of existing QR codes. The screen uses the M6–M10 app shell, M7’s list and search patterns, and M10’s shared sheet. The protected stack owns its routes and the existing theme provider supplies its tokens.

```mermaid
flowchart LR
  Workspace["Verified Clerk workspace"] --> Links["Links tab"]
  Links --> Filter["Store search and channel ID"]
  Filter --> List["Scoped TanStack Query · GET /qr-codes"]
  List --> Groups["Zod validation and virtualized store groups"]
  Groups --> Sheet["QR preview and format overlay"]
  Groups --> Asset["Authorized PNG preview"]
  Sheet --> Asset
  Sheet --> Actions["Copy, share or export"]
  Actions --> Files["Android clipboard or MediaStore Downloads"]
  Sheet -->|reports:read| Store["Existing Store Details in Links stack"]
  List -->|Access denial| Workspace
  Asset -->|Access denial| Workspace
```

## Data and navigation

- `LinksStack` retains its existing tab and registers the same protected Store Details, Channel Details and Store Comparison components used by the other analytics stacks. **View store analytics** passes the verified store ID. Store Details uses its default analytics range and channel. Back returns to the Links list and its search, channel and expansion state.
- `useQrCodes` fetches one result window of up to 200 rows for the selection. The store-name search uses the existing 350 ms debounce and switches to a disabled observer until the search commits. Channel filters pass database channel IDs from the shared active metadata query. The response supplies store and channel display fields without separate per-store requests.
- The mapper groups by stable store ID in server order and deduplicates QR IDs. FlatList renders store headings and individual rows for expanded groups. The first group starts expanded. Explicit expansion choices stay in the route while refreshed records reconcile against their IDs.
- The screen holds temporary search, channel selection, expansion and open QR ID. The preview and format selection share one bottom sheet. Copy and share use validated full URL values. Native sharing delegates to the device chooser, and the UI reports only share-sheet errors.
- Thumbnail and large preview observers share the server-rendered PNG for each QR ID when visible. A preview failure shows an unavailable state. The large preview offers retry. There are no redirect requests and no external QR service. [API contract](LINKS_QR_API_CONTRACT.md)

## Query keys and access

| Query | Key under the workspace prefix | Cache policy |
| --- | --- | --- |
| QR list | `['workspace', userId, companyId, 'qr-codes', 'list', filters]` | Two minutes fresh, 15 minutes inactive |
| Live preview | `['workspace', userId, companyId, 'qr-codes', 'preview', qrId]` | Two minutes fresh while observed, immediate cleanup once unobserved |
| Active channels | `['workspace', userId, companyId, 'channels', 'active']` | Existing five-minute freshness and 15-minute inactive retention |

Lists and previews use abort signals. Pull-to-refresh deduplicates QR and channel metadata requests. Matching cached list data stays visible when offline or after a recoverable refresh failure. New filter keys remain separate. The M4 gate removes protected navigation and scoped caches on logout, account change or confirmed workspace revocation. Closing the download sheet cancels an unfinished export. [Download security](QR_DOWNLOAD_SECURITY.md)

## Implementation files

| Area | Files |
| --- | --- |
| Links feature | `src/features/qr-codes/` screen, components, API adapters, hooks, schema and group/asset utilities |
| Navigation | Links stack and shared detail screen parameter types |
| Native and transport | `authenticated-binary.ts`, `qr-files.ts`, `StoreScanQrFilesModule.kt`, `StoreScanQrFilesPackage.kt` and Android package registration |
| Test cases | `LinksQrContract.test.ts` and the Links scenarios in `App.test.tsx` |
| Docs | M11 architecture, API, UI and download guides, plus related navigation, cache, backend reference and component catalog entries |

M11 adds no package dependencies. It reuses React Native’s image display and native Share API, plus Android platform clipboard and MediaStore APIs through an app module.

## Owner’s Android acceptance checklist

1. Open Links using an authorized test workspace. Check the store collection and QR metadata against ShopScan. Expand and collapse stores, inspect multiple records, search by store name, and switch a custom channel. Check paused, archived and inactive-store labels and demo destinations.
2. Copy the full short link and full destination URL and paste them into a safe text field. Open and dismiss native sharing. Confirm the short link is the only shared value.
3. Open the large preview, compare it with the printed short link, and scan an authorized test QR on a physical device. Scanning a real production QR may increment recorded analytics. Reopening a preview or downloading its asset does not visit the redirect.
4. Export PNG and SVG on Android 10+. Inspect Downloads → StoreScan, open both image files, confirm names and content, and exercise cancellation, offline mode, a failed export and a device with limited storage. Confirm older Android versions do not offer export.
5. Change a destination on the website and pull to refresh. Verify offline cached results, refreshed metadata, resource-unavailable and workspace-denied states. Use an authorized alternate account or revoke access during a download to confirm cleanup. Check that already exported files remain in Downloads.
6. Open Store Details from a QR and press Android Back. Verify the Links filters, expansion and scroll position. Test closing the modal with Back and the backdrop, Light/Dark/System, TalkBack labels, large fonts and scrolling on device.

Run the existing project commands manually when ready. Start Metro with `npm start` and build/install through the owner’s Android workflow or `npm run android`. Run tests with `npm test -- --runInBand`. The native bridge, actual QR scanning, clipboard, share chooser, export and authenticated endpoint behavior need owner runtime verification.
