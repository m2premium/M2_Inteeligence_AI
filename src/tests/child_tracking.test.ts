/**
 * Comprehensive Real-Backend Integration & Verification Suite
 * M2 Universal Child Tracking Module (M2-CMD-UCTM-001)
 *
 * Tests all 14 required scenarios against the live Central M2 Master Tracking API
 * running on http://127.0.0.1:3000/api/tracking (zero mock backend responses).
 */

import assert from 'node:assert/strict';
import {
  CHILD_TRACKING_CONFIG_SCHEMA,
  CHILD_TRACKING_MODULE_MANIFEST,
  MODULE_DISPLAY_NAME,
  MODULE_INTERNAL_ID,
  MODULE_VERSION,
  createM2ChildTrackingModule,
  exportModuleManifestJson,
  exportModuleZipPackage,
  migrateConfiguration,
  validateConfiguration,
  type TrackingPositionProvider,
} from '../modules/m2-universal-child-tracking/index.js';
import { ModuleRegistry } from '../core/registry/ModuleRegistry.js';
import { ChildAppGeneratorIntegration } from '../core/developer/ChildAppGeneratorIntegration.js';
import { ApiRegistryStore } from '../core/api/ApiRegistryStore.js';
import { UniversalAPIEngine } from '../core/engines/UniversalAPIEngine.js';

const BASE_API_URL = process.env.M2_TEST_TRACKING_URL || 'http://127.0.0.1:3000/api/tracking';

class MemoryStorage {
  private readonly map = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  public removeItem(key: string): void {
    this.map.delete(key);
  }
}

