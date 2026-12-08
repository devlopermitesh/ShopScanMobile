# M12 Settings UI

The existing app and M12 textual specification define the layout. The supplied Settings PNG was reviewed for the profile card, grouped sections and appearance controls. Live Figma layers were unavailable. [Settings frame 50:2356](https://www.figma.com/design/jVe8Kcaym22HLDAgQTQDpB/shop-scan-website?node-id=50-2356)

| Surface | Composition |
| --- | --- |
| Settings header | Existing branded `AppStackHeader` and theme shortcut |
| Profile | `AppCard`, a 54-unit `Avatar` or generic user icon, signed-in Clerk name and verified primary email, membership role and divided company identity |
| Workspace | A single surface with rows for Company information and Subscription. The subscription row uses a semantic lifecycle badge. |
| Company information | Branded Back, company identity and a single card of timezone and available role information |
| Subscription | Lifecycle and effective-access badges, applicable trial/current-period dates, verified store limit and custom channel capability |
| Appearance | Shared `FilterChip` options for Light, Dark and System with icons and selected text state |
| Reports | Permission-aware Export analytics row and a shared bottom sheet for preset/custom dates, channel and CSV action. The custom editor stays inline. |
| About and support | Configured action links and read-only installed app version |
| Sign Out | Outlined entry and a shared confirmation sheet with Cancel and a danger-tone Confirm Sign Out |

Typography uses `AppText` screen, section, label and supporting variants. Cards, rows, dividers and spacing use established theme tokens and Light/Dark/System colors. Layouts wrap long values and chip groups instead of relying on a fixed viewport. Buttons and setting rows have at least 44-unit touch targets.

TalkBack receives selected, disabled and action labels. The subscription badge and role use text. Report failures have an alert label, and the running export exposes the shared button busy state with a Cancel export control. Offline workspace display uses the shared banner. Missing optional fields and links stay out of the action list, and an unavailable build version has an explicit fallback.
