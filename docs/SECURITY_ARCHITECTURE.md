# Mobile security architecture

Clerk's native Android SDK owns credential persistence and the hosted account portal. The bridge returns an active identity and requests tokens after checking the session and active organization. It checks both identities again on completion. A scoped token lookup may be shared by concurrent requests until it settles. The app does not put that token in query data, filters, URL parameters, navigation, preferences or export files.

The protected shell requires the single current Clerk membership, an identity-matched `GET /api/v1/me` response, `reports:read` and `entitlements.hasAccess`. Clerk role labels and subscription statuses are display data. The backend derives the company from the verified organization and applies its permission, entitlement and ownership checks on each scoped operation.

| Operation | Backend boundary |
| --- | --- |
| Overview, leaderboard, store metadata and detail, channel analytics, comparison | `reports:read` and workspace access |
| Active channel metadata, QR list and images | `links:read` and workspace access |
| CSV export | `reports:export` and workspace access |
| Settings company and lifecycle snapshot | Verified `/me` result |
| Billing administration | Website workflow under existing internal-only policy and `billing:manage` |

The configured API base is an HTTPS origin rooted at `/api/v1`. Feature transports accept validated relative paths. Android disables JSON redirects and caching at the React Native networking layer. The protected JSON flow sends only a resolver-provided bearer and no browser cookies. File calls additionally validate MIME, size and permitted paths, and disable redirects independently.

Legal/support and workspace setup links use centralized build configuration. Browser handoffs, avatar requests, QR preview and clipboard actions carry no backend session token. The mobile avatar uses the existing Clerk image host allowlist. QR file previews reach the authorized image route. A real short-link visit is a public scan flow.

QR PNG and SVG validation and CSV store-name checks precede MediaStore staging. A revoked scope cancels active jobs. An unpublished row is cleaned up by the bridge. Published files belong to the user and are visible in shared downloads. [QR file security](QR_DOWNLOAD_SECURITY.md) [CSV export](REPORT_EXPORT_ARCHITECTURE.md)

HTTP errors retain safe classification, status and a constrained request ID. UI render recovery uses generic text. The app has no external crash collector or app-authored logs of protected payloads. Release-device inspection must verify third-party SDK diagnostics and redaction. [Android checklist](ANDROID_SECURITY_CHECKLIST.md)
