# M11 Links & QR Codes UI

The current StoreScan UI and the M11 textual brief govern the implementation. The supplied Links & QR Manager PNG was reviewed for store grouping, thumbnail placement and card layout. Live Figma layer inspection was unavailable. The mobile app uses a read-only adaptation of that composition. [Links & QR Manager frame 50:1631](https://www.figma.com/design/jVe8Kcaym22HLDAgQTQDpB/shop-scan-website?node-id=50-1631)

| Region | Shared components and behavior |
| --- | --- |
| Header | M5 `AppStackHeader`, StoreScan mark, **Links & QR Codes**, Light/Dark shortcut |
| Filters | `SearchInput`, `ChannelFilter`, dynamic active channels and no analytics date controls |
| Store groups | `AppCard`, store icon, name, city, record count, separate activity badge, accessible expansion state |
| QR record | Thumbnail, verified channel and QR status, short URL, read-only destination and demo label, Copy and Download where available, and View QR |
| Preview | One `AppBottomSheet` for the enlarged QR, identity and action labels. Its format panel shows PNG and SVG, export progress and cancellation. |
| Feedback | Shared skeletons, error, empty and offline states. `AppToast` reports clipboard and export outcomes. |

The screen uses theme surfaces, borders, semantic text, card radius and spacing from M3. The brand and dynamic channel colors accompany text. QR images remain black on white with extra white padding outside the server raster. The small preview uses an 88-unit tile and the modal preview grows up to 224 units subject to width. Long URL previews truncate in the middle while copy and share use the full value.

The virtualized list keeps every returned QR record available through expansion. The list offers distinct empty states for store search, selected channel and a workspace with no records. When a result window may be capped, the heading asks the user to narrow the verified selection. Startup skeletons preserve the list layout. Offline and temporary errors can keep the same selection’s cached results visible. A role lacking read permission sees a feature-level access message, and confirmed workspace denial uses M4.

TalkBack receives store name, location, count and expanded state. QR images have channel and store labels, and the same short link is available via explicit actions. Label typography scales with the system. Actions use shared 44-unit targets. Back and backdrop dismissal use the shared bottom sheet. The Android runtime checklist covers actual rendering and accessibility behavior. [Owner checklist](LINKS_QR_ARCHITECTURE.md#owners-android-acceptance-checklist)
