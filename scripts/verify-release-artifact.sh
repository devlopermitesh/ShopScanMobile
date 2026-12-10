#!/usr/bin/env bash
set -euo pipefail

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
bash "$script_dir/validate-release-config.sh" version
artifact_name="storescan-android-$RELEASE_VERSION_NAME-$RELEASE_VERSION_CODE.aab"

case "${RELEASE_BUILD_PROFILE-internal}" in
  internal)
    config_mode=play-internal
    app_env=development
    ;;
  production)
    config_mode=play
    app_env=production
    ;;
  *)
    fail 'Set RELEASE_BUILD_PROFILE to internal or production.'
    ;;
esac

case "${1:-}" in
  build)
    [[ $# == 3 ]] || fail 'Usage: verify-release-artifact.sh build <signed-aab> <output-dir>'
    aab=$2
    output=$3
    [[ -f "$aab" && ! -L "$aab" && -s "$aab" && "$aab" == *.aab ]] ||
      fail 'The signed AAB is missing, empty or unsafe.'
    bash "$script_dir/validate-release-config.sh" certificate
    bash "$script_dir/validate-release-config.sh" "$config_mode"

    bundletool_sha256=a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29
    tools=$(mktemp -d)
    trap 'rm -f -- "$tools/bundletool.jar"; rmdir -- "$tools"' EXIT
    bundletool="$tools/bundletool.jar"
    curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
      --connect-timeout 10 --max-time 120 \
      https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar \
      --output "$bundletool"
    printf '%s  %s\n' "$bundletool_sha256" "$bundletool" | sha256sum --check --status ||
      fail 'The bundletool download did not match the pinned SHA-256.'

    java -jar "$bundletool" validate --bundle="$aab"
    package_id=$(java -jar "$bundletool" dump manifest --bundle="$aab" --xpath=/manifest/@package)
    version_code=$(java -jar "$bundletool" dump manifest --bundle="$aab" --xpath=/manifest/@android:versionCode)
    version_name=$(java -jar "$bundletool" dump manifest --bundle="$aab" --xpath=/manifest/@android:versionName)
    [[ "$package_id" == com.storescanmobile && "$version_code" == "$RELEASE_VERSION_CODE" &&
       "$version_name" == "$RELEASE_VERSION_NAME" ]] ||
      fail 'The bundle package or version does not match the requested release.'
    java "$script_dir/VerifyReleaseSignature.java" "$aab" "$ANDROID_UPLOAD_CERT_SHA256"

    mkdir -- "$output"
    cp -- "$aab" "$output/$artifact_name"
    (
      cd -- "$output"
      sha256sum -- "$artifact_name" > "$artifact_name.sha256"
    )
    read -r checksum _ < "$output/$artifact_name.sha256"
    python3 - "$output/release-manifest.json" "$artifact_name" "$checksum" "$app_env" <<'PYTHON'
import json
import os
import sys

manifest_path, artifact, checksum, app_env = sys.argv[1:]
manifest = {
    "packageId": "com.storescanmobile",
    "versionName": os.environ["RELEASE_VERSION_NAME"],
    "versionCode": int(os.environ["RELEASE_VERSION_CODE"]),
    "commit": os.environ.get("GITHUB_SHA"),
    "runId": os.environ.get("GITHUB_RUN_ID"),
    "distribution": "play",
    "appEnv": app_env,
    "artifact": artifact,
    "sha256": checksum,
}
with open(manifest_path, "x", encoding="utf-8") as stream:
    json.dump(manifest, stream, indent=2)
    stream.write("\n")
PYTHON
    if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
      printf 'sha256=%s\nfilename=%s\n' "$checksum" "$artifact_name" >> "$GITHUB_OUTPUT"
    fi
    ;;
  check)
    [[ $# == 2 ]] || fail 'Usage: verify-release-artifact.sh check <downloaded-artifact-dir>'
    python3 - "$2" "$artifact_name" "$app_env" <<'PYTHON'
import hashlib
import json
import os
from pathlib import Path
import re
import sys

root = Path(sys.argv[1])
artifact = sys.argv[2]
app_env = sys.argv[3]
paths = [root / name for name in (artifact, f"{artifact}.sha256", "release-manifest.json")]
expected = os.environ.get("RELEASE_EXPECTED_SHA256", "")
if not re.fullmatch("[a-f0-9]{64}", expected):
    sys.exit("The expected build checksum is missing or invalid.")
if root.is_symlink() or any(p.is_symlink() or not p.is_file() or not p.stat().st_size for p in paths):
    sys.exit("The downloaded release artifact is missing, empty or unsafe.")
with paths[0].open("rb") as bundle:
    if hashlib.file_digest(bundle, "sha256").hexdigest() != expected:
        sys.exit("The AAB checksum does not match the verified build.")
if paths[1].read_text(encoding="utf-8") != f"{expected}  {artifact}\n":
    sys.exit("The checksum file does not match the verified build.")
with paths[2].open(encoding="utf-8") as stream:
    manifest = json.load(stream)
if manifest != {
    "packageId": "com.storescanmobile",
    "versionName": os.environ["RELEASE_VERSION_NAME"],
    "versionCode": int(os.environ["RELEASE_VERSION_CODE"]),
    "commit": os.environ.get("GITHUB_SHA"),
    "runId": os.environ.get("GITHUB_RUN_ID"),
    "distribution": "play",
    "appEnv": app_env,
    "artifact": artifact,
    "sha256": expected,
}:
    sys.exit("The release manifest does not match this workflow run.")
print("The downloaded bundle matches the verified build.")
PYTHON
    ;;
  *)
    fail 'Usage: verify-release-artifact.sh build|check ...'
    ;;
esac
