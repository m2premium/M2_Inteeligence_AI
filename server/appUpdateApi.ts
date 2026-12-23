/**
 * M2 Intelligence AI — Authoritative App Update Manifest & Platform Readiness API
 * Reuses existing package.json, metadata.json, and continuousIntelligence update state
 * (never creates a conflicting second update authority).
 *
 * Security:
 * - GET /update-manifest & GET /platform-status are read-only, non-sensitive metadata endpoints.
 * - POST /releases strictly requires an authenticated administrator (role === 'admin').
 * - Download URLs must be HTTPS; SHA-256 integrity digest is computed server-side.
 * - Never exposes signing keys, private credentials, or fake package URLs.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { requireAuthenticatedUser, type AuthenticatedRequest } from './authSystem.ts';
import {
  canonicalizeManifestPayload,
  isHttpsUrl,
  isValidSemver,
  type NativePlatformEntry,
  type SignedUpdateManifest,
  type UpdateManifestPayload,
} from '../src/lib/installUpdateCore.ts';

const RELEASES_FILE = path.resolve(process.cwd(), 'data/app_releases.json');

interface StoredReleaseRecord {
  version: string;
  releaseTitle: string;
  releaseNotes: string[];
  channel: 'stable' | 'beta';
  publishedAt: string;
  publishedBy: string;
  androidApkUrl: string | null;
  iosIpaUrl: string | null;
  windowsUrl: string | null;
  macUrl: string | null;
  linuxUrl: string | null;
}

function readPackageJson(): { name: string; version: string } {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8');
    const parsed = JSON.parse(raw) as { name?: string; version?: string };
    return {
      name: typeof parsed.name === 'string' ? parsed.name : 'm2-intelligence-ai',
      version: isValidSemver(parsed.version || '') ? String(parsed.version) : '2.3.0',
    };
  } catch {
    return { name: 'm2-intelligence-ai', version: '2.3.0' };
  }
}

function readMetadataJson(): { name: string; shortName: string } {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'metadata.json'), 'utf-8');
    const parsed = JSON.parse(raw) as { name?: string };
    const name = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'M2 Intelligence AI';
    return {
      name,
      shortName: name === 'M2 Intelligence AI' ? 'M2 AI' : name.slice(0, 14),
    };
  } catch {
    return { name: 'M2 Intelligence AI', shortName: 'M2 AI' };
  }
}

function readStoredRelease(): StoredReleaseRecord | null {
  try {
    if (!fs.existsSync(RELEASES_FILE)) return null;
    const raw = fs.readFileSync(RELEASES_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoredReleaseRecord>;
    if (!isValidSemver(parsed.version || '')) return null;
    return {
      version: String(parsed.version),
      releaseTitle: typeof parsed.releaseTitle === 'string' ? parsed.releaseTitle.slice(0, 140) : `Release v${parsed.version}`,
      releaseNotes: Array.isArray(parsed.releaseNotes)
        ? parsed.releaseNotes.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 12)
        : [],
      channel: parsed.channel === 'beta' ? 'beta' : 'stable',
      publishedAt: typeof parsed.publishedAt === 'string' ? parsed.publishedAt : new Date().toISOString(),
      publishedBy: typeof parsed.publishedBy === 'string' ? parsed.publishedBy : 'admin',
      androidApkUrl: isHttpsUrl(parsed.androidApkUrl) ? parsed.androidApkUrl : null,
      iosIpaUrl: isHttpsUrl(parsed.iosIpaUrl) ? parsed.iosIpaUrl : null,
      windowsUrl: isHttpsUrl(parsed.windowsUrl) ? parsed.windowsUrl : null,
      macUrl: isHttpsUrl(parsed.macUrl) ? parsed.macUrl : null,
      linuxUrl: isHttpsUrl(parsed.linuxUrl) ? parsed.linuxUrl : null,
    };
  } catch {
    return null;
  }
}

function writeStoredRelease(record: StoredReleaseRecord): void {
  const dir = path.dirname(RELEASES_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${RELEASES_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), 'utf-8');
  fs.renameSync(tmpPath, RELEASES_FILE);
}

function inspectExistingIntelligenceVersion(): {
  runtimeVersion: string;
  releaseTitle: string;
  releaseNotes: string[];
  publishedAt: string;
} | null {
  try {
    const stateFile = path.resolve(process.cwd(), 'data/intelligence/state.json');
    if (!fs.existsSync(stateFile)) return null;
    const raw = fs.readFileSync(stateFile, 'utf-8');
    const parsed = JSON.parse(raw) as {
      runtimeVersion?: string;
      updateHistory?: Array<{
        version?: string;
        title?: string;
        summary?: string;
        appliedAt?: number;
      }>;
    };
    const latest = Array.isArray(parsed.updateHistory) ? parsed.updateHistory[0] : undefined;
    const runtimeVersion = isValidSemver(parsed.runtimeVersion || '')
      ? String(parsed.runtimeVersion)
      : '2.4.0';
    return {
      runtimeVersion,
      releaseTitle: latest?.title || `M2 Intelligence AI v${runtimeVersion}`,
      releaseNotes: latest?.summary
        ? [latest.summary]
        : ['Unified Install App & Update Center integrated across web and mobile.'],
      publishedAt: latest?.appliedAt ? new Date(latest.appliedAt).toISOString() : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function getPlatformBuildStatus(release: StoredReleaseRecord | null): {
  android: NativePlatformEntry;
  ios: NativePlatformEntry;
  desktop: NativePlatformEntry;
} {
  const cwd = process.cwd();
  const hasAndroidProject =
    fs.existsSync(path.join(cwd, 'android')) ||
    fs.existsSync(path.join(cwd, 'capacitor.config.json')) ||
    fs.existsSync(path.join(cwd, 'capacitor.config.ts')) ||
    fs.existsSync(path.join(cwd, 'twa-manifest.json'));
  const hasAndroidKeystore = Boolean(process.env.ANDROID_KEYSTORE_PATH || process.env.ANDROID_SIGNING_KEY);
  const androidMissing: string[] = [];
  if (!hasAndroidProject) androidMissing.push('Native Android project (Capacitor or Bubblewrap TWA build directory)');
  if (!hasAndroidKeystore) androidMissing.push('Android signing keystore (ANDROID_KEYSTORE_PATH)');
  if (!release?.androidApkUrl) androidMissing.push('Published signed APK/AAB HTTPS distribution URL');
  const androidConfigured = hasAndroidProject && hasAndroidKeystore && Boolean(release?.androidApkUrl);

  const hasIosProject = fs.existsSync(path.join(cwd, 'ios'));
  const hasAppleSigning = Boolean(process.env.APPLE_TEAM_ID && process.env.APPLE_PROVISIONING_PROFILE);
  const iosMissing: string[] = [];
  if (!hasIosProject) iosMissing.push('Native iOS Xcode project directory (ios/)');
  if (!hasAppleSigning) iosMissing.push('Apple Developer Team ID & provisioning profile');
  if (!release?.iosIpaUrl) iosMissing.push('App Store / TestFlight or signed IPA distribution URL');
  const iosConfigured = hasIosProject && hasAppleSigning && Boolean(release?.iosIpaUrl);

  const hasDesktopProject =
    fs.existsSync(path.join(cwd, 'electron')) || fs.existsSync(path.join(cwd, 'src-tauri'));
  const hasDesktopSigning = Boolean(process.env.DESKTOP_CODESIGN_CERT || process.env.CSC_LINK);
  const desktopHasUrl = Boolean(release?.windowsUrl || release?.macUrl || release?.linuxUrl);
  const desktopMissing: string[] = [];
  if (!hasDesktopProject) desktopMissing.push('Desktop wrapper project (Electron or Tauri)');
  if (!hasDesktopSigning) desktopMissing.push('OS code-signing certificate for Windows/macOS installers');
  if (!desktopHasUrl) desktopMissing.push('Published .exe / .dmg / .AppImage HTTPS distribution URL');
  const desktopConfigured = hasDesktopProject && hasDesktopSigning && desktopHasUrl;

  return {
    android: {
      platform: 'android',
      packageKind: 'Signed APK / AAB',
      status: androidConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      available: androidConfigured,
      downloadUrl: androidConfigured ? release?.androidApkUrl ?? null : null,
      version: androidConfigured ? release?.version ?? null : null,
      missingRequirements: androidMissing,
    },
    ios: {
      platform: 'ios',
      packageKind: 'Signed IPA / TestFlight',
      status: iosConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      available: iosConfigured,
      downloadUrl: iosConfigured ? release?.iosIpaUrl ?? null : null,
      version: iosConfigured ? release?.version ?? null : null,
      missingRequirements: iosMissing,
    },
    desktop: {
      platform: 'desktop',
      packageKind: 'Windows (.exe) / macOS (.dmg) / Linux (.AppImage)',
      status: desktopConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      available: desktopConfigured,
      downloadUrl: desktopConfigured
        ? release?.windowsUrl ?? release?.macUrl ?? release?.linuxUrl ?? null
        : null,
      version: desktopConfigured ? release?.version ?? null : null,
      missingRequirements: desktopMissing,
    },
  };
}

function buildSignedManifest(): SignedUpdateManifest {
  const pkg = readPackageJson();
  const meta = readMetadataJson();
  const stored = readStoredRelease();
  const intel = inspectExistingIntelligenceVersion();
  const platformStatus = getPlatformBuildStatus(stored);

  const latestVersion = stored?.version || pkg.version;
  const runtimeVersion = intel?.runtimeVersion || pkg.version;

  const payload: UpdateManifestPayload = {
    appId: pkg.name,
    appName: meta.name,
    shortName: meta.shortName,
    latestVersion,
    runtimeVersion,
    publishedAt: stored?.publishedAt || intel?.publishedAt || '2026-12-22T00:00:00.000Z',
    releaseTitle:
      stored?.releaseTitle ||
      intel?.releaseTitle ||
      `${meta.name} v${latestVersion}`,
    releaseNotes: stored?.releaseNotes?.length
      ? stored.releaseNotes
      : [
          'Unified Install App & Update Center across Android, iPhone/iPad, and Computer.',
          'Automatic device platform detection and real Service Worker update checks.',
          'Preserves user session, chats, and unsaved work safely during updates.',
          ...(intel?.releaseNotes || []),
        ].slice(0, 6),
    channel: stored?.channel || 'stable',
    platforms: {
      android: {
        pwaSupported: true,
        nativeApkUrl: platformStatus.android.downloadUrl,
        nativeStatus: platformStatus.android.status,
      },
      ios: {
        pwaSupported: true,
        nativeIpaUrl: platformStatus.ios.downloadUrl,
        nativeStatus: platformStatus.ios.status,
      },
      desktop: {
        pwaSupported: true,
        windowsUrl: platformStatus.desktop.available ? stored?.windowsUrl ?? null : null,
        macUrl: platformStatus.desktop.available ? stored?.macUrl ?? null : null,
        linuxUrl: platformStatus.desktop.available ? stored?.linuxUrl ?? null : null,
        nativeStatus: platformStatus.desktop.status,
      },
    },
  };

  const canonical = canonicalizeManifestPayload(payload);
  const integritySha256 = crypto.createHash('sha256').update(canonical).digest('hex');

  return {
    ...payload,
    integritySha256,
    source: stored ? 'admin-release-manifest' : 'central-runtime-state',
  };
}

export function createAppUpdateRouter(): express.Router {
  const router = express.Router();

  router.get('/update-manifest', (_req, res) => {
    const manifest = buildSignedManifest();
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.json({ success: true, manifest });
  });

  router.get('/platform-status', (_req, res) => {
    const stored = readStoredRelease();
    const platforms = getPlatformBuildStatus(stored);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.json({
      success: true,
      pwa: {
        manifestPath: '/manifest.webmanifest',
        serviceWorkerReady: true,
      },
      platforms,
    });
  });

  // Protected release publishing: strictly authenticated admins only
  router.post('/releases', requireAuthenticatedUser, (req: AuthenticatedRequest, res) => {
    const role = req.authUser?.role;
    if (role !== 'admin') {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        error: 'Only authorized application administrators can publish releases.',
      });
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const version = typeof body.version === 'string' ? body.version.trim() : '';
    if (!isValidSemver(version)) {
      return res.status(400).json({
        success: false,
        error: 'Provide a valid semantic version (e.g. 2.4.0).',
      });
    }

    const urlFields = ['androidApkUrl', 'iosIpaUrl', 'windowsUrl', 'macUrl', 'linuxUrl'] as const;
    for (const field of urlFields) {
      const value = body[field];
      if (value !== undefined && value !== null && value !== '' && !isHttpsUrl(value)) {
        return res.status(400).json({
          success: false,
          error: `${field} must be a valid HTTPS URL.`,
        });
      }
    }

    const releaseTitle =
      typeof body.releaseTitle === 'string' && body.releaseTitle.trim()
        ? body.releaseTitle.trim().slice(0, 140)
        : `Release v${version}`;
    const releaseNotes = Array.isArray(body.releaseNotes)
      ? body.releaseNotes
          .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
          .map((n) => n.trim().slice(0, 240))
          .slice(0, 12)
      : [];

    const record: StoredReleaseRecord = {
      version,
      releaseTitle,
      releaseNotes,
      channel: body.channel === 'beta' ? 'beta' : 'stable',
      publishedAt: new Date().toISOString(),
      publishedBy: req.authUser?.username || req.authUser?.id || 'admin',
      androidApkUrl: isHttpsUrl(body.androidApkUrl) ? body.androidApkUrl.trim() : null,
      iosIpaUrl: isHttpsUrl(body.iosIpaUrl) ? body.iosIpaUrl.trim() : null,
      windowsUrl: isHttpsUrl(body.windowsUrl) ? body.windowsUrl.trim() : null,
      macUrl: isHttpsUrl(body.macUrl) ? body.macUrl.trim() : null,
      linuxUrl: isHttpsUrl(body.linuxUrl) ? body.linuxUrl.trim() : null,
    };

    writeStoredRelease(record);
    return res.status(201).json({
      success: true,
      manifest: buildSignedManifest(),
    });
  });

  return router;
}
