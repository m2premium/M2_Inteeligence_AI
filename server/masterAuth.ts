/**
 * M2 Intelligence AI - Server-Side M2 Master Core Brain Authorization Gate
 * Ensures M2 Intelligence AI's core brain (intelligence configuration, adaptive memory,
 * background research steering, knowledge updates, and internal engineering studios)
 * cannot be entered or modified without verified M2 Master authorization.
 */

import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';

// Ephemeral in-memory fallback signing key (never hardcoded or written to disk)
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32);

function getSessionSecret(): Buffer {
  const configured = process.env.M2_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_SESSION_SECRET;
}

interface StoredMasterVault {
  owner: 'M2 Master';
  algorithm: 'scrypt-v1';
  salt: string;
  hash: string;
  claimedAt: number;
  updatedAt: number;
}

export interface MasterAuditEntry {
  id: string;
  timestamp: number;
  action:
    | 'SETUP_CLAIMED'
    | 'UNLOCK_SUCCESS'
    | 'UNLOCK_DENIED'
    | 'LOCKED_OUT'
    | 'SESSION_LOCKED'
    | 'PASSCODE_ROTATED'
    | 'ACCESS_BLOCKED'
    | 'SETTINGS_PIN_CLAIMED'
    | 'SETTINGS_UNLOCK_SUCCESS'
    | 'SETTINGS_UNLOCK_DENIED'
    | 'SETTINGS_LOCKED_OUT'
    | 'SETTINGS_SESSION_LOCKED'
    | 'SETTINGS_PIN_ROTATED';
  outcome: 'success' | 'denied';
  detail: string;
}

type TokenScope = 'master' | 'settings';

interface MasterSessionClaims {
  jti: string;
  sub: 'M2 Master';
  scope: TokenScope;
  iat: number;
  exp: number;
}

const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const revokedTokenJtis = new Map<string, number>();
const failedUnlockByIp = new Map<string, { count: number; lockedUntil: number }>();
const failedSettingsUnlockByIp = new Map<string, { count: number; lockedUntil: number }>();
const securityAuditLog: MasterAuditEntry[] = [];

