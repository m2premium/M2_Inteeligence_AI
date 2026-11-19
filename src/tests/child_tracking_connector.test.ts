/**
 * Validation Suite — M2-CMD-UCTM-003 (Version 2.0.0)
 * Verifies removal of the old Child-side Management Hub and validates the
 * lightweight M2 Child Tracking Connector across:
 * - Old management interface removal
 * - Strict HTTPS endpoint validation
 * - Real M2 Master API connection & authentication
 * - Honest connection state machine (Not Connected / Connecting / Connected / Connection Failed / Authorization Required / Disconnected)
 * - Save Connection & reopen state restoration
 * - Disconnect & reopen persistence
 * - Guardian pairing, consent-gated GPS sharing, revocation & cross-family access denial
 * - Multi-app compatibility (M2 Schools, M2 Hotels, M2 AI Intelligence)
 * - Existing Child App bootstrap & registry preservation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CONNECTOR_DISPLAY_NAME,
  CONNECTOR_INTERNAL_ID,
  CONNECTOR_VERSION,
  M2_CHILD_TRACKING_CONNECTOR_MANIFEST,
  createM2ChildTrackingConnector,
  validateMasterEndpoint,
} from '../modules/m2-child-tracking-connector/index.js';
import { bootstrapM2System } from '../core/bootstrap.js';
import { ModuleRegistry } from '../core/registry/ModuleRegistry.js';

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

  // 1. Old management hub removed from Child App UI & new manifest verified
  await check('1. Old Hub Removed & Lightweight Connector Manifest Verified', async () => {
    const oldPanelPath = path.resolve(process.cwd(), 'src/components/settings/M2ChildTrackingPanel.tsx');
    assert.equal(fs.existsSync(oldPanelPath), false, 'Old heavy M2ChildTrackingPanel.tsx must be removed');

    const newPanelPath = path.resolve(process.cwd(), 'src/components/settings/M2ChildTrackingConnectorPanel.tsx');
    const newPanelSource = fs.readFileSync(newPanelPath, 'utf-8');
    assert.ok(newPanelSource.includes('Connect to M2 Master Tracking API'));
    assert.ok(newPanelSource.includes('Connect this application to your authorized M2 Master Father Tracking Service.'));
    assert.ok(newPanelSource.includes('Connect to M2 Master'));
    assert.ok(newPanelSource.includes('Test Connection'));
    assert.ok(newPanelSource.includes('Save Connection'));
    assert.ok(newPanelSource.includes('Disconnect'));
    assert.equal(newPanelSource.includes('exportModuleZipPackage'), false, 'ZIP Packager must not exist in Child UI');
    assert.equal(newPanelSource.includes('generateChildAppWithModules'), false, 'App Generator must not exist in Child UI');

    assert.equal(M2_CHILD_TRACKING_CONNECTOR_MANIFEST.internalId, 'm2ChildTrackingConnector');
    assert.equal(M2_CHILD_TRACKING_CONNECTOR_MANIFEST.displayName, 'M2 Child Tracking');
    assert.equal(M2_CHILD_TRACKING_CONNECTOR_MANIFEST.version, '2.0.0');

    return `${CONNECTOR_INTERNAL_ID} v${CONNECTOR_VERSION} clean; old UI hub removed`;
  });

  // 2. Endpoint validation rejects invalid & non-HTTPS endpoints
  await check('2. Strict HTTPS/TLS Endpoint Validation', async () => {
    assert.equal(validateMasterEndpoint('').valid, false);
    assert.equal(validateMasterEndpoint('not-a-url').valid, false);
    assert.equal(validateMasterEndpoint('http://insecure.example.com/api/tracking').valid, false);
    assert.equal(validateMasterEndpoint('ftp://tracking.example.com/api').valid, false);
    assert.equal(validateMasterEndpoint('https://tracking.m2master.dev/api/tracking').valid, true);
    assert.equal(validateMasterEndpoint('http://127.0.0.1:3000/api/tracking', { allowLocalLoopback: false }).valid, false);
    assert.equal(validateMasterEndpoint('http://127.0.0.1:3000/api/tracking', { allowLocalLoopback: true }).valid, true);
    return 'Rejected empty, malformed, FTP, and non-HTTPS HTTP URLs; accepted HTTPS';
  });

  // 3. Honest state machine: Test Connection never fakes Connected, Save requires auth
  const sharedStorage = new MemoryStorage();
  const makeAiConnector = () =>
    createM2ChildTrackingConnector({
      namespace: `ai_${runId}`,
      storageAdapter: sharedStorage,
      allowLocalLoopback: true,
      positionProvider: {
        getCurrentPosition: async () => ({
          latitude: 12.0022,
          longitude: 8.592,
          accuracyMeters: 10,
          timestamp: Date.now(),
          providerSource: 'browser_geolocation_api',
        }),
      },
      identityAdapter: {
        getApplicationId: () => `m2_ai_intel_${runId}`,
        getApplicationName: () => 'M2 AI Intelligence',
        getApplicationClassification: () => 'ai_companion',
        getTenantId: () => `tenant_ai_${runId}`,
        getFamilyId: () => `family_ai_${runId}`,
        getUserId: () => `user_ai_${runId}`,
        getChildId: () => `child_ai_${runId}`,
        getGuardianId: () => `guard_ai_${runId}`,
        getGuardianRole: () => 'parent_guardian',
        getDeviceId: () => `dev_ai_${runId}`,
        getPlatform: () => 'web',
      },
    });

  const connector1 = makeAiConnector();

  await check('3. Honest Status Machine & Unauthenticated Save Protection', async () => {
    assert.equal(connector1.getStatus(), 'Not Connected');

    const badTest = await connector1.testConnection('http://untrusted.example.com/api');
    assert.equal(badTest.success, false);
    assert.equal(badTest.status, 'Connection Failed');

    const healthTest = await connector1.testConnection(LIVE_TRACKING_URL);
    assert.equal(healthTest.success, true);
    assert.equal(healthTest.status, 'Authorization Required', 'Health check alone must NOT report Connected');

    const prematureSave = connector1.saveConnection(LIVE_TRACKING_URL);
    assert.equal(prematureSave.success, false, 'Saving unauthenticated connection must be rejected');

    return 'Verified Not Connected -> Connection Failed -> Authorization Required without faking Connected';
  });

  // 4. Live M2 Master Connection, Authentication, Save & Reopen Restore
  await check('4. Live M2 Master Connection, Auth, Save & Reopen Restoration', async () => {
    const connRes = await connector1.connectToM2Master(LIVE_TRACKING_URL);
    assert.equal(connRes.success, true, `Connection failed: ${connRes.error}`);
    assert.equal(connRes.status, 'Connected');
    assert.ok(connRes.summary?.appCredentialId);
    assert.ok(connector1.getTokenBundle()?.accessToken);

    const saved = connector1.saveConnection();
    assert.equal(saved.success, true);

    // Simulate closing and reopening the app with the same persisted storage
    connector1.destroy();
    const reopened = makeAiConnector();
    const restoredSnap = await reopened.initialize();
    assert.equal(restoredSnap.status, 'Connected', 'Reopening app must restore Connected status');
    assert.equal(restoredSnap.endpoint, LIVE_TRACKING_URL);

    // Keep reference via reopened
    reopened.destroy();
    return `Connected (${connRes.summary?.appCredentialId}), saved, and restored Connected across reopen`;
  });

  // 5. Disconnect works & Reopening restores Disconnected status
  await check('5. Disconnect Works & Persists Across Reopen', async () => {
    const connA = makeAiConnector();
    await connA.initialize();
    assert.equal(connA.getStatus(), 'Connected');

    connA.disconnect();
    assert.equal(connA.getStatus(), 'Disconnected');
    connA.destroy();

    const reopenedAfterDisconnect = makeAiConnector();
    const snap = await reopenedAfterDisconnect.initialize();
    assert.equal(snap.status, 'Disconnected', 'Reopening after disconnect must stay Disconnected');
    reopenedAfterDisconnect.destroy();

    return 'Disconnect persisted and restored Disconnected cleanly on reopen';
  });

  // 6. Consent-gated pairing, location sharing, live sync, and revocation
  await check('6. Pairing Consent Gate, Live GPS Sync & Revocation', async () => {
    const conn = makeAiConnector();
    await conn.initialize();
    const reconnected = await conn.connectToM2Master(LIVE_TRACKING_URL);
    assert.equal(reconnected.success, true);

    // Pairing requires explicit consent
    const badPair = await conn.completeGuardianPairing({
      familyId: `family_ai_${runId}`,
      childId: `child_ai_${runId}`,
      guardianId: `guard_ai_${runId}`,
      explicitConsent: false,
    });
    assert.equal(badPair.success, false);

    const goodPair = await conn.completeGuardianPairing({
      familyId: `family_ai_${runId}`,
      childId: `child_ai_${runId}`,
      guardianId: `guard_ai_${runId}`,
      explicitConsent: true,
    });
    assert.equal(goodPair.success, true);

    // GPS sharing must NEVER activate silently
    const silent = await conn.enableLocationSharing({
      explicitUserConsent: false,
      notificationAcknowledged: false,
    });
    assert.equal(silent.enabled, false);

    const enabled = await conn.enableLocationSharing({
      explicitUserConsent: true,
      notificationAcknowledged: true,
      mode: 'foreground',
    });
    assert.equal(enabled.enabled, true);

    const synced = await conn.syncCurrentLocation();
    assert.equal(synced.synced, true, `Sync failed: ${synced.error}`);

    const rev = await conn.revokeAuthorization();
    assert.equal(rev.success, true);
    assert.equal(conn.getStatus(), 'Authorization Required');
    const postRevokeSync = await conn.syncCurrentLocation();
    assert.equal(postRevokeSync.synced, false);

    conn.destroy();
    return 'Enforced pairing consent, non-silent GPS permission, live sync, and post-revoke denial';
  });

  // 7. Multi-App Compatibility: M2 Schools, M2 Hotels, M2 AI Intelligence
  await check('7. Multi-App Compatibility (M2 Schools, M2 Hotels, M2 AI Intelligence)', async () => {
    const apps = [
      { id: `m2_schools_${runId}`, name: 'M2 Schools', cls: 'student_companion', fam: `fam_schools_${runId}`, child: `child_s_${runId}`, guard: `guard_s_${runId}` },
      { id: `m2_hotels_${runId}`, name: 'M2 Hotels', cls: 'family_safety', fam: `fam_hotels_${runId}`, child: `child_h_${runId}`, guard: `guard_h_${runId}` },
      { id: `m2_ai_${runId}`, name: 'M2 AI Intelligence', cls: 'ai_companion', fam: `fam_ai2_${runId}`, child: `child_a_${runId}`, guard: `guard_a_${runId}` },
    ];

    const tokens: string[] = [];
    for (const app of apps) {
      const c = createM2ChildTrackingConnector({
        namespace: app.id,
        storageAdapter: new MemoryStorage(),
        allowLocalLoopback: true,
        positionProvider: {
          getCurrentPosition: async () => ({
            latitude: 9.0765,
            longitude: 7.3986,
            accuracyMeters: 8,
            timestamp: Date.now(),
            providerSource: 'app_adapter',
          }),
        },
        identityAdapter: {
          getApplicationId: () => app.id,
          getApplicationName: () => app.name,
          getApplicationClassification: () => app.cls,
          getTenantId: () => `tenant_${runId}`,
          getFamilyId: () => app.fam,
          getUserId: () => app.guard,
          getChildId: () => app.child,
          getGuardianId: () => app.guard,
          getGuardianRole: () => 'parent_guardian',
          getDeviceId: () => `dev_${app.id}`,
          getPlatform: () => 'cross_platform',
        },
      });

      const res = await c.connectToM2Master(LIVE_TRACKING_URL);
      assert.equal(res.success, true, `${app.name} connection failed`);
      const pair = await c.completeGuardianPairing({
        familyId: app.fam,
        childId: app.child,
        guardianId: app.guard,
        explicitConsent: true,
      });
      assert.equal(pair.success, true, `${app.name} pairing failed`);
      const en = await c.enableLocationSharing({
        explicitUserConsent: true,
        notificationAcknowledged: true,
      });
      assert.equal(en.enabled, true);
      const sy = await c.syncCurrentLocation();
      assert.equal(sy.synced, true);
      tokens.push(c.getTokenBundle()!.accessToken);
      c.destroy();
    }

    // Verify M2 Hotels token cannot read M2 Schools child data
    const crossResp = await fetch(
      `${LIVE_TRACKING_URL}/locations/${encodeURIComponent(apps[0].child)}?familyId=${encodeURIComponent(apps[0].fam)}&tenantId=${encodeURIComponent(`tenant_${runId}`)}`,
      { headers: { Authorization: `Bearer ${tokens[1]}` } }
    );
    assert.equal(crossResp.status, 403);
    const body = (await crossResp.json()) as { code: string };
    assert.equal(body.code, 'OWNERSHIP_BOUNDARY_VIOLATION');

    return 'M2 Schools, M2 Hotels, and M2 AI Intelligence connected, synced, and isolated (403 cross-app)';
  });

  // 8. System Bootstrap & Registry Preservation
  await check('8. System Bootstrap & Authoritative Module Registry Rules', async () => {
    const boot = await bootstrapM2System();
    assert.equal(boot.success, true, `Bootstrap failed: ${boot.error}`);
    const connectorEngine = boot.registry.getEngine(CONNECTOR_INTERNAL_ID);
    assert.ok(connectorEngine, 'm2ChildTrackingConnector must be registered as Layer 24');
    assert.equal(connectorEngine.metadata.name, CONNECTOR_DISPLAY_NAME);
    assert.equal(connectorEngine.metadata.version, CONNECTOR_VERSION);

    const modReg = ModuleRegistry.getInstance().getModule(CONNECTOR_INTERNAL_ID);
    assert.ok(modReg, 'ModuleRegistry must hold m2ChildTrackingConnector');
    assert.equal(modReg.activeVersion, CONNECTOR_VERSION);
    assert.equal(
      ModuleRegistry.getInstance().getModule('m2UniversalChildTrackingModule'),
      undefined,
      'Old heavy hub must NOT be registered in Child App ModuleRegistry'
    );

    // Existing core engines preserved
    assert.ok(boot.registry.getEngine('ai_core'));
    assert.ok(boot.registry.getEngine('universal_api_engine'));
    assert.ok(boot.registry.getEngine('developer_app_engineering'));

    return `Bootstrapped ${boot.initializedCount} engines cleanly; ModuleRegistry contains ${CONNECTOR_INTERNAL_ID} v${CONNECTOR_VERSION}`;
  });

  console.log(`\nALL ${passed}/${passed} M2-CMD-UCTM-003 CONNECTOR VALIDATION TESTS PASSED.`);
}

run().catch((err) => {
  console.error('\nVALIDATION FAILED:', err);
  process.exit(1);
});
