/**
 * M2 Intelligence AI — Universal Install & Update Core Helpers (M2-UNIVERSAL-INSTALL-023)
 * Pure, dependency-free helpers shared by UI, hook, and unit tests.
 */

export type InstallPlatform = 'android' | 'iphone' | 'system';

export type DesktopOS = 'windows' | 'macos' | 'linux' | 'unknown';

export type InstallState =
  | 'NOT_INSTALLED'
  | 'INSTALL_AVAILABLE'
  | 'INSTALLING'
  | 'INSTALLED'
  | 'UPDATE_AVAILABLE'
  | 'UP_TO_DATE'
  | 'INSTALLATION_FAILED'
  | 'PLATFORM_NOT_SUPPORTED';

export type NativeBuildState = 'CONFIGURED' | 'NOT_CONFIGURED';

export interface NativePlatformEntry {
  platform: 'android' | 'ios' | 'desktop';
  packageKind: string;
  status: NativeBuildState;
  available: boolean;
  downloadUrl: string | null;
  version: string | null;
  missingRequirements: string[];
}

export interface UpdateManifestPayload {
  appId: string;
  appName: string;
  shortName: string;
  latestVersion: string;
  runtimeVersion: string;
  publishedAt: string;
  releaseTitle: string;
  releaseNotes: string[];
  channel: 'stable' | 'beta';
  platforms: {
    android: { pwaSupported: boolean; nativeApkUrl: string | null; nativeStatus: NativeBuildState };
    ios: { pwaSupported: boolean; nativeIpaUrl: string | null; nativeStatus: NativeBuildState };
    desktop: {
      pwaSupported: boolean;
      windowsUrl: string | null;
      macUrl: string | null;
      linuxUrl: string | null;
      nativeStatus: NativeBuildState;
    };
  };
}

export interface SignedUpdateManifest extends UpdateManifestPayload {
  integritySha256: string;
  source: string;
}

export interface DetectedDeviceInfo {
  platform: InstallPlatform;
  isAndroid: boolean;
  isIOS: boolean;
  desktopOS: DesktopOS;
  label: string;
}

const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/;

export function isValidSemver(value: string): boolean {
  return typeof value === 'string' && value.length <= 40 && SEMVER_REGEX.test(value.trim());
}

