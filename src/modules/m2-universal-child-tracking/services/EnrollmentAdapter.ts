/**
 * Enrollment & Pairing Adapter for M2 Universal Child Tracking Module
 * Handles:
 * - Unique Child Application registration
 * - Unique Device enrollment
 * - 7-Step Parent/Guardian Pairing workflow with explicit consent records
 * - Credential & relationship revocation
 */

import type {
  ApiStructuredResponse,
  AppRegistrationRecord,
  AuthTokenBundle,
  DeviceEnrollmentRecord,
  GuardianPairingRecord,
  ModuleStorageAdapter,
  TrackingMode,
  TrackingPlatform,
} from '../contracts.js';
import type { ApiConnector } from './ApiConnector.js';
import type { AuthAdapter } from './AuthAdapter.js';
import type { LoggingDiagnosticsService } from './LoggingDiagnosticsService.js';

export class EnrollmentAdapter {
  private readonly api: ApiConnector;
  private readonly auth: AuthAdapter;
  private readonly storage: ModuleStorageAdapter;
  private readonly logger: LoggingDiagnosticsService;

  private readonly APP_KEY = 'enrollment_app_v1';
  private readonly DEVICE_KEY = 'enrollment_device_v1';
  private readonly PAIRING_KEY = 'enrollment_pairing_v1';

  private appRecord: AppRegistrationRecord | null = null;
  private deviceRecord: DeviceEnrollmentRecord | null = null;
  private pairingRecord: GuardianPairingRecord | null = null;

  constructor(options: {
    api: ApiConnector;
    auth: AuthAdapter;
    storage: ModuleStorageAdapter;
    logger: LoggingDiagnosticsService;
  }) {
    this.api = options.api;
    this.auth = options.auth;
    this.storage = options.storage;
    this.logger = options.logger;
    this.loadStored();
  }

  private loadStored(): void {
    try {
      const appRaw = this.storage.getItem(this.APP_KEY);
      if (appRaw) this.appRecord = JSON.parse(appRaw);
      const devRaw = this.storage.getItem(this.DEVICE_KEY);
      if (devRaw) this.deviceRecord = JSON.parse(devRaw);
      const pairRaw = this.storage.getItem(this.PAIRING_KEY);
      if (pairRaw) this.pairingRecord = JSON.parse(pairRaw);
    } catch {
      // ignore corrupted storage
    }
  }

  public getAppRegistration(): AppRegistrationRecord | null {
    return this.appRecord;
  }

  public getDeviceEnrollment(): DeviceEnrollmentRecord | null {
    return this.deviceRecord;
  }

  public getGuardianPairing(): GuardianPairingRecord | null {
    return this.pairingRecord;
  }

  public async registerChildApp(params: {
    appId?: string;
    registrationId?: string;
    appName: string;
    appVersion?: string;
    apiIdentifier?: string;
    contractVersion?: string;
    capabilities?: readonly string[];
    environment?: 'development' | 'preview' | 'production';
    platform?: TrackingPlatform;
    installationId?: string;
    classification: string;
    freshRegistration?: boolean;
    metadata?: Record<string, string>;
  }): Promise<ApiStructuredResponse<AppRegistrationRecord & { appSecret?: string }>> {
    const res = await this.api.request<AppRegistrationRecord & { success: boolean; appSecret?: string }>({
      method: 'POST',
      path: '/apps/register',
      requiresAuth: false,
      body: params,
    });

    if (res.success && res.data) {
      const record: AppRegistrationRecord = {
        appId: res.data.appId,
        registrationId: res.data.registrationId,
        appName: res.data.appName,
        appVersion: res.data.appVersion || params.appVersion,
        apiIdentifier: res.data.apiIdentifier || params.apiIdentifier,
        contractVersion: res.data.contractVersion || params.contractVersion,
        capabilities: res.data.capabilities || params.capabilities,
        environment: res.data.environment || params.environment,
        platform: res.data.platform || params.platform,
        installationId: res.data.installationId || params.installationId,
        classification: res.data.classification,
        appCredentialId: res.data.appCredentialId,
        status: res.data.status,
        registeredAt: res.data.registeredAt || res.data.createdAt,
        createdAt: res.data.createdAt,
      };
      this.appRecord = record;
      this.storage.setItem(this.APP_KEY, JSON.stringify(record));
      if (res.data.appSecret) {
        this.auth.setAppSecret(res.data.appSecret);
      }
      this.logger.log(
        'info',
        'EnrollmentAdapter',
        `Child App '${record.appId}' registered (${record.registrationId || record.appCredentialId}).`
      );
    }
    return res;
  }

