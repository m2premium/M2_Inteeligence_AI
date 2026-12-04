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

export interface AuthClientState {
  loading: boolean;
  authenticated: boolean;
  mustChangePassword: boolean;
  rememberMe: boolean;
  expiresAt: number | null;
  user: AuthUserView | null;
}

export interface AuthActionResult {
  success: boolean;
  mustChangePassword?: boolean;
  error?: string;
  message?: string;
  remainingLockSeconds?: number;
}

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
  };
  private listeners: Set<(state: AuthClientState) => void> = new Set();

  private constructor() {}

  public static getInstance(): AuthClient {
    if (!AuthClient.instance) {
      AuthClient.instance = new AuthClient();
    }
    return AuthClient.instance;
  }

  public getState(): AuthClientState {
    return { ...this.state, user: this.state.user ? { ...this.state.user } : null };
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
    expiresAt: number | null
  ): void {
    this.sessionToken = token;
    this.state = {
      loading: false,
      authenticated: true,
      mustChangePassword: false,
      rememberMe,
      expiresAt,
      user,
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
        urlStr.includes('/api/auth/logout');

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
      const res = await this.authFetch('/api/auth/session', {
        method: 'GET',
      });
      if (!res.ok) {
        this.clearAuthenticatedSession(false);
        return this.getState();
      }
      const data = await res.json();
      if (data?.authenticated && data?.user) {
        this.applyAuthenticatedSession(
          data.user as AuthUserView,
          typeof data.token === 'string' ? data.token : null,
          Boolean(data.rememberMe),
          typeof data.expiresAt === 'number' ? data.expiresAt : null
        );
      } else {
        this.clearAuthenticatedSession(false);
      }
    } catch {
      this.clearAuthenticatedSession(false);
    }

    return this.getState();
  }

  public async login(
    username: string,
    password: string,
    rememberMe: boolean
  ): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        return {
          success: false,
          error: data?.error || 'Invalid username or password.',
          remainingLockSeconds: typeof data?.remainingLockSeconds === 'number' ? data.remainingLockSeconds : undefined,
        };
      }

      this.applyAuthenticatedSession(
        data.user as AuthUserView,
        typeof data.token === 'string' ? data.token : null,
        Boolean(data.rememberMe),
        typeof data.expiresAt === 'number' ? data.expiresAt : null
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

  public async signup(
    email: string,
    password: string,
    confirmPassword: string,
    rememberMe = false
  ): Promise<AuthActionResult> {
    try {
      const res = await this.authFetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          confirmPassword,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        return {
          success: false,
          error: data?.error || 'Registration could not be completed.',
        };
      }

      this.applyAuthenticatedSession(
        data.user as AuthUserView,
        typeof data.token === 'string' ? data.token : null,
        Boolean(data.rememberMe),
        typeof data.expiresAt === 'number' ? data.expiresAt : null
      );
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unable to reach registration service.',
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
    this.clearAuthenticatedSession(false);
    AccountManager.getInstance().logout();
    void MasterAuthClient.getInstance().lock();
    void MasterAuthClient.getInstance().lockSettings();
  }
}
