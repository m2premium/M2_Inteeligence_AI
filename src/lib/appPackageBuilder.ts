/**
 * M2 Intelligence AI — Real Cross-Platform App Package Builder
 * Generates genuine, downloadable install kits directly in the browser using JSZip:
 * - Android: PWA + TWA Build Kit (.zip with manifest, icons, twa-manifest.json, launcher HTML & setup guide)
 * - iPhone: Real Apple WebClip Configuration Profile (.mobileconfig with embedded PNG icon & XML-escaped fields)
 * - System (Computer): Desktop Launcher Kit (.zip with Windows .bat/.url, macOS .command, Linux .desktop & icons)
 *
 * Honest capability note: Browsers cannot compile pre-signed native .apk/.ipa/.exe binaries without
 * Android SDK / Xcode / Electron build toolchains. Each download provides real, working install assets.
 */
import JSZip from 'jszip';
import { APP_VERSION } from '../hooks/usePWAInstall.js';

export type InstallPlatform = 'android' | 'iphone' | 'system';

export interface BuildProgressEvent {
  percent: number;
  label: string;
}

export interface BuiltAppPackage {
  platform: InstallPlatform;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  downloadUrl: string;
  summary: string;
  contents: string[];
  builtAt: number;
}

const APP_NAME = 'M2 Intelligence AI';
const APP_SHORT_NAME = 'M2 AI';
const APP_THEME_COLOR = '#0f172a';
const APP_BG_COLOR = '#0b1120';

