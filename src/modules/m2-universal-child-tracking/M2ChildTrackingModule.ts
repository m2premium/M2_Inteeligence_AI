/**
 * M2 Universal Child Tracking Module - Portable Main Entry Point
 * Internal ID: m2UniversalChildTrackingModule
 * Display Name: M2 Child Tracking
 * Version: 1.0.0
 */

import {
  MODULE_DISPLAY_NAME,
  MODULE_INTERNAL_ID,
  MODULE_VERSION,
  type ApiStructuredResponse,
  type AppRegistrationRecord,
  type AuthTokenBundle,
  type ConnectionDiagnosticsReport,
  type DeviceEnrollmentRecord,
  type DiagnosticLogEntry,
  type GuardianPairingRecord,
  type LocationFix,
  type M2ChildTrackingModuleOptions,
  type ModuleManifest,
  type PermissionSnapshot,
  type SyncStatusSnapshot,
  type TrackingMode,
  type TrackingModuleConfiguration,
  type TrackingModuleEvent,
  type TrackingModuleEventType,
  type TrackingPositionProvider,
} from './contracts.js';
import { CHILD_TRACKING_MODULE_MANIFEST } from './manifest.js';
import { ApiConnector } from './services/ApiConnector.js';
import { AuthAdapter } from './services/AuthAdapter.js';
import { BrowserOrMemoryStorageAdapter, ConfigurationManager } from './services/ConfigurationManager.js';
import { EnrollmentAdapter } from './services/EnrollmentAdapter.js';
import { ErrorHandlingService } from './services/ErrorHandlingService.js';
import { LocationAdapter } from './services/LocationAdapter.js';
import { LoggingDiagnosticsService } from './services/LoggingDiagnosticsService.js';
import { PermissionManager } from './services/PermissionManager.js';
import { SyncEngine } from './services/SyncEngine.js';

export class M2ChildTrackingModule {
  public readonly internalId = MODULE_INTERNAL_ID;
  public readonly displayName = MODULE_DISPLAY_NAME;
  public readonly version = MODULE_VERSION;
  public readonly manifest: ModuleManifest = CHILD_TRACKING_MODULE_MANIFEST;

  private readonly storage;
  private readonly errors: ErrorHandlingService;
  private readonly logger: LoggingDiagnosticsService;
  private readonly configManager: ConfigurationManager;
  private readonly authAdapter: AuthAdapter;
  private readonly apiConnector: ApiConnector;
  private readonly enrollmentAdapter: EnrollmentAdapter;
  private readonly permissionManager: PermissionManager;
  private readonly locationAdapter: LocationAdapter;
  private readonly syncEngine: SyncEngine;

  private readonly listeners = new Set<(event: TrackingModuleEvent) => void>();
  private initialized = false;

