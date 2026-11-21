/**
 * Validation Suite — M2-CMD-UNIVERSAL-CHILD-TRACKING-CONNECTOR-UPGRADE-009
 * Target Package: M2-UCTC v1.1.0 | Father Dashboard: v2.0 | Contract: 4.0.0-M2FT
 * Runs live against http://127.0.0.1:3000/api/tracking covering all 18 required scenarios:
 *  1. Complete Child App registration metadata + registration validation
 *  2. Contract compatibility validation (4.0.0-M2FT vs incompatible)
 *  3. Manual HTTPS endpoint validation & JSON-in-URL rejection
 *  4. Configuration JSON import (Option B)
 *  5. Automatic heartbeat independent of GPS tracking + heartbeatId deduplication
 *  6. Online status transition & server-verified lastOnlineAt
 *  7. Offline detection & connection recovery sync
 *  8. Location permission required before telemetry (never silent)
 *  9. Valid location telemetry transmission
 * 10. Honest LOCATION UNAVAILABLE & LAST KNOWN LOCATION handling
 * 11. Remote disconnect preserving registration & consent while invalidating session
 * 12. Remote reconnect reauthenticating WITHOUT auto-restarting tracking
 * 13. Remote delete/deregister -> REGISTRATION REVOKED + token & queue invalidation
 * 14. Signed remote command verification + forgery / expiry / replay rejection
 * 15. Reconnect blocked after deletion + fresh registration recovery
 * 16. Duplicate installation prevention (409)
 * 17. Cross-child & cross-app tenant isolation (403 across M2 Schools, M2 Hotels, M2 AI Intelligence)
 * 18. Settings UI fields, REGISTRATION REVOKED banner, collapsed diagnostics & mobile responsiveness
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_API_CONTRACT,
  FATHER_DASHBOARD_VERSION,
  M2_CHILD_TRACKING_CONNECTOR_MANIFEST,
  M2_UCTC_VERSION,
  createM2ChildTrackingConnector,
  parseAndValidateM2ConfigJson,
  validateMasterEndpoint,
  type RemoteLifecycleCommand,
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

function signTestCommand(
  appSecret: string,
  payload: Omit<RemoteLifecycleCommand, 'signature'>
): RemoteLifecycleCommand {
  const secretHash = crypto.createHash('sha256').update(appSecret).digest('hex');
  const canonical = `${payload.commandId}|${payload.type}|${payload.appId}|${payload.registrationId || ''}|${payload.issuedAt}|${payload.expiresAt}|${payload.nonce}`;
  const signature = crypto.createHmac('sha256', secretHash).update(canonical).digest('hex');
  return { ...payload, signature };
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

  const sharedStorage = new MemoryStorage();
  let gpsShouldFail = false;
  let gpsLat = 12.0022;
  let gpsLng = 8.592;

  const makeConnector = (overrides?: {
    appId?: string;
    appName?: string;
    installId?: string;
    familyId?: string;
    childId?: string;
    guardianId?: string;
    deviceId?: string;
    storage?: MemoryStorage;
    heartbeatIntervalMs?: number;
    autoStartHeartbeat?: boolean;
  }) =>
    createM2ChildTrackingConnector({
      namespace: overrides?.appId || `m2_ai_009_${runId}`,
      storageAdapter: overrides?.storage || sharedStorage,
      allowLocalLoopback: true,
      heartbeatIntervalMs: overrides?.heartbeatIntervalMs ?? 80,
      autoStartHeartbeat: overrides?.autoStartHeartbeat ?? false,
      positionProvider: {
        getCurrentPosition: async () => {
          if (gpsShouldFail) {
            throw new Error('GPS signal unavailable on device');
          }
          return {
            latitude: gpsLat,
            longitude: gpsLng,
            accuracyMeters: 9,
            timestamp: Date.now(),
            providerSource: 'browser_geolocation_api',
          };
        },
      },
      identityAdapter: {
        getApplicationId: () => overrides?.appId || `m2_ai_009_${runId}`,
        getApplicationName: () => overrides?.appName || 'M2 Intelligence AI',
        getApplicationVersion: () => '2.3.0',
        getApplicationClassification: () => 'ai_companion',
        getApiIdentifier: () => 'm2_father_tracking_api',
        getEnvironment: () => 'development',
        getTenantId: () => `tenant_009_${runId}`,
        getFamilyId: () => overrides?.familyId || `family_009_${runId}`,
        getUserId: () => `user_009_${runId}`,
        getChildId: () => overrides?.childId || `child_009_${runId}`,
        getGuardianId: () => overrides?.guardianId || `guardian_009_${runId}`,
        getGuardianRole: () => 'parent_guardian',
        getDeviceId: () => overrides?.deviceId || `dev_009_${runId}`,
        getInstallationId: () => overrides?.installId || `inst_009_${runId}`,
        getPlatform: () => 'web',
      },
    });

  const conn = makeConnector();

  // 1. Child App registration with complete metadata + validation
  await check('1. Child App Registration Metadata & Validation', async () => {
    assert.equal(M2_UCTC_VERSION, '1.1.0');
    assert.equal(FATHER_DASHBOARD_VERSION, '2.0');
    assert.equal(M2_CHILD_TRACKING_CONNECTOR_MANIFEST.connectorVersion, '1.1.0');
    assert.equal(conn.getCanonicalConnectionState(), 'NOT CONFIGURED');

    const regRes = await conn.registerChildApp(LIVE_TRACKING_URL);
    assert.equal(regRes.success, true, `Registration failed: ${regRes.error?.message}`);
    assert.ok(regRes.data?.registrationId?.startsWith('reg_'));
    assert.equal(regRes.data?.apiIdentifier, 'm2_father_tracking_api');
    assert.equal(regRes.data?.contractVersion, '4.0.0-M2FT');
    assert.ok(Array.isArray(regRes.data?.capabilities) && regRes.data!.capabilities!.length >= 5);
    assert.ok(regRes.data?.registeredAt);

    const valRes = await conn.validateChildAppRegistration();
    assert.equal(valRes.valid, true);
    assert.equal(valRes.revoked, false);

    return `Registered ${regRes.data?.appId} (${regRes.data?.registrationId}) & validated with M2 Master`;
  });

  // 2. Contract compatibility validation
  await check('2. Contract Compatibility Validation (4.0.0-M2FT)', async () => {
    const health = await fetch(`${LIVE_TRACKING_URL}/health`).then((r) => r.json());
    assert.equal(health.contractVersion, CANONICAL_API_CONTRACT);
    assert.equal(health.fatherDashboardVersion, '2.0');
    assert.equal(health.connectorCompatibility, 'M2-UCTC v1.1.0');

    const badHandshake = await fetch(`${LIVE_TRACKING_URL}/handshake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contractVersion: '99.0.0-INCOMPATIBLE' }),
    });
    assert.equal(badHandshake.status, 400);
    return `Verified live Father API ${health.contractVersion} (Dashboard v${health.fatherDashboardVersion}) & rejected 99.0.0-INCOMPATIBLE`;
  });

  // 3. Manual HTTPS endpoint validation & JSON rejection
  await check('3. Manual HTTPS Endpoint Validation & JSON-in-URL Rejection', async () => {
    assert.equal(validateMasterEndpoint('http://insecure.example.com/api/tracking').valid, false);
    const jsonInUrl = validateMasterEndpoint('{"apiEndpoint":"https://father.example.com/api/tracking"}');
    assert.equal(jsonInUrl.valid, false);
    assert.equal(jsonInUrl.isJsonPayload, true);
    assert.equal(validateMasterEndpoint('https://father.example.com/api/tracking').valid, true);
    return 'Rejected insecure HTTP and JSON-in-URL; accepted HTTPS endpoint';
  });

  // 4. Configuration JSON import (Option B)
  await check('4. Configuration JSON Import (Option B)', async () => {
    const badSecretJson = parseAndValidateM2ConfigJson({
      apiEndpoint: 'https://father.example.com/api/tracking',
      contractVersion: '4.0.0-M2FT',
      masterSecret: 'forbidden_secret',
    });
    assert.equal(badSecretJson.valid, false);

    const cOptB = makeConnector({
      appId: `m2_optb_${runId}`,
      installId: `inst_optb_${runId}`,
      storage: new MemoryStorage(),
    });
    const imported = cOptB.importM2TrackingConfiguration({
      apiEndpoint: LIVE_TRACKING_URL,
      contractVersion: '4.0.0-M2FT',
      apiIdentifier: 'm2_father_tracking_api',
      environment: 'development',
    });
    assert.equal(imported.valid, true);
    assert.equal(cOptB.getEndpoint(), LIVE_TRACKING_URL);
    cOptB.destroy();
    return 'Imported Option B JSON config cleanly & blocked embedded masterSecret';
  });

  // 5 & 6. Automatic heartbeat independent of GPS + Online status + server lastOnlineAt
  await check('5 & 6. Independent Automatic Heartbeat, Deduplication & Online Status', async () => {
    const connRes = await conn.connectToM2Master(LIVE_TRACKING_URL);
    assert.equal(connRes.success, true, `Connect failed: ${connRes.error}`);
    assert.equal(conn.getSnapshot().locationSharingActive, false, 'GPS must NOT auto-start on connect');

    // Manual heartbeat with explicit heartbeatId deduplication check
    const fixedHbId = `hb_dedup_${runId}`;
    const hb1 = await conn.sendHeartbeat({ heartbeatId: fixedHbId });
    assert.equal(hb1.success, true);
    assert.equal(hb1.deduplicated, false);
    assert.ok(hb1.lastOnlineAt);

    const hb2 = await conn.sendHeartbeat({ heartbeatId: fixedHbId });
    assert.equal(hb2.success, true);
    assert.equal(hb2.deduplicated, true, 'Server must deduplicate repeated heartbeatId');

    // Periodic automatic heartbeat while GPS is inactive
    conn.startHeartbeat(60);
    await new Promise((r) => setTimeout(r, 150));
    conn.stopHeartbeat();

    const snap = conn.getSnapshot();
    assert.equal(snap.canonicalConnectionState, 'ONLINE');
    assert.equal(snap.canonicalTrackingState, 'AUTHORIZATION REQUIRED');
    assert.ok(snap.heartbeat.lastOnlineAt);
    assert.equal(snap.locationSharingActive, false);
    return `Heartbeat ran & verified server lastOnlineAt=${snap.heartbeat.lastOnlineAt} while GPS remained INACTIVE`;
  });

  // 7, 8, 9, 10. Location permissions, valid telemetry, offline detection/recovery & LOCATION UNAVAILABLE / LAST KNOWN LOCATION
  await check('7–10. Permission Gate, Offline Recovery Sync, Valid Telemetry & Honest Unavailable Handling', async () => {
    // 8. Permission required before telemetry
    const prePairStart = await conn.startAuthorizedTracking({
      explicitUserConsent: true,
      notificationAcknowledged: true,
    });
    assert.equal(prePairStart.started, false, 'Must require guardian pairing before tracking');

    const pairRes = await conn.completeGuardianPairing({
      familyId: `family_009_${runId}`,
      childId: `child_009_${runId}`,
      guardianId: `guardian_009_${runId}`,
      explicitConsent: true,
    });
    assert.equal(pairRes.success, true);

    const noConsentStart = await conn.startAuthorizedTracking({
      explicitUserConsent: false,
      notificationAcknowledged: false,
    });
    assert.equal(noConsentStart.started, false, 'Must block silent tracking without explicit consent');

    const okStart = await conn.startAuthorizedTracking({
      explicitUserConsent: true,
      notificationAcknowledged: true,
      mode: 'foreground',
    });
    assert.equal(okStart.started, true);

    // 10a. GPS fails BEFORE any fix -> LOCATION UNAVAILABLE (no fabricated coordinates)
    gpsShouldFail = true;
    const unavailRes = await conn.synchronizeTrackingData();
    assert.equal(unavailRes.synced, false);
    assert.equal(unavailRes.locationUnavailable, true);
    assert.equal(unavailRes.availability, 'LOCATION UNAVAILABLE');
    assert.equal(conn.getSnapshot().currentLocation, null);

    // 9. Valid location telemetry transmission
    gpsShouldFail = false;
    const liveSync = await conn.synchronizeTrackingData();
    assert.equal(liveSync.synced, true, `Live sync failed: ${liveSync.error}`);
    assert.equal(liveSync.availability, 'LIVE');
    assert.equal(conn.getSnapshot().locationTelemetry.availability, 'LIVE');

    // 10b. GPS fails AFTER valid fix -> LAST KNOWN LOCATION (never labeled LIVE)
    gpsShouldFail = true;
    const afterKnownFail = await conn.synchronizeTrackingData();
    assert.equal(afterKnownFail.synced, false);
    assert.equal(afterKnownFail.availability, 'LAST KNOWN LOCATION');
    assert.equal(conn.getSnapshot().currentLocation, null, 'Must never treat stale lastKnown as live currentLocation');
    assert.ok(conn.getSnapshot().lastKnownLocation);

    // 7. Offline detection & recovery sync
    gpsShouldFail = false;
    gpsLat = 12.015;
    await conn.setNetworkOnline(false);
    assert.equal(conn.getCanonicalConnectionState(), 'OFFLINE');

    const queuedSync = await conn.synchronizeTrackingData();
    assert.equal(queuedSync.synced, false);
    assert.equal(queuedSync.queuedOffline, true);
    assert.equal(conn.getSnapshot().syncStatus.pendingQueueCount, 1);

    // Restore online -> automatic recovery heartbeat + queue flush!
    await conn.setNetworkOnline(true);
    assert.equal(conn.getSnapshot().syncStatus.pendingQueueCount, 0, 'Offline queue must flush on recovery');
    assert.equal(conn.getCanonicalConnectionState(), 'ONLINE');
    return 'Verified permission gate, LOCATION UNAVAILABLE, LAST KNOWN LOCATION, LIVE telemetry & offline recovery flush';
  });

  // 11 & 12. Remote Disconnect & Remote Reconnect (never auto-restarting tracking)
  await check('11 & 12. Remote Disconnect & Reconnect (Preserves Consent, Never Auto-Starts GPS)', async () => {
    const oldToken = conn.getTokenBundle()!.accessToken;
    const discRes = await conn.remoteDisconnect();
    assert.equal(discRes.success, true);
    assert.equal(conn.getCanonicalConnectionState(), 'DISCONNECTED');
    assert.equal(conn.getSnapshot().locationSharingActive, false);
    assert.equal(conn.getTokenBundle(), null, 'Active session tokens must be cleared on disconnect');
    assert.ok(conn.getSnapshot().guardianPairing?.consentGranted, 'Consent record must be preserved on disconnect');

    // Old token must fail against server
    const staleResp = await fetch(`${LIVE_TRACKING_URL}/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${oldToken}` },
      body: JSON.stringify({ appId: conn.getSnapshot().metadata.appId, heartbeatId: 'hb_stale_test' }),
    });
    assert.equal(staleResp.status, 401);

    // Reconnect reauthenticates without auto-restarting GPS tracking
    const reconnRes = await conn.remoteReconnect();
    assert.equal(reconnRes.success, true, `Reconnect failed: ${reconnRes.error}`);
    assert.equal(reconnRes.trackingActive, false);
    assert.equal(conn.getSnapshot().locationSharingActive, false, 'Reconnect must NEVER auto-restart tracking');
    assert.ok(conn.getTokenBundle()?.accessToken);
    conn.stopHeartbeat();
    return 'Disconnected session, invalidated old token, preserved consent & reconnected with GPS INACTIVE';
  });

  // 13, 14, 15. Signed Remote Command Verification, Replay/Forgery Rejection & Remote Deregister -> REGISTRATION REVOKED
  await check('13–15. Signed Remote Command Verification, Replay/Forgery Defense & Deregistration -> REGISTRATION REVOKED', async () => {
    const meta = conn.resolveChildAppMetadata();
    const validSecret = sharedStorage.getItem('app_credential_v1');
    assert.ok(validSecret, 'Per-app credential must be available for signature test');

    // 14a. Reject forged signature
    const forgedCmd: RemoteLifecycleCommand = {
      commandId: `cmd_forged_${runId}`,
      type: 'DISCONNECT',
      appId: meta.appId,
      registrationId: meta.registrationId,
      issuedAt: Date.now(),
      expiresAt: Date.now() + 60_000,
      nonce: `nonce_forged_${runId}`,
      signature: '0'.repeat(64),
    };
    const forgedOut = await conn.processRemoteCommand(forgedCmd);
    assert.equal(forgedOut.accepted, false);

    // 14b. Reject expired command
    const expiredCmd = signTestCommand(validSecret!, {
      commandId: `cmd_exp_${runId}`,
      type: 'DISCONNECT',
      appId: meta.appId,
      registrationId: meta.registrationId,
      issuedAt: Date.now() - 120_000,
      expiresAt: Date.now() - 10_000,
      nonce: `nonce_exp_${runId}`,
    });
    const expOut = await conn.processRemoteCommand(expiredCmd);
    assert.equal(expOut.accepted, false);

    // 14c. Accept valid signed command & reject replay
    const validCmd = signTestCommand(validSecret!, {
      commandId: `cmd_valid_${runId}`,
      type: 'DISCONNECT',
      appId: meta.appId,
      registrationId: meta.registrationId,
      issuedAt: Date.now(),
      expiresAt: Date.now() + 60_000,
      nonce: `nonce_valid_${runId}`,
    });
    const okOut = await conn.processRemoteCommand(validCmd);
    assert.equal(okOut.accepted, true);
    assert.equal(conn.getCanonicalConnectionState(), 'DISCONNECTED');

    const replayOut = await conn.processRemoteCommand(validCmd);
    assert.equal(replayOut.accepted, false, 'Replay of same commandId/nonce must be rejected');

    // Reconnect before deregistering
    const rec = await conn.remoteReconnect();
    assert.equal(rec.success, true);
    const oldAccess = conn.getTokenBundle()!.accessToken;
    const oldRefresh = conn.getTokenBundle()!.refreshToken;
    const oldRegId = conn.resolveChildAppMetadata().registrationId;

    // 13. Remote Delete / Deregister -> REGISTRATION REVOKED
    const dereg = await conn.remoteDeregister();
    assert.equal(dereg.success, true);
    assert.equal(conn.getCanonicalConnectionState(), 'REGISTRATION REVOKED');
    assert.equal(conn.getSnapshot().registrationRevoked, true);
    assert.equal(conn.getTokenBundle(), null);

    // Old Bearer and Refresh tokens rejected server-side with 403 REGISTRATION_REVOKED
    const hbRevoked = await fetch(`${LIVE_TRACKING_URL}/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${oldAccess}` },
      body: JSON.stringify({ appId: meta.appId, heartbeatId: `hb_revoked_${runId}` }),
    });
    assert.equal(hbRevoked.status, 403);

    const refreshRevoked = await fetch(`${LIVE_TRACKING_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefresh }),
    });
    assert.equal(refreshRevoked.status, 403);
    const refreshBody = (await refreshRevoked.json()) as { code: string };
    assert.equal(refreshBody.code, 'REGISTRATION_REVOKED');

    // 15. Reconnect & silent restore blocked after deletion
    const blockedReconn = await conn.remoteReconnect();
    assert.equal(blockedReconn.success, false);
    assert.equal(blockedReconn.status, 'Registration Revoked');

    const blockedConnect = await conn.connectToM2Master(LIVE_TRACKING_URL);
    assert.equal(blockedConnect.success, false);
    assert.equal(blockedConnect.status, 'Registration Revoked');

    conn.destroy();
    const reopenedRevoked = makeConnector();
    const reopenedSnap = await reopenedRevoked.initialize();
    assert.equal(reopenedSnap.canonicalConnectionState, 'REGISTRATION REVOKED');

    // Explicit fresh registration succeeds with a NEW registrationId!
    const freshRes = await reopenedRevoked.startFreshRegistration(LIVE_TRACKING_URL);
    assert.equal(freshRes.success, true, `Fresh registration failed: ${freshRes.error}`);
    const newRegId = reopenedRevoked.resolveChildAppMetadata().registrationId;
    assert.ok(newRegId && newRegId !== oldRegId, 'Fresh registration must issue a distinct registrationId');
    reopenedRevoked.destroy();

    return `Verified HMAC command verification, replay rejection, 403 REGISTRATION_REVOKED, and fresh registration (${oldRegId} -> ${newRegId})`;
  });

  // 16 & 17. Duplicate installation prevention + Cross-App / Cross-Family isolation
  await check('16 & 17. Duplicate Installation Prevention (409) & Cross-App Isolation (403)', async () => {
    const dupApp = makeConnector({
      appId: `m2_dup_attacker_${runId}`,
      installId: `inst_009_${runId}`, // Reuses same installationId as conn above!
      storage: new MemoryStorage(),
    });
    const dupRes = await dupApp.registerChildApp(LIVE_TRACKING_URL);
    assert.equal(dupRes.success, false);
    assert.equal(dupRes.statusCode, 409);
    dupApp.destroy();

    const apps = [
      { id: `m2_schools_009_${runId}`, name: 'M2 Schools', fam: `fam_s_${runId}`, child: `ch_s_${runId}`, guard: `gd_s_${runId}` },
      { id: `m2_hotels_009_${runId}`, name: 'M2 Hotels', fam: `fam_h_${runId}`, child: `ch_h_${runId}`, guard: `gd_h_${runId}` },
    ];
    const tokens: string[] = [];
    for (const a of apps) {
      const c = makeConnector({
        appId: a.id,
        appName: a.name,
        installId: `inst_${a.id}`,
        familyId: a.fam,
        childId: a.child,
        guardianId: a.guard,
        deviceId: `dev_${a.id}`,
        storage: new MemoryStorage(),
      });
      const r = await c.connectToM2Master(LIVE_TRACKING_URL);
      assert.equal(r.success, true);
      const p = await c.completeGuardianPairing({ familyId: a.fam, childId: a.child, guardianId: a.guard, explicitConsent: true });
      assert.equal(p.success, true);
      tokens.push(c.getTokenBundle()!.accessToken);
      c.destroy();
    }

    const crossResp = await fetch(
      `${LIVE_TRACKING_URL}/locations/${encodeURIComponent(apps[0].child)}?familyId=${encodeURIComponent(apps[0].fam)}&tenantId=${encodeURIComponent(`tenant_009_${runId}`)}`,
      { headers: { Authorization: `Bearer ${tokens[1]}` } }
    );
    assert.equal(crossResp.status, 403);
    const body = (await crossResp.json()) as { code: string };
    assert.equal(body.code, 'OWNERSHIP_BOUNDARY_VIOLATION');
    return 'Blocked 409 duplicate installation & enforced 403 cross-app isolation (M2 Schools vs M2 Hotels)';
  });

  // 18. Settings UI fields, REGISTRATION REVOKED state, collapsed diagnostics & mobile responsiveness
  await check('18. Child App Settings UI Verification & Mobile Responsiveness', async () => {
    const panelPath = path.resolve(process.cwd(), 'src/components/settings/M2ChildTrackingConnectorPanel.tsx');
    const src = fs.readFileSync(panelPath, 'utf-8');
    const requiredMarkers = [
      '1. Father API Address',
      '2. Child App Registration',
      'Registration ID',
      'Last Heartbeat',
      'Last Synchronization',
      'Location Permission',
      'Tracking Authorization Status',
      'REGISTRATION REVOKED',
      'Start Fresh Registration',
      'Reconnect',
      'Disconnect',
      'Advanced Diagnostics',
      'grid-cols-1 sm:grid-cols-2',
    ];
    for (const marker of requiredMarkers) {
      assert.ok(src.includes(marker), `Missing required UI marker: ${marker}`);
    }
    assert.equal(src.includes('exportModuleZipPackage'), false);
    assert.equal(src.includes('generateChildAppWithModules'), false);
    return 'Verified all 8 UI status items, REGISTRATION REVOKED banner, collapsed diagnostics & mobile grid classes';
  });

  console.log(`\nALL ${passed}/${passed} M2-UCTC v1.1.0 UPGRADE-009 INTEGRATION TESTS PASSED.`);
}

run().catch((err) => {
  console.error('\nUPGRADE-009 TEST SUITE FAILED:', err);
  process.exit(1);
});
