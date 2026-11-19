/**
 * Verification Suite — M2-CMD-UNIVERSAL-FATHER-TRACKING-INTEGRATION-007
 * Connector: M2-UCTC v1.0.0 | Canonical Father API Contract: 4.0.0-M2FT
 *
 * Tests all 17 required verification cases against the live M2 Master Father Tracking API
 * (no fabricated or mocked success responses).
 */

import assert from 'node:assert/strict';
import {
  CANONICAL_API_CONTRACT,
  CONNECTOR_DISPLAY_NAME,
  CONNECTOR_INTERNAL_ID,
  M2_UCTC_PACKAGE_ID,
  M2_UCTC_VERSION,
  connectToM2Master,
  createM2ChildTrackingConnector,
  disconnectFromM2Master,
  getM2ConnectionStatus,
  importM2TrackingConfiguration,
  initializeM2Tracking,
  parseAndValidateM2ConfigJson,
  registerChildApp,
  requestTrackingPermission,
  revokeM2Authorization,
  startAuthorizedTracking,
  stopTracking,
  synchronizeTrackingData,
  validateM2Connection,
  validateMasterEndpoint,
} from '../modules/m2-child-tracking-connector/index.js';

const LIVE_TRACKING_URL = process.env.M2_TEST_TRACKING_URL || 'http://127.0.0.1:3000/api/tracking';

class MemoryStorage {
  private readonly store = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  public removeItem(key: string): void {
    this.store.delete(key);
  }
}

