/**
 * M2 Intelligence AI — Client Authentication & Session Controller
 * - Verifies session state with /api/auth/session on app boot
 * - Keeps session token strictly in JS memory (never localStorage or sessionStorage)
 * - Uses HttpOnly cookies for Remember Me vs browser-session lifecycle
 * - Bridges authenticated session headers automatically onto same-origin /api/* requests
 */

import { AccountManager } from './AccountManager.js';
import { MasterAuthClient } from '../security/MasterAuthClient.js';
import type { UserRole } from '../contracts/security.js';

export interface AuthUserView {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  role: 'admin' | 'developer' | 'operator' | 'user';
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  biometricReady: boolean;
  createdAt: number;
  lastLoginAt: number | null;
}

export interface SavedLoginProfile {
  userId: string;
  username: string;
  email?: string;
  displayName: string;
  role: 'admin' | 'developer' | 'operator' | 'user';
  savedAt: number;
  lastLoginAt: number;
  loginCount: number;
  keepSaving: boolean;
  deviceName: string;
}

export interface AuthClientState {
  loading: boolean;
  authenticated: boolean;
  mustChangePassword: boolean;
  rememberMe: boolean;
  expiresAt: number | null;
  user: AuthUserView | null;
  savedLogins: SavedLoginProfile[];
  keepSavingLoginInfo: boolean;
  isCurrentLoginSaved: boolean;
}

export interface AuthActionResult {
  success: boolean;
  mustChangePassword?: boolean;
  error?: string;
  message?: string;
  remainingLockSeconds?: number;
}

const KEEP_SAVING_PREF_KEY = 'm2_keep_saving_login_v1';

export class AuthClient {
  private static instance: AuthClient;
  private sessionToken: string | null = null;
  private bridgeInstalled = false;
  private state: AuthClientState = {
    loading: true,
    authenticated: false,
    mustChangePassword: false,
    rememberMe: false,
    expiresAt: null,
    user: null,
    savedLogins: [],
    keepSavingLoginInfo: true,
    isCurrentLoginSaved: false,
  };
  private listeners: Set<(state: AuthClientState) => void> = new Set();

  private constructor() {
    this.state.keepSavingLoginInfo = this.readLocalKeepSavingPreference();
  }

  public static getInstance(): AuthClient {
    if (!AuthClient.instance) {
      AuthClient.instance = new AuthClient();
    }
    return AuthClient.instance;
  }