  public async enrollDevice(params: {
    appId: string;
    registrationId?: string;
    deviceId?: string;
    platform: TrackingPlatform;
    deviceLabel?: string;
    tenantId: string;
    familyId: string;
    childId: string;
    guardianId?: string;
    accessTtlSeconds?: number;
  }): Promise<ApiStructuredResponse<{ device: DeviceEnrollmentRecord; tokens: AuthTokenBundle }>> {
    const appSecret = this.auth.getAppSecret();
    const res = await this.api.request<{
      success: boolean;
      device: DeviceEnrollmentRecord;
      tokens: AuthTokenBundle;
    }>({
      method: 'POST',
      path: '/devices/enroll',
      requiresAuth: false,
      body: {
        ...params,
        registrationId: params.registrationId || this.appRecord?.registrationId,
        appSecret: appSecret || undefined,
      },
    });

    if (res.success && res.data?.device) {
      this.deviceRecord = res.data.device;
      this.storage.setItem(this.DEVICE_KEY, JSON.stringify(res.data.device));
      if (res.data.tokens) {
        this.auth.storeTokenBundle(res.data.tokens);
      }
      this.logger.log('info', 'EnrollmentAdapter', `Device '${res.data.device.deviceId}' enrolled.`);
    }
    return res;
  }

  public async authorizeGuardianPairing(params: {
    appId: string;
    deviceId: string;
    tenantId: string;
    familyId: string;
    guardianId: string;
    guardianRole: string;
    childId: string;
    consentGranted: boolean;
    consentScope: TrackingMode[];
    retentionDays: number;
    accessTtlSeconds?: number;
  }): Promise<ApiStructuredResponse<{ pairing: GuardianPairingRecord; tokens: AuthTokenBundle }>> {
    const res = await this.api.request<{
      success: boolean;
      pairing: GuardianPairingRecord;
      tokens: AuthTokenBundle;
    }>({
      method: 'POST',
      path: '/pairing/request',
      requiresAuth: false,
      body: params,
    });

    if (res.success && res.data?.pairing) {
      this.pairingRecord = res.data.pairing;
      this.storage.setItem(this.PAIRING_KEY, JSON.stringify(res.data.pairing));
      if (res.data.tokens) {
        this.auth.storeTokenBundle(res.data.tokens);
      }
      this.logger.log('info', 'EnrollmentAdapter', `Guardian pairing '${res.data.pairing.pairingId}' approved.`);
    }
    return res;
  }

  public async revokeAuthorization(options?: { revokeApp?: boolean }): Promise<ApiStructuredResponse<{ revokedCount: number }>> {
    const tokenBundle = this.auth.getTokenBundle();
    const res = await this.api.request<{ success: boolean; revokedCount: number }>({
      method: 'POST',
      path: '/auth/revoke',
      requiresAuth: true,
      body: {
        refreshToken: tokenBundle?.refreshToken,
        deviceId: this.deviceRecord?.deviceId,
        pairingId: this.pairingRecord?.pairingId,
        appId: options?.revokeApp ? this.appRecord?.appId : undefined,
        revokeApp: options?.revokeApp === true,
      },
    });

    this.auth.clearCredentials(options?.revokeApp === true);
    this.pairingRecord = null;
    this.storage.removeItem(this.PAIRING_KEY);
    if (options?.revokeApp) {
      this.deviceRecord = null;
      this.appRecord = null;
      this.storage.removeItem(this.DEVICE_KEY);
      this.storage.removeItem(this.APP_KEY);
    } else if (this.deviceRecord) {
      this.deviceRecord = { ...this.deviceRecord, status: 'revoked' };
      this.storage.setItem(this.DEVICE_KEY, JSON.stringify(this.deviceRecord));
    }

    this.logger.log('info', 'EnrollmentAdapter', 'Authorization and pairing credentials revoked.');
    return res;
  }

  public clearSessionPreservingRegistrationAndConsent(): void {
    // Clears active Bearer/refresh tokens on disconnect while retaining app registration, appSecret, device record, and pairing consent
    this.auth.clearCredentials(false);
    if (this.appRecord) {
      this.appRecord = { ...this.appRecord, status: 'disconnected' };
      this.storage.setItem(this.APP_KEY, JSON.stringify(this.appRecord));
    }
  }

  public markAppActiveAfterReconnect(tokens?: AuthTokenBundle): void {
    if (this.appRecord) {
      this.appRecord = { ...this.appRecord, status: 'active' };
      this.storage.setItem(this.APP_KEY, JSON.stringify(this.appRecord));
    }
    if (this.deviceRecord) {
      this.deviceRecord = { ...this.deviceRecord, status: 'active' };
      this.storage.setItem(this.DEVICE_KEY, JSON.stringify(this.deviceRecord));
    }
    if (tokens) {
      this.auth.storeTokenBundle(tokens);
    }
  }

  public markRegistrationRevoked(): void {
    this.auth.clearCredentials(true);
    if (this.appRecord) {
      this.appRecord = { ...this.appRecord, status: 'revoked' };
      this.storage.setItem(this.APP_KEY, JSON.stringify(this.appRecord));
    }
    this.deviceRecord = null;
    this.pairingRecord = null;
    this.storage.removeItem(this.DEVICE_KEY);
    this.storage.removeItem(this.PAIRING_KEY);
  }

  public resetLocalEnrollment(): void {
    this.appRecord = null;
    this.deviceRecord = null;
    this.pairingRecord = null;
    this.storage.removeItem(this.APP_KEY);
    this.storage.removeItem(this.DEVICE_KEY);
    this.storage.removeItem(this.PAIRING_KEY);
    this.auth.clearCredentials(true);
  }
}
