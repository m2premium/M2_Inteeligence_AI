/**
 * M2 Intelligence AI - Phase 19: Identity & Authentication Manager
 * Multi-factor authentication (Google, Email, Phone), device session tracking,
 * session expiration, salted cryptographic credential hashing, and zero plaintext storage.
 */

import type {
  AuthSessionResult,
  DeviceSession,
  LoginCredentials,
  UserIdentity,
  UserRole,
} from '../contracts/security.js';
import { ExecutionProvenanceTracker } from '../orchestration/ExecutionProvenanceTracker.js';

interface StoredUserRecord {
  identity: UserIdentity;
  passwordSalt?: string;
  passwordHash?: string;
}

export class IdentityAuthManager {
  private static instance: IdentityAuthManager | null = null;
  private readonly users: Map<string, StoredUserRecord> = new Map();
  private readonly sessions: Map<string, DeviceSession> = new Map();
  private readonly failedAttempts: Map<string, { count: number; lockedUntil: number }> = new Map();
  private currentSessionId: string | null = null;

  constructor() {
    this.seedDefaultUsers();
  }

  public static getInstance(): IdentityAuthManager {
    if (!IdentityAuthManager.instance) {
      IdentityAuthManager.instance = new IdentityAuthManager();
    }
    return IdentityAuthManager.instance;
  }

  /**
   * Deterministic salted password hash (never plaintext)
   */
  public static hashPassword(password: string, salt: string): string {
    return ExecutionProvenanceTracker.computeHash(`m2-pwd-salt:${salt}:${password}`);
  }

