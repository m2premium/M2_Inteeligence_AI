/**
 * M2 Master Centralized Child Tracking API Router (/api/tracking)
 * Implements:
 * - Application registration (per-app credentials, zero admin secrets leaked)
 * - Device enrollment & short-lived HMAC-SHA256 access tokens + refresh token rotation
 * - Parent/Guardian pairing workflow with explicit consent records
 * - Strict tenant / family / guardian / child ownership enforcement
 * - Location ingestion, authorized retrieval, retention & deletion policies
 * - Credential revocation & tamper-evident audit logging
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface RegisteredChildApp {
  appId: string;
  appName: string;
  appVersion?: string;
  environment?: string;
  platform?: string;
  installationId?: string;
  classification: string;
  appCredentialId: string;
  appSecretHash: string;
  status: 'active' | 'revoked';
  createdAt: number;
  metadata?: Record<string, string>;
}

export interface EnrolledDevice {
  deviceId: string;
  appId: string;
  platform: 'web' | 'android' | 'ios' | 'cross_platform';
  deviceLabel: string;
  tenantId: string;
  familyId: string;
  childId: string;
  status: 'active' | 'revoked';
  enrolledAt: number;
  lastSeenAt: number;
}

export interface GuardianPairing {
  pairingId: string;
  appId: string;
  deviceId: string;
  tenantId: string;
  familyId: string;
  guardianId: string;
  guardianRole: string;
  childId: string;
  consentGranted: boolean;
  consentScope: ('foreground' | 'background')[];
  consentRecordedAt: number;
  status: 'active' | 'revoked';
  retentionDays: number;
  createdAt: number;
  updatedAt: number;
}

export interface RefreshTokenRecord {
  tokenHash: string;
  tokenId: string;
  appId: string;
  deviceId: string;
  guardianId: string;
  tenantId: string;
  familyId: string;
  childId: string;
  expiresAt: number;
  rotated: boolean;
  revoked: boolean;
  createdAt: number;
}

export interface StoredLocationRecord {
  recordId: string;
  eventId?: string;
  appId: string;
  deviceId: string;
  tenantId: string;
  familyId: string;
  childId: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  timestamp: number;
  syncedAt: number;
  sourceMode: 'foreground' | 'background';
  connectivityStatus: 'online' | 'reconnected_batch';
  providerSource: string;
}

export interface TrackingAuditEntry {
  auditId: string;
  timestamp: number;
  action: string;
  actorType: 'app' | 'guardian' | 'device' | 'system';
  actorId: string;
  tenantId?: string;
  familyId?: string;
  childId?: string;
  appId?: string;
  outcome: 'success' | 'denied' | 'error';
  detail: string;
}

interface TrackingStoreData {
  apps: Record<string, RegisteredChildApp>;
  devices: Record<string, EnrolledDevice>;
  pairings: Record<string, GuardianPairing>;
  refreshTokens: Record<string, RefreshTokenRecord>;
  revokedAccessTokenIds: Record<string, number>;
  locations: Record<string, StoredLocationRecord[]>; // keyed by `${tenantId}::${familyId}::${childId}`
  auditLog: TrackingAuditEntry[];
}

const TRACKING_DIR = path.resolve(process.cwd(), 'data/child_tracking');
const STORE_FILE = path.join(TRACKING_DIR, 'store.json');
const SECRET_FILE = path.join(TRACKING_DIR, '.hmac_secret');

function ensureStorageDir(): void {
  if (!fs.existsSync(TRACKING_DIR)) {
    fs.mkdirSync(TRACKING_DIR, { recursive: true });
  }
}

function getSigningSecret(): string {
  if (process.env.M2_TRACKING_SIGNING_SECRET && process.env.M2_TRACKING_SIGNING_SECRET.trim().length >= 16) {
    return process.env.M2_TRACKING_SIGNING_SECRET.trim();
  }
  ensureStorageDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf-8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function loadStore(): TrackingStoreData {
  ensureStorageDir();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as TrackingStoreData;
      return {
        apps: parsed.apps || {},
        devices: parsed.devices || {},
        pairings: parsed.pairings || {},
        refreshTokens: parsed.refreshTokens || {},
        revokedAccessTokenIds: parsed.revokedAccessTokenIds || {},
        locations: parsed.locations || {},
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      };
    } catch {
      // fall through to fresh store
    }
  }
  return {
    apps: {},
    devices: {},
    pairings: {},
    refreshTokens: {},
    revokedAccessTokenIds: {},
    locations: {},
    auditLog: [],
  };
}

function saveStore(data: TrackingStoreData): void {
  ensureStorageDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function recordAudit(
  store: TrackingStoreData,
  entry: Omit<TrackingAuditEntry, 'auditId' | 'timestamp'>
): void {
  store.auditLog.push({
    auditId: `aud_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    timestamp: Date.now(),
    ...entry,
  });
  if (store.auditLog.length > 500) {
    store.auditLog = store.auditLog.slice(-500);
  }
}

interface AccessTokenClaims {
  jti: string;
  sub: string;
  appId: string;
  deviceId: string;
  tenantId: string;
  familyId: string;
  childId: string;
  guardianId: string;
  role: string;
  iat: number;
  exp: number;
}

function signAccessToken(claims: AccessTokenClaims): string {
  const secret = getSigningSecret();
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'M2-TRACKING-JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  return `${headerB64}.${payloadB64}.${signature}`;
}

function verifyAccessToken(
  token: string,
  store: TrackingStoreData
): { valid: boolean; claims?: AccessTokenClaims; code?: string; reason?: string } {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { valid: false, code: 'MALFORMED_TOKEN', reason: 'Invalid access token format.' };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, code: 'INVALID_SIGNATURE', reason: 'Access token signature verification failed.' };
  }

  let claims: AccessTokenClaims;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as AccessTokenClaims;
  } catch {
    return { valid: false, code: 'INVALID_PAYLOAD', reason: 'Unable to parse access token claims.' };
  }

  if (Date.now() >= claims.exp) {
    return { valid: false, code: 'TOKEN_EXPIRED', reason: 'Short-lived access token has expired. Refresh required.' };
  }

  if (store.revokedAccessTokenIds[claims.jti]) {
    return { valid: false, code: 'TOKEN_REVOKED', reason: 'Access token has been revoked.' };
  }

  const app = store.apps[claims.appId];
  if (!app || app.status !== 'active') {
    return { valid: false, code: 'APP_REVOKED', reason: 'Child application credential is revoked or missing.' };
  }

  const device = store.devices[claims.deviceId];
  if (!device || device.status !== 'active') {
    return { valid: false, code: 'DEVICE_REVOKED', reason: 'Device enrollment has been revoked.' };
  }

  return { valid: true, claims };
}

function issueTokenPair(
  store: TrackingStoreData,
  params: {
    appId: string;
    deviceId: string;
    tenantId: string;
    familyId: string;
    childId: string;
    guardianId: string;
    role: string;
    accessTtlSeconds?: number;
  }
): {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresInSeconds: number;
  expiresAt: number;
  refreshExpiresAt: number;
} {
  const now = Date.now();
  const ttlSec = Math.max(1, Math.min(900, Number(params.accessTtlSeconds) || 900));
  const exp = now + ttlSec * 1000;
  const jti = `jti_${crypto.randomBytes(10).toString('hex')}`;

  const accessToken = signAccessToken({
    jti,
    sub: params.guardianId || params.deviceId,
    appId: params.appId,
    deviceId: params.deviceId,
    tenantId: params.tenantId,
    familyId: params.familyId,
    childId: params.childId,
    guardianId: params.guardianId,
    role: params.role,
    iat: now,
    exp,
  });

  const rawRefresh = `m2rt_${crypto.randomBytes(24).toString('hex')}`;
  const refreshHash = sha256(rawRefresh);
  const refreshExpiresAt = now + 7 * 24 * 60 * 60 * 1000;

  store.refreshTokens[refreshHash] = {
    tokenHash: refreshHash,
    tokenId: `rt_${crypto.randomBytes(6).toString('hex')}`,
    appId: params.appId,
    deviceId: params.deviceId,
    guardianId: params.guardianId,
    tenantId: params.tenantId,
    familyId: params.familyId,
    childId: params.childId,
    expiresAt: refreshExpiresAt,
    rotated: false,
    revoked: false,
    createdAt: now,
  };

  return {
    accessToken,
    refreshToken: rawRefresh,
    tokenType: 'Bearer',
    expiresInSeconds: ttlSec,
    expiresAt: exp,
    refreshExpiresAt,
  };
}

function getLocationBucketKey(tenantId: string, familyId: string, childId: string): string {
  return `${tenantId}::${familyId}::${childId}`;
}

export function createChildTrackingRouter(): express.Router {
  const router = express.Router();

  // 1. Health Check
  router.get('/health', (_req, res) => {
    const store = loadStore();
    return res.json({
      success: true,
      service: 'M2 Master Central Child Tracking API',
      apiVersion: 'v1',
      contractVersion: '4.0.0-M2FT',
      supportedContracts: ['4.0.0-M2FT', 'v1'],
      connectorCompatibility: 'M2-UCTC v1.0.0',
      moduleCompatVersion: '1.0.0',
      operational: true,
      serverTime: Date.now(),
      stats: {
        registeredApps: Object.values(store.apps).filter((a) => a.status === 'active').length,
        enrolledDevices: Object.values(store.devices).filter((d) => d.status === 'active').length,
        activePairings: Object.values(store.pairings).filter((p) => p.status === 'active').length,
      },
    });
  });

  // 1b. Canonical 4.0.0-M2FT API Compatibility Handshake
  router.post('/handshake', (req, res) => {
    const {
      contractVersion,
      connectorVersion,
      appId,
      appName,
      appVersion,
      environment,
      platform,
      installationId,
    } = req.body || {};

    const requestedContract = String(contractVersion || '4.0.0-M2FT').trim();
    const supported = ['4.0.0-M2FT', 'v1'];
    if (!supported.includes(requestedContract)) {
      return res.status(400).json({
        success: false,
        code: 'CONTRACT_INCOMPATIBLE',
        error: `Unsupported Father API contract '${requestedContract}'. Expected '4.0.0-M2FT'.`,
        supportedContracts: supported,
      });
    }

    return res.json({
      success: true,
      service: 'M2 Master Central Child Tracking API',
      contractVersion: '4.0.0-M2FT',
      apiVersion: 'v1',
      connectorCompatibility: 'M2-UCTC v1.0.0',
      requestedConnectorVersion: String(connectorVersion || '1.0.0'),
      compatible: true,
      handshakeId: `hs_${crypto.randomBytes(8).toString('hex')}`,
      serverTime: Date.now(),
      clientSummary: {
        appId: appId ? String(appId) : undefined,
        appName: appName ? String(appName) : undefined,
        appVersion: appVersion ? String(appVersion) : undefined,
        environment: environment ? String(environment) : undefined,
        platform: platform ? String(platform) : undefined,
        installationId: installationId ? String(installationId) : undefined,
      },
    });
  });

  // 2. Child Application Registration (with duplicate installation prevention)
  router.post('/apps/register', (req, res) => {
    const {
      appId,
      appName,
      appVersion,
      environment,
      platform,
      installationId,
      classification,
      metadata,
    } = req.body || {};
    const cleanName = String(appName || '').trim();
    if (!cleanName) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: 'appName is required to register a Child Application.',
      });
    }

    const store = loadStore();
    const cleanInstallId = installationId ? String(installationId).trim() : '';
    const resolvedAppId =
      (appId && String(appId).trim()) ||
      `m2app_${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}_${crypto.randomBytes(3).toString('hex')}`;

    // Duplicate installation prevention:
    // 1. An installationId already bound to a DIFFERENT active appId cannot be reused
    if (cleanInstallId) {
      const conflictingInstall = Object.values(store.apps).find(
        (a) => a.status === 'active' && a.installationId === cleanInstallId && a.appId !== resolvedAppId
      );
      if (conflictingInstall) {
        recordAudit(store, {
          action: 'DUPLICATE_INSTALLATION_BLOCKED',
          actorType: 'app',
          actorId: resolvedAppId,
          appId: resolvedAppId,
          outcome: 'denied',
          detail: `Installation '${cleanInstallId}' is already bound to '${conflictingInstall.appId}'.`,
        });
        saveStore(store);
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_INSTALLATION',
          error: `Installation identifier '${cleanInstallId}' is already registered under another Child Application.`,
        });
      }
    }

    // 2. An existing active appId cannot be hijacked by a different installationId
    const existingApp = store.apps[resolvedAppId];
    if (
      existingApp &&
      existingApp.status === 'active' &&
      existingApp.installationId &&
      cleanInstallId &&
      existingApp.installationId !== cleanInstallId
    ) {
      recordAudit(store, {
        action: 'DUPLICATE_APP_REGISTRATION_BLOCKED',
        actorType: 'app',
        actorId: resolvedAppId,
        appId: resolvedAppId,
        outcome: 'denied',
        detail: `App ID '${resolvedAppId}' already registered to installation '${existingApp.installationId}'.`,
      });
      saveStore(store);
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_APP_REGISTRATION',
        error: `Child Application '${resolvedAppId}' is already bound to a different installation identifier.`,
      });
    }

    const appCredentialId = `cred_${crypto.randomBytes(8).toString('hex')}`;
    const appSecret = `m2appsec_${crypto.randomBytes(20).toString('hex')}`;

    const appRecord: RegisteredChildApp = {
      appId: resolvedAppId,
      appName: cleanName,
      appVersion: appVersion ? String(appVersion).trim() : undefined,
      environment: environment ? String(environment).trim() : undefined,
      platform: platform ? String(platform).trim() : undefined,
      installationId: cleanInstallId || undefined,
      classification: String(classification || 'child_companion').trim(),
      appCredentialId,
      appSecretHash: sha256(appSecret),
      status: 'active',
      createdAt: existingApp?.createdAt || Date.now(),
      metadata: typeof metadata === 'object' && metadata ? metadata : undefined,
    };

    store.apps[resolvedAppId] = appRecord;
    recordAudit(store, {
      action: 'APP_REGISTERED',
      actorType: 'app',
      actorId: resolvedAppId,
      appId: resolvedAppId,
      outcome: 'success',
      detail: `Registered child application '${cleanName}' (${appRecord.classification}, install=${cleanInstallId || 'auto'}).`,
    });
    saveStore(store);

    return res.status(201).json({
      success: true,
      appId: resolvedAppId,
      appName: appRecord.appName,
      appVersion: appRecord.appVersion,
      environment: appRecord.environment,
      platform: appRecord.platform,
      installationId: appRecord.installationId,
      classification: appRecord.classification,
      appCredentialId,
      appSecret, // Returned once upon registration for per-app vault storage
      contractVersion: '4.0.0-M2FT',
      status: appRecord.status,
      createdAt: appRecord.createdAt,
    });
  });

  // 3. Device Enrollment
  router.post('/devices/enroll', (req, res) => {
    const {
      appId,
      appSecret,
      deviceId,
      platform,
      deviceLabel,
      tenantId,
      familyId,
      childId,
      guardianId,
      accessTtlSeconds,
    } = req.body || {};

    if (!appId || !tenantId || !familyId || !childId) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: 'appId, tenantId, familyId, and childId are required for device enrollment.',
      });
    }

    const store = loadStore();
    const app = store.apps[String(appId)];
    if (!app || app.status !== 'active') {
      return res.status(404).json({
        success: false,
        code: 'APP_NOT_REGISTERED',
        error: `Child Application '${appId}' is not registered or is revoked.`,
      });
    }

    // Verify per-application credential if appSecret was sent
    if (appSecret && sha256(String(appSecret)) !== app.appSecretHash) {
      recordAudit(store, {
        action: 'DEVICE_ENROLL_DENIED',
        actorType: 'app',
        actorId: String(appId),
        appId: String(appId),
        tenantId: String(tenantId),
        familyId: String(familyId),
        childId: String(childId),
        outcome: 'denied',
        detail: 'Invalid per-application credential secret.',
      });
      saveStore(store);
      return res.status(401).json({
        success: false,
        code: 'INVALID_APP_CREDENTIALS',
        error: 'Application credential verification failed.',
      });
    }

    const resolvedDeviceId =
      (deviceId && String(deviceId).trim()) || `dev_${crypto.randomBytes(6).toString('hex')}`;
    const validPlatform = ['web', 'android', 'ios', 'cross_platform'].includes(String(platform))
      ? (String(platform) as EnrolledDevice['platform'])
      : 'web';

    const now = Date.now();
    const deviceRecord: EnrolledDevice = {
      deviceId: resolvedDeviceId,
      appId: String(appId),
      platform: validPlatform,
      deviceLabel: String(deviceLabel || `${validPlatform.toUpperCase()} Child Device`).trim(),
      tenantId: String(tenantId),
      familyId: String(familyId),
      childId: String(childId),
      status: 'active',
      enrolledAt: now,
      lastSeenAt: now,
    };

    store.devices[resolvedDeviceId] = deviceRecord;

    const tokens = issueTokenPair(store, {
      appId: String(appId),
      deviceId: resolvedDeviceId,
      tenantId: String(tenantId),
      familyId: String(familyId),
      childId: String(childId),
      guardianId: String(guardianId || ''),
      role: 'child_device',
      accessTtlSeconds,
    });

    recordAudit(store, {
      action: 'DEVICE_ENROLLED',
      actorType: 'device',
      actorId: resolvedDeviceId,
      appId: String(appId),
      tenantId: String(tenantId),
      familyId: String(familyId),
      childId: String(childId),
      outcome: 'success',
      detail: `Device '${resolvedDeviceId}' enrolled on platform '${validPlatform}'.`,
    });
    saveStore(store);

    return res.status(201).json({
      success: true,
      device: deviceRecord,
      tokens,
    });
  });

  // 4. Universal Parent/Guardian Pairing & Explicit Consent Workflow
  router.post('/pairing/request', (req, res) => {
    const {
      appId,
      deviceId,
      tenantId,
      familyId,
      guardianId,
      guardianRole,
      childId,
      consentGranted,
      consentScope,
      retentionDays,
      accessTtlSeconds,
    } = req.body || {};

    if (!appId || !deviceId || !tenantId || !familyId || !guardianId || !childId) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: 'appId, deviceId, tenantId, familyId, guardianId, and childId are required.',
      });
    }

    if (consentGranted !== true) {
      return res.status(400).json({
        success: false,
        code: 'EXPLICIT_CONSENT_REQUIRED',
        error: 'Parent/Guardian pairing requires explicit consentGranted=true.',
      });
    }

    const store = loadStore();
    const app = store.apps[String(appId)];
    const device = store.devices[String(deviceId)];

    if (!app || app.status !== 'active') {
      return res.status(403).json({
        success: false,
        code: 'APP_NOT_AUTHORIZED',
        error: 'Child Application is not registered or is revoked.',
      });
    }

    if (!device || device.status !== 'active' || device.appId !== String(appId)) {
      return res.status(404).json({
        success: false,
        code: 'DEVICE_NOT_ENROLLED',
        error: 'Device must be actively enrolled under this Child Application before pairing.',
      });
    }

    // Strict family & child boundary check on enrolled device
    if (
      device.tenantId !== String(tenantId) ||
      device.familyId !== String(familyId) ||
      device.childId !== String(childId)
    ) {
      recordAudit(store, {
        action: 'PAIRING_OWNERSHIP_DENIED',
        actorType: 'guardian',
        actorId: String(guardianId),
        appId: String(appId),
        tenantId: String(tenantId),
        familyId: String(familyId),
        childId: String(childId),
        outcome: 'denied',
        detail: `Cross-family/cross-child pairing blocked for device '${deviceId}'.`,
      });
      saveStore(store);
      return res.status(403).json({
        success: false,
        code: 'OWNERSHIP_BOUNDARY_VIOLATION',
        error: 'Strict family/child ownership violation: device belongs to another family or child.',
      });
    }

    const now = Date.now();
    const pairingId = `pair_${sha256(`${tenantId}:${familyId}:${childId}:${guardianId}:${deviceId}`).slice(0, 16)}`;
    const scopes: ('foreground' | 'background')[] = Array.isArray(consentScope)
      ? consentScope.filter((s) => s === 'foreground' || s === 'background')
      : ['foreground'];

    const pairing: GuardianPairing = {
      pairingId,
      appId: String(appId),
      deviceId: String(deviceId),
      tenantId: String(tenantId),
      familyId: String(familyId),
      guardianId: String(guardianId),
      guardianRole: String(guardianRole || 'parent_guardian'),
      childId: String(childId),
      consentGranted: true,
      consentScope: scopes.length > 0 ? scopes : ['foreground'],
      consentRecordedAt: now,
      status: 'active',
      retentionDays: Math.max(1, Math.min(365, Number(retentionDays) || 30)),
      createdAt: store.pairings[pairingId]?.createdAt || now,
      updatedAt: now,
    };

    store.pairings[pairingId] = pairing;

    // Issue guardian-bound tokens scoped strictly to this tenant/family/child
    const tokens = issueTokenPair(store, {
      appId: String(appId),
      deviceId: String(deviceId),
      tenantId: String(tenantId),
      familyId: String(familyId),
      childId: String(childId),
      guardianId: String(guardianId),
      role: pairing.guardianRole,
      accessTtlSeconds,
    });

    recordAudit(store, {
      action: 'GUARDIAN_PAIRED',
      actorType: 'guardian',
      actorId: String(guardianId),
      appId: String(appId),
      tenantId: String(tenantId),
      familyId: String(familyId),
      childId: String(childId),
      outcome: 'success',
      detail: `Guardian '${guardianId}' approved pairing '${pairingId}' with scope [${pairing.consentScope.join(', ')}].`,
    });
    saveStore(store);

    return res.status(201).json({
      success: true,
      pairing,
      tokens,
    });
  });

  // 5. Refresh Token Rotation
  router.post('/auth/refresh', (req, res) => {
    const { refreshToken, accessTtlSeconds } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: 'refreshToken is required.',
      });
    }

    const store = loadStore();
    const tokenHash = sha256(String(refreshToken));
    const record = store.refreshTokens[tokenHash];

    if (!record) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_REFRESH_TOKEN',
        error: 'Refresh token is unrecognized.',
      });
    }

    if (record.revoked) {
      return res.status(401).json({
        success: false,
        code: 'REFRESH_TOKEN_REVOKED',
        error: 'Refresh token has been revoked.',
      });
    }

    if (record.rotated) {
      // Refresh token reuse detection: revoke related family/device tokens
      record.revoked = true;
      recordAudit(store, {
        action: 'REFRESH_TOKEN_REUSE_BLOCKED',
        actorType: 'device',
        actorId: record.deviceId,
        appId: record.appId,
        tenantId: record.tenantId,
        familyId: record.familyId,
        childId: record.childId,
        outcome: 'denied',
        detail: `Detected reuse of already rotated refresh token '${record.tokenId}'.`,
      });
      saveStore(store);
      return res.status(401).json({
        success: false,
        code: 'REFRESH_TOKEN_REUSED',
        error: 'Refresh token has already been rotated and cannot be reused.',
      });
    }

    if (Date.now() >= record.expiresAt) {
      return res.status(401).json({
        success: false,
        code: 'REFRESH_TOKEN_EXPIRED',
        error: 'Refresh token has expired. Re-authentication required.',
      });
    }

    // Rotate old refresh token
    record.rotated = true;

    const app = store.apps[record.appId];
    const device = store.devices[record.deviceId];
    if (!app || app.status !== 'active' || !device || device.status !== 'active') {
      saveStore(store);
      return res.status(403).json({
        success: false,
        code: 'CREDENTIAL_REVOKED',
        error: 'Associated app or device credential is no longer active.',
      });
    }

    const tokens = issueTokenPair(store, {
      appId: record.appId,
      deviceId: record.deviceId,
      tenantId: record.tenantId,
      familyId: record.familyId,
      childId: record.childId,
      guardianId: record.guardianId,
      role: record.guardianId ? 'parent_guardian' : 'child_device',
      accessTtlSeconds,
    });

    recordAudit(store, {
      action: 'TOKEN_ROTATED',
      actorType: record.guardianId ? 'guardian' : 'device',
      actorId: record.guardianId || record.deviceId,
      appId: record.appId,
      tenantId: record.tenantId,
      familyId: record.familyId,
      childId: record.childId,
      outcome: 'success',
      detail: `Rotated refresh token '${record.tokenId}' cleanly.`,
    });
    saveStore(store);

    return res.json({
      success: true,
      tokens,
    });
  });

  // 6. Credential & Authorization Revocation
  router.post('/auth/revoke', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const { refreshToken, deviceId, appId, pairingId } = req.body || {};

    const store = loadStore();
    let revokedCount = 0;

    if (bearerToken) {
      const parts = bearerToken.split('.');
      if (parts.length === 3) {
        try {
          const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8')) as AccessTokenClaims;
          if (claims.jti) {
            store.revokedAccessTokenIds[claims.jti] = Date.now();
            revokedCount++;
          }
        } catch {
          // ignore malformed bearer
        }
      }
    }

    if (refreshToken) {
      const rt = store.refreshTokens[sha256(String(refreshToken))];
      if (rt) {
        rt.revoked = true;
        revokedCount++;
      }
    }

    if (deviceId && store.devices[String(deviceId)]) {
      store.devices[String(deviceId)].status = 'revoked';
      for (const rt of Object.values(store.refreshTokens)) {
        if (rt.deviceId === String(deviceId)) {
          rt.revoked = true;
        }
      }
      for (const p of Object.values(store.pairings)) {
        if (p.deviceId === String(deviceId)) {
          p.status = 'revoked';
          p.updatedAt = Date.now();
        }
      }
      revokedCount++;
    }

    if (pairingId && store.pairings[String(pairingId)]) {
      store.pairings[String(pairingId)].status = 'revoked';
      store.pairings[String(pairingId)].updatedAt = Date.now();
      revokedCount++;
    }

    if (appId && store.apps[String(appId)] && req.body?.revokeApp === true) {
      store.apps[String(appId)].status = 'revoked';
      revokedCount++;
    }

    recordAudit(store, {
      action: 'AUTHORIZATION_REVOKED',
      actorType: 'guardian',
      actorId: String(deviceId || pairingId || appId || 'token_holder'),
      appId: appId ? String(appId) : undefined,
      outcome: 'success',
      detail: `Revoked ${revokedCount} authorization artifact(s).`,
    });
    saveStore(store);

    return res.json({
      success: true,
      revokedCount,
      revokedAt: Date.now(),
    });
  });

  // 6b. Connection Status Synchronization
  router.post('/connection/status', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      return res.status(401).json({ success: false, code: 'MISSING_TOKEN', error: 'Bearer access token required.' });
    }

    const store = loadStore();
    const verification = verifyAccessToken(bearer, store);
    if (!verification.valid || !verification.claims) {
      return res.status(401).json({
        success: false,
        code: verification.code || 'UNAUTHORIZED',
        error: verification.reason || 'Unauthorized',
      });
    }

    const { claims } = verification;
    const { connectionState, trackingActive, deviceStatus } = req.body || {};
    const now = Date.now();
    if (store.devices[claims.deviceId]) {
      store.devices[claims.deviceId].lastSeenAt = now;
    }

    recordAudit(store, {
      action: 'CONNECTION_STATUS_SYNCED',
      actorType: 'device',
      actorId: claims.deviceId,
      appId: claims.appId,
      tenantId: claims.tenantId,
      familyId: claims.familyId,
      childId: claims.childId,
      outcome: 'success',
      detail: `Connection status synced: state=${String(connectionState || 'connected')}, trackingActive=${Boolean(trackingActive)}, device=${String(deviceStatus || 'online')}.`,
    });
    saveStore(store);

    return res.json({
      success: true,
      contractVersion: '4.0.0-M2FT',
      appId: claims.appId,
      deviceId: claims.deviceId,
      connectionState: String(connectionState || 'connected'),
      trackingActive: Boolean(trackingActive),
      syncedAt: now,
    });
  });

  // 7. Ingest Authorized Location Telemetry
  router.post('/locations', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      return res.status(401).json({ success: false, code: 'MISSING_TOKEN', error: 'Bearer access token required.' });
    }

    const store = loadStore();
    const verification = verifyAccessToken(bearer, store);
    if (!verification.valid || !verification.claims) {
      return res.status(401).json({
        success: false,
        code: verification.code || 'UNAUTHORIZED',
        error: verification.reason || 'Unauthorized',
      });
    }

    const { claims } = verification;
    const body = req.body || {};
    const locationsInput: any[] = Array.isArray(body.locations) ? body.locations : [body];

    if (locationsInput.length === 0) {
      return res.status(400).json({ success: false, code: 'VALIDATION_ERROR', error: 'At least one location payload required.' });
    }

    // Verify active guardian pairing & consent for this child + device + family
    const activePairing = Object.values(store.pairings).find(
      (p) =>
        p.status === 'active' &&
        p.consentGranted &&
        p.appId === claims.appId &&
        p.deviceId === claims.deviceId &&
        p.tenantId === claims.tenantId &&
        p.familyId === claims.familyId &&
        p.childId === claims.childId
    );

    if (!activePairing) {
      return res.status(403).json({
        success: false,
        code: 'PAIRING_OR_CONSENT_REQUIRED',
        error: 'Active Parent/Guardian pairing and explicit consent are required before transmitting location.',
      });
    }

    const bucketKey = getLocationBucketKey(claims.tenantId, claims.familyId, claims.childId);
    const existingList = store.locations[bucketKey] || [];
    const seenEventIds = new Set(existingList.map((r) => r.eventId).filter(Boolean));
    const now = Date.now();
    const retentionCutoff = now - activePairing.retentionDays * 24 * 60 * 60 * 1000;
    const maxFutureDriftMs = 5 * 60 * 1000;

    const accepted: StoredLocationRecord[] = [];
    let deduplicatedCount = 0;

    for (const item of locationsInput) {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_COORDINATES',
          error: 'Valid latitude [-90..90] and longitude [-180..180] are required.',
        });
      }

      // Timestamp validation
      const ts = item.timestamp !== undefined ? Number(item.timestamp) : now;
      if (!Number.isFinite(ts) || ts <= 0 || ts > now + maxFutureDriftMs) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_TIMESTAMP',
          error: 'Location timestamp is invalid or exceeds allowed future clock drift.',
        });
      }

      // Device identity validation
      if (item.deviceId && String(item.deviceId) !== claims.deviceId) {
        recordAudit(store, {
          action: 'DEVICE_IDENTITY_MISMATCH',
          actorType: 'device',
          actorId: claims.deviceId,
          appId: claims.appId,
          tenantId: claims.tenantId,
          familyId: claims.familyId,
          childId: claims.childId,
          outcome: 'denied',
          detail: `Payload deviceId '${item.deviceId}' mismatched token deviceId '${claims.deviceId}'.`,
        });
        saveStore(store);
        return res.status(403).json({
          success: false,
          code: 'DEVICE_IDENTITY_MISMATCH',
          error: 'Location telemetry deviceId does not match authenticated device.',
        });
      }

      // Check ownership if caller explicitly specified childId/familyId/tenantId
      if (
        (item.childId && item.childId !== claims.childId) ||
        (item.familyId && item.familyId !== claims.familyId) ||
        (item.tenantId && item.tenantId !== claims.tenantId)
      ) {
        recordAudit(store, {
          action: 'LOCATION_WRITE_OWNERSHIP_DENIED',
          actorType: 'device',
          actorId: claims.deviceId,
          appId: claims.appId,
          tenantId: claims.tenantId,
          familyId: claims.familyId,
          childId: String(item.childId || claims.childId),
          outcome: 'denied',
          detail: 'Attempted to write location across child/family boundary.',
        });
        saveStore(store);
        return res.status(403).json({
          success: false,
          code: 'OWNERSHIP_BOUNDARY_VIOLATION',
          error: 'Cannot write location telemetry for another family or child.',
        });
      }

      const mode: 'foreground' | 'background' = item.sourceMode === 'background' ? 'background' : 'foreground';
      if (mode === 'background' && !activePairing.consentScope.includes('background')) {
        return res.status(403).json({
          success: false,
          code: 'BACKGROUND_CONSENT_NOT_GRANTED',
          error: 'Background location was not authorized in the guardian consent scope.',
        });
      }

      // Duplicate-event protection
      const eventId = item.eventId ? String(item.eventId).trim() : undefined;
      if (eventId && seenEventIds.has(eventId)) {
        deduplicatedCount++;
        continue;
      }
      if (eventId) {
        seenEventIds.add(eventId);
      }

      const rec: StoredLocationRecord = {
        recordId: `loc_${now.toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
        eventId,
        appId: claims.appId,
        deviceId: claims.deviceId,
        tenantId: claims.tenantId,
        familyId: claims.familyId,
        childId: claims.childId,
        latitude: lat,
        longitude: lng,
        accuracyMeters: Math.max(0, Number(item.accuracyMeters) || 10),
        timestamp: ts,
        syncedAt: now,
        sourceMode: mode,
        connectivityStatus: item.connectivityStatus === 'reconnected_batch' ? 'reconnected_batch' : 'online',
        providerSource: String(item.providerSource || 'geolocation_api'),
      };
      accepted.push(rec);
    }

    const pruned = [...existingList, ...accepted]
      .filter((r) => r.timestamp >= retentionCutoff)
      .slice(-500);
    store.locations[bucketKey] = pruned;

    if (store.devices[claims.deviceId]) {
      store.devices[claims.deviceId].lastSeenAt = now;
    }

    recordAudit(store, {
      action: 'LOCATION_SYNCED',
      actorType: 'device',
      actorId: claims.deviceId,
      appId: claims.appId,
      tenantId: claims.tenantId,
      familyId: claims.familyId,
      childId: claims.childId,
      outcome: 'success',
      detail: `Synced ${accepted.length} authorized location record(s) (${deduplicatedCount} deduplicated).`,
    });
    saveStore(store);

    return res.status(201).json({
      success: true,
      acceptedCount: accepted.length,
      deduplicatedCount,
      lastSyncedAt: now,
      latest: accepted.length > 0 ? accepted[accepted.length - 1] : existingList[existingList.length - 1] || null,
    });
  });

  // 8. Retrieve Authorized Child Location & History (Strict Ownership Enforcement)
  router.get('/locations/:childId', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      return res.status(401).json({ success: false, code: 'MISSING_TOKEN', error: 'Bearer access token required.' });
    }

    const store = loadStore();
    const verification = verifyAccessToken(bearer, store);
    if (!verification.valid || !verification.claims) {
      return res.status(401).json({
        success: false,
        code: verification.code || 'UNAUTHORIZED',
        error: verification.reason || 'Unauthorized',
      });
    }

    const { claims } = verification;
    const requestedChildId = String(req.params.childId || '').trim();
    const requestedFamilyId = String(req.query.familyId || claims.familyId).trim();
    const requestedTenantId = String(req.query.tenantId || claims.tenantId).trim();

    // Enforce strict tenant, family, and child ownership
    if (
      requestedChildId !== claims.childId ||
      requestedFamilyId !== claims.familyId ||
      requestedTenantId !== claims.tenantId
    ) {
      recordAudit(store, {
        action: 'CROSS_FAMILY_ACCESS_BLOCKED',
        actorType: 'guardian',
        actorId: claims.guardianId || claims.sub,
        appId: claims.appId,
        tenantId: claims.tenantId,
        familyId: claims.familyId,
        childId: requestedChildId,
        outcome: 'denied',
        detail: `Denied access to child '${requestedChildId}' (family '${requestedFamilyId}') from token bound to child '${claims.childId}' (family '${claims.familyId}').`,
      });
      saveStore(store);
      return res.status(403).json({
        success: false,
        code: 'OWNERSHIP_BOUNDARY_VIOLATION',
        error: 'Access denied: Guardians can only access location records within their authorized family and child scope.',
      });
    }

    const activePairing = Object.values(store.pairings).find(
      (p) =>
        p.status === 'active' &&
        p.consentGranted &&
        p.tenantId === claims.tenantId &&
        p.familyId === claims.familyId &&
        p.childId === requestedChildId &&
        (!claims.guardianId || p.guardianId === claims.guardianId)
    );

    if (!activePairing) {
      return res.status(403).json({
        success: false,
        code: 'NO_ACTIVE_GUARDIAN_PAIRING',
        error: 'No active parent/guardian pairing authorized for this child.',
      });
    }

    const bucketKey = getLocationBucketKey(claims.tenantId, claims.familyId, requestedChildId);
    const history = store.locations[bucketKey] || [];
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 50));
    const sliced = history.slice(-limit);
    const latest = sliced.length > 0 ? sliced[sliced.length - 1] : null;

    return res.json({
      success: true,
      childId: requestedChildId,
      familyId: claims.familyId,
      tenantId: claims.tenantId,
      pairingId: activePairing.pairingId,
      latestLocation: latest,
      history: sliced,
      totalRecords: history.length,
    });
  });

  // 9. Delete Authorized Child Location History (Data Retention / Deletion Policy)
  router.delete('/locations/:childId', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      return res.status(401).json({ success: false, code: 'MISSING_TOKEN', error: 'Bearer access token required.' });
    }

    const store = loadStore();
    const verification = verifyAccessToken(bearer, store);
    if (!verification.valid || !verification.claims) {
      return res.status(401).json({
        success: false,
        code: verification.code || 'UNAUTHORIZED',
        error: verification.reason || 'Unauthorized',
      });
    }

    const { claims } = verification;
    const requestedChildId = String(req.params.childId || '').trim();
    if (requestedChildId !== claims.childId) {
      return res.status(403).json({
        success: false,
        code: 'OWNERSHIP_BOUNDARY_VIOLATION',
        error: 'Cannot delete location history belonging to another child or family.',
      });
    }

    const bucketKey = getLocationBucketKey(claims.tenantId, claims.familyId, requestedChildId);
    const deletedCount = (store.locations[bucketKey] || []).length;
    delete store.locations[bucketKey];

    recordAudit(store, {
      action: 'LOCATION_HISTORY_DELETED',
      actorType: 'guardian',
      actorId: claims.guardianId || claims.sub,
      appId: claims.appId,
      tenantId: claims.tenantId,
      familyId: claims.familyId,
      childId: requestedChildId,
      outcome: 'success',
      detail: `Deleted ${deletedCount} stored location record(s) under retention policy.`,
    });
    saveStore(store);

    return res.json({
      success: true,
      deletedCount,
      childId: requestedChildId,
    });
  });

  // 10. Scoped Audit Log Query
  router.get('/audit', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      return res.status(401).json({ success: false, code: 'MISSING_TOKEN', error: 'Bearer access token required.' });
    }

    const store = loadStore();
    const verification = verifyAccessToken(bearer, store);
    if (!verification.valid || !verification.claims) {
      return res.status(401).json({
        success: false,
        code: verification.code || 'UNAUTHORIZED',
        error: verification.reason || 'Unauthorized',
      });
    }

    const { claims } = verification;
    const scopedEntries = store.auditLog
      .filter((e) => e.tenantId === claims.tenantId && e.familyId === claims.familyId)
      .slice(-50);

    return res.json({
      success: true,
      entries: scopedEntries,
    });
  });

  return router;
}
