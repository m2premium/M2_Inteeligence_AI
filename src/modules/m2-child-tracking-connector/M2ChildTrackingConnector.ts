/**
 * M2 Universal Child Tracking Connector (M2-UCTC v1.0.0)
 * Internal ID: m2ChildTrackingConnector
 * Display Name: M2 Child Tracking
 * Canonical Father API Contract: 4.0.0-M2FT
 *
 * Lightweight, portable client connector for Child Applications
 * (M2 Schools, M2 Hotels, M2 AI Intelligence, and future authorized Child Apps).
 * Reuses shared connector/auth/sync services without duplicating tracking
 * engines or exposing Father-side administration, ZIP packagers, or generators.
 */

import type {
  ApiStructuredResponse,
  AppRegistrationRecord,
  AuthTokenBundle,
  DeviceEnrollmentRecord,
  GuardianPairingRecord,
  LocationFix,
  PermissionSnapshot,
  SyncStatusSnapshot,
  TrackingMode,
  TrackingPlatform,
  TrackingPositionProvider,
} from '../m2-universal-child-tracking/contracts.js';
import { ApiConnector } from '../m2-universal-child-tracking/services/ApiConnector.js';
import { AuthAdapter } from '../m2-universal-child-tracking/services/AuthAdapter.js';
import { BrowserOrMemoryStorageAdapter } from '../m2-universal-child-tracking/services/ConfigurationManager.js';
import { EnrollmentAdapter } from '../m2-universal-child-tracking/services/EnrollmentAdapter.js';
import { ErrorHandlingService } from '../m2-universal-child-tracking/services/ErrorHandlingService.js';
import { LocationAdapter } from '../m2-universal-child-tracking/services/LocationAdapter.js';
import { LoggingDiagnosticsService } from '../m2-universal-child-tracking/services/LoggingDiagnosticsService.js';
import { PermissionManager } from '../m2-universal-child-tracking/services/PermissionManager.js';
import { SyncEngine } from '../m2-universal-child-tracking/services/SyncEngine.js';

import {
  CANONICAL_API_CONTRACT,
  CONNECTOR_DISPLAY_NAME,
  CONNECTOR_INTERNAL_ID,
  CONNECTOR_VERSION,
  M2_UCTC_PACKAGE_ID,
  M2_UCTC_VERSION,
  type AuthorizedTrackingSummary,
  type ChildAppEnvironment,
  type ChildAppIdentityAdapter,
  type ChildAppMetadata,
  type ConfigImportResult,
  type ConnectorConnectionStatus,
  type ConnectorSavedState,
  type EndpointValidationResult,
  type ImportedM2Configuration,
  type M2ChildTrackingConnectorOptions,
  type M2ConnectionStatusReport,
} from './contracts.js';
import {
  isCompatibleFatherContract,
  isDevelopmentPreviewHost,
  parseAndValidateM2ConfigJson,
  validateMasterEndpoint,
} from './endpointValidator.js';
import { M2_CHILD_TRACKING_CONNECTOR_MANIFEST } from './manifest.js';

export interface ConnectorStateSnapshot {
  readonly internalId: typeof CONNECTOR_INTERNAL_ID;
  readonly displayName: typeof CONNECTOR_DISPLAY_NAME;
  readonly version: typeof CONNECTOR_VERSION;
  readonly connectorPackage: typeof M2_UCTC_PACKAGE_ID;
  readonly connectorVersion: typeof M2_UCTC_VERSION;
  readonly canonicalContract: typeof CANONICAL_API_CONTRACT;
  readonly status: ConnectorConnectionStatus;
  readonly endpoint: string;
  readonly isDevelopmentPreviewEndpoint: boolean;
  readonly contractCompatible: boolean;
  readonly serverContractVersion?: string;
  readonly statusMessage: string;
  readonly lastLatencyMs?: number;
  readonly lastError?: string;
  readonly metadata: ChildAppMetadata;
  readonly importedConfig: ImportedM2Configuration | null;
  readonly appRegistration: AppRegistrationRecord | null;
  readonly deviceEnrollment: DeviceEnrollmentRecord | null;
  readonly guardianPairing: GuardianPairingRecord | null;
  readonly authorizedSummary: AuthorizedTrackingSummary | null;
  readonly permission: PermissionSnapshot;
  readonly locationSharingActive: boolean;
  readonly lastKnownLocation: LocationFix | null;
  readonly syncStatus: SyncStatusSnapshot;
  readonly tokenValid: boolean;
  readonly tokenExpiresAt?: number;
}

const SAVED_STATE_KEY = 'm2_child_tracking_connector_state_v2';
const INSTALLATION_ID_KEY = 'm2_uctc_installation_id_v1';
const IMPORTED_CONFIG_KEY = 'm2_uctc_imported_config_v1';