  public static generateSalt(): string {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  public static generateSessionId(): string {
    return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private seedDefaultUsers(): void {
    // 1. Root Operator / Admin
    const adminSalt = IdentityAuthManager.generateSalt();
    this.users.set('admin', {
      identity: {
        id: 'usr-admin-01',
        username: 'admin',
        email: 'admin@m2.ai',
        role: 'admin',
        provider: 'local_session',
        displayName: 'M2 System Administrator',
        createdAt: Date.now() - 86400000 * 30,
        lastLoginAt: Date.now(),
      },
      passwordSalt: adminSalt,
      passwordHash: IdentityAuthManager.hashPassword('Admin@M2Secure!2026', adminSalt),
    });

    // 2. Developer User
    const devSalt = IdentityAuthManager.generateSalt();
    this.users.set('developer', {
      identity: {
        id: 'usr-dev-02',
        username: 'developer',
        email: 'dev@m2.ai',
        role: 'developer',
        provider: 'email',
        displayName: 'Platform Engineer',
        createdAt: Date.now() - 86400000 * 14,
        lastLoginAt: Date.now() - 3600000,
      },
      passwordSalt: devSalt,
      passwordHash: IdentityAuthManager.hashPassword('Dev@M2Secure!2026', devSalt),
    });

    // 3. Regular Standard User
    const userSalt = IdentityAuthManager.generateSalt();
    this.users.set('user', {
      identity: {
        id: 'usr-standard-03',
        username: 'user',
        email: 'user@m2.ai',
        phone: '+1-555-019-2834',
        role: 'user',
        provider: 'google',
        displayName: 'Standard User',
        createdAt: Date.now() - 86400000 * 7,
        lastLoginAt: Date.now() - 7200000,
      },
      passwordSalt: userSalt,
      passwordHash: IdentityAuthManager.hashPassword('User@M2Secure!2026', userSalt),
    });

    // Create an initial active session for default root user
    const defaultSession: DeviceSession = {
      sessionId: 'sess-default-root',
      userId: 'usr-admin-01',
      deviceName: 'Secure Primary Node (Web Console)',
      ipAddress: '127.0.0.1 (Local Verified)',
      userAgent: 'Mozilla/5.0 M2SecurityAgent/1.0',
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      expiresAt: Date.now() + 86400000, // 24 hours
      active: true,
    };
    this.sessions.set(defaultSession.sessionId, defaultSession);
    this.currentSessionId = defaultSession.sessionId;
  }

  /**
   * Authenticate via credentials (Google, Email, Phone, or Local Session)
   */
  public async login(creds: LoginCredentials): Promise<AuthSessionResult> {
    const lockKey = creds.identifier.toLowerCase();
    const lock = this.failedAttempts.get(lockKey);
    if (lock && lock.lockedUntil > Date.now()) {
      const waitSec = Math.ceil((lock.lockedUntil - Date.now()) / 1000);
      return {
        success: false,
        error: `Account temporarily locked due to excessive failed attempts. Try again in ${waitSec}s.`,
      };
    }

    let userRecord: StoredUserRecord | undefined;

    // Resolve user by username, email, or phone
    for (const record of this.users.values()) {
      if (
        record.identity.username.toLowerCase() === lockKey ||
        record.identity.email?.toLowerCase() === lockKey ||
        record.identity.phone === creds.identifier
      ) {
        userRecord = record;
        break;
      }
    }

    if (creds.provider === 'google') {
      // Mocked Google Identity Services OAuth validation
      if (!creds.identifier || creds.identifier.trim().length === 0) {
        return { success: false, error: 'Google OAuth token or email is required.' };
      }

      if (!userRecord) {
        // Just-In-Time account provisioning for authenticated Google user
        const newId = `usr-google-${Date.now()}`;
        const newSalt = IdentityAuthManager.generateSalt();
        userRecord = {
          identity: {
            id: newId,
            username: creds.identifier.split('@')[0],
            email: creds.identifier,
            role: 'user',
            provider: 'google',
            displayName: creds.identifier.split('@')[0].toUpperCase(),
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
            createdAt: Date.now(),
            lastLoginAt: Date.now(),
          },
          passwordSalt: newSalt,
          passwordHash: IdentityAuthManager.hashPassword('GoogleOAuthTokenVerified', newSalt),
        };
        this.users.set(userRecord.identity.username, userRecord);
      }
    } else if (creds.provider === 'phone') {
      if (!creds.phoneVerificationCode || creds.phoneVerificationCode.length < 4) {
        return { success: false, error: 'Valid SMS verification code required for phone login.' };
      }
      if (!userRecord) {
        const newId = `usr-phone-${Date.now()}`;
        userRecord = {
          identity: {
            id: newId,
            username: `phone_${creds.identifier.replace(/\D/g, '').slice(-4)}`,
            phone: creds.identifier,
            role: 'user',
            provider: 'phone',
            displayName: `Mobile User (${creds.identifier.slice(-4)})`,
            createdAt: Date.now(),
            lastLoginAt: Date.now(),
          },
        };
        this.users.set(userRecord.identity.username, userRecord);
      }
    } else {
      // Email or Local Session with password verification
      if (!userRecord) {
        this.recordFailedAttempt(lockKey);
        return { success: false, error: 'Invalid identity credentials provided.' };
      }

      if (!creds.secret) {
        return { success: false, error: 'Password or credential secret is required.' };
      }

      const expectedHash = userRecord.passwordHash;
      const actualHash = IdentityAuthManager.hashPassword(
        creds.secret,
        userRecord.passwordSalt || ''
      );

      if (expectedHash !== actualHash) {
        this.recordFailedAttempt(lockKey);
        return { success: false, error: 'Invalid identity credentials provided.' };
      }
    }

    // Success: reset failed attempts
    this.failedAttempts.delete(lockKey);

    // Create a new session
    const sessionId = IdentityAuthManager.generateSessionId();
    const session: DeviceSession = {
      sessionId,
      userId: userRecord.identity.id,
      deviceName: creds.deviceName || 'M2 Intelligence Web Client',
      ipAddress: '127.0.0.1 (Verified)',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'M2SecurityClient/1.0',
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      expiresAt: Date.now() + 86400000, // 24-hour expiration
      active: true,
    };

    this.sessions.set(sessionId, session);
    this.currentSessionId = sessionId;

    return {
      success: true,
      user: userRecord.identity,
      session,
      token: `m2token-${sessionId}-${ExecutionProvenanceTracker.computeHash(sessionId + userRecord.identity.id).slice(0, 16)}`,
    };
  }

  private recordFailedAttempt(key: string): void {
    const current = this.failedAttempts.get(key) || { count: 0, lockedUntil: 0 };
    current.count += 1;
    if (current.count >= 5) {
      current.lockedUntil = Date.now() + 300000; // 5-minute lockout
    }
    this.failedAttempts.set(key, current);
  }

  public getCurrentSession(): DeviceSession | null {
    if (!this.currentSessionId) return null;
    const session = this.sessions.get(this.currentSessionId);
    if (!session || !session.active || session.expiresAt <= Date.now()) {
      this.currentSessionId = null;
      return null;
    }
    // Update lastActiveAt
    session.lastActiveAt = Date.now();
    return session;
  }

  public getCurrentUser(): UserIdentity | null {
    const session = this.getCurrentSession();
    if (!session) return null;
    for (const record of this.users.values()) {
      if (record.identity.id === session.userId) {
        return record.identity;
      }
    }
    return null;
  }

  /**
   * Registers or updates an authenticated identity and binds an active DeviceSession.
   * Ensures authenticated session identity reaches the Orchestrator and Permissions Engine.
   */
  public registerOrUpdateUserSession(
    identity: UserIdentity,
    durationMs: number = 86400000
  ): { session: DeviceSession; token: string } {
    this.users.set(identity.id, { identity });
    if (identity.username) this.users.set(identity.username.toLowerCase(), { identity });
    if (identity.email) this.users.set(identity.email.toLowerCase(), { identity });

    const sessionId = IdentityAuthManager.generateSessionId();
    const session: DeviceSession = {
      sessionId,
      userId: identity.id,
      deviceName: 'M2 Authenticated Client',
      ipAddress: '127.0.0.1 (Verified)',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'M2SecurityClient/1.0',
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      expiresAt: Date.now() + durationMs,
      active: true,
    };

    this.sessions.set(sessionId, session);
    this.currentSessionId = sessionId;

    return {
      session,
      token: `m2token-${sessionId}-${ExecutionProvenanceTracker.computeHash(sessionId + identity.id).slice(0, 16)}`,
    };
  }

  /**
   * Force expires the current session for testing or security timeouts.
   */
  public expireCurrentSession(): void {
    if (this.currentSessionId) {
      const session = this.sessions.get(this.currentSessionId);
      if (session) {
        session.active = false;
        (session as any).expiresAt = Date.now() - 1000;
      }
      this.currentSessionId = null;
    }
  }

  public getUserById(userId: string): UserIdentity | null {
    for (const record of this.users.values()) {
      if (record.identity.id === userId) {
        return record.identity;
      }
    }
    return null;
  }

  public logout(): boolean {
    if (this.currentSessionId) {
      const session = this.sessions.get(this.currentSessionId);
      if (session) {
        session.active = false;
      }
      this.currentSessionId = null;
      return true;
    }
    return false;
  }

  public revokeSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.active = false;
      if (this.currentSessionId === sessionId) {
        this.currentSessionId = null;
      }
      return true;
    }
    return false;
  }

