# Android-APK Maker — Architecture

## Overview
100% client-side HTML → APK platform. No backend, no API. Runs on any static host (GitHub Pages / Cloudflare Pages).

## Flow
1. **Wizard (steps 1–9)**: collects settings into `state` (JSON).
2. **Build (step 10)**: `build-pipeline.js` orchestrates:
   - `apk-loader.js` → fetch `shell/base.apk`
   - `apk-unzip.js` → fflate unzip → `Map<path, bytes>`
   - `shell-config-patcher.js` → update `assets/shell_config.json`
   - `assets-injector.js` → add `assets/www/*` + `assets/splash_logo.png`
   - `icon-packager.js` → write 5 mipmap PNGs
   - `manifest-patcher.js` → patch binary `AndroidManifest.xml` (package, version, permissions, authority, FGS)
   - `arsc-patcher.js` → patch `resources.arsc` (app_name label)
   - `apk-repack.js` → repack ZIP (META-INF dropped, resources.arsc stored)
   - `signing/apk-signer.js` → v1/v2 signature
   - Download blob

## Heavy modules (later batches)
- `patcher/axml-parser.js` — binary AXML reader/writer
- `patcher/manifest-patcher.js` — uses axml-parser
- `patcher/arsc-patcher.js` — binary resources.arsc
- `patcher/permission-pruner.js` — trims unused permissions
- `signing/apk-signer.js` — v1 (JAR) + v2 signature
- `signing/zipalign.js` — 4-byte alignment for stored entries

## Hosting
Static only. Recommended: Cloudflare Pages (free, fast) or GitHub Pages.
Required libs in `libs/`: `fflate.min.js`.