/**
 * Compares two semver strings (major.minor.patch).
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const cleanA = (a || '0.0.0').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = (b || '0.0.0').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(cleanA.length, cleanB.length, 3);
  for (let i = 0; i < maxLen; i++) {
    const va = cleanA[i] ?? 0;
    const vb = cleanB[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function detectDevicePlatform(
  userAgent?: string,
  navPlatform?: string,
  maxTouchPoints = 0
): DetectedDeviceInfo {
  const ua = (userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase();
  const plat = (navPlatform ?? (typeof navigator !== 'undefined' ? navigator.platform : '')).toLowerCase();
  const touchPoints =
    maxTouchPoints ||
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0);

  const isAndroid = /android/.test(ua);
  // iPadOS 13+ reports "MacIntel" with touch points > 1
  const isIPadOS = plat.includes('mac') && touchPoints > 1;
  const isIOS = /iphone|ipad|ipod/.test(ua) || isIPadOS;

  let desktopOS: DesktopOS = 'unknown';
  if (/win/.test(ua) || plat.includes('win')) {
    desktopOS = 'windows';
  } else if (/mac os x|macintosh/.test(ua) || plat.includes('mac')) {
    desktopOS = 'macos';
  } else if (/linux|x11|cros/.test(ua) || plat.includes('linux')) {
    desktopOS = 'linux';
  }

  if (isAndroid) {
    return {
      platform: 'android',
      isAndroid: true,
      isIOS: false,
      desktopOS: 'unknown',
      label: 'Android',
    };
  }
  if (isIOS) {
    return {
      platform: 'iphone',
      isAndroid: false,
      isIOS: true,
      desktopOS: 'unknown',
      label: /ipad/.test(ua) || isIPadOS ? 'iPad' : 'iPhone',
    };
  }
  const osLabel =
    desktopOS === 'windows'
      ? 'Windows'
      : desktopOS === 'macos'
        ? 'macOS'
        : desktopOS === 'linux'
          ? 'Linux'
          : 'Computer';
  return {
    platform: 'system',
    isAndroid: false,
    isIOS: false,
    desktopOS,
    label: osLabel,
  };
}

export function canonicalizeManifestPayload(payload: UpdateManifestPayload): string {
  return JSON.stringify({
    appId: payload.appId,
    appName: payload.appName,
    shortName: payload.shortName,
    latestVersion: payload.latestVersion,
    runtimeVersion: payload.runtimeVersion,
    publishedAt: payload.publishedAt,
    releaseTitle: payload.releaseTitle,
    releaseNotes: payload.releaseNotes,
    channel: payload.channel,
    platforms: payload.platforms,
  });
}

export async function computeSha256HexBrowser(text: string): Promise<string | null> {
  try {
    if (typeof globalThis === 'undefined' || !globalThis.crypto?.subtle) return null;
    const data = new TextEncoder().encode(text);
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hashBuffer);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

export async function verifyManifestIntegrity(
  manifest: unknown
): Promise<{ valid: boolean; reason?: string; manifest?: SignedUpdateManifest }> {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { valid: false, reason: 'Malformed manifest object.' };
  }
  const m = manifest as Partial<SignedUpdateManifest>;
  if (typeof m.appName !== 'string' || !m.appName.trim()) {
    return { valid: false, reason: 'Missing application name.' };
  }
  if (!isValidSemver(m.latestVersion || '')) {
    return { valid: false, reason: 'Invalid latest version format.' };
  }
  if (typeof m.integritySha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(m.integritySha256)) {
    return { valid: false, reason: 'Missing or invalid integrity digest.' };
  }
  if (!m.platforms || typeof m.platforms !== 'object') {
    return { valid: false, reason: 'Missing platform capability descriptors.' };
  }

  // Ensure any native distribution URLs are strictly HTTPS
  const candidateUrls = [
    m.platforms.android?.nativeApkUrl,
    m.platforms.ios?.nativeIpaUrl,
    m.platforms.desktop?.windowsUrl,
    m.platforms.desktop?.macUrl,
    m.platforms.desktop?.linuxUrl,
  ].filter(Boolean);
  for (const url of candidateUrls) {
    if (!isHttpsUrl(url)) {
      return { valid: false, reason: 'Untrusted non-HTTPS package URL rejected.' };
    }
  }

  const canonical = canonicalizeManifestPayload({
    appId: String(m.appId || ''),
    appName: String(m.appName),
    shortName: String(m.shortName || m.appName),
    latestVersion: String(m.latestVersion),
    runtimeVersion: String(m.runtimeVersion || m.latestVersion),
    publishedAt: String(m.publishedAt || ''),
    releaseTitle: String(m.releaseTitle || ''),
    releaseNotes: Array.isArray(m.releaseNotes) ? m.releaseNotes.map(String) : [],
    channel: m.channel === 'beta' ? 'beta' : 'stable',
    platforms: m.platforms,
  });

  const computed = await computeSha256HexBrowser(canonical);
  if (computed && computed.toLowerCase() !== m.integritySha256.toLowerCase()) {
    return { valid: false, reason: 'Manifest integrity checksum mismatch.' };
  }

  return { valid: true, manifest: m as SignedUpdateManifest };
}

export function deriveInstallState(params: {
  isInstalling: boolean;
  installFailed: boolean;
  isInstalled: boolean;
  hasUpdate: boolean;
  updateAcknowledged: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  pwaSupported: boolean;
}): InstallState {
  if (params.isInstalling) return 'INSTALLING';
  if (params.installFailed) return 'INSTALLATION_FAILED';
  if (params.hasUpdate && !params.updateAcknowledged) return 'UPDATE_AVAILABLE';
  if (params.isInstalled) return 'UP_TO_DATE';
  if (params.isInstallable || params.isIOS) return 'INSTALL_AVAILABLE';
  if (!params.pwaSupported) return 'PLATFORM_NOT_SUPPORTED';
  return 'NOT_INSTALLED';
}
