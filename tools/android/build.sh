#!/bin/bash
# Turns one game into an Android app with plain SDK tools (no Gradle, no downloads).
#   tools/android/build.sh picnic-panic   ->  dist/picnic-panic.apk
# The game needs an android/ folder: app.env (ID, CODE, VERSION) and res/ (name, colours, icon, Back button).
# Signed with the local Android test key, so it is for trying out, not for a store.
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd ../.. && pwd); GAME=${1:?which game?}; APP=$ROOT/games/$GAME/android
[ -f "$APP/app.env" ] || { echo "$GAME has no android/app.env yet" >&2; exit 1; }
[ -f "$ROOT/dist/$GAME/index.html" ] || { echo "run pnpm build first" >&2; exit 1; }
source "$APP/app.env"
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}; T=$SDK/build-tools/36.0.0; J=$SDK/platforms/android-36/android.jar
rm -rf out; mkdir -p out/classes out/gen
"$T/aapt2" compile --dir "$APP/res" -o out/res.zip
"$T/aapt2" link -o out/base.apk -I "$J" --manifest AndroidManifest.xml --rename-manifest-package "$ID" \
  --version-code "$CODE" --version-name "$VERSION" --replace-version -A "$ROOT/dist/$GAME" --java out/gen out/res.zip
javac -nowarn -source 11 -target 11 -classpath "$J" -d out/classes $(find src out/gen -name '*.java')
"$T/d8" --release --min-api 26 --lib "$J" --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
"$T/zipalign" -f -P 16 4 out/base.apk out/aligned.apk
"$T/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --key-pass pass:android --out "$ROOT/dist/$GAME.apk" out/aligned.apk
"$T/apksigner" verify "$ROOT/dist/$GAME.apk"
"$T/aapt2" dump badging "$ROOT/dist/$GAME.apk" | grep -E '^(package|application-label:|launchable)'
ls -l "$ROOT/dist/$GAME.apk"
