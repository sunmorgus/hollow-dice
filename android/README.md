# Hollow Dice for Fire HD 8

Download **HollowDice-1.0.N.apk** directly from [Releases](https://github.com/sunmorgus/hollow-dice/releases) and open it in Files. If the browser cannot download APKs, extract the optional Fire ZIP in Files. For USB installation, run these commands from a folder containing just the APK.

```sh
adb install -r HollowDice-*.apk
adb shell am start -n com.sunmorgus.hollowdice/.GameActivity
```

The APK bundles the repo’s dist directory, runs offline in portrait and landscape, and needs no Play Services. Enable auto-rotate in the tablet’s quick settings to switch orientations during play. It targets Fire OS 6 or newer (API 25+) with an updated Chromium WebView. Very old WebViews may fail to load modern JavaScript. Use the in-game backup menu to transfer JSON saves between devices. Uninstalling erases local progress.

## Keep the same signature across builds

By default CI generates a temporary test key per run. Android will reject an update signed with a different key. **Export your save before uninstalling** if switching keys. For repeat installs, run this once before your first install with GitHub CLI authenticated, then rerun the workflow. Keep the key and password safe outside the repo.

```bash
(
  set -eu
  umask 077
  key="$HOME/hollow-dice-fire.jks"
  test ! -e "$key"
  export FIRE_PASSWORD="$(openssl rand -hex 24)"
  keytool -genkeypair -keystore "$key" -storepass:env FIRE_PASSWORD -keypass:env FIRE_PASSWORD -alias fire -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Hollow Dice"
  printf '%s' "$FIRE_PASSWORD" > "$key.password"
  gh secret set FIRE_PASSWORD -R sunmorgus/hollow-dice < "$key.password"
  base64 < "$key" | gh secret set FIRE_KEYSTORE -R sunmorgus/hollow-dice
)
```

## Local development

With JDK 17, Node 22, Gradle 8.11.1, Android SDK platform 35 and build tools 35.0.0, run `gradle -p android installDebug` from the repository root. Local debug builds reuse the same computer's Android debug key. Keep that key to update in place. Android-only web adjustments are staged under build/game and leave the web and iOS sources alone.
