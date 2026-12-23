# M2 Intelligence AI — Multi-Platform Install & Release Guide

## 1. Instant Device Installation (PWA — Ready Now)
Once you publish the app to your live HTTPS URL:
- **Android (Chrome / Edge):** Open the live link → tap **Install App** in the navigation drawer.
- **iPhone / iPad (Safari):** Open the live link → tap **Share** → **Add to Home Screen**.
- **Computer (Windows / macOS / Linux):** Open the live link in Chrome or Edge → tap **Install App**.

All required PWA files are generated automatically by `npm run build`:
- `dist/manifest.webmanifest`
- `dist/sw.js`
- `dist/pwa-192x192.png`, `dist/pwa-512x512.png`, `dist/pwa-maskable-512x512.png`, `dist/apple-touch-icon.png`

## 2. Android Signed APK / Play Store AAB
Prepared files:
- `twa-manifest.json` (Bubblewrap TWA)
- `capacitor.config.json` (Capacitor native wrapper)
- `public/.well-known/assetlinks.json.example` (rename to `assetlinks.json` after inserting your SHA-256 fingerprint)

Build with Bubblewrap (recommended for PWAs):
```bash
npm install -g @bubblewrap/cli
bubblewrap build
```
Then set `ANDROID_KEYSTORE_PATH` on your build runner, publish the signed APK/AAB over HTTPS, and update the release via the admin endpoint `POST /api/app/releases`.

## 3. iPhone / iPad (App Store / TestFlight IPA)
Requires macOS with Xcode and an Apple Developer Account:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios
npm run build && npx cap sync ios
npx cap open ios
```
Configure your `APPLE_TEAM_ID` and provisioning profile in Xcode, then distribute via TestFlight or the App Store.

## 4. Desktop (Windows / macOS / Linux)
To wrap `dist/` as native installers (`.exe`, `.dmg`, `.AppImage`), initialize Electron or Tauri locally, configure your code-signing certificate (`DESKTOP_CODESIGN_CERT` or `CSC_LINK`), build, and publish the HTTPS installer URLs.

## 5. Publishing Updates
Update `data/app_releases.json` (or `POST /api/app/releases` as an authenticated admin) with a bumped semver version and release notes. Clients automatically display the **Update Available** badge beside **Install App**.