  private readLocalKeepSavingPreference(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return true;
    }
    try {
      const raw = window.localStorage.getItem(KEEP_SAVING_PREF_KEY);
      if (raw === 'false') return false;
      return true;
    } catch {
      return true;
    }
  }

  private persistLocalKeepSavingPreference(enabled: boolean): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(KEEP_SAVING_PREF_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage quota / restricted storage errors
    }
  }

  public getKeepSavingLoginInfo(): boolean {
    return this.state.keepSavingLoginInfo;
  }

  public setLocalKeepSavingPreference(enabled: boolean): void {
    this.persistLocalKeepSavingPreference(enabled);
    this.state = {
      ...this.state,
      keepSavingLoginInfo: enabled,
    };
    this.notify();
  }

  public getState(): AuthClientState {
    return {
      ...this.state,
      user: this.state.user ? { ...this.state.user } : null,
      savedLogins: this.state.savedLogins.map((item) => ({ ...item })),
    };
  }

  public subscribe(listener: (state: AuthClientState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snap = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Ignore subscriber errors
      }
    }
  }

  private applyAuthenticatedSession(
    user: AuthUserView,
    token: string | null,
    rememberMe: boolean,
    expiresAt: number | null,
    savedLoginsOverride?: SavedLoginProfile[],
    keepSavingOverride?: boolean
  ): void {
    this.sessionToken = token;
    const savedLogins = Array.isArray(savedLoginsOverride)
      ? savedLoginsOverride
      : this.state.savedLogins;
    const keepSavingLoginInfo =
      typeof keepSavingOverride === 'boolean'
        ? keepSavingOverride
        : this.state.keepSavingLoginInfo;
    if (typeof keepSavingOverride === 'boolean') {
      this.persistLocalKeepSavingPreference(keepSavingOverride);
    }

    this.state = {
      loading: false,
      authenticated: true,
      mustChangePassword: false,
      rememberMe,
      expiresAt,
      user,
      savedLogins,
      keepSavingLoginInfo,
      isCurrentLoginSaved: savedLogins.some((entry) => entry.userId === user.id),
    };

    AccountManager.getInstance().bindAuthenticatedAccount({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      role: user.role as UserRole,
    });
    this.notify();
  }

  private clearAuthenticatedSession(loading = false): void {
    this.sessionToken = null;
    this.state = {
      loading,
      authenticated: false,
      mustChangePassword: false,
      rememberMe: false,
      expiresAt: null,
      user: null,
      savedLogins: this.state.savedLogins,
      keepSavingLoginInfo: this.readLocalKeepSavingPreference(),
      isCurrentLoginSaved: false,
    };
    this.notify();
  }

  private createWrappedFetch(rawFetch: typeof window.fetch): typeof window.fetch {
    return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      let isSameOriginApi = false;
      try {
        const parsed = new URL(urlStr, window.location.origin);
        isSameOriginApi = parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/');
      } catch {
        isSameOriginApi = urlStr.startsWith('/api/');
      }

      if (!isSameOriginApi) {
        return rawFetch(input, init);
      }

      const mergedHeaders = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
      mergedHeaders.set('X-Requested-With', 'M2-App');
      if (this.sessionToken && !mergedHeaders.has('X-M2-User-Token')) {
        mergedHeaders.set('X-M2-User-Token', this.sessionToken);
      }

      const response = await rawFetch(input, {
        ...init,
        headers: mergedHeaders,
        credentials: 'include',
      });

      const isAuthEndpoint =
        urlStr.includes('/api/auth/login') ||
        urlStr.includes('/api/auth/signup') ||
        urlStr.includes('/api/auth/session') ||
        urlStr.includes('/api/auth/logout') ||
        urlStr.includes('/api/auth/saved-logins');

      if (response.status === 401 && !isAuthEndpoint && this.state.authenticated) {
        try {
          const clone = response.clone();
          const body = await clone.json();
          if (body?.code === 'AUTH_REQUIRED') {
            this.clearAuthenticatedSession(false);
          }
        } catch {
          // Ignore non-JSON 401 bodies
        }
      }

      return response;
    };
  }

  public installApiAuthBridge(): void {
    if (this.bridgeInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') {
      return;
    }
    this.bridgeInstalled = true;

    const rawFetch = window.fetch.bind(window);
    const wrappedFetch = this.createWrappedFetch(rawFetch);

    // Patch via Object.defineProperty instead of assignment so getter-only Window.fetch descriptors never throw
    try {
      const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
      if (!ownDesc || ownDesc.configurable || ownDesc.writable) {
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          configurable: true,
          writable: true,
          enumerable: true,
        });
        return;
      }
    } catch {
      // Fallback to prototype or native cookie-based auth
    }

    try {
      if (typeof Window !== 'undefined' && Window.prototype) {
        const protoDesc = Object.getOwnPropertyDescriptor(Window.prototype, 'fetch');
        if (!protoDesc || protoDesc.configurable || protoDesc.writable) {
          Object.defineProperty(Window.prototype, 'fetch', {
            value: wrappedFetch,
            configurable: true,
            writable: true,
            enumerable: true,
          });
        }
      }
    } catch {
      // Host sandbox locks fetch; HttpOnly cookies + Origin/Sec-Fetch-Site headers continue to protect requests
    }
  }

  public getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'X-Requested-With': 'M2-App',
      ...(extra ?? {}),
    };
    if (this.sessionToken && !headers['X-M2-User-Token']) {
      headers['X-M2-User-Token'] = this.sessionToken;
    }
    return headers;
  }

  private async authFetch(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set('X-Requested-With', 'M2-App');
    if (this.sessionToken && !headers.has('X-M2-User-Token')) {
      headers.set('X-M2-User-Token', this.sessionToken);
    }
    return fetch(url, {
      ...init,
      headers,
      credentials: 'include',
    });
  }

  public async initialize(): Promise<AuthClientState> {
    this.installApiAuthBridge();
    if (typeof fetch !== 'function') {
      this.clearAuthenticatedSession(false);
      return this.getState();
    }

    try {
      const [sessionRes, savedRes] = await Promise.all([
        this.authFetch('/api/auth/session', { method: 'GET' }),
        this.authFetch('/api/auth/saved-logins', { method: 'GET' }).catch(() => null),
      ]);

      let savedLogins: SavedLoginProfile[] = [];
      let serverKeepSaving: boolean | undefined;
      if (savedRes && savedRes.ok) {
        try {
          const savedData = await savedRes.json();
          if (Array.isArray(savedData?.savedLogins)) {
            savedLogins = savedData.savedLogins as SavedLoginProfile[];
          }
          if (typeof savedData?.keepSavingEnabled === 'boolean') {
            serverKeepSaving = savedData.keepSavingEnabled;
          }
        } catch {
          // Ignore malformed saved-logins JSON
        }
      }

      if (!sessionRes.ok) {
        this.state = {
          ...this.state,
          savedLogins,
          keepSavingLoginInfo: this.readLocalKeepSavingPreference(),
        };
        this.clearAuthenticatedSession(false);
        return this.getState();
      }

      const data = await sessionRes.json();
      if (data?.authenticated && data?.user) {
        this.applyAuthenticatedSession(
          data.user as AuthUserView,
          typeof data.token === 'string' ? data.token : null,
          Boolean(data.rememberMe),
          typeof data.expiresAt === 'number' ? data.expiresAt : null,
          savedLogins,
          serverKeepSaving
        );
      } else {
        this.state = {
          ...this.state,
          savedLogins,
          keepSavingLoginInfo: this.readLocalKeepSavingPreference(),
        };
        this.clearAuthenticatedSession(false);
      }
    } catch {
      this.clearAuthenticatedSession(false);
    }

    return this.getState();
  }

  public async refreshSavedLogins(): Promise<SavedLoginProfile[]> {
    if (typeof fetch !== 'function') {
      return this.state.savedLogins;
    }
    try {
      const res = await this.authFetch('/api/auth/saved-logins', { method: 'GET' });
      if (!res.ok) return this.state.savedLogins;
      const data = await res.json();
      const savedLogins = Array.isArray(data?.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins;
      const keepSavingLoginInfo = this.state.authenticated && typeof data?.keepSavingEnabled === 'boolean'
        ? data.keepSavingEnabled
        : this.readLocalKeepSavingPreference();
      if (this.state.authenticated && typeof data?.keepSavingEnabled === 'boolean') {
        this.persistLocalKeepSavingPreference(data.keepSavingEnabled);
      }
      this.state = {
        ...this.state,
        savedLogins,
        keepSavingLoginInfo,
        isCurrentLoginSaved: Boolean(
          this.state.user && savedLogins.some((entry) => entry.userId === this.state.user!.id)
        ),
      };
      this.notify();
      return savedLogins;
    } catch {
      return this.state.savedLogins;
    }
  }

  public async login(
    username: string,
    password: string,
    rememberMe: boolean,
    saveLoginInfo: boolean = this.state.keepSavingLoginInfo
  ): Promise<AuthActionResult> {
    this.persistLocalKeepSavingPreference(saveLoginInfo);
    try {
      const res = await this.authFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          rememberMe,
          saveLoginInfo,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        return {
          success: false,
          error: data?.error || 'Invalid username or password.',
          remainingLockSeconds: typeof data?.remainingLockSeconds === 'number' ? data.remainingLockSeconds : undefined,
        };
      }

      const savedLogins = Array.isArray(data.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins;
      const keepSaving =
        typeof data.keepSavingLoginInfo === 'boolean' ? data.keepSavingLoginInfo : saveLoginInfo;

      this.applyAuthenticatedSession(
        data.user as AuthUserView,
        typeof data.token === 'string' ? data.token : null,
        Boolean(data.rememberMe),
        typeof data.expiresAt === 'number' ? data.expiresAt : null,
        savedLogins,
        keepSaving
      );

      return {
        success: true,
        mustChangePassword: false,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unable to reach authentication service.',
      };
    }
  }

  public async loginWithSavedAccount(
    userId: string,
    rememberMe = true
  ): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/saved-logins/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        await this.refreshSavedLogins();
        return {
          success: false,
          error: data?.error || 'Saved login is no longer available. Please sign in with your password.',
          remainingLockSeconds: typeof data?.remainingLockSeconds === 'number' ? data.remainingLockSeconds : undefined,
        };
      }

      const savedLogins = Array.isArray(data.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins;

      this.applyAuthenticatedSession(
        data.user as AuthUserView,
        typeof data.token === 'string' ? data.token : null,
        Boolean(data.rememberMe),
        typeof data.expiresAt === 'number' ? data.expiresAt : null,
        savedLogins,
        true
      );

      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unable to sign in with saved login.',
      };
    }
  }

  public async signup(
    email: string,
    password: string,
    confirmPassword: string,
    rememberMe = false,
    saveLoginInfo: boolean = this.state.keepSavingLoginInfo
  ): Promise<AuthActionResult> {
    this.persistLocalKeepSavingPreference(saveLoginInfo);
    try {
      const res = await this.authFetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          confirmPassword,
          rememberMe,
          saveLoginInfo,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        return {
          success: false,
          error: data?.error || 'Registration could not be completed.',
        };
      }

      const savedLogins = Array.isArray(data.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins;
      const keepSaving =
        typeof data.keepSavingLoginInfo === 'boolean' ? data.keepSavingLoginInfo : saveLoginInfo;

      this.applyAuthenticatedSession(
        data.user as AuthUserView,
        typeof data.token === 'string' ? data.token : null,
        Boolean(data.rememberMe),
        typeof data.expiresAt === 'number' ? data.expiresAt : null,
        savedLogins,
        keepSaving
      );
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unable to reach registration service.',
      };
    }
  }

  public async saveCurrentLoginInfo(): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/saved-logins/save-current', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Could not save current login info.',
        };
      }
      const savedLogins = Array.isArray(data.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins;
      this.persistLocalKeepSavingPreference(true);
      this.state = {
        ...this.state,
        savedLogins,
        keepSavingLoginInfo: true,
        isCurrentLoginSaved: Boolean(
          this.state.user && savedLogins.some((entry) => entry.userId === this.state.user!.id)
        ),
      };
      this.notify();
      return {
        success: true,
        message: 'Login info saved on this device and auto-save enabled.',
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error saving login info.',
      };
    }
  }

  public async updateKeepSavingPreference(keepSaving: boolean): Promise<AuthActionResult> {
    this.persistLocalKeepSavingPreference(keepSaving);
    if (!this.state.authenticated) {
      this.state = {
        ...this.state,
        keepSavingLoginInfo: keepSaving,
      };
      this.notify();
      return {
        success: true,
        message: keepSaving
          ? 'Keep saving login info enabled.'
          : 'Auto-saving login info paused.',
      };
    }

    try {
      const res = await this.authFetch('/api/auth/saved-logins/preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keepSaving }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Could not update saved login preference.',
        };
      }
      const savedLogins = Array.isArray(data.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins;
      this.state = {
        ...this.state,
        savedLogins,
        keepSavingLoginInfo: keepSaving,
        isCurrentLoginSaved: Boolean(
          this.state.user && savedLogins.some((entry) => entry.userId === this.state.user!.id)
        ),
      };
      this.notify();
      return {
        success: true,
        message: keepSaving
          ? 'Keep saving login info is active for future sign-ins.'
          : 'Removed current login from this device and paused auto-save.',
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error updating preference.',
      };
    }
  }

  public async removeSavedLogin(userId: string): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch(`/api/auth/saved-logins/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Could not remove saved login.',
        };
      }
      const savedLogins = Array.isArray(data.savedLogins)
        ? (data.savedLogins as SavedLoginProfile[])
        : this.state.savedLogins.filter((item) => item.userId !== userId);
      this.state = {
        ...this.state,
        savedLogins,
        isCurrentLoginSaved: Boolean(
          this.state.user && savedLogins.some((entry) => entry.userId === this.state.user!.id)
        ),
      };
      this.notify();
      return {
        success: true,
        message: 'Saved login removed from this device.',
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error removing saved login.',
      };
    }
  }

  public async clearAllSavedLogins(): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/saved-logins', {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Could not clear saved logins.',
        };
      }
      this.state = {
        ...this.state,
        savedLogins: [],
        isCurrentLoginSaved: false,
      };
      this.notify();
      return {
        success: true,
        message: 'All saved logins cleared from this device.',
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error clearing saved logins.',
      };
    }
  }

  public async changePassword(
    newPassword: string,
    confirmPassword: string,
    currentPassword?: string
  ): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        return {
          success: false,
          error: data?.error || 'Could not update password.',
        };
      }

      this.applyAuthenticatedSession(
        data.user as AuthUserView,
        this.sessionToken,
        this.state.rememberMe,
        this.state.expiresAt
      );
      return { success: true, mustChangePassword: false };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error updating password.',
      };
    }
  }

  public async requestPasswordReset(identifier: string): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'Unable to submit reset request.' };
      }
      return { success: true, message: data.message };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error requesting password reset.',
      };
    }
  }

  public async logout(): Promise<void> {
    try {
      await this.authFetch('/api/auth/logout', {
        method: 'POST',
      });
    } catch {
      // Proceed cleanly with local state lock
    }
    this.clearAuthenticatedSession(false);
    await this.refreshSavedLogins();
    AccountManager.getInstance().logout();
    void MasterAuthClient.getInstance().lock();
    void MasterAuthClient.getInstance().lockSettings();
  }

  public async logoutAllSessions(): Promise<void> {
    try {
      await this.authFetch('/api/auth/logout-all', {
        method: 'POST',
      });
    } catch {
      // Proceed cleanly
    }
    this.state = {
      ...this.state,
      savedLogins: [],
      isCurrentLoginSaved: false,
    };
    this.clearAuthenticatedSession(false);
    await this.refreshSavedLogins();
    AccountManager.getInstance().logout();
    void MasterAuthClient.getInstance().lock();
    void MasterAuthClient.getInstance().lockSettings();
  }
}

