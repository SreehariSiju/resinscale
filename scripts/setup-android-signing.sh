#!/usr/bin/env bash
# Run once, on your own computer, from the repo folder (needs: keytool from a JDK, and gh logged in).
# Creates a permanent APK signing key and stores it as GitHub Actions secrets, so every
# APK the workflow builds is signed with the same key and installs as an update.
set -euo pipefail
KS="${1:-$HOME/stl-to-grams-release.jks}"
ALIAS=stltograms
if [ -e "$KS" ]; then echo "$KS already exists; reusing it."; read -rsp "Keystore password: " PW; echo
else
  PW=$(openssl rand -base64 24 | tr -d '/+=')
  keytool -genkeypair -v -keystore "$KS" -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
    -storepass "$PW" -keypass "$PW" -dname "CN=STL to Grams"
  echo "Created $KS. Back it up with its password; losing it means users can't update the app."
  echo "Password: $PW"
fi
base64 < "$KS" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64
printf %s "$PW" | gh secret set ANDROID_KEYSTORE_PASSWORD
printf %s "$PW" | gh secret set ANDROID_KEY_PASSWORD
printf %s "$ALIAS" | gh secret set ANDROID_KEY_ALIAS
echo "Secrets set. Re-run the 'Build and deploy' workflow to publish a properly signed APK."
