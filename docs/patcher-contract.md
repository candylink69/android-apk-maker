# Patcher Contract

## base.apk (shell) invariants
- Package: `com.webapp.shell`
- FileProvider authority: `com.webapp.shell.fileprovider`
- Dynamic-receiver permission: `com.webapp.shell.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`
- Config file: `assets/shell_config.json`
- Web content root: `assets/www/` (default start: `index.html`)
- Splash logo: `assets/splash_logo.png` (optional)
- Icons: `res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png`
- Stored (uncompressed) entries: `resources.arsc`

## What must be patched when package changes
1. `AndroidManifest.xml`:
   - `<manifest package="…">`
   - `androidx.core.content.FileProvider` authority = `<newpackage>.fileprovider`
   - `android.permission.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` renamed to `<newpackage>.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`
   - `versionCode`, `versionName`
   - `android:label` (from `resources.arsc` `app_name` string)
   - `<uses-permission>` list pruned to user's selection
2. `resources.arsc`: `app_name` string value updated (UTF-8 / UTF-16 per pool flags).

## Signing requirements
- v2 signature MUST be present for Android 11+ (API 30+) sideload reliability.
- `resources.arsc` must remain STORED (uncompressed).
- `META-INF/` from shell must be removed before re-signing.

## Pipeline tolerance
- If `manifest-patcher` or `arsc-patcher` missing: pipeline returns **unsigned, unchanged-manifest APK** with warnings.
- If `apk-signer` missing: pipeline returns **unsigned APK** (won't install) with warnings.
