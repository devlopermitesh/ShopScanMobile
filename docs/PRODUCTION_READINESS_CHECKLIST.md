# Production readiness checklist

M13 completes source hardening. A production release still requires owner acceptance.

- [ ] Confirm the approved ShopScan production HTTPS origin and exact `/api/v1` root. Pair the live Clerk publishable key with that backend in `.env.production` or the protected `android-signing` variables. Check the redacted build summary for production, Play distribution, the live Clerk key mode and disabled website setup. [Native build configuration](CLERK_ANDROID_SETUP.md#native-build-configuration)
- [ ] Confirm production Clerk hosted sign-in and registration, Android callback allowlist, instance and account lifecycle settings. Verify mobile and backend tenant authorization with controlled workspace fixtures.
- [ ] Set Play distribution for all Play delivery tracks and confirm informational billing states with the external setup action absent. Keep the setup link restricted to approved non-Play internal distributions. Review current billing and data safety requirements before submission. [Play Developer Program Policy](https://support.google.com/googleplay/android-developer/answer/18265346)
- [ ] Confirm Android application ID `com.storescanmobile`, version name and version code. Supply owner-managed release signing outside the repository and verify the final certificate. Native debug and release variants need separate acceptance.
- [ ] Publish approved support, privacy and terms URLs. ShopScan's checked-in privacy and terms pages are drafts. Complete retention and deletion disclosures, processor information and Play Data safety declarations.
- [ ] Provide an in-app path and a discoverable external flow where users can request account and associated-data deletion. Define workspace owner transfer or closure, remaining membership, subscription obligations and lawful retention. Confirm any Clerk Dashboard account controls and backend data removal end to end. [Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [ ] Resolve the ShopScan CSV serializer gap, then verify the supported spreadsheets, realistic export sizes and rejection paths. Review compare behavior for a deleted store and agree backend remediation.
- [ ] Verify subscription changes, provider reconciliation, tenant-scoped resources, production ingress limits, server-side response cache policies and safe correlation IDs. Inspect npm and Maven advisories with owner authorization.
- [ ] Run the owner regression plan on physical Android devices, inspect merged manifests and release diagnostic output, and record cold/warm performance. Verify clipboard, PNG/SVG and CSV user exports and cancellation.

M14 work can use the source checks and pending checklist as input. Release automation and publication depend on signing, legal and account lifecycle readiness, backend acceptance and an owner-tested Android artifact. [M13 findings](M13_AUDIT_REPORT.md)