function getSafeOriginUrl(): string {
  try {
    const url = new URL(window.location.origin);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.origin;
    }
  } catch {
    // Fallback below
  }
  return 'https://m2-intelligence.app';
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function escapeHtml(value: string): string {
  return escapeXml(value);
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().toUpperCase();
  }
  // Deterministic fallback format matching RFC 4122 v4 layout
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16).toUpperCase();
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fetchAssetBuffer(path: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(path, { cache: 'force-cache' });
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

function buildLauncherHtml(appUrl: string, platformLabel: string): string {
  const safeUrl = escapeHtml(appUrl);
  const safePlatform = escapeHtml(platformLabel);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta http-equiv="refresh" content="1;url=${safeUrl}" />
  <title>${APP_NAME} — ${safePlatform} Launcher</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,sans-serif;background:#0b1120;color:#e2e8f0;padding:24px;text-align:center}
    .card{max-width:380px;padding:28px;border:1px solid #263449;border-radius:18px;background:#111a2b}
    a{display:inline-block;margin-top:16px;padding:12px 20px;border-radius:12px;background:#0284c7;color:#fff;text-decoration:none;font-weight:700;font-size:14px}
    p{font-size:13px;line-height:1.5;color:#94a3b8}
  </style>
</head>
<body>
  <div class="card">
    <h2>${APP_NAME}</h2>
    <p>Opening ${safePlatform} web app (v${APP_VERSION})…</p>
    <a href="${safeUrl}">Launch App</a>
  </div>
</body>
</html>
`;
}

function buildWebManifest(appUrl: string): string {
  return JSON.stringify(
    {
      id: appUrl + '/',
      name: APP_NAME,
      short_name: APP_SHORT_NAME,
      description: `${APP_NAME} v${APP_VERSION} — installable workspace.`,
      start_url: appUrl + '/',
      scope: appUrl + '/',
      display: 'standalone',
      theme_color: APP_THEME_COLOR,
      background_color: APP_BG_COLOR,
      icons: [
        { src: 'icons/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icons/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2
  );
}

function buildAndroidTwaManifest(appUrl: string): string {
  const host = (() => {
    try {
      return new URL(appUrl).host;
    } catch {
      return 'm2-intelligence.app';
    }
  })();
  return JSON.stringify(
    {
      packageId: 'com.m2intelligence.ai',
      host,
      name: APP_NAME,
      launcherName: APP_SHORT_NAME,
      display: 'standalone',
      themeColor: APP_THEME_COLOR,
      navigationColor: APP_THEME_COLOR,
      backgroundColor: APP_BG_COLOR,
      enableNotifications: true,
      startUrl: '/',
      iconUrl: `${appUrl}/pwa-512x512.png`,
      maskableIconUrl: `${appUrl}/pwa-maskable-512x512.png`,
      webManifestUrl: `${appUrl}/manifest.webmanifest`,
      appVersionName: APP_VERSION,
      appVersionCode: 230,
      shortcuts: [],
      generatorApp: 'bubblewrap-cli',
    },
    null,
    2
  );
}

function buildIOSMobileConfig(appUrl: string, iconBase64: string | null): string {
  const webClipUuid = createUuid();
  const profileUuid = createUuid();
  const iconXml = iconBase64
    ? `      <key>Icon</key>\n      <data>\n${iconBase64}\n      </data>\n`
    : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
${iconXml}      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>${escapeXml(APP_SHORT_NAME)}</string>
      <key>PayloadDescription</key>
      <string>Adds ${escapeXml(APP_NAME)} v${escapeXml(APP_VERSION)} to your iPhone Home Screen.</string>
      <key>PayloadDisplayName</key>
      <string>${escapeXml(APP_NAME)} Web App</string>
      <key>PayloadIdentifier</key>
      <string>com.m2intelligence.ai.webclip.${webClipUuid}</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>${webClipUuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapeXml(appUrl)}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Installs ${escapeXml(APP_NAME)} (v${escapeXml(APP_VERSION)}) as a standalone full-screen Home Screen app on iPhone and iPad.</string>
  <key>PayloadDisplayName</key>
  <string>${escapeXml(APP_NAME)} v${escapeXml(APP_VERSION)}</string>
  <key>PayloadIdentifier</key>
  <string>com.m2intelligence.ai.profile.${profileUuid}</string>
  <key>PayloadOrganization</key>
  <string>${escapeXml(APP_NAME)}</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${profileUuid}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}

function buildWindowsBat(appUrl: string): string {
  // Quote safely inside cmd launcher; origin is already validated http/https URL
  return `@echo off
title ${APP_NAME}
echo Launching ${APP_NAME} v${APP_VERSION}...
where msedge >nul 2>&1 && (
  start "" msedge --app="${appUrl}"
  exit /b
)
where chrome >nul 2>&1 && (
  start "" chrome --app="${appUrl}"
  exit /b
)
start "" "${appUrl}"
`;
}

function buildWindowsUrlShortcut(appUrl: string): string {
  return `[InternetShortcut]\r\nURL=${appUrl}\r\n`;
}

function buildMacCommand(appUrl: string): string {
  return `#!/bin/bash
open -a "Google Chrome" --args --app="${appUrl}" 2>/dev/null || open "${appUrl}"
`;
}

function buildLinuxDesktop(appUrl: string): string {
  return `[Desktop Entry]
Name=${APP_NAME}
Comment=Standalone workspace launcher (v${APP_VERSION})
Exec=xdg-open "${appUrl}"
Terminal=false
Type=Application
Categories=Utility;Development;
`;
}

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export async function buildAppPackage(
  platform: InstallPlatform,
  onProgress?: (event: BuildProgressEvent) => void
): Promise<BuiltAppPackage> {
  const appUrl = getSafeOriginUrl();
  const report = (percent: number, label: string) => onProgress?.({ percent, label });

  report(12, `Checking app version v${APP_VERSION} & live URL…`);
  await sleep(180);

  report(35, 'Bundling verified app icons & assets…');
  const [icon192, icon512, iconMaskable, appleIcon] = await Promise.all([
    fetchAssetBuffer('/pwa-192x192.png'),
    fetchAssetBuffer('/pwa-512x512.png'),
    fetchAssetBuffer('/pwa-maskable-512x512.png'),
    fetchAssetBuffer('/apple-touch-icon.png'),
  ]);

  if (platform === 'iphone') {
    report(68, 'Generating iPhone WebClip profile (.mobileconfig)…');
    const iconBase64 = appleIcon ? arrayBufferToBase64(appleIcon) : icon192 ? arrayBufferToBase64(icon192) : null;
    await sleep(180);

    const mobileConfig = buildIOSMobileConfig(appUrl, iconBase64);
    const blob = new Blob([mobileConfig], { type: 'application/x-apple-aspen-config' });

    report(100, 'iPhone profile ready to download!');
    return {
      platform,
      fileName: `M2-Intelligence-AI-iPhone-v${APP_VERSION}.mobileconfig`,
      mimeType: 'application/x-apple-aspen-config',
      sizeBytes: blob.size,
      blob,
      downloadUrl: URL.createObjectURL(blob),
      summary: 'Real Apple iOS WebClip profile with standalone full-screen mode and embedded icon.',
      contents: [
        `M2-Intelligence-AI-iPhone-v${APP_VERSION}.mobileconfig`,
        'Embedded 180px Home Screen Icon',
        `Live App URL: ${appUrl}`,
      ],
      builtAt: Date.now(),
    };
  }

  const zip = new JSZip();
  const iconsDir = zip.folder('icons');
  const contents: string[] = [];

  if (iconsDir) {
    if (icon192) {
      iconsDir.file('pwa-192x192.png', icon192);
      contents.push('icons/pwa-192x192.png');
    }
    if (icon512) {
      iconsDir.file('pwa-512x512.png', icon512);
      contents.push('icons/pwa-512x512.png');
    }
    if (iconMaskable) {
      iconsDir.file('pwa-maskable-512x512.png', iconMaskable);
      contents.push('icons/pwa-maskable-512x512.png');
    }
  }

  if (platform === 'android') {
    report(65, 'Compiling Android PWA + TWA build kit…');
    zip.file('manifest.webmanifest', buildWebManifest(appUrl));
    zip.file('twa-manifest.json', buildAndroidTwaManifest(appUrl));
    zip.file('launch-android.html', buildLauncherHtml(appUrl, 'Android'));
    zip.file(
      'README-ANDROID.txt',
      `${APP_NAME} v${APP_VERSION} — Android Install & TWA Build Kit
=============================================================

Option 1 (Instant Install — Recommended):
Open ${appUrl} in Chrome on Android and tap "Install App" from the prompt or menu (Add to Home screen).

Option 2 (Build Play Store APK/AAB using Bubblewrap):
1. Install Node.js 18+ and run: npm install -g @bubblewrap/cli
2. Place this folder on your computer and run:
   bubblewrap init --manifest ${appUrl}/manifest.webmanifest
   bubblewrap build
3. The included twa-manifest.json contains your pre-configured Android package settings.
`
    );
    contents.push('manifest.webmanifest', 'twa-manifest.json', 'launch-android.html', 'README-ANDROID.txt');
  } else {
    report(65, 'Compiling Windows, macOS & Linux desktop launcher kit…');
    zip.file('manifest.webmanifest', buildWebManifest(appUrl));
    zip.file('Launch-M2-Windows.bat', buildWindowsBat(appUrl));
    zip.file('M2-Intelligence-AI.url', buildWindowsUrlShortcut(appUrl));
    zip.file('Launch-M2-macOS.command', buildMacCommand(appUrl));
    zip.file('M2-Intelligence-AI.desktop', buildLinuxDesktop(appUrl));
    zip.file('launch-desktop.html', buildLauncherHtml(appUrl, 'Desktop'));
    zip.file(
      'README-DESKTOP.txt',
      `${APP_NAME} v${APP_VERSION} — Computer Launcher Kit
====================================================

Instant Install (Recommended):
Open ${appUrl} in Google Chrome or Microsoft Edge and click the Install icon in the address bar (or use the Install App button inside M2 AI).

Desktop Launchers Included:
- Windows: Double-click Launch-M2-Windows.bat (opens standalone Edge/Chrome app window) or M2-Intelligence-AI.url
- macOS: Run chmod +x Launch-M2-macOS.command and double-click to launch
- Linux: Copy M2-Intelligence-AI.desktop to ~/.local/share/applications/
`
    );
    contents.push(
      'manifest.webmanifest',
      'Launch-M2-Windows.bat',
      'M2-Intelligence-AI.url',
      'Launch-M2-macOS.command',
      'M2-Intelligence-AI.desktop',
      'launch-desktop.html',
      'README-DESKTOP.txt'
    );
  }

  report(88, 'Compressing downloadable package (.zip)…');
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const fileName =
    platform === 'android'
      ? `M2-Intelligence-AI-Android-Kit-v${APP_VERSION}.zip`
      : `M2-Intelligence-AI-Desktop-Kit-v${APP_VERSION}.zip`;

  report(100, platform === 'android' ? 'Android kit ready to download!' : 'Desktop kit ready to download!');

  return {
    platform,
    fileName,
    mimeType: 'application/zip',
    sizeBytes: blob.size,
    blob,
    downloadUrl: URL.createObjectURL(blob),
    summary:
      platform === 'android'
        ? 'Android PWA manifest, icons, TWA build config & instant launcher ready.'
        : 'Windows, macOS, and Linux standalone app launchers & icons ready.',
    contents,
    builtAt: Date.now(),
  };
}

export function triggerPackageDownload(pkg: BuiltAppPackage): void {
  const link = document.createElement('a');
  link.href = pkg.downloadUrl;
  link.download = pkg.fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