function generateUniqueId(prefix: string): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return `${prefix}_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function detectRuntimeEnvironment(): ChildAppEnvironment {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return 'development';
    }
    if (isDevelopmentPreviewHost(host)) {
      return 'preview';
    }
    return 'production';
  }
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') {
    return 'production';
  }
  return 'development';
}

function detectRuntimePlatform(): TrackingPlatform {
  if (typeof navigator !== 'undefined') {
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('android')) return 'android';
    if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return 'ios';
    return 'web';
  }
  return 'web';
}

export class M2ChildTrackingConnector {
  public readonly internalId = CONNECTOR_INTERNAL_ID;
  public readonly displayName = CONNECTOR_DISPLAY_NAME;
  public readonly version = CONNECTOR_VERSION;
  public readonly connectorPackage = M2_UCTC_PACKAGE_ID;
  public readonly connectorVersion = M2_UCTC_VERSION;
  public readonly canonicalContract = CANONICAL_API_CONTRACT;
  public readonly manifest = M2_CHILD_TRACKING_CONNECTOR_MANIFEST;

  private readonly storage;
  private readonly errors: ErrorHandlingService;
  private readonly logger: LoggingDiagnosticsService;
  private readonly authAdapter: AuthAdapter;
  private readonly apiConnector: ApiConnector;
  private readonly enrollmentAdapter: EnrollmentAdapter;
  private readonly permissionManager: PermissionManager;
  private readonly locationAdapter: LocationAdapter;
  private readonly syncEngine: SyncEngine;
  private readonly identity: ChildAppIdentityAdapter;
  private readonly allowLocalLoopback: boolean;
  private readonly installationId: string;

  private endpoint: string;
  private status: ConnectorConnectionStatus = 'Not Connected';
  private statusMessage = 'Enter your authorized M2 Master Father Tracking API Endpoint or import JSON config.';
  private lastLatencyMs?: number;
  private lastError?: string;
  private savedState: ConnectorSavedState | null = null;
  private importedConfig: ImportedM2Configuration | null = null;
  private contractCompatible = false;
  private serverContractVersion?: string;
  private trackingMode: TrackingMode = 'foreground';
  private retentionDays = 30;
  private initialized = false;
  private readonly listeners = new Set<(snapshot: ConnectorStateSnapshot) => void>();

  constructor(options: M2ChildTrackingConnectorOptions = {}) {
    this.identity = options.identityAdapter || {
      getApplicationId: () => '',
      getApplicationName: () =>
        typeof document !== 'undefined' && document.title ? document.title : 'M2 Intelligence AI',
      getApplicationVersion: () => '2.3.0',
      getApplicationClassification: () => 'ai_companion',
      getEnvironment: () => detectRuntimeEnvironment(),
      getTenantId: () => 'm2_tenant_primary',
      getFamilyId: () => 'family_primary',
      getUserId: () => 'user_primary',
      getChildId: () => 'child_primary',
      getGuardianId: () => 'guardian_primary',
      getGuardianRole: () => 'parent_guardian',
      getDeviceId: () => '',
      getPlatform: () => detectRuntimePlatform(),
    };

    const ns = options.namespace || this.identity.getApplicationId() || 'm2_connector_v2';
    this.storage = options.storageAdapter || new BrowserOrMemoryStorageAdapter(ns);
    this.allowLocalLoopback = options.allowLocalLoopback ?? false;
    this.errors = new ErrorHandlingService();
    this.logger = new LoggingDiagnosticsService(60);

    // Ensure persistent unique installation identifier per Child App installation
    const adapterInstallId = this.identity.getInstallationId?.();
    const storedInstallId = this.storage.getItem(INSTALLATION_ID_KEY);
    if (adapterInstallId) {
      this.installationId = adapterInstallId;
    } else if (storedInstallId) {
      this.installationId = storedInstallId;
    } else {
      this.installationId = generateUniqueId('inst');
      this.storage.setItem(INSTALLATION_ID_KEY, this.installationId);
    }

    // Load saved endpoint & imported config if previously persisted
    this.savedState = this.readSavedState();
    this.importedConfig = this.readImportedConfig();
    this.endpoint = this.savedState?.endpoint || this.importedConfig?.apiEndpoint || options.defaultEndpoint || '';
    if (this.savedState?.contractVersion) {
      this.serverContractVersion = this.savedState.contractVersion;
      this.contractCompatible = isCompatibleFatherContract(this.savedState.contractVersion);
    }

    this.authAdapter = new AuthAdapter(this.storage, this.logger);
    this.apiConnector = new ApiConnector({
      baseEndpoint: this.endpoint || '/api/tracking',
      auth: this.authAdapter,
      errors: this.errors,
      logger: this.logger,
      fetchFn: options.fetchFn,
      onTokenRefreshed: () => this.notify(),
    });
    this.enrollmentAdapter = new EnrollmentAdapter({
      api: this.apiConnector,
      auth: this.authAdapter,
      storage: this.storage,
      logger: this.logger,
    });
    this.permissionManager = new PermissionManager(this.identity.getPlatform(), this.logger);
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
      maxQueueSize: 100,
    });

    this.reconcileStatusFromStoredState();
  }

  public resolveChildAppMetadata(): ChildAppMetadata {
    const rawName = (this.identity.getApplicationName() || 'M2 Child App').trim();
    const explicitId = (this.identity.getApplicationId() || '').trim();
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const slug = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'm2_child_app';
    const resolvedAppId = explicitId || appReg?.appId || `${slug}_${this.installationId.slice(-6)}`;

    return {
      appName: rawName,
      appId: resolvedAppId,
      appVersion: this.identity.getApplicationVersion?.() || '2.3.0',
      environment: this.identity.getEnvironment?.() || detectRuntimeEnvironment(),
      platform: this.identity.getPlatform() || detectRuntimePlatform(),
      installationId: this.installationId,
    };
  }

  private readSavedState(): ConnectorSavedState | null {
    try {
      const raw = this.storage.getItem(SAVED_STATE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ConnectorSavedState;
    } catch {
      return null;
    }
  }

  private writeSavedState(state: ConnectorSavedState): void {
    this.savedState = state;
    this.storage.setItem(SAVED_STATE_KEY, JSON.stringify(state));
  }

  private readImportedConfig(): ImportedM2Configuration | null {
    try {
      const raw = this.storage.getItem(IMPORTED_CONFIG_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ImportedM2Configuration;
    } catch {
      return null;
    }
  }

  private writeImportedConfig(cfg: ImportedM2Configuration | null): void {
    this.importedConfig = cfg;
    if (cfg) {
      this.storage.setItem(IMPORTED_CONFIG_KEY, JSON.stringify(cfg));
    } else {
      this.storage.removeItem(IMPORTED_CONFIG_KEY);
    }
  }

  private reconcileStatusFromStoredState(): void {
    if (!this.savedState || !this.savedState.endpoint) {
      this.status = 'Not Connected';
      this.statusMessage = 'Not connected. Configure M2 Master Father Tracking API via Option A or Option B.';
      return;
    }

    if (this.savedState.disconnected) {
      this.status = 'Disconnected';
      this.statusMessage = 'Disconnected from M2 Master Tracking API.';
      return;
    }

    const hasApp = Boolean(this.enrollmentAdapter.getAppRegistration()?.status === 'active');
    const hasDevice = Boolean(this.enrollmentAdapter.getDeviceEnrollment()?.status === 'active');
    const validToken = Boolean(this.authAdapter.getValidAccessToken(0));
    const hasRefresh = Boolean(this.authAdapter.getRefreshToken());

    if (hasApp && hasDevice && (validToken || hasRefresh)) {
      this.status = 'Connected';
      this.statusMessage = 'Connected and authenticated with M2 Master Tracking Service.';
      return;
    }

    if (hasApp || this.savedState.lastAuthenticatedAt) {
      this.status = 'Authorization Required';
      this.statusMessage = 'Application authorization expired or revoked. Reconnect to M2 Master.';
      return;
    }

    this.status = 'Not Connected';
    this.statusMessage = 'Connection saved, pending server authentication.';
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 1: initializeM2Tracking()
  // =========================================================================
  public async initializeM2Tracking(): Promise<ConnectorStateSnapshot> {
    return this.initialize();
  }

  public async initialize(): Promise<ConnectorStateSnapshot> {
    if (!this.initialized) {
      this.initialized = true;
      await this.restoreConnectionOnOpen();
    }
    return this.getSnapshot();
  }

  /**
   * Restores connection status cleanly when the Child App reopens.
   * Never reports 'Connected' unless server authentication tokens are valid
   * or cleanly refreshed with M2 Master.
   * Never auto-activates location tracking on startup.
   */
  public async restoreConnectionOnOpen(): Promise<ConnectorStateSnapshot> {
    this.savedState = this.readSavedState();
    this.importedConfig = this.readImportedConfig();

    if (this.savedState?.endpoint) {
      this.endpoint = this.savedState.endpoint;
      this.apiConnector.setBaseEndpoint(this.endpoint);
    } else if (this.importedConfig?.apiEndpoint) {
      this.endpoint = this.importedConfig.apiEndpoint;
      this.apiConnector.setBaseEndpoint(this.endpoint);
    }

    if (!this.savedState || !this.savedState.endpoint) {
      this.status = 'Not Connected';
      this.statusMessage = 'Enter your authorized M2 Master Father Tracking API Endpoint or import JSON config.';
      this.notify();
      return this.getSnapshot();
    }

    if (this.savedState.disconnected) {
      this.status = 'Disconnected';
      this.statusMessage = 'Disconnected from M2 Master Tracking API.';
      this.notify();
      return this.getSnapshot();
    }

    const validToken = this.authAdapter.getValidAccessToken(0);
    if (validToken && this.enrollmentAdapter.getAppRegistration()?.status === 'active') {
      this.status = 'Connected';
      this.statusMessage = 'Connected to M2 Master Tracking Service.';
      this.notify();
      return this.getSnapshot();
    }

    if (this.authAdapter.getRefreshToken()) {
      const refreshed = await this.apiConnector.refreshTokens();
      if (refreshed.success) {
        this.status = 'Connected';
        this.statusMessage = 'Session restored with refreshed M2 Master token.';
        this.notify();
        return this.getSnapshot();
      }
      this.status = 'Authorization Required';
      this.statusMessage = refreshed.error?.message || 'Authorization required: please reconnect.';
      this.notify();
      return this.getSnapshot();
    }

    this.status = 'Authorization Required';
    this.statusMessage = 'Authorization required: connect and authenticate with M2 Master.';
    this.notify();
    return this.getSnapshot();
  }

  public subscribe(listener: (snapshot: ConnectorStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snap = this.getSnapshot();
    for (const l of this.listeners) {
      try {
        l(snap);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  public validateEndpoint(endpoint: string): EndpointValidationResult {
    return validateMasterEndpoint(endpoint, { allowLocalLoopback: this.allowLocalLoopback });
  }

  public setEndpoint(endpoint: string): void {
    this.endpoint = endpoint;
    this.notify();
  }

  public getEndpoint(): string {
    return this.endpoint;
  }

  public getStatus(): ConnectorConnectionStatus {
    return this.status;
  }

  public setPositionProvider(provider: TrackingPositionProvider): void {
    this.locationAdapter.setPositionProvider(provider);
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 2: importM2TrackingConfiguration() (Option B)
  // =========================================================================
  public importM2TrackingConfiguration(rawConfig: string | Record<string, unknown>): ConfigImportResult {
    const parsed = parseAndValidateM2ConfigJson(rawConfig, {
      allowLocalLoopback: this.allowLocalLoopback,
    });

    if (!parsed.valid || !parsed.config) {
      this.lastError = parsed.errors[0] || 'Invalid M2 API configuration JSON.';
      this.statusMessage = this.lastError;
      this.notify();
      return parsed;
    }

    this.endpoint = parsed.config.apiEndpoint;
    this.apiConnector.setBaseEndpoint(parsed.config.apiEndpoint);
    this.serverContractVersion = parsed.config.contractVersion;
    this.contractCompatible = isCompatibleFatherContract(parsed.config.contractVersion);
    this.writeImportedConfig(parsed.config);
    this.lastError = undefined;
    this.status = 'Authorization Required';
    this.statusMessage = parsed.endpointValidation?.isDevelopmentPreview
      ? `Imported configuration (${parsed.config.contractVersion}). Warning: development/preview endpoint detected — do not use for production.`
      : `Imported configuration (${parsed.config.contractVersion}). Click "Connect to M2 Master" to authenticate.`;

    this.logger.log('info', 'M2ChildTrackingConnector', 'Imported M2 Master API configuration JSON.', {
      contractVersion: parsed.config.contractVersion,
      isPreview: parsed.endpointValidation?.isDevelopmentPreview,
    });
    this.notify();
    return parsed;
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 3: registerChildApp()
  // =========================================================================
  public async registerChildApp(endpointOverride?: string): Promise<
    ApiStructuredResponse<AppRegistrationRecord & { appSecret?: string }>
  > {
    const raw = endpointOverride !== undefined ? endpointOverride : this.endpoint;
    const check = this.validateEndpoint(raw);
    if (!check.valid) {
      const err = this.errors.createError(
        'VALIDATION',
        'INVALID_ENDPOINT',
        check.reason || 'Valid M2 Master HTTPS endpoint is required before registering Child App.'
      );
      return { success: false, statusCode: 400, error: err, latencyMs: 0, timestamp: Date.now(), attempts: 1 };
    }

    this.endpoint = check.normalizedEndpoint;
    this.apiConnector.setBaseEndpoint(check.normalizedEndpoint);

    const meta = this.resolveChildAppMetadata();
    const res = await this.enrollmentAdapter.registerChildApp({
      appId: meta.appId,
      appName: meta.appName,
      appVersion: meta.appVersion,
      environment: meta.environment,
      platform: meta.platform,
      installationId: meta.installationId,
      classification: this.identity.getApplicationClassification(),
      metadata: {
        connectorPackage: M2_UCTC_PACKAGE_ID,
        connectorVersion: M2_UCTC_VERSION,
        canonicalContract: CANONICAL_API_CONTRACT,
        environment: meta.environment,
        platform: meta.platform,
      },
    });

    if (!res.success) {
      this.lastError = res.error?.message || 'Child App registration failed.';
      this.statusMessage = this.lastError;
    } else {
      this.lastError = undefined;
      this.statusMessage = `Registered '${meta.appName}' (${res.data?.appCredentialId}) with M2 Master.`;
    }
    this.notify();
    return res;
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 4: validateM2Connection()
  // =========================================================================
  public async validateM2Connection(endpointOverride?: string): Promise<{
    success: boolean;
    status: ConnectorConnectionStatus;
    contractCompatible: boolean;
    serverContractVersion?: string;
    isDevelopmentPreview: boolean;
    latencyMs?: number;
    error?: string;
  }> {
    const raw = endpointOverride !== undefined ? endpointOverride : this.endpoint;
    const check = this.validateEndpoint(raw);
    if (!check.valid) {
      this.status = 'Connection Failed';
      this.contractCompatible = false;
      this.lastError = check.reason;
      this.statusMessage = check.reason || 'Invalid M2 Master API endpoint.';
      this.notify();
      return {
        success: false,
        status: this.status,
        contractCompatible: false,
        isDevelopmentPreview: check.isDevelopmentPreview,
        error: this.lastError,
      };
    }

    this.endpoint = check.normalizedEndpoint;
    this.apiConnector.setBaseEndpoint(check.normalizedEndpoint);

    const res = await this.apiConnector.connectAndVerifyHealth();
    this.lastLatencyMs = res.latencyMs;

    if (!res.success || !res.data?.operational) {
      const msg = res.error?.message || 'M2 Master Tracking API health verification failed.';
      this.status = 'Connection Failed';
      this.contractCompatible = false;
      this.lastError = msg;
      this.statusMessage = msg;
      this.notify();
      return {
        success: false,
        status: this.status,
        contractCompatible: false,
        isDevelopmentPreview: check.isDevelopmentPreview,
        latencyMs: res.latencyMs,
        error: msg,
      };
    }

    // Verify canonical 4.0.0-M2FT handshake or compatible contract version
    const meta = this.resolveChildAppMetadata();
    const handshakeRes = await this.apiConnector.verifyHandshake({
      contractVersion: CANONICAL_API_CONTRACT,
      connectorVersion: M2_UCTC_VERSION,
      appId: meta.appId,
      appName: meta.appName,
      appVersion: meta.appVersion,
      environment: meta.environment,
      platform: meta.platform,
      installationId: meta.installationId,
    });

    let detectedContract = res.data.contractVersion || res.data.apiVersion;
    if (handshakeRes.success && handshakeRes.data?.compatible) {
      detectedContract = handshakeRes.data.contractVersion || CANONICAL_API_CONTRACT;
    } else if (handshakeRes.statusCode !== 404 && !handshakeRes.success) {
      // Explicit contract incompatibility rejection from Father API
      const msg = handshakeRes.error?.message || 'Father API rejected 4.0.0-M2FT compatibility handshake.';
      this.status = 'Connection Failed';
      this.contractCompatible = false;
      this.lastError = msg;
      this.statusMessage = msg;
      this.notify();
      return {
        success: false,
        status: this.status,
        contractCompatible: false,
        serverContractVersion: detectedContract,
        isDevelopmentPreview: check.isDevelopmentPreview,
        latencyMs: res.latencyMs,
        error: msg,
      };
    }

    const compatible = isCompatibleFatherContract(detectedContract);
    this.serverContractVersion = detectedContract;
    this.contractCompatible = compatible;

    if (!compatible) {
      const msg = `Incompatible Father API contract '${detectedContract || 'unknown'}'. Expected '${CANONICAL_API_CONTRACT}'.`;
      this.status = 'Connection Failed';
      this.lastError = msg;
      this.statusMessage = msg;
      this.notify();
      return {
        success: false,
        status: this.status,
        contractCompatible: false,
        serverContractVersion: detectedContract,
        isDevelopmentPreview: check.isDevelopmentPreview,
        latencyMs: res.latencyMs,
        error: msg,
      };
    }

    this.lastError = undefined;
    const previewNote = check.isDevelopmentPreview
      ? ' (Preview/dev endpoint — verify HTTPS production URL before release)'
      : '';

    if (this.authAdapter.getValidAccessToken(0) && !this.savedState?.disconnected) {
      this.status = 'Connected';
      this.statusMessage = `Verified M2 Master API ${detectedContract} (${res.latencyMs}ms)${previewNote}.`;
    } else {
      this.status = 'Authorization Required';
      this.statusMessage = `Reachable (${detectedContract}, ${res.latencyMs}ms). Click "Connect to M2 Master" to authenticate${previewNote}.`;
    }

    this.notify();
    return {
      success: true,
      status: this.status,
      contractCompatible: true,
      serverContractVersion: detectedContract,
      isDevelopmentPreview: check.isDevelopmentPreview,
      latencyMs: res.latencyMs,
    };
  }

  public async testConnection(endpointOverride?: string): Promise<{
    success: boolean;
    status: ConnectorConnectionStatus;
    latencyMs?: number;
    error?: string;
  }> {
    const res = await this.validateM2Connection(endpointOverride);
    return {
      success: res.success,
      status: res.status,
      latencyMs: res.latencyMs,
      error: res.error,
    };
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 5: connectToM2Master()
  // NEVER automatically activates location tracking!
  // =========================================================================
  public async connectToM2Master(endpointOverride?: string): Promise<{
    success: boolean;
    status: ConnectorConnectionStatus;
    summary?: AuthorizedTrackingSummary;
    error?: string;
  }> {
    const validation = await this.validateM2Connection(endpointOverride);
    if (!validation.success) {
      return {
        success: false,
        status: validation.status,
        error: validation.error,
      };
    }

    this.status = 'Connecting';
    this.lastError = undefined;
    this.statusMessage = 'Connecting, registering Child App, and authenticating with M2 Master...';
    this.notify();

    // Register Child App identity if not registered under this endpoint/appId/installationId
    const meta = this.resolveChildAppMetadata();
    let appReg = this.enrollmentAdapter.getAppRegistration();
    if (!appReg || appReg.status !== 'active' || appReg.appId !== meta.appId) {
      const regRes = await this.registerChildApp(this.endpoint);
      if (!regRes.success || !regRes.data) {
        const msg = regRes.error?.message || 'M2 Master rejected Child App registration.';
        this.status =
          regRes.statusCode === 401 || regRes.statusCode === 403 ? 'Authorization Required' : 'Connection Failed';
        this.lastError = msg;
        this.statusMessage = msg;
        this.notify();
        return { success: false, status: this.status, error: msg };
      }
      appReg = this.enrollmentAdapter.getAppRegistration();
    }

    // Enroll device to obtain short-lived Bearer access token + refresh token
    const devRes = await this.enrollmentAdapter.enrollDevice({
      appId: appReg!.appId,
      deviceId: this.identity.getDeviceId() || this.enrollmentAdapter.getDeviceEnrollment()?.deviceId || undefined,
      platform: meta.platform,
      deviceLabel: `${meta.appName} (${meta.platform} · ${meta.environment})`,
      tenantId: this.importedConfig?.tenantId || this.identity.getTenantId(),
      familyId: this.importedConfig?.familyId || this.identity.getFamilyId(),
      childId: this.importedConfig?.childId || this.identity.getChildId(),
      guardianId: this.importedConfig?.guardianId || this.identity.getGuardianId(),
    });

    if (!devRes.success || !devRes.data?.tokens?.accessToken) {
      const msg = devRes.error?.message || 'Device authentication failed with M2 Master.';
      this.status =
        devRes.statusCode === 401 || devRes.statusCode === 403 ? 'Authorization Required' : 'Connection Failed';
      this.lastError = msg;
      this.statusMessage = msg;
      this.notify();
      return { success: false, status: this.status, error: msg };
    }

    const tokenBundle: AuthTokenBundle | null = this.authAdapter.getTokenBundle();
    if (!tokenBundle?.accessToken) {
      this.status = 'Authorization Required';
      this.statusMessage = 'M2 Master did not return an authenticated Bearer token.';
      this.notify();
      return { success: false, status: this.status, error: this.statusMessage };
    }

    // Sync connection status (tracking explicitly remains INACTIVE until consent & OS permission)
    await this.apiConnector
      .syncConnectionStatus({
        connectionState: 'connected',
        trackingActive: false,
        deviceStatus: 'online',
      })
      .catch(() => undefined);

    this.status = 'Connected';
    this.lastError = undefined;
    const pairing = this.enrollmentAdapter.getGuardianPairing();
    this.statusMessage =
      pairing?.status === 'active'
        ? 'Connected and paired with M2 Master. Tracking remains inactive until explicit consent & permission.'
        : 'Connected and authenticated. Complete Parent/Guardian pairing and grant consent before tracking.';

    this.writeSavedState({
      endpoint: this.endpoint,
      appId: appReg!.appId,
      appName: appReg!.appName,
      deviceId: devRes.data.device.deviceId,
      installationId: meta.installationId,
      contractVersion: this.serverContractVersion || CANONICAL_API_CONTRACT,
      disconnected: false,
      lastAuthenticatedAt: Date.now(),
      lastVerifiedAt: Date.now(),
      savedAt: Date.now(),
    });

    this.notify();
    return {
      success: true,
      status: this.status,
      summary: this.getAuthorizedSummary() || undefined,
    };
  }

  public saveConnection(endpointOverride?: string): {
    success: boolean;
    savedState?: ConnectorSavedState;
    error?: string;
  } {
    const raw = endpointOverride !== undefined ? endpointOverride : this.endpoint;
    const check = this.validateEndpoint(raw);
    if (!check.valid) {
      this.status = 'Connection Failed';
      this.lastError = check.reason;
      this.statusMessage = check.reason || 'Cannot save invalid endpoint.';
      this.notify();
      return { success: false, error: check.reason };
    }

    const appReg = this.enrollmentAdapter.getAppRegistration();
    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    if (!appReg || !devReg || !this.authAdapter.getValidAccessToken(0)) {
      return {
        success: false,
        error: 'Authenticate with M2 Master first ("Connect to M2 Master") before saving verified connection.',
      };
    }

    this.endpoint = check.normalizedEndpoint;
    const state: ConnectorSavedState = {
      endpoint: this.endpoint,
      appId: appReg.appId,
      appName: appReg.appName,
      deviceId: devReg.deviceId,
      installationId: this.installationId,
      contractVersion: this.serverContractVersion || CANONICAL_API_CONTRACT,
      disconnected: this.status === 'Disconnected',
      lastAuthenticatedAt: this.savedState?.lastAuthenticatedAt || Date.now(),
      lastVerifiedAt: Date.now(),
      lastSyncedAt: this.syncEngine.getStatus().lastSuccessfulSyncAt,
      savedAt: Date.now(),
    };
    this.writeSavedState(state);
    this.statusMessage = 'Verified connection configuration saved.';
    this.notify();
    return { success: true, savedState: state };
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 6: disconnectFromM2Master()
  // =========================================================================
  public async disconnectFromM2Master(): Promise<void> {
    if (this.authAdapter.getValidAccessToken(0)) {
      await this.apiConnector
        .syncConnectionStatus({
          connectionState: 'disconnected',
          trackingActive: false,
          deviceStatus: 'offline',
        })
        .catch(() => undefined);
    }
    this.disconnect();
  }

  public disconnect(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.apiConnector.disconnect();
    this.status = 'Disconnected';
    this.statusMessage = 'Disconnected from M2 Master Tracking API.';
    if (this.endpoint) {
      this.writeSavedState({
        endpoint: this.endpoint,
        appId: this.enrollmentAdapter.getAppRegistration()?.appId || '',
        appName: this.identity.getApplicationName(),
        deviceId: this.enrollmentAdapter.getDeviceEnrollment()?.deviceId || '',
        installationId: this.installationId,
        contractVersion: this.serverContractVersion,
        disconnected: true,
        lastAuthenticatedAt: this.savedState?.lastAuthenticatedAt,
        lastVerifiedAt: this.savedState?.lastVerifiedAt,
        savedAt: Date.now(),
      });
    }
    this.notify();
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 7: getM2ConnectionStatus()
  // =========================================================================
  public getM2ConnectionStatus(): M2ConnectionStatusReport {
    const snap = this.getSnapshot();
    const pairing = snap.guardianPairing;
    const perm = snap.permission;
    return {
      connectorPackage: M2_UCTC_PACKAGE_ID,
      connectorVersion: M2_UCTC_VERSION,
      canonicalContract: CANONICAL_API_CONTRACT,
      status: snap.status,
      endpoint: snap.endpoint,
      isDevelopmentPreviewEndpoint: snap.isDevelopmentPreviewEndpoint,
      contractCompatible: snap.contractCompatible,
      registered: Boolean(snap.appRegistration && snap.appRegistration.status === 'active'),
      authenticated: snap.tokenValid && snap.status === 'Connected',
      pairingActive: Boolean(pairing && pairing.status === 'active' && pairing.consentGranted),
      explicitConsentGranted: perm.explicitConsentGranted && perm.userNotificationShown,
      osPermissionGranted: perm.foregroundAllowed || perm.backgroundAllowed,
      trackingActive: snap.locationSharingActive,
      metadata: snap.metadata,
      permission: perm,
      syncStatus: snap.syncStatus,
      statusMessage: snap.statusMessage,
    };
  }

  // =========================================================================
  // Guardian Pairing Client (Step 4 of 7-step authorization sequence)
  // =========================================================================
  public async completeGuardianPairing(params: {
    tenantId?: string;
    familyId: string;
    guardianId: string;
    childId: string;
    explicitConsent: boolean;
    mode?: TrackingMode;
  }): Promise<ApiStructuredResponse<{ pairing: GuardianPairingRecord; tokens: AuthTokenBundle }>> {
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    if (!appReg || !devReg || this.status !== 'Connected') {
      const err = this.errors.createError('AUTH', 'NOT_CONNECTED', 'Connect to M2 Master before pairing.');
      return { success: false, statusCode: 401, error: err, latencyMs: 0, timestamp: Date.now(), attempts: 1 };
    }

    const mode = params.mode || this.trackingMode;
    const res = await this.enrollmentAdapter.authorizeGuardianPairing({
      appId: appReg.appId,
      deviceId: devReg.deviceId,
      tenantId: params.tenantId || this.importedConfig?.tenantId || this.identity.getTenantId(),
      familyId: params.familyId,
      guardianId: params.guardianId,
      guardianRole: this.identity.getGuardianRole(),
      childId: params.childId,
      consentGranted: params.explicitConsent,
      consentScope: [mode],
      retentionDays: this.retentionDays,
    });

    if (res.success && res.data?.pairing) {
      this.trackingMode = mode;
      this.retentionDays = res.data.pairing.retentionDays;
      this.statusMessage = 'Parent/Guardian paired and authorized with M2 Master.';
    } else if (res.statusCode === 401 || res.statusCode === 403) {
      if (res.error?.code === 'OWNERSHIP_BOUNDARY_VIOLATION') {
        this.lastError = res.error.message;
      } else {
        this.status = 'Authorization Required';
      }
    }
    this.notify();
    return res;
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 8: requestTrackingPermission()
  // =========================================================================
  public async requestTrackingPermission(options: {
    explicitUserConsent: boolean;
    notificationAcknowledged: boolean;
    mode?: TrackingMode;
  }): Promise<{
    granted: boolean;
    permission: PermissionSnapshot;
    error?: string;
  }> {
    const mode = options.mode || this.trackingMode;
    const perm = await this.permissionManager.requestPermission({
      requestedMode: mode,
      explicitUserConsent: options.explicitUserConsent,
      notificationAcknowledged: options.notificationAcknowledged,
    });
    const granted = this.permissionManager.canTrack(mode);
    if (!granted) {
      this.notify();
      return { granted: false, permission: perm, error: perm.rationale };
    }
    this.trackingMode = mode;
    this.notify();
    return { granted: true, permission: perm };
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 9: startAuthorizedTracking()
  // Enforces full 7-step authorization sequence before activating tracking!
  // =========================================================================
  public async startAuthorizedTracking(options?: {
    explicitUserConsent?: boolean;
    notificationAcknowledged?: boolean;
    mode?: TrackingMode;
    periodicIntervalSeconds?: number;
  }): Promise<{
    started: boolean;
    permission: PermissionSnapshot;
    error?: string;
  }> {
    // 1. Registered Child App
    const appReg = this.enrollmentAdapter.getAppRegistration();
    if (!appReg || appReg.status !== 'active') {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Step 1 required: Child App must be registered with M2 Master.',
      };
    }

    // 2. Validated Father API & 3. Authenticated Child App
    if (this.status !== 'Connected' || !this.authAdapter.getValidAccessToken(0)) {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Steps 2–3 required: Validate and connect to M2 Master with a valid Bearer token first.',
      };
    }

    // 4. Verified Parent/Guardian Pairing
    const pairing = this.enrollmentAdapter.getGuardianPairing();
    if (!pairing || pairing.status !== 'active' || !pairing.consentGranted) {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Step 4 required: Complete authorized Parent/Guardian pairing before tracking.',
      };
    }

    // 5. Explicit tracking consent & 6. OS location permission
    const mode = options?.mode || this.trackingMode;
    if (options && (options.explicitUserConsent !== undefined || options.notificationAcknowledged !== undefined)) {
      const permRes = await this.requestTrackingPermission({
        explicitUserConsent: Boolean(options.explicitUserConsent),
        notificationAcknowledged: Boolean(options.notificationAcknowledged),
        mode,
      });
      if (!permRes.granted) {
        return { started: false, permission: permRes.permission, error: permRes.error };
      }
    }

    if (!this.permissionManager.canTrack(mode)) {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Steps 5–6 required: Explicit tracking consent and OS location permission must be granted.',
      };
    }

    // 7. Activate tracking ONLY after all required authorizations are confirmed
    this.trackingMode = mode;
    if (options?.periodicIntervalSeconds && options.periodicIntervalSeconds >= 5) {
      this.locationAdapter.startPeriodicCapture(options.periodicIntervalSeconds, mode, async () => {
        await this.synchronizeTrackingData();
      });
    } else {
      this.locationAdapter.setSharingActiveFlag(true);
    }

    await this.apiConnector
      .syncConnectionStatus({
        connectionState: 'tracking_active',
        trackingActive: true,
        deviceStatus: 'online',
      })
      .catch(() => undefined);

    this.statusMessage = 'Authorized location tracking active.';
    this.notify();
    return { started: true, permission: this.permissionManager.getSnapshot() };
  }

  public async enableLocationSharing(options: {
    explicitUserConsent: boolean;
    notificationAcknowledged: boolean;
    mode?: TrackingMode;
  }): Promise<{
    enabled: boolean;
    permission: PermissionSnapshot;
    error?: string;
  }> {
    if (this.status !== 'Connected') {
      return {
        enabled: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Connect to M2 Master before enabling location sharing.',
      };
    }

    const pairing = this.enrollmentAdapter.getGuardianPairing();
    if (!pairing || pairing.status !== 'active' || !pairing.consentGranted) {
      return {
        enabled: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Complete Parent/Guardian pairing before activating location sharing.',
      };
    }

    const mode = options.mode || this.trackingMode;
    const permRes = await this.requestTrackingPermission({
      explicitUserConsent: options.explicitUserConsent,
      notificationAcknowledged: options.notificationAcknowledged,
      mode,
    });
    if (!permRes.granted) {
      return { enabled: false, permission: permRes.permission, error: permRes.error };
    }

    const started = await this.startAuthorizedTracking({ mode });
    return { enabled: started.started, permission: started.permission, error: started.error };
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 10: stopTracking()
  // =========================================================================
  public async stopTracking(): Promise<void> {
    this.disableLocationSharing();
    if (this.status === 'Connected' && this.authAdapter.getValidAccessToken(0)) {
      await this.apiConnector
        .syncConnectionStatus({
          connectionState: 'tracking_paused',
          trackingActive: false,
          deviceStatus: 'online',
        })
        .catch(() => undefined);
    }
    this.statusMessage = 'Location tracking stopped.';
    this.notify();
  }

  public disableLocationSharing(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.notify();
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 11: synchronizeTrackingData()
  // =========================================================================
  public async synchronizeTrackingData(): Promise<{
    fix?: LocationFix;
    synced: boolean;
    queuedOffline: boolean;
    flushedOfflineCount?: number;
    error?: string;
  }> {
    if (this.status !== 'Connected') {
      return { synced: false, queuedOffline: false, error: 'Not connected to M2 Master.' };
    }
    if (!this.locationAdapter.isSharingActive() || !this.permissionManager.canTrack(this.trackingMode)) {
      return {
        synced: false,
        queuedOffline: false,
        error: 'Tracking is not authorized/active. Grant consent and start authorized tracking first.',
      };
    }

    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    try {
      const captured = await this.locationAdapter.captureCurrentLocation(
        this.trackingMode,
        this.apiConnector.getConnectivity()
      );
      const fix: LocationFix = {
        ...captured,
        deviceId: devReg?.deviceId,
        eventId: `evt_${captured.timestamp.toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      };
      const syncRes = await this.syncEngine.syncLocation(fix);
      if (!syncRes.synced && syncRes.error?.toLowerCase().includes('revoked')) {
        this.status = 'Authorization Required';
      }
      this.notify();
      return { fix, ...syncRes };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.notify();
      return { synced: false, queuedOffline: false, error: msg };
    }
  }

  public async syncCurrentLocation(): Promise<{
    fix?: LocationFix;
    synced: boolean;
    queuedOffline: boolean;
    error?: string;
  }> {
    return this.synchronizeTrackingData();
  }

  public async flushOfflineQueue() {
    const res = await this.syncEngine.flushOfflineQueue();
    this.notify();
    return res;
  }

  // =========================================================================
  // M2-UCTC v1.0.0 Capability 12: revokeM2Authorization()
  // =========================================================================
  public async revokeM2Authorization(): Promise<ApiStructuredResponse<{ revokedCount: number }>> {
    return this.revokeAuthorization();
  }

  public async revokeAuthorization(): Promise<ApiStructuredResponse<{ revokedCount: number }>> {
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    const res = await this.enrollmentAdapter.revokeAuthorization({ revokeApp: false });
    this.status = 'Authorization Required';
    this.statusMessage = 'Authorization and device credentials revoked. Reconnect to re-authorize.';
    if (this.endpoint) {
      this.writeSavedState({
        endpoint: this.endpoint,
        appId: this.enrollmentAdapter.getAppRegistration()?.appId || '',
        appName: this.identity.getApplicationName(),
        deviceId: '',
        installationId: this.installationId,
        contractVersion: this.serverContractVersion,
        disconnected: false,
        savedAt: Date.now(),
      });
    }
    this.notify();
    return res;
  }

  public getAuthorizedSummary(): AuthorizedTrackingSummary | null {
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    if (!appReg || !devReg) return null;
    const pairing = this.enrollmentAdapter.getGuardianPairing();
    return {
      appId: appReg.appId,
      appName: appReg.appName,
      appCredentialId: appReg.appCredentialId,
      deviceId: devReg.deviceId,
      platform: devReg.platform,
      trackingMode: this.trackingMode,
      retentionDays: pairing?.retentionDays ?? this.retentionDays,
      pairingId: pairing?.pairingId,
      pairingActive: Boolean(pairing && pairing.status === 'active' && pairing.consentGranted),
      instructions:
        pairing?.status === 'active'
          ? 'Pairing verified. Grant explicit location consent when ready to activate tracking.'
          : 'Enrollment verified. Complete Parent/Guardian pairing before activating location tracking.',
    };
  }

  public getTokenBundle(): AuthTokenBundle | null {
    return this.authAdapter.getTokenBundle();
  }

  public getSnapshot(): ConnectorStateSnapshot {
    const tokenBundle = this.authAdapter.getTokenBundle();
    const endpointCheck = this.endpoint ? this.validateEndpoint(this.endpoint) : null;
    return {
      internalId: this.internalId,
      displayName: this.displayName,
      version: this.version,
      connectorPackage: this.connectorPackage,
      connectorVersion: this.connectorVersion,
      canonicalContract: this.canonicalContract,
      status: this.status,
      endpoint: this.endpoint,
      isDevelopmentPreviewEndpoint: Boolean(endpointCheck?.isDevelopmentPreview),
      contractCompatible: this.contractCompatible,
      serverContractVersion: this.serverContractVersion,
      statusMessage: this.statusMessage,
      lastLatencyMs: this.lastLatencyMs,
      lastError: this.lastError,
      metadata: this.resolveChildAppMetadata(),
      importedConfig: this.importedConfig,
      appRegistration: this.enrollmentAdapter.getAppRegistration(),
      deviceEnrollment: this.enrollmentAdapter.getDeviceEnrollment(),
      guardianPairing: this.enrollmentAdapter.getGuardianPairing(),
      authorizedSummary: this.getAuthorizedSummary(),
      permission: this.permissionManager.getSnapshot(),
      locationSharingActive: this.locationAdapter.isSharingActive(),
      lastKnownLocation: this.locationAdapter.getLastKnownLocation(),
      syncStatus: this.syncEngine.getStatus(),
      tokenValid: Boolean(this.authAdapter.getValidAccessToken(0)),
      tokenExpiresAt: tokenBundle?.expiresAt,
    };
  }

  public destroy(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.listeners.clear();
  }
}

export function createM2ChildTrackingConnector(
  options: M2ChildTrackingConnectorOptions = {}
): M2ChildTrackingConnector {
  return new M2ChildTrackingConnector(options);
}
