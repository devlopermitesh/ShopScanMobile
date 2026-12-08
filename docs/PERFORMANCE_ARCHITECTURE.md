# Mobile performance architecture

The Android native splash transitions to the branded JS animation. Theme hydration and access verification can begin while the brand animation remains on screen. Reduced-motion timers and animations are cleaned up on unmount. Navigation mounts the verified shell only after authorization, and bottom tab stacks are lazy.

React Query shares active channel metadata and queries with identical keys within one workspace. Scoped token single-flight reduces overlapping native token calls. Rapid search, filter and pair changes use stable scoped identities, cancellation and existing debounce. Explicit refresh uses the current query with `cancelRefetch: false`. There is no background polling.

The leaderboard and store picker use paginated virtual lists. Links uses a bounded QR list, virtualizes group headings and code rows and builds row data from stable memoized groups. List controls keep existing batch and window settings. QR thumbnails are observed by rendered rows and the open preview sheet. Last-observer removal releases the preview query data. The image error state stores a timestamp and file limits bound binary transfers.

Victory and Skia keep existing numeric alignment, nullable observations, channel identity and accessible summaries. M13 memoizes shared Cartesian rows, domains, keys and font matching when their inputs remain stable. Distribution components reuse their mapped slices. Series keep all observations with no downsampling. Store/channel/comparison screens continue to map backend data with their existing memoized models.

Evaluate cold/warm startup, tab transition, 200-result Links scrolling, repeated QR preview, maximum supported date ranges and dynamic channel counts on representative Android hardware. Record JS/UI responsiveness, app memory before and after repeated navigation, outstanding network calls, and separate time spent waiting for Clerk and `/me`. No runtime performance baseline or percentage improvement is available. [Manual performance scenarios](MANUAL_REGRESSION_TEST_PLAN.md)
