/**
 * Universal API Connector for M2 Universal Child Tracking Module
 * Handles HTTPS/same-origin requests, bearer authentication, automatic token
 * expiration refresh, exponential backoff retry, timeouts, health checks,
 * and structured API responses. Completely independent from frontend UI.
 */

import type {
  ApiStructuredResponse,
  AuthTokenBundle,
  ConnectivityStatus,
} from '../contracts.js';
import type { AuthAdapter } from './AuthAdapter.js';
import type { ErrorHandlingService } from './ErrorHandlingService.js';
import type { LoggingDiagnosticsService } from './LoggingDiagnosticsService.js';

export interface ApiRequestOptions {
  readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  readonly path: string;
  readonly body?: unknown;
  readonly requiresAuth?: boolean;
  readonly timeoutMs?: number;
  readonly maxRetries?: number;
  readonly headers?: Record<string, string>;
}

export class ApiConnector {
  private baseEndpoint: string;
  private readonly auth: AuthAdapter;
  private readonly errors: ErrorHandlingService;
  private readonly logger: LoggingDiagnosticsService;
  private readonly fetchImpl: typeof fetch;
  private connectivity: ConnectivityStatus = 'online';
  private connected = false;
  private lastHealthLatencyMs?: number;
  private onTokenRefreshed?: (bundle: AuthTokenBundle) => void;

  constructor(options: {
    baseEndpoint: string;
    auth: AuthAdapter;
    errors: ErrorHandlingService;
    logger: LoggingDiagnosticsService;
    fetchFn?: typeof fetch;
    onTokenRefreshed?: (bundle: AuthTokenBundle) => void;
  }) {
    this.baseEndpoint = options.baseEndpoint.replace(/\/+$/, '');
    this.auth = options.auth;
    this.errors = options.errors;
    this.logger = options.logger;
    this.fetchImpl = options.fetchFn || ((input, init) => fetch(input, init));
    this.onTokenRefreshed = options.onTokenRefreshed;
  }

  public setBaseEndpoint(endpoint: string): void {
    this.baseEndpoint = endpoint.replace(/\/+$/, '');
  }

  public getBaseEndpoint(): string {
    return this.baseEndpoint;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getConnectivity(): ConnectivityStatus {
    return this.connectivity;
  }

  public getLastHealthLatencyMs(): number | undefined {
    return this.lastHealthLatencyMs;
  }

  public disconnect(): void {
    this.connected = false;
    this.logger.log('info', 'ApiConnector', 'Disconnected from M2 Tracking API.');
  }

  public async connectAndVerifyHealth(): Promise<
    ApiStructuredResponse<{
      service: string;
      apiVersion: string;
      contractVersion?: string;
      supportedContracts?: string[];
      connectorCompatibility?: string;
      moduleCompatVersion: string;
      operational: boolean;
      serverTime: number;
    }>
  > {
    const res = await this.request<{
      success: boolean;
      service: string;
      apiVersion: string;
      contractVersion?: string;
      supportedContracts?: string[];
      connectorCompatibility?: string;
      moduleCompatVersion: string;
      operational: boolean;
      serverTime: number;
    }>({
      method: 'GET',
      path: '/health',
      requiresAuth: false,
      maxRetries: 2,
      timeoutMs: 5000,
    });

    if (res.success && res.data?.operational) {
      this.connected = true;
      this.connectivity = 'online';
      this.lastHealthLatencyMs = res.latencyMs;
      this.logger.log('info', 'ApiConnector', `Connected to ${this.baseEndpoint} (${res.latencyMs}ms).`);
    } else {
      this.connected = false;
      this.connectivity = 'offline';
    }
    return res;
  }

  public async verifyHandshake(payload: {
    contractVersion: string;
    connectorVersion: string;
    appId?: string;
    appName?: string;
    appVersion?: string;
    environment?: string;
    platform?: string;
    installationId?: string;
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      contractVersion: string;
      compatible: boolean;
      handshakeId: string;
      serverTime: number;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/handshake',
      body: payload,
      requiresAuth: false,
      maxRetries: 1,
      timeoutMs: 5000,
    });
  }