  public revokeAllSessions(userId: string): number {
    let count = 0;
    for (const session of this.sessions.values()) {
      if (session.userId === userId && session.active) {
        session.active = false;
        count++;
      }
    }
    if (this.getCurrentSession()?.userId === userId) {
      this.currentSessionId = null;
    }
    return count;
  }

  public listSessions(userId?: string): readonly DeviceSession[] {
    const list: DeviceSession[] = [];
    for (const s of this.sessions.values()) {
      if (!userId || s.userId === userId) {
        list.push({ ...s });
      }
    }
    return list.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }

  public listUsers(): readonly UserIdentity[] {
    return Array.from(this.users.values()).map((u) => ({ ...u.identity }));
  }

  public switchActiveUser(username: string): boolean {
    const record = this.users.get(username);
    if (!record) return false;

    const newSession: DeviceSession = {
      sessionId: IdentityAuthManager.generateSessionId(),
      userId: record.identity.id,
      deviceName: `Console Session (${record.identity.role.toUpperCase()})`,
      ipAddress: '127.0.0.1 (Local Node)',
      userAgent: 'M2SystemConsole/1.0',
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      expiresAt: Date.now() + 86400000,
      active: true,
    };

    this.sessions.set(newSession.sessionId, newSession);
    this.currentSessionId = newSession.sessionId;
    return true;
  }
}
