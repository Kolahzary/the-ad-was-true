#!/bin/bash
# Turns everything in dist/ into one Android app, out/the-ad-was-true.apk, with plain SDK tools (no Gradle, no downloads).
# Run it through "pnpm app", which builds dist/ first. Signed with the local Android test key: for trying out, not for a store.
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd ../.. && pwd); W=$ROOT/out/android; APK=$ROOT/out/the-ad-was-true.apk
[ -f "$ROOT/dist/index.html" ] || { echo "run pnpm build first" >&2; exit 1; }
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}; T=$SDK/build-tools/36.0.0; J=$SDK/platforms/android-36/android.jar
rm -rf "$W"; mkdir -p "$W/classes" "$W/gen"
"$T/aapt2" compile --dir res -o "$W/res.zip"
"$T/aapt2" link -o "$W/base.apk" -I "$J" --manifest AndroidManifest.xml -A "$ROOT/dist" --java "$W/gen" "$W/res.zip"
javac -nowarn -Xlint:-deprecation -source 11 -target 11 -classpath "$J" -d "$W/classes" $(find src "$W/gen" -name '*.java')
"$T/d8" --release --min-api 26 --lib "$J" --output "$W" $(find "$W/classes" -name '*.class')
(cd "$W" && zip -q base.apk classes.dex)
"$T/zipalign" -f -P 16 4 "$W/base.apk" "$W/aligned.apk"
"$T/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --key-pass pass:android --out "$APK" "$W/aligned.apk"
"$T/apksigner" verify "$APK"
"$T/aapt2" dump badging "$APK" | grep -E '^(package|application-label:|launchable|uses-permission)'
ls -lh "$APK"
