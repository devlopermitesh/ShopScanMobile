# StoreScan Mobile design system

Figma file `jVe8Kcaym22HLDAgQTQDpB`, mobile page `50:2`. Figma MCP denied access and the public file URL was inaccessible in this session. No frame or token was verified against Figma. The mobile page and the supplied frame references are validation targets. [Figma mobile page](https://www.figma.com/design/jVe8Kcaym22HLDAgQTQDpB/shop-scan-website?node-id=50-2)

| Reference            | Node      |
| -------------------- | --------- |
| Overview Dashboard   | `50:3`    |
| Stores Leaderboard   | `50:321`  |
| Store Detail         | `50:940`  |
| Channel Detail       | `50:1224` |
| Links & QR Manager   | `50:1631` |
| Login                | `50:2301` |
| Settings             | `50:2356` |
| Overview Empty State | `50:3471` |
| Store Comparison     | `50:4805` |
| Compare Picker       | `50:5712` |
| Toast                | `50:5749` |

## Color

Shared UI colors are provisional. The light theme uses the brief's primary, surface and border references. Orange controls use dark ink. Orange text, muted labels, positive text and error text use deeper colors on light surfaces for contrast. The dark palette uses charcoal surfaces and lighter accents. The native and animated splash keep their existing orange and existing branding typography.

| Semantic role                          | Light                           | Dark                            |
| -------------------------------------- | ------------------------------- | ------------------------------- |
| Primary, soft, on-primary              | `#F65F38`, `#FDEBE6`, `#23100A` | `#FF7954`, `#43251D`, `#23100A` |
| Accent text                            | `#AB371A`                       | `#FF977D`                       |
| Background, surface, secondary surface | `#F8F8F8`, `#FFFFFF`, `#F3F3F3` | `#161719`, `#202125`, `#2A2C30` |
| Primary, secondary, muted ink          | `#191B1F`, `#66615E`, `#746E69` | `#F7F5F3`, `#C2BDB9`, `#A7A19D` |
| Border and control border              | `#E5E2DF`, `#938B85`            | `#414247`, `#817C79`            |
| Inverse and on-inverse                 | `#23252A`, `#FFFFFF`            | `#EFEBE8`, `#222025`            |
| Success and soft success               | `#00765A`, `#CFF8E7`            | `#5FE0B1`, `#183C33`            |
| Danger and soft danger                 | `#B91C1C`, `#FDE2E2`            | `#FF9393`, `#492929`            |
| Warning and soft warning               | `#845100`, `#FFF0D2`            | `#FFCB78`, `#42331E`            |

Channel colors are Instagram `#E62967`, Facebook `#2563EB`, Google Review `#DF8000` and Website `#00966F`. Use one channel descriptor per ID and pass the same color into filters, legends, segmented bars, distribution charts and rankings. Add caller-supplied descriptors for channels outside these defaults. Render channel names in semantic ink alongside markers.

## Typography and geometry

The new UI uses each platform's system font as a fallback until the Figma family and weights can be verified. Preserve scaling and allow content to wrap.

M4 account and workspace access screens compose the existing branding, screen container, text variants and buttons. The maximum 440-unit content width is provisional pending a verified M4 frame.

| AppText variant | Size / line height | Weight                |
| --------------- | ------------------ | --------------------- |
| Display         | 30 / 38            | 700                   |
| Screen title    | 20 / 26            | 700                   |
| Section title   | 18 / 24            | 600                   |
| Metric          | 24 / 30            | 700, tabular numerals |
| Body            | 14 / 21            | 400                   |
| Body small      | 13 / 19            | 400                   |
| Label           | 13 / 18            | 600                   |
| Caption         | 12 / 17            | 400                   |

Spacing scale is `4, 8, 12, 16, 20, 24, 32, 40, 48`. Screens and cards default to 16-unit padding. The KPI grid uses an 8-unit gap and falls back to one column as usable width decreases or font scale increases. Interactive targets are at least 44 units. Use Flexbox and safe-area insets, with 390 units as the reference frame width.

Radii are 6 for small elements, 10 for controls, 16 for cards, 20 for sheets and fully rounded for pills. Default cards use a thin border. The elevated variant adds a low-opacity shadow and Android elevation 2.

## Header, navigation, and feedback

The compact header supports a brand mark or back action, title, subtitle, status badge, actions and theme toggle. The M5 tab bar orders Overview, Stores, Links and Settings. The selected icon and label use accent text, with a soft accent pill behind the icon. The shell uses a 22-unit icon and the existing caption variant for labels. These values are provisional for M5 because Figma denied frame and screenshot access.

Loading placeholders follow the content's shape with quiet neutral surfaces and no shimmer. Empty states use a compact icon, a specific heading and short explanatory text. Errors use an explicit error label and offer a retry when applicable. Notifications use a surface, status icon, message and dismiss control.

The M6 Overview header, filters, KPI grid, area chart and zero-scan panel reference the supplied 390 × 844 PNG exports for Overview, Today, 7 days and Empty. The channel export informed shared filtering patterns. Live Figma access was unavailable. Existing M3 color and spacing tokens provide the light and dark treatments.

The M7 Stores shell uses the supplied 390 × 844 leaderboard export and M3 styling. Rank labels describe visible result positions. The cards omit trend lines because the leaderboard response has no trend series. The live Figma frame was inaccessible.

M8 uses the supplied 390 × 844 Store Detail export for frame `50:940`. The shared header shows Back, store identity and a scoped rank badge. The screen places date and channel controls, the Compare action, channel cards and the scan trend above the supporting breakdowns. Compare is enabled once the verified analytics response is available. Live Figma access was unavailable. Typography, spacing, radius, border and light/dark values use the existing M3 tokens and are provisional relative to the Figma layers. [Store Details frame](https://www.figma.com/design/jVe8Kcaym22HLDAgQTQDpB/shop-scan-website?node-id=50-940)

M10 uses the supplied Store Comparison frame `50:4805` and Compare Picker frame `50:5712` as validation targets; live Figma access was unavailable. The pair cards reuse the card radius, thin border and a provisional 3-unit series rail. The left series uses the primary token. The right series is provisional at `#64748B` in light mode and `#94A3B8` in dark mode. Picker rows use a 40-unit icon tile, keep 44-unit press targets, and the sheet reuses the existing 20-unit sheet radius and safe-area padding. [Store Comparison UI spec](STORE_COMPARISON_UI_SPEC.md#provisional-values)

M11 extends the existing Links tab using the supplied textual layout and current app styling. The branded header, expand/collapse affordance, read-only QR cards and shared bottom sheet use the M3 tokens. The 88-unit thumbnail and 224-unit maximum preview use a white quiet zone in all themes. Figma layer values and physical-device appearance remain owner verification items. [Links UI spec](LINKS_QR_UI_SPEC.md)
