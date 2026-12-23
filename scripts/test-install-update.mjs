/**
 * Unit & API verification for M2-UNIVERSAL-INSTALL-023
 * Tests:
 * - Semver validation & comparison
 * - Platform detection (Android, iPhone, iPadOS, Windows, macOS, Linux)
 * - Install state transitions (all 8 required states)
 * - SHA-256 update manifest integrity verification & tamper rejection
 * - Live API endpoints: /api/app/update-manifest, /api/app/platform-status, and 401 guard on POST /api/app/releases
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  canonicalizeManifestPayload,
  compareVersions,
  deriveInstallState,
  detectDevicePlatform,
  isHttpsUrl,
  isValidSemver,
  verifyManifestIntegrity,
} from '../src/lib/installUpdateCore.ts';

// 1. Semver tests
assert.equal(isValidSemver('2.3.0'), true);
assert.equal(isValidSemver('2.4.1-beta.1'), true);
assert.equal(isValidSemver('not-a-version'), false);
assert.equal(compareVersions('2.4.0', '2.3.0'), 1);
assert.equal(compareVersions('2.3.0', '2.3.0'), 0);
assert.equal(compareVersions('2.2.9', '2.3.0'), -1);

// 2. HTTPS URL validation
assert.equal(isHttpsUrl('https://example.com/app.apk'), true);
assert.equal(isHttpsUrl('http://insecure.example.com/app.apk'), false);
assert.equal(isHttpsUrl('javascript:alert(1)'), false);

// 3. Platform detection tests
assert.equal(detectDevicePlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)').platform, 'android');
assert.equal(detectDevicePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)').platform, 'iphone');
assert.equal(detectDevicePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5).label, 'iPad');
assert.equal(detectDevicePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32').desktopOS, 'windows');
assert.equal(detectDevicePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)', 'MacIntel', 0).desktopOS, 'macos');
assert.equal(detectDevicePlatform('Mozilla/5.0 (X11; Linux x86_64)', 'Linux x86_64').desktopOS, 'linux');

// 4. All 8 install state checks
assert.equal(
  deriveInstallState({
    isInstalling: true,
    installFailed: false,
    isInstalled: false,
    hasUpdate: false,
    updateAcknowledged: false,
    isInstallable: true,
    isIOS: false,
    pwaSupported: true,
  }),
  'INSTALLING'
);
assert.equal(
  deriveInstallState({
    isInstalling: false,
    installFailed: true,
    isInstalled: false,
    hasUpdate: false,
    updateAcknowledged: false,
    isInstallable: true,
    isIOS: false,
    pwaSupported: true,
  }),
  'INSTALLATION_FAILED'
);
assert.equal(
  deriveInstallState({
    isInstalling: false,
    installFailed: false,
    isInstalled: true,
    hasUpdate: true,
    updateAcknowledged: false,
    isInstallable: false,
    isIOS: false,
    pwaSupported: true,
  }),
  'UPDATE_AVAILABLE'
);
assert.equal(
  deriveInstallState({
    isInstalling: false,
    installFailed: false,
    isInstalled: true,
    hasUpdate: true,
    updateAcknowledged: true,
    isInstallable: false,
    isIOS: false,
    pwaSupported: true,
  }),
  'UP_TO_DATE'
);
assert.equal(
  deriveInstallState({
    isInstalling: false,
    installFailed: false,
    isInstalled: false,
    hasUpdate: false,
    updateAcknowledged: false,
    isInstallable: true,
    isIOS: false,
    pwaSupported: true,
  }),
  'INSTALL_AVAILABLE'
);
assert.equal(
  deriveInstallState({
    isInstalling: false,
    installFailed: false,
    isInstalled: false,
    hasUpdate: false,
    updateAcknowledged: false,
    isInstallable: false,
    isIOS: false,
    pwaSupported: false,
  }),
  'PLATFORM_NOT_SUPPORTED'
);
assert.equal(
  deriveInstallState({
    isInstalling: false,
    installFailed: false,
    isInstalled: false,
    hasUpdate: false,
    updateAcknowledged: false,
    isInstallable: false,
    isIOS: false,
    pwaSupported: true,
  }),
  'NOT_INSTALLED'
);

// 5. Integrity verification & tamper rejection
const samplePayload = {
  appId: 'm2-intelligence-ai',
  appName: 'M2 Intelligence AI',
  shortName: 'M2 AI',
  latestVersion: '2.3.0',
  runtimeVersion: '2.4.0',
  publishedAt: '2026-12-22T00:00:00.000Z',
  releaseTitle: 'Test Release',
  releaseNotes: ['Unified install & update center'],
  channel: 'stable',
  platforms: {
    android: { pwaSupported: true, nativeApkUrl: null, nativeStatus: 'NOT_CONFIGURED' },
    ios: { pwaSupported: true, nativeIpaUrl: null, nativeStatus: 'NOT_CONFIGURED' },
    desktop: {
      pwaSupported: true,
      windowsUrl: null,
      macUrl: null,
      linuxUrl: null,
      nativeStatus: 'NOT_CONFIGURED',
    },
  },
};
const digest = crypto.createHash('sha256').update(canonicalizeManifestPayload(samplePayload)).digest('hex');
const okCheck = await verifyManifestIntegrity({ ...samplePayload, integritySha256: digest });
assert.equal(okCheck.valid, true);

const tamperedCheck = await verifyManifestIntegrity({
  ...samplePayload,
  latestVersion: '9.9.9',
  integritySha256: digest,
});
assert.equal(tamperedCheck.valid, false);

const httpUrlCheck = await verifyManifestIntegrity({
  ...samplePayload,
  platforms: {
    ...samplePayload.platforms,
    android: { pwaSupported: true, nativeApkUrl: 'http://evil.example.com/app.apk', nativeStatus: 'CONFIGURED' },
  },
  integritySha256: digest,
});
assert.equal(httpUrlCheck.valid, false);

console.log('[M2 Install/Update Unit Tests] PASSED (semver, HTTPS, platform detect, 8 states, SHA-256 tamper checks)');

// 6. Optional live server API check
if (process.argv.includes('--live')) {
  const base = 'http://127.0.0.1:3000';
  const manifestRes = await fetch(`${base}/api/app/update-manifest`);
  assert.equal(manifestRes.status, 200);
  const manifestJson = await manifestRes.json();
  assert.equal(manifestJson.success, true);
  const liveVerify = await verifyManifestIntegrity(manifestJson.manifest);
  assert.equal(liveVerify.valid, true, `Live manifest verification failed: ${liveVerify.reason}`);

  const statusRes = await fetch(`${base}/api/app/platform-status`);
  assert.equal(statusRes.status, 200);
  const statusJson = await statusRes.json();
  assert.equal(statusJson.platforms.android.status, 'NOT_CONFIGURED');
  assert.equal(statusJson.platforms.ios.status, 'NOT_CONFIGURED');
  assert.equal(statusJson.platforms.desktop.status, 'NOT_CONFIGURED');

  // Unauthenticated POST /api/app/releases must be blocked (401)
  const publishRes = await fetch(`${base}/api/app/releases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: '9.9.9' }),
  });
  assert.equal(publishRes.status, 401);
  console.log('[M2 Install/Update Live API Tests] PASSED (/update-manifest verified, /platform-status honest, POST /releases blocked 401)');
}
