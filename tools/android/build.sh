#!/bin/bash
# Turns everything in dist/ into one Android app, out/the-ad-was-true.apk, with plain SDK tools (no Gradle, no downloads).
# Run it through "pnpm app", which builds dist/ first. Signed with the local Android test key: for trying out, not for sharing.
# For another key set ANDROID_KEYSTORE (path) and ANDROID_KEYSTORE_PASSWORD, and if they are needed ANDROID_KEY_ALIAS
# (more than one key in the file) and ANDROID_KEY_PASSWORD (not the same as the keystore's). Releases do: .github/workflows/release.yml
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd ../.. && pwd); W=$ROOT/out/android; APK=$ROOT/out/the-ad-was-true.apk
[ -f "$ROOT/dist/index.html" ] || { echo "run pnpm build first" >&2; exit 1; }
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}; T=$SDK/build-tools/36.0.0; J=$SDK/platforms/android-36/android.jar
[ -x "$T/aapt2" ] && [ -f "$J" ] || { echo "needs build tools 36.0.0 and platform 36 in $SDK (set ANDROID_HOME if the SDK is elsewhere)" >&2; exit 1; }
if [ -z "${ANDROID_KEYSTORE:-}" ]; then
  ANDROID_KEYSTORE=$HOME/.android/debug.keystore ANDROID_KEYSTORE_PASSWORD=android ANDROID_KEY_ALIAS=androiddebugkey ANDROID_KEY_PASSWORD=android
fi
[ -f "$ANDROID_KEYSTORE" ] || { echo "no keystore at $ANDROID_KEYSTORE" >&2; exit 1; }
[ -n "${ANDROID_KEYSTORE_PASSWORD:-}" ] || { echo "ANDROID_KEYSTORE is set, so ANDROID_KEYSTORE_PASSWORD is needed too" >&2; exit 1; }
export ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_PASSWORD=${ANDROID_KEY_PASSWORD:-$ANDROID_KEYSTORE_PASSWORD}
rm -rf "$W"; mkdir -p "$W/classes" "$W/gen"
# the app has no use for the pictures under shared links, nor for the copy the website keeps
cp -R "$ROOT/dist" "$W/dist"; rm -rf "$W/dist/previews" "$W/dist/sw.js"
"$T/aapt2" compile --dir res -o "$W/res.zip"
"$T/aapt2" link -o "$W/base.apk" -I "$J" --manifest AndroidManifest.xml -A "$W/dist" --java "$W/gen" "$W/res.zip"
javac -nowarn -Xlint:-deprecation -source 11 -target 11 -classpath "$J" -d "$W/classes" $(find src "$W/gen" -name '*.java')
"$T/d8" --release --min-api 26 --lib "$J" --output "$W" $(find "$W/classes" -name '*.class')
(cd "$W" && zip -q base.apk classes.dex)
"$T/zipalign" -f -P 16 4 "$W/base.apk" "$W/aligned.apk"
"$T/apksigner" sign --ks "$ANDROID_KEYSTORE" ${ANDROID_KEY_ALIAS:+--ks-key-alias "$ANDROID_KEY_ALIAS"} \
  --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD --out "$APK" "$W/aligned.apk"
"$T/apksigner" verify --print-certs "$APK" | grep 'certificate SHA-256' # which key signed it; not a secret
"$T/aapt2" dump badging "$APK" | grep -E '^(package|application-label:|launchable|uses-permission)'
ls -lh "$APK"
