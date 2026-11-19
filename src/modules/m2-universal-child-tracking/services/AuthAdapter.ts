/**
 * Authentication Adapter for M2 Universal Child Tracking Module
 * Manages short-lived access tokens, refresh token rotation, namespaced secure storage,
 * per-app credential storage (never M2 Master admin secrets), and credential revocation.
 */

import type { AuthTokenBundle, ModuleStorageAdapter } from '../contracts.js';
import type { LoggingDiagnosticsService } from './LoggingDiagnosticsService.js';

export class AuthAdapter {
  private readonly storage: ModuleStorageAdapter;
  private readonly logger: LoggingDiagnosticsService;
  private readonly TOKENS_KEY = 'auth_tokens_v1';
  private readonly APP_SECRET_KEY = 'app_credential_v1';

  private tokens: AuthTokenBundle | null = null;
  private appSecret: string | null = null;

  constructor(storage: ModuleStorageAdapter, logger: LoggingDiagnosticsService) {
    this.storage = storage;
    this.logger = logger;
    this.loadStored();
  }

  private loadStored(): void {
    try {
      const rawTokens = this.storage.getItem(this.TOKENS_KEY);
      if (rawTokens) {
        this.tokens = JSON.parse(rawTokens) as AuthTokenBundle;
      }
      const rawSecret = this.storage.getItem(this.APP_SECRET_KEY);
      if (rawSecret) {
        this.appSecret = rawSecret;
      }
    } catch {
      this.tokens = null;
    }
  }

  public setAppSecret(secret: string): void {
    this.appSecret = secret;
    this.storage.setItem(this.APP_SECRET_KEY, secret);
    this.logger.log('info', 'AuthAdapter', 'Stored per-application credential securely.');
  }

  public getAppSecret(): string | null {
    return this.appSecret;
  }

  public storeTokenBundle(bundle: Omit<AuthTokenBundle, 'issuedAt'> & { issuedAt?: number }): AuthTokenBundle {
    const normalized: AuthTokenBundle = {
      ...bundle,
      issuedAt: bundle.issuedAt || Date.now(),
    };
    this.tokens = normalized;
    this.storage.setItem(this.TOKENS_KEY, JSON.stringify(normalized));
    this.logger.log('info', 'AuthAdapter', 'Short-lived access token & refresh token stored.', {
      expiresAt: normalized.expiresAt,
      expiresInSeconds: normalized.expiresInSeconds,
    });
    return normalized;
  }

  public getTokenBundle(): AuthTokenBundle | null {
    return this.tokens;
  }

  public getValidAccessToken(skewMs = 5000): string | null {
    if (!this.tokens) return null;
    const effectiveSkew = Math.min(skewMs, Math.floor((this.tokens.expiresInSeconds * 1000) / 4));
    if (Date.now() + effectiveSkew >= this.tokens.expiresAt) {
      return null;
    }
    return this.tokens.accessToken;
  }

  public isAccessTokenExpired(skewMs = 1000): boolean {
    if (!this.tokens) return true;
    const effectiveSkew = Math.min(skewMs, Math.floor((this.tokens.expiresInSeconds * 1000) / 4));
    return Date.now() + effectiveSkew >= this.tokens.expiresAt;
  }

  public getRefreshToken(): string | null {
    if (!this.tokens) return null;
    if (Date.now() >= this.tokens.refreshExpiresAt) {
      return null;
    }
    return this.tokens.refreshToken;
  }

  public clearCredentials(includeAppSecret = false): void {
    this.tokens = null;
    this.storage.removeItem(this.TOKENS_KEY);
    if (includeAppSecret) {
      this.appSecret = null;
      this.storage.removeItem(this.APP_SECRET_KEY);
    }
    this.logger.log('info', 'AuthAdapter', 'Cleared local authentication credentials.');
  }
}
