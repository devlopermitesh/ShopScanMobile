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
  play)
    [[ "${APP_ENV:-}" == production && "${APP_DISTRIBUTION:-}" == play &&
       "${WEB_SETUP_HANDOFF_ENABLED:-}" == false ]] ||
      fail 'Set production mode, Play distribution and disable the website setup handoff.'
    [[ "${CLERK_PUBLISHABLE_KEY:-}" =~ ^pk_live_[A-Za-z0-9+/=_-]+$ ]] ||
      fail 'Configure the production Clerk publishable key.'
    node <<'NODE'
function validUrl(value, path) {
  const match = /^(https:\/\/[A-Za-z0-9.-]+(?::[1-9]\d{0,4})?)(\/.*)?$/.exec(value || '');
  if (!match || match[0] !== value || !path.includes(match[2] || '')) return false;
  try {
    const { hostname } = new URL(match[1]);
    return hostname.includes('.') &&
      hostname.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) &&
      !/^(?:\d+\.)+\d+$/.test(hostname) &&
      !/(?:^|\.)(?:localhost|local|test|invalid|example)$/.test(hostname) &&
      !/(?:^|\.)(?:ngrok[^.]*|trycloudflare\.com|loca\.lt|localhost\.run)(?:\.|$)/.test(hostname);
  } catch {
    return false;
  }
}
if (!validUrl(process.env.API_BASE_URL, ['/api/v1', '/api/v1/'])) {
  console.error('Configure the approved production HTTPS API root ending in /api/v1.');
  process.exit(1);
}
if (process.env.WEB_APP_URL && !validUrl(process.env.WEB_APP_URL, ['', '/'])) {
  console.error('WEB_APP_URL must be an approved public HTTPS origin.');
  process.exit(1);
}
NODE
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
    fail 'Usage: validate-release-config.sh version|play|certificate|signing'
    ;;
esac
