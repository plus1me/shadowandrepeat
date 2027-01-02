#!/usr/bin/env bash
# Builds the Android App Bundle (.aab) for Google Play, signed with your upload key.
#
#   npm run android:bundle
#
# The first run creates the upload key (asks you for a password) and saves it OUTSIDE this project:
#   key:       ~/.shadowandrepeat/upload-key.jks
#   passwords: ~/.gradle/gradle.properties
# Back up both. You need the same key for every future update of the app.
set -euo pipefail
cd "$(dirname "$0")/.."

KEY_DIR="$HOME/.shadowandrepeat"
KEY="$KEY_DIR/upload-key.jks"
ALIAS="upload"
PROPS="$HOME/.gradle/gradle.properties"

say() { printf '\n\033[1;33m▸ %s\033[0m\n' "$1"; }
fail() { printf '\n\033[1;31m✗ %s\033[0m\n' "$1"; exit 1; }

# --- Java: use Android Studio's built-in Java if none is set up -------------------------------
if ! command -v java >/dev/null 2>&1 || ! java -version >/dev/null 2>&1; then
  for jdk in "/Applications/Android Studio.app/Contents/jbr/Contents/Home" "$HOME/Applications/Android Studio.app/Contents/jbr/Contents/Home"; do
    [ -d "$jdk" ] && export JAVA_HOME="$jdk" && export PATH="$JAVA_HOME/bin:$PATH" && break
  done
fi
command -v keytool >/dev/null 2>&1 || fail "Java not found. Install Android Studio (it includes Java), then run this again."

# --- Android SDK ---------------------------------------------------------------------------------
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
[ -d "$ANDROID_HOME" ] || fail "Android SDK not found at $ANDROID_HOME. Open Android Studio once (More Actions → SDK Manager) so it installs the SDK."

# --- Upload key (first run only) ----------------------------------------------------------------
if [ ! -f "$KEY" ]; then
  say "Creating your upload key (one time)"
  echo "Choose a password: at least 6 characters, letters and numbers only. Write it down."
  read -r -s -p "Password: " PW; echo
  read -r -s -p "Repeat:   " PW2; echo
  [ "$PW" = "$PW2" ] || fail "The passwords are different."
  [ "${#PW}" -ge 6 ] || fail "The password must have at least 6 characters."
  [[ "$PW" =~ ^[A-Za-z0-9]+$ ]] || fail "Use only letters and numbers in the password."
  mkdir -p "$KEY_DIR" "$HOME/.gradle"
  keytool -genkeypair -keystore "$KEY" -alias "$ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PW" -keypass "$PW" -dname "CN=Shadow and Repeat, O=Plus1me UG, C=DE"
  touch "$PROPS"
  grep -v '^SHADOW_UPLOAD_' "$PROPS" > "$PROPS.tmp" || true
  mv "$PROPS.tmp" "$PROPS"
  {
    echo "SHADOW_UPLOAD_STORE_FILE=$KEY"
    echo "SHADOW_UPLOAD_STORE_PASSWORD=$PW"
    echo "SHADOW_UPLOAD_KEY_ALIAS=$ALIAS"
    echo "SHADOW_UPLOAD_KEY_PASSWORD=$PW"
  } >> "$PROPS"
  chmod 600 "$KEY" "$PROPS"
  echo "Upload key saved to $KEY — back it up (e.g. in your password manager) together with the password."
fi
grep -q '^SHADOW_UPLOAD_STORE_FILE=' "$PROPS" 2>/dev/null || fail "Key passwords missing in $PROPS. Delete $KEY and run again to create a new key (only if you have never uploaded with it)."

# --- Build ---------------------------------------------------------------------------------------
say "Installing packages"
npm install

say "Updating the Android project from app.json (name, package, permissions, signing)"
CI=1 npx expo prebuild --platform android --clean --no-install
# prebuild --clean removes local.properties; tell Gradle where the Android SDK is.
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

say "Building the app bundle (takes a few minutes the first time)"
(cd android && ./gradlew bundleRelease)

VERSION=$(node -p "require('./app.json').expo.version")
CODE=$(node -p "require('./app.json').expo.android.versionCode")
OUT="$HOME/Desktop/shadowandrepeat-$VERSION-$CODE.aab"
cp android/app/build/outputs/bundle/release/app-release.aab "$OUT"

say "Done"
echo "Upload this file to Google Play:  $OUT"
echo "For the next update, raise \"versionCode\" in app.json (now $CODE) before building again."
