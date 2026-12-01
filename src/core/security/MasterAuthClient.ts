/**
 * M2 Intelligence AI - Client-Side M2 Master Core Brain Authorization Manager
 * Holds server-issued Authorization: Bearer tokens strictly in JS/React memory
 * (never persisted in localStorage or sessionStorage).
 */

export interface MasterAuthState {
  loaded: boolean;
  configured: boolean;
  immutable: boolean;
  source: 'env' | 'vault' | 'locked' | 'unclaimed';
  authorized: boolean;
  expiresAt: number | null;
  lockedUntil: number | null;
  remainingLockSeconds: number;
  auditCount: number;
}

export interface MasterAuditEntryView {
  id: string;
  timestamp: number;
  action: string;
  outcome: 'success' | 'denied';
  detail: string;
}

export interface SettingsAuthState {
  loaded: boolean;
  configured: boolean;
  immutable: boolean;
  source: 'env' | 'vault' | 'locked' | 'unclaimed';
  authorized: boolean;
  expiresAt: number | null;
  lockedUntil: number | null;
  remainingLockSeconds: number;
}

export class MasterAuthClient {
  private static instance: MasterAuthClient;
  private bearerToken: string | null = null;
  private settingsToken: string | null = null;
  private state: MasterAuthState = {
    loaded: false,
    configured: true,
    immutable: true,
    source: 'locked',
    authorized: false,
    expiresAt: null,
    lockedUntil: null,
    remainingLockSeconds: 0,
    auditCount: 0,
  };
  private settingsState: SettingsAuthState = {
    loaded: false,
    configured: true,
    immutable: true,
    source: 'locked',
    authorized: false,
    expiresAt: null,
    lockedUntil: null,
    remainingLockSeconds: 0,
  };
  private listeners: Set<(state: MasterAuthState) => void> = new Set();
  private settingsListeners: Set<(state: SettingsAuthState) => void> = new Set();

  private constructor() {}

  public static getInstance(): MasterAuthClient {
    if (!MasterAuthClient.instance) {
      MasterAuthClient.instance = new MasterAuthClient();
    }
    return MasterAuthClient.instance;
  }

  public getState(): MasterAuthState {
    if (this.state.authorized && this.state.expiresAt && Date.now() >= this.state.expiresAt) {
      this.bearerToken = null;
      this.state = { ...this.state, authorized: false, expiresAt: null };
    }
    return { ...this.state };
  }

  public getAuthHeaders(): Record<string, string> {
    const current = this.getState();
    if (!current.authorized || !this.bearerToken) return {};
    return { Authorization: `Bearer ${this.bearerToken}` };
  }

