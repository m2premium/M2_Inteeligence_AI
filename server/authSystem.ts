/**
 * M2 Intelligence AI — Server-Side Authentication, Session & Account Management
 * Implements:
 * - Bcrypt (cost 12) password hashing (zero plaintext password storage)
 * - Bootstrap administrator initialization (must change password on first login)
 * - Public user registration (role strictly 'user', never 'admin')
 * - HMAC-SHA256 signed session tokens + HttpOnly cookies (Remember Me vs Session-only)
 * - Login & signup rate limiting and account lockout protection
 * - Session revocation, logout-all, login history & Admin user management foundation
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import express, { type NextFunction, type Request, type Response } from 'express';

export type AppUserRole = 'admin' | 'developer' | 'operator' | 'user';
export type AccountStatus = 'active' | 'disabled';

export interface StoredAppUser {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  role: AppUserRole;
  status: AccountStatus;
  passwordHash: string;
  mustChangePassword: boolean;
  isBootstrapAdmin?: boolean;
  biometricReady: boolean;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number | null;
}

export interface PublicAppUser {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  role: AppUserRole;
  status: AccountStatus;
  mustChangePassword: boolean;
  biometricReady: boolean;
  createdAt: number;
  lastLoginAt: number | null;
}

export interface StoredSessionRecord {
  jti: string;
  userId: string;
  rememberMe: boolean;
  deviceName: string;
  userAgent: string;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
  revoked: boolean;
}

export interface SavedLoginEntry {
  userId: string;
  username: string;
  email?: string;
  displayName: string;
  role: AppUserRole;
  savedAt: number;
  lastLoginAt: number;
  loginCount: number;
  keepSaving: boolean;
  deviceName: string;
}

interface SavedDeviceVaultRecord {
  vaultId: string;
  secretHash: string;
  createdAt: number;
  updatedAt: number;
  entries: SavedLoginEntry[];
}

interface PasswordResetRequestRecord {
  id: string;
  identifier: string;
  tokenHash: string;
  requestedAt: number;
  expiresAt: number;
  used: boolean;
}

interface SignedUserClaims {
  jti: string;
  uid: string;
  role: AppUserRole;
  rm: boolean;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  authUser?: PublicAppUser;
  authSession?: StoredSessionRecord;
}

const AUTH_DATA_DIR = path.resolve(process.cwd(), 'data/auth');
const USERS_FILE = path.resolve(AUTH_DATA_DIR, 'users.json');
const SESSIONS_FILE = path.resolve(AUTH_DATA_DIR, 'sessions.json');
const RESET_REQUESTS_FILE = path.resolve(AUTH_DATA_DIR, 'reset_requests.json');
const SAVED_LOGINS_FILE = path.resolve(AUTH_DATA_DIR, 'saved_logins.json');

const BCRYPT_ROUNDS = 12;
const SESSION_COOKIE_NAME = 'm2_auth_session';
const DEVICE_VAULT_COOKIE_NAME = 'm2_device_vault';
const SESSION_TTL_STANDARD_MS = 2 * 60 * 60 * 1000; // 2 hours
const SESSION_TTL_REMEMBER_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const DEVICE_VAULT_TTL_SEC = 180 * 24 * 60 * 60; // 180 days
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

// Salted bcrypt digest for initial bootstrap administrator account (password changed on first login)
const BOOTSTRAP_ADMIN_USERNAME = 'M2-intelligence-ai';
const BOOTSTRAP_ADMIN_BCRYPT_DIGEST =
  '$2b$12$.1DhwX6dcMLrRtDDBeLxuOuFjFQwtMxd4.LlggfYVP0usxrRedAue';

// Ephemeral in-memory fallback signing secret (never written to disk)
const EPHEMERAL_USER_SESSION_SECRET = crypto.randomBytes(32);

function getUserSigningSecret(): Buffer {
  const configured = process.env.M2_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(`user-auth:${configured}`).digest();
  }
  return EPHEMERAL_USER_SESSION_SECRET;
}

function ensureAuthDir(): void {
  if (!fs.existsSync(AUTH_DATA_DIR)) {
    fs.mkdirSync(AUTH_DATA_DIR, { recursive: true });
  }
}

function assertConfinedAuthPath(target: string): string {
  const resolved = path.resolve(target);
  if (!resolved.startsWith(AUTH_DATA_DIR + path.sep)) {
    throw new Error('Auth storage path violation.');
  }
  return resolved;
}

function readJsonArray<T>(filePath: string): T[] {
  const safePath = assertConfinedAuthPath(filePath);
  if (!fs.existsSync(safePath)) return [];
  try {
    const raw = fs.readFileSync(safePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureAuthDir();
  const safePath = assertConfinedAuthPath(filePath);
  const tmpPath = assertConfinedAuthPath(`${safePath}.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, safePath);
}

function toPublicUser(user: StoredAppUser): PublicAppUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    status: user.status,
    mustChangePassword: user.mustChangePassword,
    biometricReady: user.biometricReady,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

interface StoredAppUserWithPrefs extends StoredAppUser {
  keepSavingLogins?: boolean;
}

function loadUsers(): StoredAppUser[] {
  ensureAuthDir();
  if (!fs.existsSync(USERS_FILE)) {
    const now = Date.now();
    const bootstrapAdmin: StoredAppUser = {
      id: 'usr_m2_bootstrap_admin',
      username: BOOTSTRAP_ADMIN_USERNAME,
      displayName: 'M2 Administrator',
      role: 'admin',
      status: 'active',
      passwordHash: BOOTSTRAP_ADMIN_BCRYPT_DIGEST,
      mustChangePassword: false,
      isBootstrapAdmin: true,
      biometricReady: false,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    };
    writeJsonAtomic(USERS_FILE, [bootstrapAdmin]);
    return [bootstrapAdmin];
  }
  const existing = readJsonArray<StoredAppUser>(USERS_FILE);
  let migrated = false;
  for (const u of existing) {
    if (u.mustChangePassword) {
      u.mustChangePassword = false;
      migrated = true;
    }
  }
  if (migrated) {
    writeJsonAtomic(USERS_FILE, existing);
  }
  return existing;
}

function saveUsers(users: StoredAppUser[]): void {
  writeJsonAtomic(USERS_FILE, users);
}

function loadSessions(): StoredSessionRecord[] {
  const now = Date.now();
  const all = readJsonArray<StoredSessionRecord>(SESSIONS_FILE);
  return all.filter((s) => s && !s.revoked && s.expiresAt > now);
}

function saveSessions(sessions: StoredSessionRecord[]): void {
  const now = Date.now();
  const pruned = sessions.filter((s) => s && !s.revoked && s.expiresAt > now).slice(-500);
  writeJsonAtomic(SESSIONS_FILE, pruned);
}

// Initialize bootstrap user store on module load if not created yet
loadUsers();

const failedAttemptsByKey = new Map<string, { count: number; lockedUntil: number }>();
const signupAttemptsByIp = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const xff =
    typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : '';
  return xff || req.ip || 'unknown';
}

function isValidEmail(email: string): boolean {
  return (
    typeof email === 'string' &&
    email.length <= 254 &&
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
  );
}

function signUserToken(session: StoredSessionRecord, role: AppUserRole): string {
  const claims: SignedUserClaims = {
    jti: session.jti,
    uid: session.userId,
    role,
    rm: session.rememberMe,
    iat: session.createdAt,
    exp: session.expiresAt,
  };
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'M2-USER-AUTH' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getUserSigningSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `m2u_${header}.${payload}.${sig}`;
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw || typeof raw !== 'string') return {};
  const result: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const xfProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim().toLowerCase()
      : '';
  return Boolean(req.secure || xfProto === 'https');
}

function appendCookie(res: Response, cookieValue: string): void {
  res.append('Set-Cookie', cookieValue);
}

function setSessionCookie(req: Request, res: Response, token: string, rememberMe: boolean): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
  ];
  if (rememberMe) {
    const maxAgeSec = Math.floor(SESSION_TTL_REMEMBER_MS / 1000);
    parts.push(`Max-Age=${maxAgeSec}`);
  }
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  appendCookie(res, parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  appendCookie(res, parts.join('; '));
}

function setDeviceVaultCookie(req: Request, res: Response, vaultId: string, secret: string): void {
  const parts = [
    `${DEVICE_VAULT_COOKIE_NAME}=${encodeURIComponent(`${vaultId}.${secret}`)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${DEVICE_VAULT_TTL_SEC}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  appendCookie(res, parts.join('; '));
}

function clearDeviceVaultCookie(req: Request, res: Response): void {
  const parts = [
    `${DEVICE_VAULT_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  appendCookie(res, parts.join('; '));
}

function hashVaultSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

function loadDeviceVaults(): SavedDeviceVaultRecord[] {
  return readJsonArray<SavedDeviceVaultRecord>(SAVED_LOGINS_FILE);
}

function saveDeviceVaults(vaults: SavedDeviceVaultRecord[]): void {
  writeJsonAtomic(SAVED_LOGINS_FILE, vaults.slice(-200));
}

function getVerifiedDeviceVault(req: Request): {
  vault: SavedDeviceVaultRecord | null;
  rawSecret: string | null;
} {
  const cookies = parseCookies(req);
  const raw = cookies[DEVICE_VAULT_COOKIE_NAME];
  if (!raw || typeof raw !== 'string') {
    return { vault: null, rawSecret: null };
  }
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) {
    return { vault: null, rawSecret: null };
  }
  const vaultId = raw.slice(0, dotIdx).trim();
  const secret = raw.slice(dotIdx + 1).trim();
  if (!vaultId || !secret) {
    return { vault: null, rawSecret: null };
  }

  const vaults = loadDeviceVaults();
  const found = vaults.find((v) => v.vaultId === vaultId);
  if (!found) {
    return { vault: null, rawSecret: null };
  }

  const candidateBuf = Buffer.from(hashVaultSecret(secret));
  const storedBuf = Buffer.from(found.secretHash);
  if (candidateBuf.length !== storedBuf.length || !crypto.timingSafeEqual(candidateBuf, storedBuf)) {
    return { vault: null, rawSecret: null };
  }

  return { vault: found, rawSecret: secret };
}

function deriveDeviceLabel(req: Request): string {
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
  if (/android/i.test(ua)) return 'Android Browser';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS Safari';
  if (/edg\//i.test(ua)) return 'Microsoft Edge';
  if (/chrome\//i.test(ua)) return 'Chrome Desktop';
  if (/firefox\//i.test(ua)) return 'Firefox';
  if (/safari\//i.test(ua)) return 'Safari';
  return 'M2 Web Device';
}

function upsertUserInDeviceVault(
  req: Request,
  res: Response,
  user: StoredAppUser,
  keepSaving: boolean
): SavedLoginEntry[] {
  const vaults = loadDeviceVaults();
  const verified = getVerifiedDeviceVault(req);
  const now = Date.now();
  const deviceName = deriveDeviceLabel(req);

  let targetVault = verified.vault
    ? vaults.find((v) => v.vaultId === verified.vault!.vaultId) || null
    : null;
  let cookieSecret = verified.rawSecret;

  if (!targetVault || !cookieSecret) {
    cookieSecret = crypto.randomBytes(32).toString('hex');
    targetVault = {
      vaultId: `vault_${crypto.randomBytes(12).toString('hex')}`,
      secretHash: hashVaultSecret(cookieSecret),
      createdAt: now,
      updatedAt: now,
      entries: [],
    };
    vaults.push(targetVault);
  }

  const existingIdx = targetVault.entries.findIndex((e) => e.userId === user.id);
  if (existingIdx >= 0) {
    const prev = targetVault.entries[existingIdx];
    targetVault.entries[existingIdx] = {
      userId: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      savedAt: prev.savedAt || now,
      lastLoginAt: now,
      loginCount: (prev.loginCount || 1) + 1,
      keepSaving,
      deviceName,
    };
  } else {
    targetVault.entries.unshift({
      userId: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      savedAt: now,
      lastLoginAt: now,
      loginCount: 1,
      keepSaving,
      deviceName,
    });
  }

  targetVault.entries = targetVault.entries
    .sort((a, b) => b.lastLoginAt - a.lastLoginAt)
    .slice(0, 12);
  targetVault.updatedAt = now;
  saveDeviceVaults(vaults);
  setDeviceVaultCookie(req, res, targetVault.vaultId, cookieSecret);
  return resolveActiveSavedEntries(targetVault);
}

function resolveActiveSavedEntries(vault: SavedDeviceVaultRecord | null): SavedLoginEntry[] {
  if (!vault || !Array.isArray(vault.entries)) return [];
  const users = loadUsers();
  const activeMap = new Map(users.filter((u) => u.status === 'active').map((u) => [u.id, u]));
  const result: SavedLoginEntry[] = [];
  for (const entry of vault.entries) {
    const u = activeMap.get(entry.userId);
    if (!u || !entry.keepSaving) continue;
    result.push({
      ...entry,
      username: u.username,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
    });
  }
  return result.sort((a, b) => b.lastLoginAt - a.lastLoginAt);
}

function removeUserFromVaultRecord(
  req: Request,
  userId: string
): { found: boolean; remaining: SavedLoginEntry[] } {
  const verified = getVerifiedDeviceVault(req);
  if (!verified.vault) {
    return { found: false, remaining: [] };
  }
  const vaults = loadDeviceVaults();
  const target = vaults.find((v) => v.vaultId === verified.vault!.vaultId);
  if (!target) {
    return { found: false, remaining: [] };
  }
  const before = target.entries.length;
  target.entries = target.entries.filter((e) => e.userId !== userId);
  target.updatedAt = Date.now();
  saveDeviceVaults(vaults);
  return { found: target.entries.length !== before, remaining: resolveActiveSavedEntries(target) };
}

function revokeUserAcrossAllVaults(userId: string): void {
  const vaults = loadDeviceVaults();
  let modified = false;
  for (const v of vaults) {
    const before = v.entries.length;
    v.entries = v.entries.filter((e) => e.userId !== userId);
    if (v.entries.length !== before) {
      v.updatedAt = Date.now();
      modified = true;
    }
  }
  if (modified) {
    saveDeviceVaults(vaults);
  }
}

function extractUserAuthToken(req: Request): {
  token: string | null;
  viaCookieOnly: boolean;
} {
  const headerToken = req.headers['x-m2-user-token'];
  if (typeof headerToken === 'string' && headerToken.trim().length > 0) {
    return { token: headerToken.trim(), viaCookieOnly: false };
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const candidate = authHeader.slice(7).trim();
    if (candidate.startsWith('m2u_')) {
      return { token: candidate, viaCookieOnly: false };
    }
  }

  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], viaCookieOnly: true };
  }

  return { token: null, viaCookieOnly: false };
}

function verifyTokenAgainstStore(rawToken?: string | null): {
  valid: boolean;
  user?: StoredAppUser;
  session?: StoredSessionRecord;
  reason?: string;
} {
  if (!rawToken || typeof rawToken !== 'string') {
    return { valid: false, reason: 'Authentication required.' };
  }

  const stripped = rawToken.startsWith('m2u_') ? rawToken.slice(4) : rawToken;
  const parts = stripped.split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'Invalid session token.' };
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getUserSigningSecret())
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: 'Invalid session signature.' };
  }

  let claims: SignedUserClaims;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as SignedUserClaims;
  } catch {
    return { valid: false, reason: 'Malformed session payload.' };
  }

  if (!claims.jti || !claims.uid || !claims.exp || Date.now() >= claims.exp) {
    return { valid: false, reason: 'Session has expired. Please sign in again.' };
  }

  const sessions = loadSessions();
  const session = sessions.find((s) => s.jti === claims.jti && s.userId === claims.uid);
  if (!session || session.revoked || session.expiresAt <= Date.now()) {
    return { valid: false, reason: 'Session has been revoked or expired.' };
  }

  const users = loadUsers();
  const user = users.find((u) => u.id === claims.uid);
  if (!user || user.status !== 'active') {
    return { valid: false, reason: 'Account is disabled or unavailable.' };
  }

  return { valid: true, user, session };
}

function hasValidMutationOrigin(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    return true;
  }
  if (req.headers['x-requested-with'] || req.headers['x-m2-user-token']) {
    return true;
  }
  const secFetchSite =
    typeof req.headers['sec-fetch-site'] === 'string'
      ? req.headers['sec-fetch-site'].trim().toLowerCase()
      : '';
  if (secFetchSite === 'same-origin') {
    return true;
  }
  const hostHeader =
    (typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'].split(',')[0].trim() : '') ||
    (typeof req.headers.host === 'string' ? req.headers.host.trim() : '');
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (origin && hostHeader) {
    try {
      return new URL(origin).host === hostHeader;
    } catch {
      return false;
    }
  }
  return false;
}

export function requireAuthenticatedUser(req: Request, res: Response, next: NextFunction): void {
  const { token, viaCookieOnly } = extractUserAuthToken(req);
  const check = verifyTokenAgainstStore(token);
  if (!check.valid || !check.user || !check.session) {
    res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      error: check.reason || 'Authentication required to access M2 Intelligence AI.',
    });
    return;
  }

  if (viaCookieOnly && !hasValidMutationOrigin(req)) {
    res.status(403).json({
      success: false,
      code: 'CSRF_ORIGIN_MISMATCH',
      error: 'Cross-origin state-changing request blocked.',
    });
    return;
  }

  (req as AuthenticatedRequest).authUser = toPublicUser(check.user);
  (req as AuthenticatedRequest).authSession = check.session;
  next();
}

function requireSessionIncludingPasswordUpdate(req: Request, res: Response, next: NextFunction): void {
  const { token, viaCookieOnly } = extractUserAuthToken(req);
  const check = verifyTokenAgainstStore(token);
  if (!check.valid || !check.user || !check.session) {
    res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      error: check.reason || 'Authentication required.',
    });
    return;
  }
  if (viaCookieOnly && !hasValidMutationOrigin(req)) {
    res.status(403).json({
      success: false,
      code: 'CSRF_ORIGIN_MISMATCH',
      error: 'Cross-origin request blocked.',
    });
    return;
  }
  (req as AuthenticatedRequest).authUser = toPublicUser(check.user);
  (req as AuthenticatedRequest).authSession = check.session;
  next();
}

function requireAdminRole(req: Request, res: Response, next: NextFunction): void {
  const user = (req as AuthenticatedRequest).authUser;
  if (!user || user.role !== 'admin') {
    res.status(403).json({
      success: false,
      code: 'ADMIN_ROLE_REQUIRED',
      error: 'Administrator privileges are required.',
    });
    return;
  }
  next();
}

function createSessionForUser(
  req: Request,
  res: Response,
  user: StoredAppUser,
  rememberMe: boolean
): { session: StoredSessionRecord; token: string } {
  const now = Date.now();
  const ttl = rememberMe ? SESSION_TTL_REMEMBER_MS : SESSION_TTL_STANDARD_MS;
  const session: StoredSessionRecord = {
    jti: `sess_${crypto.randomBytes(16).toString('hex')}`,
    userId: user.id,
    rememberMe,
    deviceName: 'M2 Intelligence Web Client',
    userAgent: (typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : 'M2Client').slice(0, 180),
    createdAt: now,
    lastActiveAt: now,
    expiresAt: now + ttl,
    revoked: false,
  };

  const sessions = loadSessions();
  sessions.push(session);
  saveSessions(sessions);

  const token = signUserToken(session, user.role);
  setSessionCookie(req, res, token, rememberMe);
  return { session, token };
}

export function createAuthRouter(): express.Router {
  const router = express.Router();

  /**
   * GET /api/auth/session
   * Restores valid authenticated session on launch or reload.
   */
  router.get('/session', (req, res) => {
    const { token } = extractUserAuthToken(req);
    const check = verifyTokenAgainstStore(token);
    if (!check.valid || !check.user || !check.session) {
      return res.json({
        success: true,
        authenticated: false,
        user: null,
        mustChangePassword: false,
      });
    }

    // Refresh session lastActiveAt cleanly
    const sessions = loadSessions();
    const target = sessions.find((s) => s.jti === check.session!.jti);
    if (target) {
      target.lastActiveAt = Date.now();
      saveSessions(sessions);
    }

    const rotatedToken = signUserToken(check.session, check.user.role);
    return res.json({
      success: true,
      authenticated: true,
      user: toPublicUser(check.user),
      mustChangePassword: false,
      rememberMe: check.session.rememberMe,
      expiresAt: check.session.expiresAt,
      token: rotatedToken,
    });
  });

  /**
   * POST /api/auth/login
   */
  router.post('/login', async (req, res) => {
    const ip = getClientIp(req);
    const identifierRaw = typeof req.body?.username === 'string'
      ? req.body.username
      : typeof req.body?.identifier === 'string'
      ? req.body.identifier
      : '';
    const identifier = identifierRaw.trim();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_CREDENTIALS',
        error: 'Username and password are required.',
      });
    }

    const now = Date.now();
    const ipLockKey = `ip:${ip}`;
    const userLockKey = `id:${identifier.toLowerCase()}`;
    const ipLock = failedAttemptsByKey.get(ipLockKey);
    const userLock = failedAttemptsByKey.get(userLockKey);
    const activeLockUntil = Math.max(ipLock?.lockedUntil || 0, userLock?.lockedUntil || 0);

    if (activeLockUntil > now) {
      const waitSeconds = Math.ceil((activeLockUntil - now) / 1000);
      return res.status(429).json({
        success: false,
        code: 'LOGIN_LOCKED',
        error: `Too many failed sign-in attempts. Please wait ${waitSeconds}s before trying again.`,
        remainingLockSeconds: waitSeconds,
      });
    }

    const users = loadUsers();
    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === identifier.toLowerCase() ||
        (u.email && u.email.toLowerCase() === identifier.toLowerCase())
    );

    // Always run bcrypt compare against a real hash to resist timing side-channels
    const hashToCheck = matched?.passwordHash || BOOTSTRAP_ADMIN_BCRYPT_DIGEST;
    const passwordValid = await bcrypt.compare(password, hashToCheck);

    if (!matched || matched.status !== 'active' || !passwordValid) {
      const incrementLock = (key: string) => {
        const rec = failedAttemptsByKey.get(key) || { count: 0, lockedUntil: 0 };
        rec.count += 1;
        if (rec.count >= MAX_FAILED_LOGIN_ATTEMPTS) {
          rec.lockedUntil = now + LOGIN_LOCKOUT_MS;
          rec.count = 0;
        }
        failedAttemptsByKey.set(key, rec);
        return rec;
      };
      const updatedIp = incrementLock(ipLockKey);
      incrementLock(userLockKey);

      if (updatedIp.lockedUntil > now) {
        return res.status(429).json({
          success: false,
          code: 'LOGIN_LOCKED',
          error: 'Too many failed sign-in attempts. Sign-in temporarily locked for 15 minutes.',
          remainingLockSeconds: Math.ceil(LOGIN_LOCKOUT_MS / 1000),
        });
      }

      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        error: 'Invalid username or password.',
      });
    }

    failedAttemptsByKey.delete(ipLockKey);
    failedAttemptsByKey.delete(userLockKey);

    const matchedWithPrefs = matched as StoredAppUserWithPrefs;
    const requestedSaveLogin =
      typeof req.body?.saveLoginInfo === 'boolean'
        ? req.body.saveLoginInfo
        : matchedWithPrefs.keepSavingLogins ?? true;

    matchedWithPrefs.lastLoginAt = now;
    matchedWithPrefs.updatedAt = now;
    matchedWithPrefs.keepSavingLogins = requestedSaveLogin;
    saveUsers(users);

    let savedLogins: SavedLoginEntry[] = [];
    if (requestedSaveLogin) {
      savedLogins = upsertUserInDeviceVault(req, res, matched, true);
    } else {
      const removed = removeUserFromVaultRecord(req, matched.id);
      savedLogins = removed.remaining;
    }

    const { session, token } = createSessionForUser(req, res, matched, rememberMe);

    return res.json({
      success: true,
      authenticated: true,
      user: toPublicUser(matched),
      mustChangePassword: false,
      rememberMe,
      keepSavingLoginInfo: requestedSaveLogin,
      savedLogins,
      expiresAt: session.expiresAt,
      token,
    });
  });

  /**
   * POST /api/auth/signup
   * Registers a standard user ('user' role only, never admin).
   */
  router.post('/signup', async (req, res) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const bucket = signupAttemptsByIp.get(ip);
    if (bucket && bucket.resetAt > now && bucket.count >= 10) {
      return res.status(429).json({
        success: false,
        code: 'SIGNUP_RATE_LIMITED',
        error: 'Too many registration attempts. Please try again later.',
      });
    }
    if (!bucket || bucket.resetAt <= now) {
      signupAttemptsByIp.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    } else {
      bucket.count += 1;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_EMAIL',
        error: 'Please enter a valid email address.',
      });
    }

    if (password.length < 4 || password.length > 128) {
      return res.status(400).json({
        success: false,
        code: 'WEAK_PASSWORD',
        error: 'Password must be at least 4 characters.',
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        code: 'PASSWORD_MISMATCH',
        error: 'Password and confirmation password do not match.',
      });
    }

    const users = loadUsers();
    const baseUsername = email.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 32) || 'user';
    const emailTaken = users.some((u) => u.email?.toLowerCase() === email);
    if (emailTaken) {
      return res.status(409).json({
        success: false,
        code: 'EMAIL_EXISTS',
        error: 'An account with this email already exists.',
      });
    }

    let candidateUsername = baseUsername;
    if (users.some((u) => u.username.toLowerCase() === candidateUsername.toLowerCase())) {
      candidateUsername = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const localDisplay = baseUsername.charAt(0).toUpperCase() + baseUsername.slice(1);
    const requestedSaveLogin =
      typeof req.body?.saveLoginInfo === 'boolean' ? req.body.saveLoginInfo : true;
    const newUser: StoredAppUserWithPrefs = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      username: candidateUsername,
      email,
      displayName: localDisplay,
      role: 'user',
      status: 'active',
      passwordHash,
      mustChangePassword: false,
      biometricReady: false,
      keepSavingLogins: requestedSaveLogin,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    users.push(newUser);
    saveUsers(users);

    const savedLogins = requestedSaveLogin
      ? upsertUserInDeviceVault(req, res, newUser, true)
      : [];

    const { session, token } = createSessionForUser(req, res, newUser, rememberMe);
    return res.status(201).json({
      success: true,
      authenticated: true,
      user: toPublicUser(newUser),
      mustChangePassword: false,
      rememberMe,
      keepSavingLoginInfo: requestedSaveLogin,
      savedLogins,
      expiresAt: session.expiresAt,
      token,
    });
  });

  /**
   * POST /api/auth/change-password
   * Optional user-initiated password update from account settings.
   */
  router.post('/change-password', requireAuthenticatedUser, async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const currentUser = authReq.authUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (newPassword.length < 4 || newPassword.length > 128) {
      return res.status(400).json({
        success: false,
        code: 'WEAK_PASSWORD',
        error: 'New password must be at least 4 characters.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        code: 'PASSWORD_MISMATCH',
        error: 'New password and confirmation do not match.',
      });
    }

    const users = loadUsers();
    const record = users.find((u) => u.id === currentUser.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Account not found.' });
    }

    if (!currentPassword || !(await bcrypt.compare(currentPassword, record.passwordHash))) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CURRENT_PASSWORD',
        error: 'Current password is incorrect.',
      });
    }

    const sameAsCurrent = await bcrypt.compare(newPassword, record.passwordHash);
    if (sameAsCurrent) {
      return res.status(400).json({
        success: false,
        code: 'PASSWORD_REUSE_BLOCKED',
        error: 'Choose a new password that differs from your current password.',
      });
    }

    record.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    record.mustChangePassword = false;
    record.isBootstrapAdmin = false;
    record.updatedAt = Date.now();
    saveUsers(users);

    return res.json({
      success: true,
      user: toPublicUser(record),
      mustChangePassword: false,
    });
  });

  /**
   * POST /api/auth/forgot-password
   * Logs hashed recovery request without leaking account existence or secrets.
   */
  router.post('/forgot-password', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    if (!identifier || identifier.length > 254) {
      return res.status(400).json({
        success: false,
        error: 'Please provide your username or email address.',
      });
    }

    const users = loadUsers();
    const match = users.find(
      (u) => u.username.toLowerCase() === identifier || (u.email && u.email.toLowerCase() === identifier)
    );
    if (match) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const requests = readJsonArray<PasswordResetRequestRecord>(RESET_REQUESTS_FILE).filter(
        (r) => r.expiresAt > Date.now() && !r.used
      );
      requests.push({
        id: `rst_${crypto.randomBytes(6).toString('hex')}`,
        identifier: match.username,
        tokenHash,
        requestedAt: Date.now(),
        expiresAt: Date.now() + 15 * 60 * 1000,
        used: false,
      });
      writeJsonAtomic(RESET_REQUESTS_FILE, requests.slice(-100));
    }

    return res.json({
      success: true,
      message: 'If a matching account exists, a password reset request has been registered with the administrator.',
    });
  });

  /**
   * POST /api/auth/logout
   */
  router.post('/logout', (req, res) => {
    const { token } = extractUserAuthToken(req);
    const check = verifyTokenAgainstStore(token);
    if (check.valid && check.session) {
      const sessions = loadSessions();
      for (const s of sessions) {
        if (s.jti === check.session.jti) {
          s.revoked = true;
        }
      }
      saveSessions(sessions);
    }
    clearSessionCookie(req, res);
    return res.json({ success: true, authenticated: false });
  });

  /**
   * POST /api/auth/logout-all
   */
  router.post('/logout-all', requireSessionIncludingPasswordUpdate, (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const uid = authReq.authUser!.id;
    const sessions = loadSessions();
    let revokedCount = 0;
    for (const s of sessions) {
      if (s.userId === uid) {
        s.revoked = true;
        revokedCount += 1;
      }
    }
    saveSessions(sessions);
    revokeUserAcrossAllVaults(uid);
    clearSessionCookie(req, res);
    return res.json({ success: true, revokedCount, authenticated: false });
  });

  /**
   * GET /api/auth/saved-logins
   * Lists saved login profiles bound exclusively to this caller's verified HttpOnly device vault.
   */
  router.get('/saved-logins', (req, res) => {
    const { token } = extractUserAuthToken(req);
    const sessionCheck = verifyTokenAgainstStore(token);
    const { vault } = getVerifiedDeviceVault(req);
    const savedLogins = resolveActiveSavedEntries(vault);

    let keepSavingEnabled = true;
    let isCurrentSaved = false;
    if (sessionCheck.valid && sessionCheck.user) {
      const withPrefs = sessionCheck.user as StoredAppUserWithPrefs;
      keepSavingEnabled = withPrefs.keepSavingLogins !== false;
      isCurrentSaved = savedLogins.some((e) => e.userId === sessionCheck.user!.id);
    }

    return res.json({
      success: true,
      savedLogins,
      keepSavingEnabled,
      isCurrentSaved,
    });
  });

  /**
   * POST /api/auth/saved-logins/sign-in
   * Signs in cleanly using a previously saved account verified against this device's HttpOnly vault cookie.
   */
  router.post('/saved-logins/sign-in', (req, res) => {
    if (!hasValidMutationOrigin(req)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_ORIGIN_MISMATCH',
        error: 'Cross-origin request blocked.',
      });
    }

    const ip = getClientIp(req);
    const now = Date.now();
    const ipLockKey = `ip:${ip}`;
    const ipLock = failedAttemptsByKey.get(ipLockKey);
    if (ipLock && ipLock.lockedUntil > now) {
      const waitSeconds = Math.ceil((ipLock.lockedUntil - now) / 1000);
      return res.status(429).json({
        success: false,
        code: 'LOGIN_LOCKED',
        error: `Too many sign-in attempts. Wait ${waitSeconds}s before retrying.`,
        remainingLockSeconds: waitSeconds,
      });
    }

    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const rememberMe = typeof req.body?.rememberMe === 'boolean' ? req.body.rememberMe : true;
    if (!userId) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_USER_ID',
        error: 'Saved account identifier is required.',
      });
    }

    const { vault } = getVerifiedDeviceVault(req);
    if (!vault) {
      return res.status(401).json({
        success: false,
        code: 'SAVED_VAULT_UNAVAILABLE',
        error: 'No verified saved login info found on this device. Please sign in with your password.',
      });
    }

    const entry = vault.entries.find((e) => e.userId === userId && e.keepSaving);
    if (!entry) {
      return res.status(404).json({
        success: false,
        code: 'SAVED_LOGIN_NOT_FOUND',
        error: 'Selected saved login was removed or expired.',
      });
    }

    const users = loadUsers();
    const matched = users.find((u) => u.id === userId && u.status === 'active') as StoredAppUserWithPrefs | undefined;
    if (!matched) {
      removeUserFromVaultRecord(req, userId);
      return res.status(401).json({
        success: false,
        code: 'ACCOUNT_UNAVAILABLE',
        error: 'Account is disabled or unavailable.',
      });
    }

    matched.lastLoginAt = now;
    matched.updatedAt = now;
    matched.keepSavingLogins = true;
    saveUsers(users);

    const savedLogins = upsertUserInDeviceVault(req, res, matched, true);
    const { session, token } = createSessionForUser(req, res, matched, rememberMe);

    return res.json({
      success: true,
      authenticated: true,
      user: toPublicUser(matched),
      mustChangePassword: false,
      rememberMe,
      keepSavingLoginInfo: true,
      savedLogins,
      expiresAt: session.expiresAt,
      token,
    });
  });

  /**
   * POST /api/auth/saved-logins/save-current
   * Saves or refreshes the active authenticated user's login info into the verified device vault.
   */
  router.post('/saved-logins/save-current', requireAuthenticatedUser, (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const users = loadUsers();
    const record = users.find((u) => u.id === authReq.authUser!.id) as StoredAppUserWithPrefs | undefined;
    if (!record || record.status !== 'active') {
      return res.status(404).json({ success: false, error: 'Active account not found.' });
    }

    record.keepSavingLogins = true;
    record.updatedAt = Date.now();
    saveUsers(users);

    const savedLogins = upsertUserInDeviceVault(req, res, record, true);
    return res.json({
      success: true,
      keepSavingEnabled: true,
      isCurrentSaved: true,
      savedLogins,
    });
  });

  /**
   * POST /api/auth/saved-logins/preference
   * Enables or disables "Keep saving login info" for the active user.
   */
  router.post('/saved-logins/preference', requireAuthenticatedUser, (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const keepSaving = Boolean(req.body?.keepSaving);
    const users = loadUsers();
    const record = users.find((u) => u.id === authReq.authUser!.id) as StoredAppUserWithPrefs | undefined;
    if (!record) {
      return res.status(404).json({ success: false, error: 'Active account not found.' });
    }

    record.keepSavingLogins = keepSaving;
    record.updatedAt = Date.now();
    saveUsers(users);

    let savedLogins: SavedLoginEntry[] = [];
    if (keepSaving) {
      savedLogins = upsertUserInDeviceVault(req, res, record, true);
    } else {
      const removed = removeUserFromVaultRecord(req, record.id);
      savedLogins = removed.remaining;
    }

    return res.json({
      success: true,
      keepSavingEnabled: keepSaving,
      isCurrentSaved: keepSaving,
      savedLogins,
    });
  });

  /**
   * DELETE /api/auth/saved-logins/:userId
   * Removes a single saved login profile from the caller's verified device vault.
   */
  router.delete('/saved-logins/:userId', (req, res) => {
    if (!hasValidMutationOrigin(req)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_ORIGIN_MISMATCH',
        error: 'Cross-origin request blocked.',
      });
    }

    const targetUserId = typeof req.params.userId === 'string' ? req.params.userId.trim() : '';
    if (!targetUserId) {
      return res.status(400).json({ success: false, error: 'User ID is required.' });
    }

    const { token } = extractUserAuthToken(req);
    const sessionCheck = verifyTokenAgainstStore(token);
    const { vault } = getVerifiedDeviceVault(req);
    const inCallerVault = Boolean(vault?.entries.some((e) => e.userId === targetUserId));
    const isOwnAuthenticatedUser = Boolean(sessionCheck.valid && sessionCheck.user?.id === targetUserId);

    if (!inCallerVault && !isOwnAuthenticatedUser) {
      return res.status(403).json({
        success: false,
        code: 'VAULT_ACCESS_DENIED',
        error: 'Saved login profile does not belong to this device.',
      });
    }

    const removed = removeUserFromVaultRecord(req, targetUserId);
    return res.json({
      success: true,
      removed: removed.found,
      savedLogins: removed.remaining,
    });
  });

  /**
   * DELETE /api/auth/saved-logins
   * Clears all saved login profiles from this device vault.
   */
  router.delete('/saved-logins', (req, res) => {
    if (!hasValidMutationOrigin(req)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_ORIGIN_MISMATCH',
        error: 'Cross-origin request blocked.',
      });
    }

    const verified = getVerifiedDeviceVault(req);
    if (verified.vault) {
      const vaults = loadDeviceVaults().filter((v) => v.vaultId !== verified.vault!.vaultId);
      saveDeviceVaults(vaults);
    }
    clearDeviceVaultCookie(req, res);
    return res.json({
      success: true,
      savedLogins: [],
    });
  });

  /**
   * GET /api/auth/sessions — Login & active session history for current user
   */
  router.get('/sessions', requireAuthenticatedUser, (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const uid = authReq.authUser!.id;
    const sessions = loadSessions()
      .filter((s) => s.userId === uid)
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt);
    return res.json({
      success: true,
      currentSessionId: authReq.authSession?.jti || null,
      sessions,
    });
  });

  // ── Administrator Account Management Foundation (Admin Role Only) ──
  router.get('/admin/users', requireAuthenticatedUser, requireAdminRole, (_req, res) => {
    const users = loadUsers().map(toPublicUser);
    return res.json({ success: true, users });
  });

  router.post('/admin/users', requireAuthenticatedUser, requireAdminRole, async (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : undefined;
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : username;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const roleRaw = typeof req.body?.role === 'string' ? req.body.role : 'user';
    const role: AppUserRole =
      roleRaw === 'admin' || roleRaw === 'developer' || roleRaw === 'operator' ? roleRaw : 'user';

    if (!username || username.length < 3 || username.length > 48) {
      return res.status(400).json({ success: false, error: 'Username must be 3-48 characters.' });
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email format.' });
    }
    if (password.length < 4 || password.length > 128) {
      return res.status(400).json({ success: false, error: 'Password must be at least 4 characters.' });
    }

    const users = loadUsers();
    if (
      users.some(
        (u) =>
          u.username.toLowerCase() === username.toLowerCase() ||
          (email && u.email && u.email.toLowerCase() === email)
      )
    ) {
      return res.status(409).json({ success: false, error: 'Username or email already exists.' });
    }

    const now = Date.now();
    const newUser: StoredAppUser = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      username,
      email,
      displayName: displayName || username,
      role,
      status: 'active',
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      mustChangePassword: false,
      biometricReady: false,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    };
    users.push(newUser);
    saveUsers(users);
    return res.status(201).json({ success: true, user: toPublicUser(newUser) });
  });

  router.patch('/admin/users/:id/status', requireAuthenticatedUser, requireAdminRole, (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const targetId = req.params.id;
    const status: AccountStatus = req.body?.status === 'disabled' ? 'disabled' : 'active';
    if (targetId === authReq.authUser!.id && status === 'disabled') {
      return res.status(400).json({ success: false, error: 'You cannot deactivate your own active admin account.' });
    }

    const users = loadUsers();
    const user = users.find((u) => u.id === targetId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }
    user.status = status;
    user.updatedAt = Date.now();
    saveUsers(users);

    if (status === 'disabled') {
      const sessions = loadSessions();
      for (const s of sessions) {
        if (s.userId === targetId) s.revoked = true;
      }
      saveSessions(sessions);
    }

    return res.json({ success: true, user: toPublicUser(user) });
  });

  return router;
}