  public async syncConnectionStatus(payload: {
    connectionState: string;
    trackingActive: boolean;
    deviceStatus: 'online' | 'offline';
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      contractVersion?: string;
      lastOnlineAt?: number;
      syncedAt: number;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/connection/status',
      body: payload,
      requiresAuth: true,
      maxRetries: 1,
      timeoutMs: 4000,
    });
  }

  public async validateRegistration(payload: {
    appId: string;
    registrationId?: string;
    installationId?: string;
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      valid: boolean;
      appId: string;
      registrationId?: string;
      status: string;
      contractVersion: string;
      lastOnlineAt?: number;
      serverTime: number;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/apps/validate',
      body: payload,
      requiresAuth: false,
      maxRetries: 1,
      timeoutMs: 5000,
    });
  }

  public async sendHeartbeat(payload: {
    appId: string;
    registrationId?: string;
    heartbeatId: string;
    deviceStatus: 'online' | 'offline';
    connectionStatus: string;
    heartbeatTimestamp: number;
    lastSuccessfulSynchronization?: number;
    appVersion?: string;
    networkAvailable: boolean;
    locationPermissionStatus: string;
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      deduplicated: boolean;
      contractVersion: string;
      appId: string;
      registrationId?: string;
      serverTimestamp: number;
      lastOnlineAt: number;
      connectionStatus: string;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/heartbeat',
      body: payload,
      requiresAuth: true,
      maxRetries: 1,
      timeoutMs: 4000,
    });
  }

  public async remoteDisconnect(payload: {
    appId?: string;
    registrationId?: string;
    appSecret?: string;
    deviceId?: string;
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      contractVersion: string;
      connectionState: string;
      appId: string;
      registrationId?: string;
      registrationPreserved: boolean;
      consentPreserved: boolean;
      command?: Record<string, unknown>;
      disconnectedAt: number;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/connection/disconnect',
      body: payload,
      requiresAuth: true,
      maxRetries: 1,
      timeoutMs: 5000,
    });
  }

  public async remoteReconnect(payload: {
    appId: string;
    registrationId?: string;
    appSecret: string;
    contractVersion: string;
    deviceId: string;
    tenantId: string;
    familyId: string;
    childId: string;
    guardianId?: string;
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      contractVersion: string;
      connectionState: string;
      trackingActive: boolean;
      appId: string;
      registrationId?: string;
      tokens: AuthTokenBundle;
      command?: Record<string, unknown>;
      reconnectedAt: number;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/connection/reconnect',
      body: payload,
      requiresAuth: false,
      maxRetries: 1,
      timeoutMs: 5000,
    });
  }

  public async deregisterApp(payload: {
    appId?: string;
    registrationId?: string;
    appSecret?: string;
  }): Promise<
    ApiStructuredResponse<{
      success: boolean;
      contractVersion: string;
      connectionState: string;
      appId: string;
      registrationId?: string;
      deletedAt: number;
      command?: Record<string, unknown>;
    }>
  > {
    return this.request({
      method: 'POST',
      path: '/apps/deregister',
      body: payload,
      requiresAuth: true,
      maxRetries: 1,
      timeoutMs: 5000,
    });
  }

  public async refreshTokens(accessTtlSeconds?: number): Promise<ApiStructuredResponse<{ tokens: AuthTokenBundle }>> {
    const rt = this.auth.getRefreshToken();
    if (!rt) {
      return {
        success: false,
        statusCode: 401,
        error: this.errors.createError('AUTH', 'NO_REFRESH_TOKEN', 'No valid refresh token available.'),
        latencyMs: 0,
        timestamp: Date.now(),
        attempts: 1,
      };
    }

    const res = await this.request<{ success: boolean; tokens: AuthTokenBundle }>({
      method: 'POST',
      path: '/auth/refresh',
      body: { refreshToken: rt, accessTtlSeconds },
      requiresAuth: false,
      maxRetries: 1,
    });

    if (res.success && res.data?.tokens) {
      const stored = this.auth.storeTokenBundle(res.data.tokens);
      this.onTokenRefreshed?.(stored);
      this.logger.log('info', 'ApiConnector', 'Access token refreshed and refresh token rotated.');
    }

    return res;
  }

  public async request<T = unknown>(opts: ApiRequestOptions): Promise<ApiStructuredResponse<T>> {
    const startTime = Date.now();
    const maxRetries = opts.maxRetries ?? 2;
    const timeoutMs = opts.timeoutMs ?? 6000;
    const url = `${this.baseEndpoint}${opts.path.startsWith('/') ? opts.path : `/${opts.path}`}`;

    // Proactive refresh if short-lived token expired
    if (opts.requiresAuth !== false && this.auth.isAccessTokenExpired(2000) && this.auth.getRefreshToken()) {
      await this.refreshTokens();
    }

    let attempt = 0;
    let lastError = this.errors.createError('NETWORK', 'UNKNOWN', 'Request failed.');

    while (attempt <= maxRetries) {
      attempt++;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(opts.headers || {}),
      };

      if (opts.requiresAuth !== false) {
        const token = this.auth.getValidAccessToken(0) || this.auth.getTokenBundle()?.accessToken;
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await this.fetchImpl(url, {
          method: opts.method,
          headers,
          body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
          signal: controller.signal,
        });
        clearTimeout(timer);

        let parsedBody: any = undefined;
        const text = await response.text();
        if (text) {
          try {
            parsedBody = JSON.parse(text);
          } catch {
            parsedBody = { rawText: text };
          }
        }

        // Reactive refresh once on 401 TOKEN_EXPIRED
        if (
          response.status === 401 &&
          opts.requiresAuth !== false &&
          parsedBody?.code === 'TOKEN_EXPIRED' &&
          this.auth.getRefreshToken() &&
          attempt === 1
        ) {
          const refreshRes = await this.refreshTokens();
          if (refreshRes.success) {
            continue;
          }
        }

        if (response.ok) {
          this.connectivity = 'online';
          return {
            success: true,
            statusCode: response.status,
            data: parsedBody as T,
            latencyMs: Math.max(1, Date.now() - startTime),
            timestamp: Date.now(),
            attempts: attempt,
          };
        }

        lastError = this.errors.fromHttpResponse(response.status, parsedBody);
        if (!lastError.retryable || attempt > maxRetries) {
          this.logger.log('warn', 'ApiConnector', `${opts.method} ${opts.path} failed (${lastError.code})`, {
            statusCode: response.status,
            attempts: attempt,
          });
          return {
            success: false,
            statusCode: response.status,
            error: lastError,
            latencyMs: Math.max(1, Date.now() - startTime),
            timestamp: Date.now(),
            attempts: attempt,
          };
        }
      } catch (err) {
        clearTimeout(timer);
        lastError = this.errors.fromException(err, 'NETWORK_REQUEST_FAILED');
        this.connectivity = 'offline';
        if (attempt > maxRetries) {
          this.logger.log('error', 'ApiConnector', `${opts.method} ${opts.path} unreachable: ${lastError.message}`);
          return {
            success: false,
            statusCode: 0,
            error: lastError,
            latencyMs: Math.max(1, Date.now() - startTime),
            timestamp: Date.now(),
            attempts: attempt,
          };
        }
      }

      const waitMs = this.errors.computeBackoffDelayMs(attempt);
      await new Promise((r) => setTimeout(r, waitMs));
    }

    return {
      success: false,
      statusCode: lastError.statusCode || 0,
      error: lastError,
      latencyMs: Math.max(1, Date.now() - startTime),
      timestamp: Date.now(),
      attempts: attempt,
    };
  }
}