  constructor(options: M2ChildTrackingModuleOptions = {}) {
    const ns = options.namespace || options.identityAdapter?.getApplicationId() || 'default';
    this.storage = options.storageAdapter || new BrowserOrMemoryStorageAdapter(ns);
    this.errors = new ErrorHandlingService();
    this.logger = new LoggingDiagnosticsService(150);
    this.configManager = new ConfigurationManager(
      this.storage,
      options.endpointProvider,
      options.identityAdapter
    );

    const cfg = this.configManager.getConfiguration();
    this.authAdapter = new AuthAdapter(this.storage, this.logger);
    this.apiConnector = new ApiConnector({
      baseEndpoint: cfg.apiEndpoint,
      auth: this.authAdapter,
      errors: this.errors,
      logger: this.logger,
      fetchFn: options.fetchFn,
      onTokenRefreshed: (bundle) => {
        this.emit('TOKEN_REFRESHED', { expiresAt: bundle.expiresAt });
      },
    });
    this.enrollmentAdapter = new EnrollmentAdapter({
      api: this.apiConnector,
      auth: this.authAdapter,
      storage: this.storage,
      logger: this.logger,
    });
    this.permissionManager = new PermissionManager(cfg.platform, this.logger);
    this.locationAdapter = new LocationAdapter({
      permissions: this.permissionManager,
      storage: this.storage,
      logger: this.logger,
      positionProvider: options.positionProvider,
    });
    this.syncEngine = new SyncEngine({
      api: this.apiConnector,
      storage: this.storage,
      logger: this.logger,
      maxQueueSize: cfg.maxOfflineQueueSize,
    });
  }

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    this.logger.log('info', 'M2ChildTrackingModule', `Initialized ${this.displayName} v${this.version}.`);
    this.emit('MODULE_INITIALIZED', {
      internalId: this.internalId,
      displayName: this.displayName,
      version: this.version,
    });
  }

  public subscribe(listener: (event: TrackingModuleEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit<T>(type: TrackingModuleEventType, payload: T): void {
    const evt: TrackingModuleEvent<T> = { type, timestamp: Date.now(), payload };
    for (const listener of this.listeners) {
      try {
        listener(evt);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  // ============================================================================
  // Configuration & Endpoint Management
  // ============================================================================
  public getConfiguration(): TrackingModuleConfiguration {
    return this.configManager.getConfiguration();
  }

  public saveConfiguration(
    patch: Partial<TrackingModuleConfiguration>
  ): { success: boolean; config: TrackingModuleConfiguration; errors: string[] } {
    const res = this.configManager.updateAndSave(patch);
    if (res.success) {
      this.apiConnector.setBaseEndpoint(res.config.apiEndpoint);
      this.permissionManager.setPlatform(res.config.platform);
      this.logger.log('info', 'ConfigurationManager', 'Module configuration saved.');
      this.emit('CONFIG_SAVED', res.config);
    } else {
      this.emit('ERROR', { stage: 'saveConfiguration', errors: res.errors });
    }
    return res;
  }

  public setPositionProvider(provider: TrackingPositionProvider): void {
    this.locationAdapter.setPositionProvider(provider);
  }

  // ============================================================================
  // Control 1 & 7 & 8: Connect M2 Tracking API / Test Connection / Disconnect
  // ============================================================================
  public async connectTrackingApi(): Promise<ApiStructuredResponse<unknown>> {
    await this.initialize();
    const res = await this.apiConnector.connectAndVerifyHealth();
    if (res.success) {
      this.emit('API_CONNECTED', { endpoint: this.apiConnector.getBaseEndpoint(), latencyMs: res.latencyMs });
    } else {
      this.emit('ERROR', res.error);
    }
    return res;
  }

  public async testConnection(): Promise<ApiStructuredResponse<unknown>> {
    return this.apiConnector.connectAndVerifyHealth();
  }

  public disconnect(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.apiConnector.disconnect();
    this.emit('API_DISCONNECTED', { timestamp: Date.now() });
  }

  // ============================================================================
  // Control 2: Register Child App
  // ============================================================================
  public async registerChildApp(overrides?: {
    appId?: string;
    appName?: string;
    classification?: string;
  }): Promise<ApiStructuredResponse<AppRegistrationRecord>> {
    const cfg = this.configManager.getConfiguration();
    const res = await this.enrollmentAdapter.registerChildApp({
      appId: overrides?.appId ?? (cfg.appId || undefined),
      appName: overrides?.appName || cfg.appName,
      classification: overrides?.classification || cfg.appClassification,
    });

    if (res.success && res.data) {
      this.configManager.updateAndSave({
        appId: res.data.appId,
        appName: res.data.appName,
        appClassification: res.data.classification,
      });
      this.emit('APP_REGISTERED', res.data);
    } else if (res.error) {
      this.emit('ERROR', res.error);
    }
    return res;
  }

  // ============================================================================
  // Control 3: Pair / Enroll Device
  // ============================================================================
  public async enrollDevice(overrides?: {
    deviceId?: string;
    deviceLabel?: string;
    accessTtlSeconds?: number;
  }): Promise<ApiStructuredResponse<{ device: DeviceEnrollmentRecord; tokens: AuthTokenBundle }>> {
    const cfg = this.configManager.getConfiguration();
    const appId = this.enrollmentAdapter.getAppRegistration()?.appId || cfg.appId;
    if (!appId) {
      const err = this.errors.createError('VALIDATION', 'APP_REQUIRED', 'Register the Child App before enrolling a device.');
      return { success: false, statusCode: 400, error: err, latencyMs: 0, timestamp: Date.now(), attempts: 1 };
    }

    const res = await this.enrollmentAdapter.enrollDevice({
      appId,
      deviceId: overrides?.deviceId ?? (cfg.deviceId || undefined),
      platform: cfg.platform,
      deviceLabel: overrides?.deviceLabel,
      tenantId: cfg.tenantId,
      familyId: cfg.familyId,
      childId: cfg.childId,
      guardianId: cfg.guardianId,
      accessTtlSeconds: overrides?.accessTtlSeconds,
    });

    if (res.success && res.data?.device) {
      this.configManager.updateAndSave({ deviceId: res.data.device.deviceId });
      this.emit('DEVICE_ENROLLED', res.data.device);
    } else if (res.error) {
      this.emit('ERROR', res.error);
    }
    return res;
  }

  // ============================================================================
  // Control 4: Authorize Parent / Guardian
  // ============================================================================
  public async authorizeGuardianPairing(options: {
    explicitConsent: boolean;
    consentScope?: TrackingMode[];
    accessTtlSeconds?: number;
  }): Promise<ApiStructuredResponse<{ pairing: GuardianPairingRecord; tokens: AuthTokenBundle }>> {
    const cfg = this.configManager.getConfiguration();
    const appId = this.enrollmentAdapter.getAppRegistration()?.appId || cfg.appId;
    const deviceId = this.enrollmentAdapter.getDeviceEnrollment()?.deviceId || cfg.deviceId;

    if (!appId || !deviceId) {
      const err = this.errors.createError(
        'VALIDATION',
        'ENROLLMENT_REQUIRED',
        'Child App registration and Device enrollment must complete before Parent/Guardian pairing.'
      );
      return { success: false, statusCode: 400, error: err, latencyMs: 0, timestamp: Date.now(), attempts: 1 };
    }

    const scope: TrackingMode[] =
      options.consentScope && options.consentScope.length > 0 ? options.consentScope : [cfg.trackingMode];

    const res = await this.enrollmentAdapter.authorizeGuardianPairing({
      appId,
      deviceId,
      tenantId: cfg.tenantId,
      familyId: cfg.familyId,
      guardianId: cfg.guardianId,
      guardianRole: cfg.guardianRole,
      childId: cfg.childId,
      consentGranted: options.explicitConsent,
      consentScope: scope,
      retentionDays: cfg.retentionPolicy.retentionDays,
      accessTtlSeconds: options.accessTtlSeconds,
    });

    if (res.success && res.data?.pairing) {
      this.emit('GUARDIAN_PAIRED', res.data.pairing);
    } else if (res.error) {
      this.emit('ERROR', res.error);
    }
    return res;
  }

  // ============================================================================
  // Control 5: Enable Location Sharing & Permission Request
  // ============================================================================
  public async enableLocationSharing(options: {
    explicitUserConsent: boolean;
    notificationAcknowledged: boolean;
    mode?: TrackingMode;
    startIntervalLoop?: boolean;
  }): Promise<{
    enabled: boolean;
    permission: PermissionSnapshot;
    capturedFix?: LocationFix;
    syncResult?: { synced: boolean; queuedOffline: boolean; error?: string };
    error?: string;
  }> {
    const cfg = this.configManager.getConfiguration();
    const pairing = this.enrollmentAdapter.getGuardianPairing();
    if (!pairing || pairing.status !== 'active' || !pairing.consentGranted) {
      return {
        enabled: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Parent/Guardian pairing & consent approval must be active before enabling location sharing.',
      };
    }

    const mode = options.mode || cfg.trackingMode;
    const perm = await this.permissionManager.requestPermission({
      requestedMode: mode,
      explicitUserConsent: options.explicitUserConsent,
      notificationAcknowledged: options.notificationAcknowledged,
    });
    this.emit('PERMISSION_UPDATED', perm);

    if (!this.permissionManager.canTrack(mode)) {
      return {
        enabled: false,
        permission: perm,
        error: perm.rationale,
      };
    }

    this.locationAdapter.setSharingActiveFlag(true);

    // Attempt immediate authorized location fix + sync if provider/geolocation works
    let capturedFix: LocationFix | undefined;
    let syncResult: { synced: boolean; queuedOffline: boolean; error?: string } | undefined;
    try {
      capturedFix = await this.locationAdapter.captureCurrentLocation(mode, this.apiConnector.getConnectivity());
      this.emit('LOCATION_CAPTURED', capturedFix);
      syncResult = await this.syncEngine.syncLocation(capturedFix);
      if (syncResult.synced) {
        this.emit('LOCATION_SYNCED', capturedFix);
      } else if (syncResult.queuedOffline) {
        this.emit('OFFLINE_QUEUED', capturedFix);
      }
    } catch (err) {
      this.logger.log('warn', 'M2ChildTrackingModule', 'Initial location capture deferred.', {
        reason: err instanceof Error ? err.message : String(err),
      });
    }

    if (options.startIntervalLoop) {
      this.locationAdapter.startPeriodicCapture(cfg.syncIntervalSeconds, mode, async (fix) => {
        this.emit('LOCATION_CAPTURED', fix);
        const s = await this.syncEngine.syncLocation(fix);
        if (s.synced) this.emit('LOCATION_SYNCED', fix);
        else if (s.queuedOffline) this.emit('OFFLINE_QUEUED', fix);
      });
    }

    return {
      enabled: true,
      permission: perm,
      capturedFix,
      syncResult,
    };
  }

  public disableLocationSharing(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.emit('PERMISSION_UPDATED', this.permissionManager.getSnapshot());
  }

  public async captureAndSyncNow(): Promise<{
    fix?: LocationFix;
    synced: boolean;
    queuedOffline: boolean;
    error?: string;
  }> {
    const cfg = this.configManager.getConfiguration();
    const mode = cfg.trackingMode;
    try {
      const fix = await this.locationAdapter.captureCurrentLocation(mode, this.apiConnector.getConnectivity());
      this.emit('LOCATION_CAPTURED', fix);
      const syncRes = await this.syncEngine.syncLocation(fix);
      if (syncRes.synced) this.emit('LOCATION_SYNCED', fix);
      else if (syncRes.queuedOffline) this.emit('OFFLINE_QUEUED', fix);
      return { fix, ...syncRes };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { synced: false, queuedOffline: false, error: msg };
    }
  }

  public async flushOfflineQueue() {
    return this.syncEngine.flushOfflineQueue();
  }

  public async fetchAuthorizedLocationHistory(limit = 50) {
    const cfg = this.configManager.getConfiguration();
    return this.syncEngine.fetchAuthorizedHistory({
      childId: cfg.childId,
      familyId: cfg.familyId,
      tenantId: cfg.tenantId,
      limit,
    });
  }

  public async deleteAuthorizedLocationHistory() {
    const cfg = this.configManager.getConfiguration();
    return this.syncEngine.deleteAuthorizedHistory(cfg.childId);
  }

  public async refreshTokens(accessTtlSeconds?: number) {
    return this.apiConnector.refreshTokens(accessTtlSeconds);
  }

  // ============================================================================
  // Control 9: Revoke Authorization
  // ============================================================================
  public async revokeAuthorization(options?: { revokeApp?: boolean }): Promise<ApiStructuredResponse<{ revokedCount: number }>> {
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    const res = await this.enrollmentAdapter.revokeAuthorization(options);
    this.emit('AUTHORIZATION_REVOKED', { revokedAt: Date.now() });
    return res;
  }

  // ============================================================================
  // State & Diagnostics Getters
  // ============================================================================
  public getAppRegistration(): AppRegistrationRecord | null {
    return this.enrollmentAdapter.getAppRegistration();
  }

  public getDeviceEnrollment(): DeviceEnrollmentRecord | null {
    return this.enrollmentAdapter.getDeviceEnrollment();
  }

  public getGuardianPairing(): GuardianPairingRecord | null {
    return this.enrollmentAdapter.getGuardianPairing();
  }

  public getPermissionSnapshot(): PermissionSnapshot {
    return this.permissionManager.getSnapshot();
  }

  public getLastKnownLocation(): LocationFix | null {
    return this.locationAdapter.getLastKnownLocation();
  }

  public getSyncStatus(): SyncStatusSnapshot {
    return this.syncEngine.getStatus();
  }

  public getTokenBundle(): AuthTokenBundle | null {
    return this.authAdapter.getTokenBundle();
  }

  public getDiagnosticsReport(): ConnectionDiagnosticsReport {
    const cfg = this.configManager.getConfiguration();
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    const pairing = this.enrollmentAdapter.getGuardianPairing();
    const tokenBundle = this.authAdapter.getTokenBundle();

    return {
      internalId: this.internalId,
      displayName: this.displayName,
      moduleVersion: this.version,
      apiConnected: this.apiConnector.isConnected(),
      apiEndpoint: this.apiConnector.getBaseEndpoint(),
      apiHealthLatencyMs: this.apiConnector.getLastHealthLatencyMs(),
      appRegistered: Boolean(appReg && appReg.status === 'active'),
      deviceEnrolled: Boolean(devReg && devReg.status === 'active'),
      guardianPaired: Boolean(pairing && pairing.status === 'active' && pairing.consentGranted),
      locationSharingActive: this.locationAdapter.isSharingActive(),
      tokenValid: Boolean(this.authAdapter.getValidAccessToken(0)),
      tokenExpiresAt: tokenBundle?.expiresAt,
      permissionStatus: this.permissionManager.getSnapshot().status,
      syncStatus: this.syncEngine.getStatus(),
      recentLogs: this.logger.getLogs(40),
      checkedAt: Date.now(),
    };
  }

  public getLogs(limit = 40): readonly DiagnosticLogEntry[] {
    return this.logger.getLogs(limit);
  }

  public getApiConnector(): ApiConnector {
    return this.apiConnector;
  }

  public destroy(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.listeners.clear();
  }
}

export function createM2ChildTrackingModule(
  options: M2ChildTrackingModuleOptions = {}
): M2ChildTrackingModule {
  return new M2ChildTrackingModule(options);
}
