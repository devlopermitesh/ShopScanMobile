#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

case "${1:-}" in
  version)
    version_name=${RELEASE_VERSION_NAME:-}
    version_code=${RELEASE_VERSION_CODE:-}
    [[ "$version_name" =~ ^[0-9][A-Za-z0-9._-]{0,63}$ && "$version_name" != *..* ]] ||
      fail 'Invalid version_name. Start with a digit and use up to 64 letters, digits, dots, underscores or hyphens, without consecutive dots.'
    [[ "$version_code" =~ ^[1-9][0-9]{0,9}$ ]] && (( version_code <= 2100000000 )) ||
      fail 'Invalid version_code. Enter an unused integer between 1 and 2100000000.'
    ;;
  play|play-internal)
    node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "$(dirname -- "$0")/app-env.mjs" check "$1"
    ;;
  certificate)
    certificate=${ANDROID_UPLOAD_CERT_SHA256:-}
    [[ "$certificate" =~ ^([A-Fa-f0-9]{64}|([A-Fa-f0-9]{2}:){31}[A-Fa-f0-9]{2})$ ]] ||
      fail 'Set ANDROID_UPLOAD_CERT_SHA256 to the Play upload certificate fingerprint.'
    ;;
  signing)
    [[ -n "${ANDROID_KEYSTORE_BASE64:-}" && -n "${ANDROID_KEYSTORE_PASSWORD:-}" &&
       -n "${ANDROID_KEY_PASSWORD:-}" && "${ANDROID_KEY_ALIAS:-}" == storescan-upload ]] ||
      fail 'Configure the four android-signing secrets, including the storescan-upload alias.'
    ;;
  *)
    fail 'Usage: validate-release-config.sh version|play|play-internal|certificate|signing'
    ;;
esac