  public subscribe(listener: (state: MasterAuthState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snapshot = this.getState();
    for (const l of this.listeners) {
      try {
        l(snapshot);
      } catch {
        // ignore listener errors
      }
    }
  }

  public async refreshStatus(): Promise<MasterAuthState> {
    if (typeof fetch !== 'function') return this.getState();
    try {
      const headers: Record<string, string> = {};
      if (this.bearerToken) {
        headers.Authorization = `Bearer ${this.bearerToken}`;
      }
      const res = await fetch('/api/master/status', { headers });
      if (res.ok) {
        const data = await res.json();
        const isAuth = Boolean(data.authorized && this.bearerToken);
        if (!isAuth) {
          this.bearerToken = null;
        }
        this.state = {
          loaded: true,
          configured: Boolean(data.configured),
          immutable: data.immutable !== false,
          source: data.source || 'locked',
          authorized: isAuth,
          expiresAt: data.expiresAt || null,
          lockedUntil: data.lockedUntil || null,
          remainingLockSeconds: Number(data.remainingLockSeconds || 0),
          auditCount: Number(data.auditCount || 0),
        };
        this.notify();
      }
    } catch {
      this.state = { ...this.state, loaded: true };
      this.notify();
    }
    return this.getState();
  }

  public async setupMasterPasscode(
    passcode: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/master/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        return { success: false, error: data?.error || 'M2 Master Core Brain protection key is permanently locked.' };
      }
      this.bearerToken = String(data.token);
      this.state = {
        loaded: true,
        configured: true,
        immutable: true,
        source: data.source || 'locked',
        authorized: true,
        expiresAt: data.expiresAt || null,
        lockedUntil: null,
        remainingLockSeconds: 0,
        auditCount: this.state.auditCount + 1,
      };
      this.notify();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error during M2 Master setup.',
      };
    }
  }

  public async unlock(passcode: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/master/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        await this.refreshStatus();
        return { success: false, error: data?.error || 'Invalid M2 Master authorization key.' };
      }
      this.bearerToken = String(data.token);
      this.state = {
        loaded: true,
        configured: true,
        immutable: data.immutable !== false,
        source: data.source || this.state.source,
        authorized: true,
        expiresAt: data.expiresAt || null,
        lockedUntil: null,
        remainingLockSeconds: 0,
        auditCount: this.state.auditCount + 1,
      };
      this.notify();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error unlocking M2 Core Brain.',
      };
    }
  }

  public async lock(): Promise<void> {
    const token = this.bearerToken;
    this.bearerToken = null;
    this.state = {
      ...this.state,
      authorized: false,
      expiresAt: null,
    };
    this.notify();

    if (token && typeof fetch === 'function') {
      try {
        await fetch('/api/master/lock', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on lock
      }
    }
  }

  public async rotatePasscode(
    currentPasscode: string,
    newPasscode: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/master/rotate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        return { success: false, error: data?.error || 'Failed to rotate M2 Master key.' };
      }
      this.bearerToken = String(data.token);
      this.state = {
        ...this.state,
        authorized: true,
        expiresAt: data.expiresAt || null,
      };
      this.notify();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error updating M2 Master key.',
      };
    }
  }

  public async fetchAuditLog(): Promise<MasterAuditEntryView[]> {
    if (!this.getState().authorized) return [];
    try {
      const res = await fetch('/api/master/audit', {
        headers: { ...this.getAuthHeaders() },
      });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data?.entries) ? data.entries : [];
    } catch {
      return [];
    }
  }

  // ── Dedicated Settings Access PIN Session (in memory only) ──

  public getSettingsState(): SettingsAuthState {
    if (this.settingsState.authorized && this.settingsState.expiresAt && Date.now() >= this.settingsState.expiresAt) {
      this.settingsToken = null;
      this.settingsState = { ...this.settingsState, authorized: false, expiresAt: null };
    }
    return { ...this.settingsState };
  }

  public subscribeSettings(listener: (state: SettingsAuthState) => void): () => void {
    this.settingsListeners.add(listener);
    return () => this.settingsListeners.delete(listener);
  }

  private notifySettings(): void {
    const snapshot = this.getSettingsState();
    for (const l of this.settingsListeners) {
      try {
        l(snapshot);
      } catch {
        // ignore listener errors
      }
    }
  }

  public async refreshSettingsStatus(): Promise<SettingsAuthState> {
    if (typeof fetch !== 'function') return this.getSettingsState();
    try {
      const headers: Record<string, string> = {};
      if (this.settingsToken) {
        headers.Authorization = `Bearer ${this.settingsToken}`;
      }
      const res = await fetch('/api/master/settings/status', { headers });
      if (res.ok) {
        const data = await res.json();
        const isAuth = Boolean(data.authorized && this.settingsToken);
        if (!isAuth) {
          this.settingsToken = null;
        }
        this.settingsState = {
          loaded: true,
          configured: Boolean(data.configured),
          immutable: data.immutable !== false,
          source: data.source || 'locked',
          authorized: isAuth,
          expiresAt: data.expiresAt || null,
          lockedUntil: data.lockedUntil || null,
          remainingLockSeconds: Number(data.remainingLockSeconds || 0),
        };
        this.notifySettings();
      }
    } catch {
      this.settingsState = { ...this.settingsState, loaded: true };
      this.notifySettings();
    }
    return this.getSettingsState();
  }

  public async setupSettingsPin(pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/master/settings/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        return { success: false, error: data?.error || 'Settings access PIN is permanently locked.' };
      }
      this.settingsToken = String(data.token);
      this.settingsState = {
        loaded: true,
        configured: true,
        immutable: true,
        source: data.source || 'locked',
        authorized: true,
        expiresAt: data.expiresAt || null,
        lockedUntil: null,
        remainingLockSeconds: 0,
      };
      this.notifySettings();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error during Settings PIN setup.',
      };
    }
  }

  public async unlockSettings(pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/master/settings/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        await this.refreshSettingsStatus();
        return { success: false, error: data?.error || 'Invalid Settings PIN.' };
      }
      this.settingsToken = String(data.token);
      this.settingsState = {
        loaded: true,
        configured: true,
        immutable: data.immutable !== false,
        source: data.source || this.settingsState.source,
        authorized: true,
        expiresAt: data.expiresAt || null,
        lockedUntil: null,
        remainingLockSeconds: 0,
      };
      this.notifySettings();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error unlocking Settings.',
      };
    }
  }

  public async lockSettings(): Promise<void> {
    const token = this.settingsToken;
    this.settingsToken = null;
    this.settingsState = {
      ...this.settingsState,
      authorized: false,
      expiresAt: null,
    };
    this.notifySettings();

    if (token && typeof fetch === 'function') {
      try {
        await fetch('/api/master/settings/lock', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on lock
      }
    }
  }

  public async rotateSettingsPin(
    currentPin: string,
    newPin: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (this.settingsToken) {
        headers.Authorization = `Bearer ${this.settingsToken}`;
      }
      const res = await fetch('/api/master/settings/rotate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ currentPin, newPin }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        return { success: false, error: data?.error || 'Failed to update Settings PIN.' };
      }
      this.settingsToken = String(data.token);
      this.settingsState = {
        ...this.settingsState,
        authorized: true,
        expiresAt: data.expiresAt || null,
      };
      this.notifySettings();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error updating Settings PIN.',
      };
    }
  }
}
