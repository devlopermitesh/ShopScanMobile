# Fastlane setup for StoreScan Android

Local Android deployment and GitHub Actions use Ruby 3.3.14, its bundled RubyGems 3.5.22 and Bundler 2.5.22, and Fastlane 2.242.0. Ruby 3.3 is the oldest maintained branch, with end of life expected March 31, 2027. The Android commands select Ruby for their shell. The root Gemfile remains the iOS CocoaPods environment. [Ruby maintenance branches](https://www.ruby-lang.org/en/downloads/branches/) [Bundled RubyGems](https://github.com/ruby/ruby/blob/v3_3_14/lib/rubygems.rb) [Bundled Bundler](https://github.com/ruby/ruby/blob/v3_3_14/lib/bundler/version.rb) [Fastlane 2.242.0](https://rubygems.org/gems/fastlane/versions/2.242.0)

## Compatibility findings

- Fastlane 2.242.0 declares Ruby 3.2 or newer and Bundler 2.4 through versions below 5. Its upstream test matrix includes Ruby 3.2 and 3.3. The installed Bundler 2.4.10 meets those declared requirements. Bundler 2.6.9 also accepts the old Ruby and RubyGems versions, with floors of Ruby 3.1 and RubyGems 3.3.3. Ruby 3.3.14 includes a compatible Bundler, so a separate Bundler installation is unnecessary. [Fastlane gemspec](https://github.com/fastlane/fastlane/blob/2.242.0/fastlane.gemspec) [Fastlane test matrix](https://github.com/fastlane/fastlane/blob/2.242.0/.github/workflows/ci.yml) [Bundler 2.4.10](https://rubygems.org/gems/bundler/versions/2.4.10) [Bundler 2.6.9](https://rubygems.org/gems/bundler/versions/2.6.9)
- Fastlane requires Android Publisher client versions compatible with `~> 0.99`. Publisher 0.99.0 requires Ruby 3.1 or newer. The reviewed Google API core and Google Auth versions require Ruby 3.2 or newer, and Fastlane caps `google-cloud-env` below 2.5 to keep Ruby 3.2 compatibility. These checks establish compatibility for the inspected constraints. The generated lockfile and an owner-run version check will establish the actual dependency set. [Android Publisher 0.99.0](https://rubygems.org/gems/google-apis-androidpublisher_v3/versions/0.99.0) [Google API core](https://rubygems.org/gems/google-apis-core) [Google Auth](https://rubygems.org/gems/googleauth) [Fastlane gemspec](https://github.com/fastlane/fastlane/blob/2.242.0/fastlane.gemspec)
- Ruby 3.2 reached end of life on April 1, 2026. The installed 3.2.2 also predates fixes such as CVE-2024-27282. Use the patched Ruby 3.3.14 for releases involving Play credentials. The existing Ruby 3.2.2 installation remains available for other local work. [Ruby 3.2 final release](https://www.ruby-lang.org/en/news/2026/03/27/ruby-3-2-11-released/) [Ruby 3.2.2 affected-version advisory](https://www.ruby-lang.org/en/news/2024/04/23/arbitrary-memory-address-read-regexp-cve-2024-27282/) [Ruby 3.3.14 security fixes](https://www.ruby-lang.org/en/news/2026/11/18/multiple-vulnerabilities-in-regexp-and-string/)
- Fastlane 2.232.2 already defines the Supply options used by the lane and the client factory used by its retry guard. Fastlane 2.242.0 keeps those interfaces and includes security fixes published after 2.232.2. The Android lane continues to use the version pinned in the Gemfile through `bundle exec`. [Older Supply options](https://github.com/fastlane/fastlane/blob/2.232.2/supply/lib/supply/options.rb) [Current Supply options](https://github.com/fastlane/fastlane/blob/2.242.0/supply/lib/supply/options.rb) [Fastlane security advisory](https://github.com/fastlane/fastlane/security/advisories/GHSA-hqmj-jmgc-wmwp)

## Owner dependency setup

The installed ruby-build checkout predates the definition for Ruby 3.3.14. Update just the ruby-build plugin, then install the new Ruby alongside the existing one. Skip this first block once Ruby 3.3.14 is installed. [ruby-build upgrade instructions](https://github.com/rbenv/ruby-build#installation) [Ruby 3.3.14 build definition](https://github.com/rbenv/ruby-build/blob/master/share/ruby-build/3.3.14)

```bash
git -C "$(rbenv root)/plugins/ruby-build" pull --ff-only
rbenv install -s 3.3.14
```

From the repository root, generate the Android lockfile, install the locked gems and confirm Fastlane reports 2.242.0. The subshell limits the Ruby selection to these commands.

```bash
(
  cd android
  export RBENV_VERSION=3.3.14
  bundle _2.5.22_ lock --add-platform x86_64-linux
  BUNDLE_FROZEN=true bundle install
  bundle exec fastlane --version
)
```

Review and include `android/Gemfile.lock` in the release commit. It should list the Linux runner platform and `BUNDLED WITH` 2.5.22. The deployment job uses a frozen install. Build Only and ordinary CI can run before the Android lockfile is available.

## Owner upload from Android

Use a previously built and signature-verified release AAB inside the `android` directory. [Build and artifact verification](GOOGLE_PLAY_DEPLOYMENT.md)

```bash
cd android
RBENV_VERSION=3.3.14 bundle exec fastlane android deploy_internal \
  aab:app/build/outputs/bundle/release/app-release.aab credentials:local
```

The lane resolves relative bundle paths from `android`. The local credential comes from `android/playstorecredential.json`. GitHub Actions passes `credentials:ci`, uses a checked bundle in its download directory, and passes the protected service account to a private temporary file cleaned up after the lane. Credential modes cannot fall back across environments.

The fixed track is `internal`. The lane accepts only the bundle and credential-source options. Fastlane preserves existing listing metadata, images and screenshots. For owner-provided release notes, set `STORESCAN_RELEASE_NOTES` in the environment. Fastlane supplies that text as an `en-US` changelog, up to 500 characters. Set `PLAY_INTERNAL_RELEASE_STATUS=draft` only when the app or intended test edit requires a draft. A draft upload requires completion in Play Console. The lane disables Supply's automatic edit retry and the Android Publisher client's request retries. Check Play Console before retrying an ambiguous result. [Fastlane Supply options and changelogs](https://docs.fastlane.tools/actions/supply/)

The owner can run the fixture-only Ruby tests from the repository root after Ruby setup.

```bash
ruby scripts/tests/fastlane_release_test.rb
```
