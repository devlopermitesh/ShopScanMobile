# M11 QR download security

The single-QR download route returns authorized PNG and SVG. The mobile caller forms a relative path from the verified ID and format, joins it to the configured HTTPS API base and obtains a fresh token through M4. The Android bridge uses TLS with redirects disabled. It never requests the QR short link or destination, so it does not follow a redirect or transmit the bearer token to a different origin. The transport keeps the existing timeout configuration and structured API errors.

## Response validation

- The success response must carry the content type selected by the caller. The transport does not treat HTML or JSON as an image.
- The Android bridge caps image bodies at 512 KiB and error JSON at 8 KiB. PNG validation checks its signature, IHDR and bounded nonzero dimensions. SVG is accepted only in the backend renderer’s static two-path output shape, with numeric path commands and the expected namespace and colors. Executable elements, events, external references and extra attributes are rejected.
- The tablet and phone preview uses PNG through a data URI in React Native, scoped to the authorized query and discarded from Query when the last observer unmounts. Download bodies stay in the in-flight operation. Neither goes to AsyncStorage or Zustand.

## Export and cancellation

Android 10+ uses MediaStore Downloads under **Downloads → StoreScan**. The app inserts a pending row, writes the bytes, closes the stream and publishes the row before it reports success. MediaStore handles duplicate display names. No broad storage permission, legacy public-folder path, temporary public file or FileProvider is needed. The app supplies a bounded local filename with sanitized store and channel names and the validated extension. The server’s content-disposition name is ignored.

Cancellation closes the network request and marks a pending export invalid. An interrupted or failed write deletes its pending MediaStore entry. Exported files are user-owned once published, and remain on disk after logout. The UI prevents duplicate export presses and does not automatically retry downloads. A resource 404 remains feature-level and 401, 402 and 403 go through M4. Native copy marks clips sensitive where supported and native sharing includes the short link only.

Preview and clipboard require the Android app module. Export is hidden on Android versions below 10 and on other platforms. Copy/share of an already verified cached URL can be used offline, while new asset downloads require connectivity. The native module, device file outcomes and live backend responses require owner verification. [Owner checklist](LINKS_QR_ARCHITECTURE.md#owners-android-acceptance-checklist)