function recordMasterAudit(
  action: MasterAuditEntry['action'],
  outcome: MasterAuditEntry['outcome'],
  detail: string
): void {
  securityAuditLog.unshift({
    id: `maud_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    timestamp: Date.now(),
    action,
    outcome,
    detail,
  });
  if (securityAuditLog.length > 50) {
    securityAuditLog.length = 50;
  }
}

// Permanently locked, unchangeable M2 Master Core Brain protection key verifier (scrypt-v1 salted digest)
const IMMUTABLE_MASTER_BRAIN_VAULT: StoredMasterVault = {
  owner: 'M2 Master',
  algorithm: 'scrypt-v1',
  salt: '9eb9e55a14edf4f31a8176e12b922699',
  hash: '48747ba586b8e57073b6644bfe33ea0126e6cf7db7e5105755f0be560418c90f7c212bca025df670970464d61bb18e64b8a7dd0e526beb89b8d8da0a993632c7',
  claimedAt: 1733000000000,
  updatedAt: 1733000000000,
};

// Permanently locked, unchangeable Settings access PIN verifier (scrypt-v1 salted digest)
const IMMUTABLE_SETTINGS_PIN_VAULT: StoredMasterVault = {
  owner: 'M2 Master',
  algorithm: 'scrypt-v1',
  salt: 'dac7136d681daf0a5047f49ff9eae56c',
  hash: '7e0be41f86047dd80a8c0674c9fcafec358fee8cfc687b4d68b8e928dee51b650c54ba79622487a0fd67192305447fc93bbe6bb7d23f86397affdf1581ba49d4',
  claimedAt: 1733000000000,
  updatedAt: 1733000000000,
};

function verifyPasscodeAgainstVault(passcode: string, vault: StoredMasterVault): boolean {
  const derived = crypto.scryptSync(passcode, vault.salt, 64);
  const stored = Buffer.from(vault.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function getMasterPasscodeSource(): 'locked' {
  return 'locked';
}

export function getSettingsPinSource(): 'locked' {
  return 'locked';
}

function verifyAuthoritativePasscode(candidate: string): boolean {
  const clean = typeof candidate === 'string' ? candidate.trim() : '';
  if (clean.length < 4 || clean.length > 32) return false;
  return verifyPasscodeAgainstVault(clean, IMMUTABLE_MASTER_BRAIN_VAULT);
}

function verifyAuthoritativeSettingsPin(candidate: string): boolean {
  const clean = typeof candidate === 'string' ? candidate.trim() : '';
  if (clean.length < 4 || clean.length > 32) return false;
  return verifyPasscodeAgainstVault(clean, IMMUTABLE_SETTINGS_PIN_VAULT);
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokenJtis.entries()) {
    if (exp <= now) revokedTokenJtis.delete(jti);
  }
}

function signSessionToken(scope: TokenScope = 'master'): { token: string; expiresAt: number } {
  const now = Date.now();
  const exp = now + TOKEN_TTL_MS;
  const claims: MasterSessionClaims = {
    jti: `${scope === 'settings' ? 'm2s' : 'm2m'}_${crypto.randomBytes(12).toString('hex')}`,
    sub: 'M2 Master',
    scope,
    iat: now,
    exp,
  };
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'M2-MASTER-AUTH' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  return { token: `${headerB64}.${payloadB64}.${sig}`, expiresAt: exp };
}

function verifyScopedSessionToken(
  rawToken?: string | null,
  requiredScope: TokenScope = 'master'
): {
  valid: boolean;
  claims?: MasterSessionClaims;
  reason?: string;
} {
  if (!rawToken || typeof rawToken !== 'string') {
    return { valid: false, reason: 'M2 Master authorization token is required.' };
  }
  const parts = rawToken.trim().split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'Malformed M2 Master authorization token.' };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: 'Invalid M2 Master authorization signature.' };
  }

  let claims: MasterSessionClaims;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as MasterSessionClaims;
  } catch {
    return { valid: false, reason: 'Corrupted M2 Master authorization payload.' };
  }

  const tokenScope: TokenScope = claims.scope === 'settings' ? 'settings' : 'master';
  if (claims.sub !== 'M2 Master' || !claims.jti || !claims.exp) {
    return { valid: false, reason: 'Unrecognized M2 Master authorization claims.' };
  }
  if (requiredScope === 'master' && tokenScope !== 'master') {
    return { valid: false, reason: 'Settings PIN token cannot unlock M2 Core Brain endpoints.' };
  }
  if (Date.now() >= claims.exp) {
    return { valid: false, reason: 'Authorization session has expired. Unlock again to continue.' };
  }

  pruneRevokedTokens();
  if (revokedTokenJtis.has(claims.jti)) {
    return { valid: false, reason: 'Authorization session has been locked/revoked.' };
  }

  return { valid: true, claims: { ...claims, scope: tokenScope } };
}

export function verifyMasterSessionToken(rawToken?: string | null): {
  valid: boolean;
  claims?: MasterSessionClaims;
  reason?: string;
} {
  return verifyScopedSessionToken(rawToken, 'master');
}

export function verifySettingsSessionToken(rawToken?: string | null): {
  valid: boolean;
  claims?: MasterSessionClaims;
  reason?: string;
} {
  return verifyScopedSessionToken(rawToken, 'settings');
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    return token.length > 0 ? token : null;
  }
  const custom = req.headers['x-m2-master-token'];
  if (typeof custom === 'string' && custom.trim().length > 0) {
    return custom.trim();
  }
  return null;
}

function getClientIpKey(req: Request): string {
  const xff = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : '';
  return xff || req.ip || 'unknown';
}

export function requireM2MasterAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const check = verifyMasterSessionToken(token);
  if (!check.valid) {
    recordMasterAudit('ACCESS_BLOCKED', 'denied', `Blocked ${req.method} ${req.originalUrl}: unauthorized attempt.`);
    res.status(401).json({
      success: false,
      code: 'MASTER_AUTH_REQUIRED',
      error: check.reason || 'Unauthorized: M2 Master permission required to access M2 Intelligence AI core brain.',
    });
    return;
  }

  next();
}

export function createMasterAuthRouter(): express.Router {
  const router = express.Router();

  router.get('/status', (req, res) => {
    const source = getMasterPasscodeSource();
    const token = extractBearerToken(req);
    const check = verifyMasterSessionToken(token);
    const ipKey = getClientIpKey(req);
    const attemptState = failedUnlockByIp.get(ipKey);
    const now = Date.now();
    const lockedUntil = attemptState && attemptState.lockedUntil > now ? attemptState.lockedUntil : null;

    return res.json({
      success: true,
      owner: 'M2 Master',
      configured: true,
      immutable: true,
      source,
      authorized: check.valid,
      expiresAt: check.valid ? check.claims?.exp : null,
      lockedUntil,
      remainingLockSeconds: lockedUntil ? Math.ceil((lockedUntil - now) / 1000) : 0,
      auditCount: securityAuditLog.length,
    });
  });

  // M2 Master Core Brain protection key is permanently locked and unchangeable
  router.post('/setup', (_req, res) => {
    return res.status(403).json({
      success: false,
      code: 'MASTER_KEY_IMMUTABLE',
      error: 'M2 Master Core Brain protection key is permanently locked and cannot be set or changed.',
    });
  });

  router.post('/unlock', (req, res) => {
    const source = getMasterPasscodeSource();

    const ipKey = getClientIpKey(req);
    const now = Date.now();
    const record = failedUnlockByIp.get(ipKey) || { count: 0, lockedUntil: 0 };

    if (record.lockedUntil > now) {
      const waitSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      return res.status(429).json({
        success: false,
        code: 'MASTER_UNLOCK_LOCKED',
        error: `Too many invalid M2 Master attempts. Try again in ${waitSeconds}s.`,
        lockedUntil: record.lockedUntil,
        remainingLockSeconds: waitSeconds,
      });
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!verifyAuthoritativePasscode(passcode)) {
      record.count += 1;
      if (record.count >= MAX_FAILED_ATTEMPTS) {
        record.lockedUntil = now + LOCKOUT_DURATION_MS;
        record.count = 0;
        failedUnlockByIp.set(ipKey, record);
        recordMasterAudit('LOCKED_OUT', 'denied', 'M2 Master unlock temporarily locked due to repeated invalid attempts.');
        return res.status(429).json({
          success: false,
          code: 'MASTER_UNLOCK_LOCKED',
          error: 'Too many invalid M2 Master attempts. Core Brain unlock locked for 15 minutes.',
          lockedUntil: record.lockedUntil,
          remainingLockSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
        });
      }
      failedUnlockByIp.set(ipKey, record);
      recordMasterAudit('UNLOCK_DENIED', 'denied', 'Invalid M2 Master authorization attempt rejected.');
      return res.status(401).json({
        success: false,
        code: 'INVALID_MASTER_PASSCODE',
        error: `Invalid M2 Master authorization key (${MAX_FAILED_ATTEMPTS - record.count} attempts remaining before lockout).`,
      });
    }

    failedUnlockByIp.delete(ipKey);
    const session = signSessionToken('master');
    recordMasterAudit('UNLOCK_SUCCESS', 'success', 'M2 Master core brain authorization granted.');

    return res.json({
      success: true,
      owner: 'M2 Master',
      immutable: true,
      source,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  router.post('/lock', (req, res) => {
    const token = extractBearerToken(req);
    const check = verifyMasterSessionToken(token);
    if (check.valid && check.claims) {
      revokedTokenJtis.set(check.claims.jti, check.claims.exp);
      recordMasterAudit('SESSION_LOCKED', 'success', 'M2 Master manually locked core brain session.');
    }
    return res.json({ success: true, authorized: false });
  });

  router.post('/rotate', requireM2MasterAuth, (_req, res) => {
    return res.status(403).json({
      success: false,
      code: 'MASTER_KEY_IMMUTABLE',
      error: 'M2 Master Core Brain protection key is permanently locked and unchangeable.',
    });
  });

  router.get('/audit', requireM2MasterAuth, (_req, res) => {
    return res.json({
      success: true,
      entries: securityAuditLog.slice(0, 25),
    });
  });

  // ── Dedicated Settings Entry PIN Routes (Settings only, permanently locked & unchangeable) ──
  router.get('/settings/status', (req, res) => {
    const source = getSettingsPinSource();
    const token = extractBearerToken(req);
    const check = verifySettingsSessionToken(token);
    const ipKey = getClientIpKey(req);
    const attemptState = failedSettingsUnlockByIp.get(ipKey);
    const now = Date.now();
    const lockedUntil = attemptState && attemptState.lockedUntil > now ? attemptState.lockedUntil : null;

    return res.json({
      success: true,
      scope: 'settings_only',
      configured: true,
      immutable: true,
      source,
      authorized: check.valid,
      expiresAt: check.valid ? check.claims?.exp : null,
      lockedUntil,
      remainingLockSeconds: lockedUntil ? Math.ceil((lockedUntil - now) / 1000) : 0,
    });
  });

  router.post('/settings/setup', (_req, res) => {
    return res.status(403).json({
      success: false,
      code: 'SETTINGS_PIN_IMMUTABLE',
      error: 'Settings access PIN is permanently locked and cannot be set or changed.',
    });
  });

  router.post('/settings/unlock', (req, res) => {
    const source = getSettingsPinSource();
    const ipKey = getClientIpKey(req);
    const now = Date.now();
    const record = failedSettingsUnlockByIp.get(ipKey) || { count: 0, lockedUntil: 0 };

    if (record.lockedUntil > now) {
      const waitSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      return res.status(429).json({
        success: false,
        code: 'SETTINGS_UNLOCK_LOCKED',
        error: `Too many invalid Settings PIN attempts. Try again in ${waitSeconds}s.`,
        lockedUntil: record.lockedUntil,
        remainingLockSeconds: waitSeconds,
      });
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!verifyAuthoritativeSettingsPin(pin)) {
      record.count += 1;
      if (record.count >= MAX_FAILED_ATTEMPTS) {
        record.lockedUntil = now + LOCKOUT_DURATION_MS;
        record.count = 0;
        failedSettingsUnlockByIp.set(ipKey, record);
        recordMasterAudit('SETTINGS_LOCKED_OUT', 'denied', 'Settings unlock temporarily locked after invalid PIN attempts.');
        return res.status(429).json({
          success: false,
          code: 'SETTINGS_UNLOCK_LOCKED',
          error: 'Too many invalid Settings PIN attempts. Settings locked for 15 minutes.',
          lockedUntil: record.lockedUntil,
          remainingLockSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
        });
      }
      failedSettingsUnlockByIp.set(ipKey, record);
      recordMasterAudit('SETTINGS_UNLOCK_DENIED', 'denied', 'Invalid Settings access PIN attempt rejected.');
      return res.status(401).json({
        success: false,
        code: 'INVALID_SETTINGS_PIN',
        error: `Incorrect Settings PIN (${MAX_FAILED_ATTEMPTS - record.count} attempts remaining before lockout).`,
      });
    }

    failedSettingsUnlockByIp.delete(ipKey);
    const session = signSessionToken('settings');
    recordMasterAudit('SETTINGS_UNLOCK_SUCCESS', 'success', 'Settings access PIN verified.');

    return res.json({
      success: true,
      scope: 'settings_only',
      immutable: true,
      source,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  router.post('/settings/lock', (req, res) => {
    const token = extractBearerToken(req);
    const check = verifySettingsSessionToken(token);
    if (check.valid && check.claims) {
      revokedTokenJtis.set(check.claims.jti, check.claims.exp);
      recordMasterAudit('SETTINGS_SESSION_LOCKED', 'success', 'Settings access locked manually.');
    }
    return res.json({ success: true, authorized: false });
  });

  router.post('/settings/rotate', (_req, res) => {
    return res.status(403).json({
      success: false,
      code: 'SETTINGS_PIN_IMMUTABLE',
      error: 'Settings access PIN is permanently locked and unchangeable.',
    });
  });

  return router;
}
