# StoreScan Android Fastlane

Use the Android Gemfile from the `android` directory. The sole lane uploads an existing StoreScan bundle to Internal Testing.

```bash
RBENV_VERSION=3.3.14 bundle exec fastlane android deploy_internal \
  aab:app/build/outputs/bundle/release/app-release.aab credentials:local
```

Verify the AAB and review the Play track state before uploading. See [toolchain and lockfile setup](../../docs/FASTLANE_SETUP.md) and [the release procedure](../../docs/GOOGLE_PLAY_DEPLOYMENT.md).