async function runTests(): Promise<void> {
  const runId = Date.now().toString(36);
  const results: { name: string; passed: boolean; detail: string }[] = [];

  const record = async (name: string, fn: () => Promise<string>) => {
    try {
      const detail = await fn();
      results.push({ name, passed: true, detail });
      console.log(`PASS | ${name} -> ${detail}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      results.push({ name, passed: false, detail: msg });
      console.error(`FAIL | ${name} -> ${msg}`);
      throw err;
    }
  };

  // =========================================================================
  // 1. Central API Registry & Package Schema + Config Migration
  // =========================================================================
  await record('1. Package Manifest, Schema & Config Migration Integrity', async () => {
    assert.equal(CHILD_TRACKING_MODULE_MANIFEST.internalId, 'm2UniversalChildTrackingModule');
    assert.equal(CHILD_TRACKING_MODULE_MANIFEST.displayName, 'M2 Child Tracking');
    assert.equal(CHILD_TRACKING_MODULE_MANIFEST.version, MODULE_VERSION);
    assert.ok(CHILD_TRACKING_CONFIG_SCHEMA.properties.apiEndpoint);

    const centralProvider = new ApiRegistryStore().get('m2_child_tracking_api');
    assert.ok(centralProvider, 'Central API Registry must expose m2_child_tracking_api');
    assert.equal(centralProvider.baseUrl, '/api/tracking');

    const migrated = migrateConfiguration({
      schemaVersion: '0.9.0',
      apiEndpoint: BASE_API_URL,
      syncIntervalSeconds: 45,
    });
    assert.equal(migrated.schemaVersion, '1.0.0');
    assert.equal(migrated.internalId, MODULE_INTERNAL_ID);
    const validation = validateConfiguration(migrated);
    assert.equal(validation.valid, true, `Validation errors: ${validation.errors.join(', ')}`);

    return `Manifest ${MODULE_INTERNAL_ID} v${MODULE_VERSION} & schema verified`;
  });

  // =========================================================================
  // 2. Portable ZIP Export & ZIP Import Roundtrip
  // =========================================================================
  await record('2. Portable ZIP Export & Import Roundtrip', async () => {
    const exported = await exportModuleZipPackage(BASE_API_URL);
    assert.ok(exported.zipBytes.length > 500, 'ZIP archive should contain compressed module assets');
    assert.ok(exported.bundle.integrityHash.length >= 16);

    const registry = ModuleRegistry.getInstance();
    const imported = await registry.importFromZipPackage(exported.zipBytes);
    assert.equal(imported.success, true, `ZIP import failed: ${imported.errors.join(', ')}`);
    assert.ok(imported.filesFound.some((f) => f.endsWith('manifest.json')));
    assert.ok(imported.filesFound.some((f) => f.endsWith('config.schema.json')));
    assert.ok(imported.filesFound.some((f) => f.endsWith('index.ts')));
    assert.equal(imported.record?.displayName, MODULE_DISPLAY_NAME);

    return `ZIP (${exported.zipBytes.length}B, ${imported.filesFound.length} files, sha256:${exported.bundle.integrityHash.slice(0, 10)})`;
  });

  // =========================================================================
  // 3. JSON Manifest Import, Semantic Upgrade & Rollback Compatibility
  // =========================================================================
  await record('3. JSON Manifest Registration, Upgrade & Rollback', async () => {
    const { json } = await exportModuleManifestJson(BASE_API_URL);
    const registry = ModuleRegistry.getInstance();
    const imported = await registry.importFromJsonManifest(json);
    assert.equal(imported.success, true);

    const up = registry.upgradeModule(MODULE_INTERNAL_ID, {
      ...CHILD_TRACKING_MODULE_MANIFEST,
      version: '1.1.0',
      rollbackVersions: ['1.0.0'],
    });
    assert.equal(up.success, true);
    assert.equal(registry.getModule(MODULE_INTERNAL_ID)?.activeVersion, '1.1.0');

    const rb = registry.rollbackModule(MODULE_INTERNAL_ID, '1.0.0');
    assert.equal(rb.success, true);
    assert.equal(registry.getModule(MODULE_INTERNAL_ID)?.activeVersion, '1.0.0');

    return 'Upgraded 1.0.0 -> 1.1.0 and rolled back cleanly to 1.0.0';
  });

  // =========================================================================
  // Setup Sample Child App Alpha (KidSafe Wearable Companion)
  // =========================================================================
  let simulateOffline = false;
  const controllableFetch: typeof fetch = async (input, init) => {
    if (simulateOffline) {
      throw new TypeError('Simulated network offline interruption');
    }
    return fetch(input, init);
  };

  let fixIndex = 0;
  const alphaCoords = [
    { latitude: 12.0022, longitude: 8.5920, accuracyMeters: 9 },
    { latitude: 12.0045, longitude: 8.5951, accuracyMeters: 7 },
    { latitude: 12.0089, longitude: 8.5994, accuracyMeters: 11 },
  ];
  const alphaPosProvider: TrackingPositionProvider = {
    getCurrentPosition: async () => {
      const c = alphaCoords[Math.min(fixIndex++, alphaCoords.length - 1)];
      return { ...c, timestamp: Date.now(), providerSource: 'android_fused_location' };
    },
  };

  const tenantA = `tenant_alpha_${runId}`;
  const familyA = `family_alpha_${runId}`;
  const childA = `child_alpha_${runId}`;
  const guardianA = `guardian_alpha_${runId}`;

  const appAlpha = createM2ChildTrackingModule({
    namespace: `alpha_${runId}`,
    storageAdapter: new MemoryStorage(),
    fetchFn: controllableFetch,
    positionProvider: alphaPosProvider,
    endpointProvider: {
      resolveDefaultEndpoint: () => BASE_API_URL,
      getProviderId: () => 'm2_child_tracking_api',
    },
    identityAdapter: {
      getApplicationId: () => `app_kidsafe_${runId}`,
      getApplicationName: () => 'KidSafe Wearable Companion',
      getApplicationClassification: () => 'wearable_client',
      getTenantId: () => tenantA,
      getFamilyId: () => familyA,
      getUserId: () => guardianA,
      getChildId: () => childA,
      getGuardianId: () => guardianA,
      getGuardianRole: () => 'parent_guardian',
      getDeviceId: () => `dev_wearable_${runId}`,
      getPlatform: () => 'android',
    },
  });

  // =========================================================================
  // 4. Live API Connection & Health Check
  // =========================================================================
  await record('4. Live Central M2 Tracking API Connection & Health Check', async () => {
    const conn = await appAlpha.connectTrackingApi();
    assert.equal(conn.success, true, `Health check failed: ${conn.error?.message}`);
    assert.equal(conn.statusCode, 200);
    return `Connected to ${BASE_API_URL} (${conn.latencyMs}ms)`;
  });

  // =========================================================================
  // 5. Child App Registration
  // =========================================================================
  await record('5. Live Child Application Registration', async () => {
    const reg = await appAlpha.registerChildApp();
    assert.equal(reg.success, true, `Registration failed: ${reg.error?.message}`);
    assert.ok(reg.data?.appId);
    assert.ok(reg.data?.appCredentialId);
    assert.equal((reg.data as any).adminSecret, undefined, 'Must never return admin secrets');
    return `Registered ${reg.data?.appId} (${reg.data?.appCredentialId})`;
  });

  // =========================================================================
  // 6. Device Enrollment (short TTL to verify rotation later)
  // =========================================================================
  await record('6. Live Device Enrollment & Token Issuance', async () => {
    const enr = await appAlpha.enrollDevice({
      deviceLabel: 'KidSafe Watch Gen3',
      accessTtlSeconds: 60,
    });
    assert.equal(enr.success, true, `Device enrollment failed: ${enr.error?.message}`);
    assert.equal(enr.data?.device.status, 'active');
    assert.ok(enr.data?.tokens.accessToken);
    assert.ok(enr.data?.tokens.refreshToken);
    return `Enrolled device ${enr.data?.device.deviceId}`;
  });

  // =========================================================================
  // 7. Parent / Guardian Pairing Consent Gate & Approval
  // =========================================================================
  await record('7. Parent/Guardian Pairing Consent Gate & Approval', async () => {
    const denied = await appAlpha.authorizeGuardianPairing({ explicitConsent: false });
    assert.equal(denied.success, false, 'Pairing without explicit consent must fail');
    assert.equal(denied.statusCode, 400);

    const paired = await appAlpha.authorizeGuardianPairing({
      explicitConsent: true,
      consentScope: ['foreground', 'background'],
      accessTtlSeconds: 60,
    });
    assert.equal(paired.success, true, `Pairing failed: ${paired.error?.message}`);
    assert.equal(paired.data?.pairing.consentGranted, true);
    return `Pairing ${paired.data?.pairing.pairingId} active`;
  });

  // =========================================================================
  // 8. Permission Gating (Never Silent) & Authorized Live GPS Sync
  // =========================================================================
  await record('8. Permission Gating (Never Silent) & Live GPS Sync', async () => {
    const silentAttempt = await appAlpha.enableLocationSharing({
      explicitUserConsent: false,
      notificationAcknowledged: false,
      mode: 'background',
    });
    assert.equal(silentAttempt.enabled, false, 'Silent tracking without explicit consent must be blocked');

    const noNoticeAttempt = await appAlpha.enableLocationSharing({
      explicitUserConsent: true,
      notificationAcknowledged: false,
      mode: 'background',
    });
    assert.equal(noNoticeAttempt.enabled, false, 'Background tracking without notification disclosure must be blocked');

    appAlpha.saveConfiguration({ trackingMode: 'background' });
    const enabled = await appAlpha.enableLocationSharing({
      explicitUserConsent: true,
      notificationAcknowledged: true,
      mode: 'background',
    });
    assert.equal(enabled.enabled, true, `Expected enableLocationSharing to succeed: ${enabled.error}`);
    assert.equal(enabled.syncResult?.synced, true, `Expected initial GPS fix to sync: ${enabled.syncResult?.error}`);

    const historyRes = await appAlpha.fetchAuthorizedLocationHistory(10);
    assert.equal(historyRes.success, true);
    assert.equal(historyRes.data?.history.length, 1);
    assert.equal(historyRes.data?.latestLocation?.latitude, alphaCoords[0].latitude);

    return `Synced initial fix (${alphaCoords[0].latitude}, ${alphaCoords[0].longitude}) and verified history`;
  });

  // =========================================================================
  // 9. Offline Queuing & Automatic Reconnect Recovery
  // =========================================================================
  await record('9. Offline Queuing & Reconnect Batch Recovery', async () => {
    simulateOffline = true;
    const offlineCapture = await appAlpha.captureAndSyncNow();
    assert.equal(offlineCapture.synced, false);
    assert.equal(offlineCapture.queuedOffline, true);
    assert.equal(appAlpha.getSyncStatus().pendingQueueCount, 1);

    simulateOffline = false;
    const flushRes = await appAlpha.flushOfflineQueue();
    assert.equal(flushRes.success, true, `Flush failed: ${flushRes.error}`);
    assert.equal(flushRes.flushedCount, 1);
    assert.equal(appAlpha.getSyncStatus().pendingQueueCount, 0);

    const historyRes = await appAlpha.fetchAuthorizedLocationHistory(10);
    assert.equal(historyRes.success, true);
    assert.equal(historyRes.data?.totalRecords, 2);

    return '1 offline fix queued locally and recovered to server upon reconnect (totalRecords=2)';
  });

  // =========================================================================
  // 10. Short-Lived Token Expiration, Refresh Rotation & Reuse Rejection
  // =========================================================================
  await record('10. Short-Lived Token Expiration, Rotation & Reuse Rejection', async () => {
    // Issue a genuine 1-second short-lived token pair
    const shortRes = await appAlpha.refreshTokens(1);
    assert.equal(shortRes.success, true, `Short-TTL refresh issuance failed: ${shortRes.error?.message}`);
    const oldRefreshToken = appAlpha.getTokenBundle()?.refreshToken;
    const expiredAccessToken = appAlpha.getTokenBundle()?.accessToken;
    assert.ok(oldRefreshToken && expiredAccessToken);

    // Wait past the 1s TTL so the short-lived access token genuinely expires
    await new Promise((r) => setTimeout(r, 1250));

    // Syncing a new GPS fix triggers automatic refresh token rotation
    const postExpirySync = await appAlpha.captureAndSyncNow();
    assert.equal(postExpirySync.synced, true, `Auto-refresh sync failed: ${postExpirySync.error}`);

    const newRefreshToken = appAlpha.getTokenBundle()?.refreshToken;
    const newAccessToken = appAlpha.getTokenBundle()?.accessToken;
    assert.ok(newRefreshToken && newRefreshToken !== oldRefreshToken, 'Refresh token must rotate');
    assert.ok(newAccessToken && newAccessToken !== expiredAccessToken, 'Access token must rotate');

    // Attempt to reuse old refresh token -> server must reject with 401 REFRESH_TOKEN_REUSED
    const reuseRes = await fetch(`${BASE_API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefreshToken }),
    });
    assert.equal(reuseRes.status, 401);
    const reuseBody = (await reuseRes.json()) as { code: string };
    assert.equal(reuseBody.code, 'REFRESH_TOKEN_REUSED');

    return 'Expired 1s access token auto-refreshed; reused refresh token blocked (401 REFRESH_TOKEN_REUSED)';
  });

  // =========================================================================
  // 11. Second Independent Child App & Cross-Family Ownership Boundary Enforcement
  // =========================================================================
  const tenantB = `tenant_beta_${runId}`;
  const familyB = `family_beta_${runId}`;
  const childB = `child_beta_${runId}`;
  const guardianB = `guardian_beta_${runId}`;

  const appBeta = createM2ChildTrackingModule({
    namespace: `beta_${runId}`,
    storageAdapter: new MemoryStorage(),
    positionProvider: {
      getCurrentPosition: async () => ({
        latitude: 9.0765,
        longitude: 7.3986,
        accuracyMeters: 6,
        timestamp: Date.now(),
        providerSource: 'ios_core_location',
      }),
    },
    endpointProvider: {
      resolveDefaultEndpoint: () => BASE_API_URL,
      getProviderId: () => 'm2_child_tracking_api',
    },
    identityAdapter: {
      getApplicationId: () => `app_transit_buddy_${runId}`,
      getApplicationName: () => 'Family Transit Buddy',
      getApplicationClassification: () => 'family_safety',
      getTenantId: () => tenantB,
      getFamilyId: () => familyB,
      getUserId: () => guardianB,
      getChildId: () => childB,
      getGuardianId: () => guardianB,
      getGuardianRole: () => 'parent_guardian',
      getDeviceId: () => `dev_ios_${runId}`,
      getPlatform: () => 'ios',
    },
  });

  await record('11. Second Independent Child App Live Sync & Ownership Isolation', async () => {
    assert.equal((await appBeta.connectTrackingApi()).success, true);
    assert.equal((await appBeta.registerChildApp()).success, true);
    assert.equal((await appBeta.enrollDevice({ deviceLabel: 'Transit iPhone' })).success, true);
    assert.equal(
      (await appBeta.authorizeGuardianPairing({ explicitConsent: true, consentScope: ['foreground'] })).success,
      true
    );
    const shared = await appBeta.enableLocationSharing({
      explicitUserConsent: true,
      notificationAcknowledged: true,
      mode: 'foreground',
    });
    assert.equal(shared.enabled, true);
    assert.equal(shared.syncResult?.synced, true);

    // Cross-family access attempt: Guardian B token tries to read Child A / Family A
    const betaToken = appBeta.getTokenBundle()?.accessToken;
    assert.ok(betaToken);
    const crossResp = await fetch(
      `${BASE_API_URL}/locations/${encodeURIComponent(childA)}?familyId=${encodeURIComponent(familyA)}&tenantId=${encodeURIComponent(tenantA)}`,
      { headers: { Authorization: `Bearer ${betaToken}` } }
    );
    assert.equal(crossResp.status, 403, 'Cross-family read must be denied with 403');
    const crossBody = (await crossResp.json()) as { code: string };
    assert.equal(crossBody.code, 'OWNERSHIP_BOUNDARY_VIOLATION');

    return 'SampleAppBeta synced independently; cross-family query rejected with 403 OWNERSHIP_BOUNDARY_VIOLATION';
  });

  // =========================================================================
  // 12. Credential Revocation & Data Retention Deletion
  // =========================================================================
  await record('12. Credential Revocation & Retention Deletion', async () => {
    // Delete Family B history while Beta token is valid
    const delBeta = await appBeta.deleteAuthorizedLocationHistory();
    assert.equal(delBeta.success, true);
    assert.equal(delBeta.data?.deletedCount, 1);

    // Delete Family A history then revoke Alpha authorization
    const delAlpha = await appAlpha.deleteAuthorizedLocationHistory();
    assert.equal(delAlpha.success, true);

    const revokeRes = await appAlpha.revokeAuthorization({ revokeApp: true });
    assert.equal(revokeRes.success, true);

    // Confirm revoked module/token can no longer fetch locations
    const postRevoke = await appAlpha.fetchAuthorizedLocationHistory();
    assert.equal(postRevoke.success, false);
    assert.ok(postRevoke.statusCode === 401 || postRevoke.statusCode === 403);

    return `Revoked Alpha (${revokeRes.data?.revokedCount} artifact(s)); post-revoke access blocked (${postRevoke.statusCode})`;
  });

  // =========================================================================
  // 13. Future App Generator Integration (Live API Registration)
  // =========================================================================
  await record('13. App Generator Child App Creation & Live Registration', async () => {
    const universalApi = new UniversalAPIEngine();
    const genRes = await ChildAppGeneratorIntegration.generateChildAppWithTracking(
      {
        appName: `M2 Junior Explorer ${runId}`,
        description: 'Portable child safety wearable app',
        platform: 'cross_platform',
        tenantId: `tenant_gen_${runId}`,
        familyId: `family_gen_${runId}`,
        guardianId: `guard_gen_${runId}`,
        childId: `child_gen_${runId}`,
        liveRegisterOnApi: true,
        fetchFn: (input, init) => {
          const url = typeof input === 'string' && input.startsWith('/') ? `http://127.0.0.1:3000${input}` : input;
          return fetch(url, init);
        },
      },
      universalApi
    );

    assert.equal(genRes.success, true, `Generator checks failed: ${JSON.stringify(genRes.validationChecks)}`);
    assert.equal(genRes.trackingModuleIncluded, true);
    assert.equal(genRes.injectedApiEndpoint, '/api/tracking');
    assert.equal(genRes.liveRegistration?.registered, true);

    return `Generated '${genRes.appName}' (${genRes.classification}), live registered credential ${genRes.liveRegistration?.appCredentialId}`;
  });

  appAlpha.destroy();
  appBeta.destroy();

  console.log(`\nALL ${results.length}/${results.length} CHILD TRACKING INTEGRATION TESTS PASSED.`);
}

runTests().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