async function run(): Promise<void> {
  const runId = Date.now().toString(36);
  let passed = 0;

  const check = async (name: string, fn: () => Promise<string>) => {
    try {
      const detail = await fn();
      passed++;
      console.log(`PASS | ${name} -> ${detail}`);
    } catch (err) {
      console.error(`FAIL | ${name} -> ${err instanceof Error ? err.message : String(err)}`);
      throw err;
    }
  };

  const makeConnector = (suffix: string, overrides?: { allowOfflineMockFetch?: typeof fetch }) => {
    const storage = new MemoryStorage();
    return createM2ChildTrackingConnector({
      namespace: `uctc_007_${suffix}_${runId}`,
      storageAdapter: storage,
      allowLocalLoopback: true,
      fetchFn: overrides?.allowOfflineMockFetch,
      positionProvider: {
        getCurrentPosition: async () => ({
          latitude: 12.0022,
          longitude: 8.592,
          accuracyMeters: 9,
          timestamp: Date.now(),
          providerSource: 'test_gps_provider',
        }),
      },
      identityAdapter: {
        getApplicationId: () => `m2_child_${suffix}_${runId}`,
        getApplicationName: () => `M2 Child App (${suffix})`,
        getApplicationVersion: () => '2.3.0',
        getApplicationClassification: () => 'ai_companion',
        getEnvironment: () => 'development',
        getTenantId: () => `tenant_${suffix}_${runId}`,
        getFamilyId: () => `family_${suffix}_${runId}`,
        getUserId: () => `user_${suffix}_${runId}`,
        getChildId: () => `child_${suffix}_${runId}`,
        getGuardianId: () => `guardian_${suffix}_${runId}`,
        getGuardianRole: () => 'parent_guardian',
        getDeviceId: () => `dev_${suffix}_${runId}`,
        getPlatform: () => 'web',
      },
    });
  };

  // 1. Connector initialization & top-level API exports
  await check('1. Connector Initialization & M2-UCTC v1.0.0 Exports', async () => {
    assert.equal(typeof initializeM2Tracking, 'function');
    assert.equal(typeof importM2TrackingConfiguration, 'function');
    assert.equal(typeof registerChildApp, 'function');
    assert.equal(typeof validateM2Connection, 'function');
    assert.equal(typeof connectToM2Master, 'function');
    assert.equal(typeof disconnectFromM2Master, 'function');
    assert.equal(typeof getM2ConnectionStatus, 'function');
    assert.equal(typeof requestTrackingPermission, 'function');
    assert.equal(typeof startAuthorizedTracking, 'function');
    assert.equal(typeof stopTracking, 'function');
    assert.equal(typeof synchronizeTrackingData, 'function');
    assert.equal(typeof revokeM2Authorization, 'function');

    const c = makeConnector('init');
    const snap = await c.initializeM2Tracking();
    assert.equal(snap.internalId, CONNECTOR_INTERNAL_ID);
    assert.equal(snap.displayName, CONNECTOR_DISPLAY_NAME);
    assert.equal(snap.connectorPackage, M2_UCTC_PACKAGE_ID);
    assert.equal(snap.connectorVersion, M2_UCTC_VERSION);
    assert.equal(snap.canonicalContract, CANONICAL_API_CONTRACT);
    assert.equal(snap.status, 'Not Connected');
    assert.equal(snap.locationSharingActive, false);
    assert.ok(snap.metadata.installationId.startsWith('inst_'));
    c.destroy();
    return `${M2_UCTC_PACKAGE_ID} v${M2_UCTC_VERSION} (${CANONICAL_API_CONTRACT}) initialized cleanly`;
  });

  // 2. API configuration import (Option B)
  await check('2. API Configuration Import (Option B)', async () => {
    const c = makeConnector('import');

    // Reject URL string pasted into JSON importer
    const urlInJson = c.importM2TrackingConfiguration('https://father.m2master.example/api/tracking');
    assert.equal(urlInJson.valid, false);

    // Reject embedded permanent secrets
    const secretInJson = parseAndValidateM2ConfigJson({
      apiEndpoint: 'https://father.m2master.example/api/tracking',
      contractVersion: '4.0.0-M2FT',
      adminSecret: 'should_never_be_allowed',
    });
    assert.equal(secretInJson.valid, false);

    // Reject incompatible contract
    const badContract = c.importM2TrackingConfiguration(
      JSON.stringify({
        apiEndpoint: 'https://father.m2master.example/api/tracking',
        contractVersion: '0.1.0-OLD',
      })
    );
    assert.equal(badContract.valid, false);

    // Accept valid 4.0.0-M2FT config JSON
    const validJson = c.importM2TrackingConfiguration(
      JSON.stringify({
        apiEndpoint: LIVE_TRACKING_URL,
        contractVersion: '4.0.0-M2FT',
        serviceName: 'M2 Master Father Tracking API',
        environment: 'development',
      })
    );
    assert.equal(validJson.valid, true, `Import failed: ${validJson.errors.join(', ')}`);
    assert.equal(c.getEndpoint(), LIVE_TRACKING_URL);
    assert.equal(c.getSnapshot().contractCompatible, true);
    c.destroy();
    return 'Validated Option B JSON import, secret stripping, and contract gating';
  });

  // 3. HTTPS endpoint validation (Option A) & JSON-in-URL rejection
  await check('3. HTTPS Endpoint Validation & JSON-in-URL Rejection', async () => {
    const jsonInUrl = validateMasterEndpoint('{"apiEndpoint":"https://example.com/api/tracking"}');
    assert.equal(jsonInUrl.valid, false);
    assert.equal(jsonInUrl.isJsonPayload, true);

    const insecure = validateMasterEndpoint('http://father.m2master.example/api/tracking');
    assert.equal(insecure.valid, false);

    const preview = validateMasterEndpoint('https://ais-dev-preview.europe-west2.run.app/api/tracking');
    assert.equal(preview.valid, true);
    assert.equal(preview.isDevelopmentPreview, true, 'Preview URL must be flagged as development/preview');

    const prod = validateMasterEndpoint('https://tracking.m2master.com/api/tracking');
    assert.equal(prod.valid, true);
    assert.equal(prod.isHttps, true);
    assert.equal(prod.isDevelopmentPreview, false);
    return 'Enforced HTTPS, rejected JSON in URL field, and flagged preview URLs';
  });

  // 4. API version compatibility (4.0.0-M2FT) & handshake
  await check('4. Father API 4.0.0-M2FT Compatibility & Handshake', async () => {
    const incompatibleResp = await fetch(`${LIVE_TRACKING_URL}/handshake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contractVersion: '9.9.9-INVALID', connectorVersion: '1.0.0' }),
    });
    assert.equal(incompatibleResp.status, 400);

    const c = makeConnector('compat');
    const valRes = await c.validateM2Connection(LIVE_TRACKING_URL);
    assert.equal(valRes.success, true, `Validation failed: ${valRes.error}`);
    assert.equal(valRes.contractCompatible, true);
    assert.equal(valRes.serverContractVersion, '4.0.0-M2FT');
    assert.equal(valRes.status, 'Authorization Required');
    c.destroy();
    return 'Verified 4.0.0-M2FT handshake acceptance and incompatible contract rejection';
  });

  // 5. Child App registration & 6. Successful Father API connection (tracking still inactive!)
  await check('5 & 6 & 12. Child App Registration, Connect, and Tracking Inactive Before Auth', async () => {
    const c = makeConnector('reg');
    const meta = c.resolveChildAppMetadata();
    assert.ok(meta.appName.includes('M2 Child App'));
    assert.equal(meta.appVersion, '2.3.0');
    assert.equal(meta.environment, 'development');
    assert.equal(meta.platform, 'web');
    assert.ok(meta.installationId.length > 8);

    const reg = await c.registerChildApp(LIVE_TRACKING_URL);
    assert.equal(reg.success, true, `Registration failed: ${reg.error?.message}`);
    assert.ok(reg.data?.appCredentialId);

    const conn = await c.connectToM2Master(LIVE_TRACKING_URL);
    assert.equal(conn.success, true, `Connect failed: ${conn.error}`);
    assert.equal(conn.status, 'Connected');

    const statusReport = c.getM2ConnectionStatus();
    assert.equal(statusReport.registered, true);
    assert.equal(statusReport.authenticated, true);
    assert.equal(statusReport.trackingActive, false, 'Connecting API must NEVER auto-activate tracking');
    assert.equal(statusReport.explicitConsentGranted, false);

    // Attempting to sync before pairing + consent must fail
    const preAuthSync = await c.synchronizeTrackingData();
    assert.equal(preAuthSync.synced, false);
    c.destroy();
    return `Registered ${meta.appId} (${reg.data?.appCredentialId}); tracking remained inactive after connect`;
  });

  // 7. Invalid API rejection
  await check('7. Invalid / Unreachable API Rejection', async () => {
    const c = makeConnector('invalid_api');
    const bad = await c.connectToM2Master('https://127.0.0.1:59999/api/tracking');
    assert.equal(bad.success, false);
    assert.equal(bad.status, 'Connection Failed');
    assert.equal(c.getM2ConnectionStatus().authenticated, false);
    c.destroy();
    return 'Rejected unreachable endpoint with Connection Failed';
  });

  // 8. Invalid token rejection
  await check('8. Invalid Bearer Token Rejection', async () => {
    const res = await fetch(`${LIVE_TRACKING_URL}/locations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer invalid.tampered.token',
      },
      body: JSON.stringify({ latitude: 12.0, longitude: 8.5, timestamp: Date.now() }),
    });
    assert.equal(res.status, 401);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'INVALID_SIGNATURE');
    return 'Server rejected tampered Bearer token with 401 INVALID_SIGNATURE';
  });

  // 9, 10, 11, 13, 14. Consent, OS Permission, Authorized Activation, Stop, Revoke, Disconnect
  await check('9–14. Consent Gate, OS Permission Gate, Authorized Tracking, Stop, Revoke & Disconnect', async () => {
    const c = makeConnector('lifecycle');
    await c.connectToM2Master(LIVE_TRACKING_URL);

    // Step 4: Pairing without explicit consent rejected
    const badPair = await c.completeGuardianPairing({
      familyId: `family_lifecycle_${runId}`,
      childId: `child_lifecycle_${runId}`,
      guardianId: `guardian_lifecycle_${runId}`,
      explicitConsent: false,
    });
    assert.equal(badPair.success, false);

    // Start tracking before pairing must fail
    const noPairTrack = await c.startAuthorizedTracking({
      explicitUserConsent: true,
      notificationAcknowledged: true,
    });
    assert.equal(noPairTrack.started, false);

    // Valid pairing
    const goodPair = await c.completeGuardianPairing({
      familyId: `family_lifecycle_${runId}`,
      childId: `child_lifecycle_${runId}`,
      guardianId: `guardian_lifecycle_${runId}`,
      explicitConsent: true,
    });
    assert.equal(goodPair.success, true);

    // Step 5-6: OS permission & explicit consent gate
    const deniedPerm = await c.requestTrackingPermission({
      explicitUserConsent: false,
      notificationAcknowledged: false,
    });
    assert.equal(deniedPerm.granted, false);
    assert.equal(c.getM2ConnectionStatus().trackingActive, false);

    // Grant permission & activate tracking
    const started = await c.startAuthorizedTracking({
      explicitUserConsent: true,
      notificationAcknowledged: true,
      mode: 'foreground',
    });
    assert.equal(started.started, true, `Start tracking failed: ${started.error}`);
    assert.equal(c.getM2ConnectionStatus().trackingActive, true);

    const tokenBeforeRevoke = c.getTokenBundle()!.accessToken;

    // Synchronize authorized telemetry
    const syncRes = await c.synchronizeTrackingData();
    assert.equal(syncRes.synced, true, `Sync failed: ${syncRes.error}`);

    // Stop tracking
    await c.stopTracking();
    assert.equal(c.getM2ConnectionStatus().trackingActive, false);

    // Revoke authorization
    const rev = await c.revokeM2Authorization();
    assert.equal(rev.success, true);
    assert.equal(c.getStatus(), 'Authorization Required');

    // Old token must now be rejected by Father API
    const postRevokeResp = await fetch(`${LIVE_TRACKING_URL}/connection/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBeforeRevoke}`,
      },
      body: JSON.stringify({ connectionState: 'connected', trackingActive: false }),
    });
    assert.equal(postRevokeResp.status, 401);

    // Disconnect cleanly
    await c.disconnectFromM2Master();
    assert.equal(c.getStatus(), 'Disconnected');
    c.destroy();
    return 'All 7 authorization steps, sync, stopTracking, revoke (401 post-revoke), and disconnect verified';
  });

  // 15. Offline synchronization + duplicate-event protection
  await check('15. Offline Synchronization & Duplicate-Event Protection', async () => {
    let simulateOffline = false;
    const toggleFetch: typeof fetch = (input, init) => {
      if (simulateOffline && String(input).includes('/locations')) {
        return Promise.reject(new Error('network unreachable'));
      }
      return fetch(input, init);
    };

    const c = makeConnector('offline', { allowOfflineMockFetch: toggleFetch });
    await c.connectToM2Master(LIVE_TRACKING_URL);
    await c.completeGuardianPairing({
      familyId: `family_offline_${runId}`,
      childId: `child_offline_${runId}`,
      guardianId: `guardian_offline_${runId}`,
      explicitConsent: true,
    });
    await c.startAuthorizedTracking({
      explicitUserConsent: true,
      notificationAcknowledged: true,
    });

    // Trigger offline queue
    simulateOffline = true;
    const queued = await c.synchronizeTrackingData();
    assert.equal(queued.synced, false);
    assert.equal(queued.queuedOffline, true);
    assert.equal(c.getM2ConnectionStatus().syncStatus.pendingQueueCount, 1);

    // Reconnect and flush
    simulateOffline = false;
    const flushed = await c.flushOfflineQueue();
    assert.equal(flushed.success, true);
    assert.equal(flushed.flushedCount, 1);
    assert.equal(c.getM2ConnectionStatus().syncStatus.pendingQueueCount, 0);

    // Duplicate eventId protection check directly on /locations
    const token = c.getTokenBundle()!.accessToken;
    const dupEventId = `evt_dup_${runId}`;
    const payload = {
      locations: [
        {
          eventId: dupEventId,
          latitude: 12.01,
          longitude: 8.55,
          timestamp: Date.now(),
          deviceId: `dev_offline_${runId}`,
        },
        {
          eventId: dupEventId,
          latitude: 12.01,
          longitude: 8.55,
          timestamp: Date.now(),
          deviceId: `dev_offline_${runId}`,
        },
      ],
    };
    const dupResp = await fetch(`${LIVE_TRACKING_URL}/locations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(dupResp.status, 201);
    const dupData = (await dupResp.json()) as { acceptedCount: number; deduplicatedCount: number };
    assert.equal(dupData.acceptedCount, 1);
    assert.equal(dupData.deduplicatedCount, 1);

    c.destroy();
    return 'Queued offline fix, flushed on reconnect, and deduplicated duplicate eventId';
  });

  // 16. Duplicate installation prevention
  await check('16. Duplicate Installation Prevention', async () => {
    const sharedInstallId = `inst_unique_${runId}`;
    const r1 = await fetch(`${LIVE_TRACKING_URL}/apps/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: `app_one_${runId}`,
        appName: 'Child App One',
        installationId: sharedInstallId,
      }),
    });
    assert.equal(r1.status, 201);

    // Attempt to reuse same installationId under a second appId
    const r2 = await fetch(`${LIVE_TRACKING_URL}/apps/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: `app_two_${runId}`,
        appName: 'Child App Two',
        installationId: sharedInstallId,
      }),
    });
    assert.equal(r2.status, 409);
    const b2 = (await r2.json()) as { code: string };
    assert.equal(b2.code, 'DUPLICATE_INSTALLATION');

    // Attempt to hijack app_one with a different installationId
    const r3 = await fetch(`${LIVE_TRACKING_URL}/apps/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: `app_one_${runId}`,
        appName: 'Child App One Hijack',
        installationId: `inst_other_${runId}`,
      }),
    });
    assert.equal(r3.status, 409);
    const b3 = (await r3.json()) as { code: string };
    assert.equal(b3.code, 'DUPLICATE_APP_REGISTRATION');

    return 'Blocked duplicate installationId reuse and cross-installation appId hijacking (409)';
  });

  // 17. Tenant, family, child & device isolation
  await check('17. Tenant, Family, Child & Device Identity Isolation', async () => {
    const cA = makeConnector('isoA');
    const cB = makeConnector('isoB');
    await cA.connectToM2Master(LIVE_TRACKING_URL);
    await cB.connectToM2Master(LIVE_TRACKING_URL);
    await cA.completeGuardianPairing({
      familyId: `family_isoA_${runId}`,
      childId: `child_isoA_${runId}`,
      guardianId: `guardian_isoA_${runId}`,
      explicitConsent: true,
    });
    await cB.completeGuardianPairing({
      familyId: `family_isoB_${runId}`,
      childId: `child_isoB_${runId}`,
      guardianId: `guardian_isoB_${runId}`,
      explicitConsent: true,
    });

    const tokenA = cA.getTokenBundle()!.accessToken;

    // Cross-tenant/family read denied
    const crossRead = await fetch(
      `${LIVE_TRACKING_URL}/locations/${encodeURIComponent(`child_isoB_${runId}`)}?familyId=${encodeURIComponent(`family_isoB_${runId}`)}&tenantId=${encodeURIComponent(`tenant_isoB_${runId}`)}`,
      { headers: { Authorization: `Bearer ${tokenA}` } }
    );
    assert.equal(crossRead.status, 403);

    // Spoofed deviceId write denied
    const spoofDevice = await fetch(`${LIVE_TRACKING_URL}/locations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        latitude: 12.0,
        longitude: 8.5,
        timestamp: Date.now(),
        deviceId: `dev_isoB_${runId}`,
      }),
    });
    assert.equal(spoofDevice.status, 403);
    const spoofBody = (await spoofDevice.json()) as { code: string };
    assert.equal(spoofBody.code, 'DEVICE_IDENTITY_MISMATCH');

    cA.destroy();
    cB.destroy();
    return 'Enforced strict 403 tenant/family/child isolation and device identity matching';
  });

  console.log(`\nALL ${passed}/${passed} M2-CMD-UNIVERSAL-FATHER-TRACKING-INTEGRATION-007 TESTS PASSED.`);
}

run().catch((err) => {
  console.error('\nINTEGRATION VERIFICATION FAILED:', err);
  process.exit(1);
});
