/**
 * M2 Universal Child Tracking Connector (M2-UCTC v1.1.0)
 * Internal ID: m2ChildTrackingConnector
 * Display Name: M2 Child Tracking
 * Canonical Father API Contract: 4.0.0-M2FT
 * Father Dashboard Compatibility: v2.0
 *
 * Lightweight, portable client connector for Child Applications
 * (M2 Schools, M2 Hotels, M2 AI Intelligence, and future authorized Child Apps).
 * Provides:
 * - Complete Child App Identity & Registration metadata + registration validation
 * - Automatic Heartbeat & server-verified Online Status (independent of GPS tracking)
 * - Authorized Location Telemetry with explicit LOCATION UNAVAILABLE / LAST KNOWN LOCATION states
 * - Secure Signed Remote Lifecycle Commands (DISCONNECT, RECONNECT, DEREGISTER) with replay protection
 * - Canonical 12-state lifecycle synchronization separating Connection vs Tracking Authorization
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
  DEFAULT_API_IDENTIFIER,
  FATHER_DASHBOARD_VERSION,
  M2_UCTC_PACKAGE_ID,
  M2_UCTC_VERSION,
  type AuthorizedTrackingSummary,
  type CanonicalConnectionState,
  type CanonicalTrackingState,
  type ChildAppEnvironment,
  type ChildAppIdentityAdapter,
  type ChildAppMetadata,
  type ConfigImportResult,
  type ConnectorConnectionStatus,
  type ConnectorSavedState,
  type DiagnosticEventEntry,
  type EndpointValidationResult,
  type HeartbeatStatusSnapshot,
  type ImportedM2Configuration,
  type LocationAvailabilityStatus,
  type LocationTelemetryStatus,
  type M2ChildTrackingConnectorOptions,
  type M2ConnectionStatusReport,
  type RemoteCommandProcessResult,
  type RemoteLifecycleCommand,
} from './contracts.js';
import { hmacSha256Hex, sha256Hex, timingSafeHexEqual } from './cryptoHelper.js';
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
  readonly fatherDashboardVersion: typeof FATHER_DASHBOARD_VERSION;
  readonly canonicalContract: typeof CANONICAL_API_CONTRACT;
  readonly status: ConnectorConnectionStatus;
  readonly canonicalConnectionState: CanonicalConnectionState;
  readonly canonicalTrackingState: CanonicalTrackingState;
  readonly endpoint: string;
  readonly isDevelopmentPreviewEndpoint: boolean;
  readonly contractCompatible: boolean;
  readonly serverContractVersion?: string;
  readonly registrationRevoked: boolean;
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
  readonly currentLocation: LocationFix | null;
  readonly lastKnownLocation: LocationFix | null;
  readonly locationTelemetry: LocationTelemetryStatus;
  readonly heartbeat: HeartbeatStatusSnapshot;
  readonly syncStatus: SyncStatusSnapshot;
  readonly tokenValid: boolean;
  readonly tokenExpiresAt?: number;
  readonly diagnosticLogs: readonly DiagnosticEventEntry[];
}

const SAVED_STATE_KEY = 'm2_child_tracking_connector_state_v2';
const INSTALLATION_ID_KEY = 'm2_uctc_installation_id_v1';
const IMPORTED_CONFIG_KEY = 'm2_uctc_imported_config_v1';
const COMMAND_REPLAY_KEY = 'm2_uctc_command_replay_v1';

const DEFAULT_CAPABILITIES = [
  'registration',
  'authentication',
  'heartbeat',
  'location_telemetry',
  'remote_lifecycle',
  'signed_command_verification',
] as const;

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
  public readonly fatherDashboardVersion = FATHER_DASHBOARD_VERSION;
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
  private readonly capabilities: readonly string[];
  private readonly autoStartHeartbeat: boolean;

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
  private registrationRevoked = false;

  // Heartbeat & Online state
  private heartbeatIntervalMs: number;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private heartbeatInFlight = false;
  private networkOnline = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  private lastHeartbeatAttemptAt?: number;
  private lastHeartbeatSuccessAt?: number;
  private lastOnlineAt?: number;
  private consecutiveHeartbeatFailures = 0;
  private lastHeartbeatId?: string;
  private lastHeartbeatError?: string;

  // Location telemetry honesty tracking
  private currentLocation: LocationFix | null = null;
  private lastCaptureError?: string;
  private lastCapturedAt?: number;

  // Replay cache & local diagnostic log ring buffer
  private seenCommandIds = new Set<string>();
  private seenCommandNonces = new Set<string>();
  private readonly diagnosticLogs: DiagnosticEventEntry[] = [];
  private readonly listeners = new Set<(snapshot: ConnectorStateSnapshot) => void>();

  private onlineEventListener?: () => void;
  private offlineEventListener?: () => void;

  constructor(options: M2ChildTrackingConnectorOptions = {}) {
    this.identity = options.identityAdapter || {
      getApplicationId: () => '',
      getApplicationName: () =>
        typeof document !== 'undefined' && document.title ? document.title : 'M2 Intelligence AI',
      getApplicationVersion: () => '2.3.0',
      getApplicationClassification: () => 'ai_companion',
      getApiIdentifier: () => DEFAULT_API_IDENTIFIER,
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
    this.heartbeatIntervalMs = Math.max(50, options.heartbeatIntervalMs ?? 30000);
    this.autoStartHeartbeat = options.autoStartHeartbeat ?? true;
    this.capabilities = options.capabilities || DEFAULT_CAPABILITIES;

    this.errors = new ErrorHandlingService();
    this.logger = new LoggingDiagnosticsService(80);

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

    this.loadCommandReplayCache();
    this.savedState = this.readSavedState();
    this.importedConfig = this.readImportedConfig();
    this.endpoint = this.savedState?.endpoint || this.importedConfig?.apiEndpoint || options.defaultEndpoint || '';
    this.lastHeartbeatSuccessAt = this.savedState?.lastHeartbeatAt;
    this.lastOnlineAt = this.savedState?.lastOnlineAt;
    this.registrationRevoked = Boolean(this.savedState?.registrationRevoked);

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

    this.attachNetworkListeners();
    this.reconcileStatusFromStoredState();
  }

  private attachNetworkListeners(): void {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    this.onlineEventListener = () => {
      void this.setNetworkOnline(true);
    };
    this.offlineEventListener = () => {
      void this.setNetworkOnline(false);
    };
    window.addEventListener('online', this.onlineEventListener);
    window.addEventListener('offline', this.offlineEventListener);
  }

  private detachNetworkListeners(): void {
    if (typeof window === 'undefined' || typeof window.removeEventListener !== 'function') return;
    if (this.onlineEventListener) window.removeEventListener('online', this.onlineEventListener);
    if (this.offlineEventListener) window.removeEventListener('offline', this.offlineEventListener);
  }

  private pushDiagnostic(
    level: DiagnosticEventEntry['level'],
    category: DiagnosticEventEntry['category'],
    message: string,
    detail?: Record<string, unknown>
  ): void {
    this.diagnosticLogs.push({
      id: generateUniqueId('diag'),
      timestamp: Date.now(),
      level,
      category,
      message,
      detail,
    });
    if (this.diagnosticLogs.length > 60) {
      this.diagnosticLogs.shift();
    }
  }

  private loadCommandReplayCache(): void {
    try {
      const raw = this.storage.getItem(COMMAND_REPLAY_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { ids?: string[]; nonces?: string[] };
      if (Array.isArray(parsed.ids)) this.seenCommandIds = new Set(parsed.ids);
      if (Array.isArray(parsed.nonces)) this.seenCommandNonces = new Set(parsed.nonces);
    } catch {
      // ignore corrupted replay cache
    }
  }

  private persistCommandReplayCache(): void {
    const ids = Array.from(this.seenCommandIds).slice(-200);
    const nonces = Array.from(this.seenCommandNonces).slice(-200);
    this.storage.setItem(COMMAND_REPLAY_KEY, JSON.stringify({ ids, nonces }));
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
      apiIdentifier:
        this.identity.getApiIdentifier?.() ||
        this.importedConfig?.apiIdentifier ||
        appReg?.apiIdentifier ||
        DEFAULT_API_IDENTIFIER,
      contractVersion: this.serverContractVersion || appReg?.contractVersion || CANONICAL_API_CONTRACT,
      registrationId: appReg?.registrationId || this.savedState?.registrationId,
      registeredAt: appReg?.registeredAt || appReg?.createdAt,
      environment: this.identity.getEnvironment?.() || detectRuntimeEnvironment(),
      platform: this.identity.getPlatform() || detectRuntimePlatform(),
      installationId: this.installationId,
      capabilities: this.capabilities,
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
    const appReg = this.enrollmentAdapter.getAppRegistration();
    if (
      this.registrationRevoked ||
      this.savedState?.registrationRevoked ||
      appReg?.status === 'revoked' ||
      appReg?.status === 'deleted'
    ) {
      this.registrationRevoked = true;
      this.status = 'Registration Revoked';
      this.statusMessage =
        'REGISTRATION REVOKED: This Child App connection was deleted/revoked. Start a fresh registration to reconnect.';
      return;
    }

    if (!this.savedState || !this.savedState.endpoint) {
      this.status = 'Not Connected';
      this.statusMessage = 'Not connected. Configure M2 Master Father Tracking API via Option A or Option B.';
      return;
    }

    if (this.savedState.disconnected) {
      this.status = 'Disconnected';
      this.statusMessage = 'Disconnected from M2 Master Tracking API. Registration & consent records preserved.';
      return;
    }

    const hasApp = Boolean(appReg?.status === 'active');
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
  // Canonical Status Computations (Section 7 — All 12 States + Honest Telemetry)
  // =========================================================================
  public getCanonicalConnectionState(): CanonicalConnectionState {
    const appReg = this.enrollmentAdapter.getAppRegistration();
    if (
      this.registrationRevoked ||
      this.status === 'Registration Revoked' ||
      appReg?.status === 'revoked' ||
      appReg?.status === 'deleted'
    ) {
      return 'REGISTRATION REVOKED';
    }
    if (!this.endpoint && !this.savedState?.endpoint) {
      return 'NOT CONFIGURED';
    }
    if (this.status === 'Disconnected') return 'DISCONNECTED';
    if (this.status === 'Connection Failed') return 'CONNECTION FAILED';
    if (this.status === 'Connecting') return 'CONNECTING';
    if (this.status === 'Authorization Required') return 'AUTHORIZATION REQUIRED';
    if (this.status === 'Connected') {
      if (!this.networkOnline || this.consecutiveHeartbeatFailures >= 2 || this.apiConnector.getConnectivity() === 'offline') {
        return 'OFFLINE';
      }
      if (this.lastOnlineAt || this.lastHeartbeatSuccessAt) {
        return 'ONLINE';
      }
      return 'CONNECTED';
    }
    if (appReg?.status === 'active') return 'REGISTERED';
    return 'NOT CONFIGURED';
  }

  public getCanonicalTrackingState(): CanonicalTrackingState {
    if (this.locationAdapter.isSharingActive() && this.permissionManager.canTrack(this.trackingMode)) {
      return 'TRACKING ACTIVE';
    }
    const pairing = this.enrollmentAdapter.getGuardianPairing();
    const perm = this.permissionManager.getSnapshot();
    const hasPairing = Boolean(pairing && pairing.status === 'active' && pairing.consentGranted);
    const hasConsent = perm.explicitConsentGranted && perm.userNotificationShown && (perm.foregroundAllowed || perm.backgroundAllowed);
    if (this.status !== 'Connected' || !hasPairing || !hasConsent) {
      return this.status === 'Connected' && hasPairing && !hasConsent
        ? 'AUTHORIZATION REQUIRED'
        : this.status === 'Connected' && !hasPairing
        ? 'AUTHORIZATION REQUIRED'
        : 'TRACKING INACTIVE';
    }
    return 'TRACKING INACTIVE';
  }

  public getLocationTelemetryStatus(): LocationTelemetryStatus {
    const perm = this.permissionManager.getSnapshot();
    const lastKnown = this.locationAdapter.getLastKnownLocation();
    const sharing = this.locationAdapter.isSharingActive();
    const trackingState = this.getCanonicalTrackingState();

    let availability: LocationAvailabilityStatus = 'NOT ACTIVE';
    if (perm.status === 'denied' || perm.status === 'restricted') {
      availability = 'PERMISSION DENIED';
    } else if (sharing) {
      if (this.lastCaptureError) {
        availability = lastKnown ? 'LAST KNOWN LOCATION' : 'LOCATION UNAVAILABLE';
      } else if (this.currentLocation) {
        availability = 'LIVE';
      } else {
        availability = lastKnown ? 'LAST KNOWN LOCATION' : 'LOCATION UNAVAILABLE';
      }
    } else if (lastKnown && this.lastCaptureError) {
      availability = 'LAST KNOWN LOCATION';
    }

    return {
      availability,
      currentLocation: this.currentLocation,
      lastKnownLocation: lastKnown,
      permissionStatus: perm.status,
      trackingState,
      lastCapturedAt: this.lastCapturedAt,
      lastSyncedAt: this.syncEngine.getStatus().lastSuccessfulSyncAt,
      unavailableReason: this.lastCaptureError,
    };
  }

  public getHeartbeatStatus(): HeartbeatStatusSnapshot {
    const isOffline =
      !this.networkOnline ||
      this.status === 'Disconnected' ||
      this.status === 'Registration Revoked' ||
      this.consecutiveHeartbeatFailures >= 2 ||
      this.apiConnector.getConnectivity() === 'offline';

    return {
      running: this.heartbeatTimer !== null,
      intervalMs: this.heartbeatIntervalMs,
      lastHeartbeatAttemptAt: this.lastHeartbeatAttemptAt,
      lastHeartbeatSuccessAt: this.lastHeartbeatSuccessAt,
      lastOnlineAt: this.lastOnlineAt,
      consecutiveFailures: this.consecutiveHeartbeatFailures,
      deviceStatus: this.status === 'Connected' && !isOffline ? 'online' : 'offline',
      lastHeartbeatId: this.lastHeartbeatId,
      lastError: this.lastHeartbeatError,
    };
  }

  // =========================================================================
  // M2-UCTC Capability 1: initializeM2Tracking()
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
   * Never reports 'Connected' when Registration Revoked or Disconnected or without valid auth.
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

    const appReg = this.enrollmentAdapter.getAppRegistration();
    if (
      this.registrationRevoked ||
      this.savedState?.registrationRevoked ||
      appReg?.status === 'revoked' ||
      appReg?.status === 'deleted'
    ) {
      this.enforceLocalRegistrationRevoked('Registration was revoked. Fresh registration is required.');
      return this.getSnapshot();
    }

    if (!this.savedState || !this.savedState.endpoint) {
      this.status = 'Not Connected';
      this.statusMessage = 'Enter your authorized M2 Master Father Tracking API Endpoint or import JSON config.';
      this.notify();
      return this.getSnapshot();
    }

    if (this.savedState.disconnected) {
      this.status = 'Disconnected';
      this.statusMessage = 'Disconnected from M2 Master Tracking API. Registration & consent preserved.';
      this.notify();
      return this.getSnapshot();
    }

    // Verify registration status against Father API if online
    if (appReg?.appId && this.networkOnline) {
      const val = await this.validateChildAppRegistration();
      if (val.revoked) {
        return this.getSnapshot();
      }
    }

    const validToken = this.authAdapter.getValidAccessToken(0);
    if (validToken && this.enrollmentAdapter.getAppRegistration()?.status === 'active') {
      this.status = 'Connected';
      this.statusMessage = 'Connected to M2 Master Tracking Service.';
      if (this.autoStartHeartbeat) {
        this.startHeartbeat();
      }
      this.notify();
      return this.getSnapshot();
    }

    if (this.authAdapter.getRefreshToken()) {
      const refreshed = await this.apiConnector.refreshTokens();
      if (refreshed.success) {
        this.status = 'Connected';
        this.statusMessage = 'Session restored with refreshed M2 Master token.';
        if (this.autoStartHeartbeat) {
          this.startHeartbeat();
        }
        this.notify();
        return this.getSnapshot();
      }
      if (refreshed.error?.code === 'REGISTRATION_REVOKED') {
        this.enforceLocalRegistrationRevoked(refreshed.error.message);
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
    this.lastCaptureError = undefined;
  }

  // =========================================================================
  // Network Offline / Recovery Control
  // =========================================================================
  public async setNetworkOnline(online: boolean): Promise<void> {
    const wasOffline = !this.networkOnline;
    this.networkOnline = online;

    if (!online) {
      this.lastHeartbeatError = 'Network connection lost.';
      this.pushDiagnostic('warn', 'connection', 'Device transitioned OFFLINE; preserving tracking & sync queue.');
      this.notify();
      return;
    }

    if (wasOffline && this.status === 'Connected' && !this.registrationRevoked) {
      this.lastHeartbeatError = undefined;
      this.consecutiveHeartbeatFailures = 0;
      this.pushDiagnostic('info', 'connection', 'Network connectivity restored; triggering heartbeat and offline sync.');
      await this.sendHeartbeat();
      await this.flushOfflineQueue();
    }
    this.notify();
  }

  // =========================================================================
  // M2-UCTC Capability 2: importM2TrackingConfiguration() (Option B)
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
    if (!this.registrationRevoked) {
      this.status = 'Authorization Required';
      this.statusMessage = parsed.endpointValidation?.isDevelopmentPreview
        ? `Imported configuration (${parsed.config.contractVersion}). Warning: development/preview endpoint detected — do not use for production.`
        : `Imported configuration (${parsed.config.contractVersion}). Click "Connect to M2 Master" to authenticate.`;
    }

    this.pushDiagnostic('info', 'connection', 'Imported M2 Master API configuration JSON.', {
      contractVersion: parsed.config.contractVersion,
      isPreview: parsed.endpointValidation?.isDevelopmentPreview,
    });
    this.notify();
    return parsed;
  }

  // =========================================================================
  // M2-UCTC Capability 3: registerChildApp() & validateChildAppRegistration()
  // =========================================================================
  public async registerChildApp(
    endpointOverride?: string,
    options?: { freshRegistration?: boolean }
  ): Promise<ApiStructuredResponse<AppRegistrationRecord & { appSecret?: string }>> {
    if (this.registrationRevoked && !options?.freshRegistration) {
      const err = this.errors.createError(
        'AUTH',
        'REGISTRATION_REVOKED',
        'Registration was permanently revoked. Call startFreshRegistration() to register cleanly.'
      );
      return { success: false, statusCode: 403, error: err, latencyMs: 0, timestamp: Date.now(), attempts: 1 };
    }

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
      registrationId: options?.freshRegistration ? undefined : meta.registrationId,
      appName: meta.appName,
      appVersion: meta.appVersion,
      apiIdentifier: meta.apiIdentifier,
      contractVersion: CANONICAL_API_CONTRACT,
      capabilities: meta.capabilities,
      environment: meta.environment,
      platform: meta.platform,
      installationId: meta.installationId,
      classification: this.identity.getApplicationClassification(),
      freshRegistration: options?.freshRegistration,
      metadata: {
        connectorPackage: M2_UCTC_PACKAGE_ID,
        connectorVersion: M2_UCTC_VERSION,
        canonicalContract: CANONICAL_API_CONTRACT,
        fatherDashboardVersion: FATHER_DASHBOARD_VERSION,
        environment: meta.environment,
        platform: meta.platform,
      },
    });

    if (!res.success) {
      if (res.error?.code === 'REGISTRATION_REVOKED') {
        this.enforceLocalRegistrationRevoked(res.error.message);
      } else {
        this.lastError = res.error?.message || 'Child App registration failed.';
        this.statusMessage = this.lastError;
      }
    } else {
      this.registrationRevoked = false;
      this.lastError = undefined;
      this.statusMessage = `Registered '${meta.appName}' (${res.data?.registrationId || res.data?.appCredentialId}) with M2 Master.`;
      this.pushDiagnostic('info', 'registration', `Registered app '${meta.appId}' (${res.data?.registrationId}).`);
    }
    this.notify();
    return res;
  }

  public async startFreshRegistration(endpointOverride?: string): Promise<{
    success: boolean;
    status: ConnectorConnectionStatus;
    summary?: AuthorizedTrackingSummary;
    error?: string;
  }> {
    this.stopHeartbeat();
    this.locationAdapter.stopPeriodicCapture();
    this.enrollmentAdapter.resetLocalEnrollment();
    this.registrationRevoked = false;
    this.lastError = undefined;
    if (this.savedState) {
      this.writeSavedState({
        ...this.savedState,
        registrationId: undefined,
        registrationRevoked: false,
        disconnected: false,
        savedAt: Date.now(),
      });
    }
    const targetEndpoint = endpointOverride ?? this.endpoint;
    const reg = await this.registerChildApp(targetEndpoint, { freshRegistration: true });
    if (!reg.success) {
      return { success: false, status: this.status, error: reg.error?.message };
    }
    return this.connectToM2Master(targetEndpoint);
  }

  public async validateChildAppRegistration(): Promise<{
    valid: boolean;
    revoked: boolean;
    status?: string;
    error?: string;
  }> {
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const meta = this.resolveChildAppMetadata();
    if (!appReg?.appId && !meta.appId) {
      return { valid: false, revoked: false, error: 'Child App is not registered locally.' };
    }
    const res = await this.apiConnector.validateRegistration({
      appId: appReg?.appId || meta.appId,
      registrationId: appReg?.registrationId || meta.registrationId,
      installationId: meta.installationId,
    });
    if (res.success && res.data?.valid) {
      if (res.data.lastOnlineAt) {
        this.lastOnlineAt = res.data.lastOnlineAt;
      }
      return { valid: true, revoked: false, status: res.data.status };
    }
    if (res.error?.code === 'REGISTRATION_REVOKED' || res.error?.code === 'REGISTRATION_MISMATCH') {
      this.enforceLocalRegistrationRevoked(res.error.message);
      return { valid: false, revoked: true, error: res.error.message };
    }
    return { valid: false, revoked: false, error: res.error?.message };
  }

  // =========================================================================
  // M2-UCTC Capability 4: validateM2Connection()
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
    if (this.registrationRevoked) {
      return {
        success: false,
        status: 'Registration Revoked',
        contractCompatible: this.contractCompatible,
        isDevelopmentPreview: false,
        error: 'Registration was revoked. Start a fresh registration first.',
      };
    }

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
  // M2-UCTC Capability 5: connectToM2Master()
  // NEVER automatically activates location tracking!
  // =========================================================================
  public async connectToM2Master(endpointOverride?: string): Promise<{
    success: boolean;
    status: ConnectorConnectionStatus;
    summary?: AuthorizedTrackingSummary;
    error?: string;
  }> {
    if (this.registrationRevoked) {
      return {
        success: false,
        status: 'Registration Revoked',
        error: 'Registration was revoked by M2 Master. Initiate a fresh registration before connecting.',
      };
    }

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

    const meta = this.resolveChildAppMetadata();
    let appReg = this.enrollmentAdapter.getAppRegistration();
    if (!appReg || appReg.status === 'revoked' || appReg.status === 'deleted') {
      if (appReg?.status === 'revoked' || appReg?.status === 'deleted') {
        this.enforceLocalRegistrationRevoked('Registration was revoked. Fresh registration is required.');
        return { success: false, status: 'Registration Revoked', error: this.statusMessage };
      }
      const regRes = await this.registerChildApp(this.endpoint);
      if (!regRes.success || !regRes.data) {
        if (regRes.error?.code === 'REGISTRATION_REVOKED') {
          this.enforceLocalRegistrationRevoked(regRes.error.message);
          return { success: false, status: 'Registration Revoked', error: regRes.error.message };
        }
        const msg = regRes.error?.message || 'M2 Master rejected Child App registration.';
        this.status =
          regRes.statusCode === 401 || regRes.statusCode === 403 ? 'Authorization Required' : 'Connection Failed';
        this.lastError = msg;
        this.statusMessage = msg;
        this.notify();
        return { success: false, status: this.status, error: msg };
      }
      appReg = this.enrollmentAdapter.getAppRegistration();
    } else if (appReg.appId !== meta.appId) {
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

    const devRes = await this.enrollmentAdapter.enrollDevice({
      appId: appReg!.appId,
      registrationId: appReg?.registrationId,
      deviceId: this.identity.getDeviceId() || this.enrollmentAdapter.getDeviceEnrollment()?.deviceId || undefined,
      platform: meta.platform,
      deviceLabel: `${meta.appName} (${meta.platform} · ${meta.environment})`,
      tenantId: this.importedConfig?.tenantId || this.identity.getTenantId(),
      familyId: this.importedConfig?.familyId || this.identity.getFamilyId(),
      childId: this.importedConfig?.childId || this.identity.getChildId(),
      guardianId: this.importedConfig?.guardianId || this.identity.getGuardianId(),
    });

    if (!devRes.success || !devRes.data?.tokens?.accessToken) {
      if (devRes.error?.code === 'REGISTRATION_REVOKED') {
        this.enforceLocalRegistrationRevoked(devRes.error.message);
        return { success: false, status: 'Registration Revoked', error: devRes.error.message };
      }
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

    this.enrollmentAdapter.markAppActiveAfterReconnect();

    const syncRes = await this.apiConnector
      .syncConnectionStatus({
        connectionState: 'CONNECTED',
        trackingActive: false,
        deviceStatus: 'online',
      })
      .catch(() => undefined);

    if (syncRes?.data?.lastOnlineAt) {
      this.lastOnlineAt = syncRes.data.lastOnlineAt;
    }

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
      registrationId: appReg?.registrationId,
      appName: appReg!.appName,
      deviceId: devRes.data.device.deviceId,
      installationId: meta.installationId,
      contractVersion: this.serverContractVersion || CANONICAL_API_CONTRACT,
      disconnected: false,
      registrationRevoked: false,
      lastAuthenticatedAt: Date.now(),
      lastVerifiedAt: Date.now(),
      lastOnlineAt: this.lastOnlineAt,
      savedAt: Date.now(),
    });

    this.pushDiagnostic('info', 'connection', `Connected to M2 Master (${appReg?.registrationId || appReg?.appId}).`);

    if (this.autoStartHeartbeat) {
      this.startHeartbeat();
      await this.sendHeartbeat();
    }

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
      registrationId: appReg.registrationId,
      appName: appReg.appName,
      deviceId: devReg.deviceId,
      installationId: this.installationId,
      contractVersion: this.serverContractVersion || CANONICAL_API_CONTRACT,
      disconnected: this.status === 'Disconnected',
      registrationRevoked: this.registrationRevoked,
      lastAuthenticatedAt: this.savedState?.lastAuthenticatedAt || Date.now(),
      lastVerifiedAt: Date.now(),
      lastHeartbeatAt: this.lastHeartbeatSuccessAt,
      lastOnlineAt: this.lastOnlineAt,
      lastSyncedAt: this.syncEngine.getStatus().lastSuccessfulSyncAt,
      savedAt: Date.now(),
    };
    this.writeSavedState(state);
    this.statusMessage = 'Verified connection configuration saved.';
    this.notify();
    return { success: true, savedState: state };
  }

  // =========================================================================
  // Heartbeat & Online Status Service (Section 3 — Independent of GPS Tracking)
  // =========================================================================
  public startHeartbeat(intervalMs?: number): void {
    if (intervalMs && intervalMs >= 50) {
      this.heartbeatIntervalMs = intervalMs;
    }
    this.stopHeartbeat();
    if (this.status !== 'Connected' || this.registrationRevoked) {
      return;
    }
    this.heartbeatTimer = setInterval(() => {
      void this.sendHeartbeat();
    }, this.heartbeatIntervalMs);
    this.pushDiagnostic('info', 'heartbeat', `Automatic heartbeat started (${this.heartbeatIntervalMs}ms).`);
    this.notify();
  }

  public stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
      this.notify();
    }
  }

  public async sendHeartbeat(options?: { heartbeatId?: string }): Promise<{
    success: boolean;
    deduplicated?: boolean;
    lastOnlineAt?: number;
    deviceStatus: 'online' | 'offline';
    error?: string;
  }> {
    if (this.heartbeatInFlight) {
      return {
        success: false,
        deviceStatus: this.getHeartbeatStatus().deviceStatus,
        error: 'Heartbeat already in flight.',
      };
    }
    if (this.registrationRevoked || this.status === 'Registration Revoked') {
      this.stopHeartbeat();
      return { success: false, deviceStatus: 'offline', error: 'Registration revoked.' };
    }
    if (this.status !== 'Connected') {
      return { success: false, deviceStatus: 'offline', error: `Not connected (${this.status}).` };
    }

    const now = Date.now();
    this.lastHeartbeatAttemptAt = now;

    if (!this.networkOnline) {
      this.consecutiveHeartbeatFailures++;
      this.lastHeartbeatError = 'Device is offline.';
      this.notify();
      return { success: false, deviceStatus: 'offline', error: 'Device is offline.' };
    }

    const appReg = this.enrollmentAdapter.getAppRegistration();
    const meta = this.resolveChildAppMetadata();
    const hbId = options?.heartbeatId || generateUniqueId('hb');
    this.lastHeartbeatId = hbId;
    this.heartbeatInFlight = true;

    try {
      const res = await this.apiConnector.sendHeartbeat({
        appId: appReg?.appId || meta.appId,
        registrationId: appReg?.registrationId || meta.registrationId,
        heartbeatId: hbId,
        deviceStatus: 'online',
        connectionStatus: this.getCanonicalConnectionState(),
        heartbeatTimestamp: now,
        lastSuccessfulSynchronization: this.syncEngine.getStatus().lastSuccessfulSyncAt,
        appVersion: meta.appVersion,
        networkAvailable: this.networkOnline,
        locationPermissionStatus: this.permissionManager.getSnapshot().status,
      });

      if (res.success && res.data) {
        this.lastHeartbeatSuccessAt = res.data.serverTimestamp || Date.now();
        this.lastOnlineAt = res.data.lastOnlineAt || this.lastHeartbeatSuccessAt;
        this.consecutiveHeartbeatFailures = 0;
        this.lastHeartbeatError = undefined;
        if (this.savedState) {
          this.writeSavedState({
            ...this.savedState,
            lastHeartbeatAt: this.lastHeartbeatSuccessAt,
            lastOnlineAt: this.lastOnlineAt,
            savedAt: Date.now(),
          });
        }
        this.pushDiagnostic('info', 'heartbeat', `Heartbeat verified (${res.latencyMs}ms).`, {
          lastOnlineAt: this.lastOnlineAt,
          deduplicated: res.data.deduplicated,
        });
        this.notify();
        return {
          success: true,
          deduplicated: res.data.deduplicated,
          lastOnlineAt: this.lastOnlineAt,
          deviceStatus: 'online',
        };
      }

      if (res.error?.code === 'REGISTRATION_REVOKED') {
        this.enforceLocalRegistrationRevoked(res.error.message);
        return { success: false, deviceStatus: 'offline', error: res.error.message };
      }

      if (res.error?.code === 'SESSION_DISCONNECTED') {
        this.applyLocalDisconnect('Session disconnected remotely on M2 Master.');
        return { success: false, deviceStatus: 'offline', error: res.error.message };
      }

      this.consecutiveHeartbeatFailures++;
      this.lastHeartbeatError = res.error?.message || 'Heartbeat failed.';
      this.pushDiagnostic('warn', 'heartbeat', `Heartbeat failed: ${this.lastHeartbeatError}`);
      this.notify();
      return {
        success: false,
        deviceStatus: this.consecutiveHeartbeatFailures >= 2 ? 'offline' : 'online',
        error: this.lastHeartbeatError,
      };
    } finally {
      this.heartbeatInFlight = false;
    }
  }

  // =========================================================================
  // Remote Connection Lifecycle Control & Signed Command Verification (Section 5)
  // =========================================================================
  public async verifyRemoteCommand(command: RemoteLifecycleCommand): Promise<{
    valid: boolean;
    reason?: string;
  }> {
    if (
      !command ||
      !command.commandId ||
      !command.type ||
      !command.appId ||
      !command.nonce ||
      !command.signature ||
      !Number.isFinite(command.issuedAt) ||
      !Number.isFinite(command.expiresAt)
    ) {
      return { valid: false, reason: 'Malformed remote command payload.' };
    }

    const now = Date.now();
    if (now > command.expiresAt) {
      return { valid: false, reason: 'Remote command expired.' };
    }
    if (command.issuedAt > now + 60_000) {
      return { valid: false, reason: 'Remote command issuedAt exceeds clock skew limit.' };
    }
    if (this.seenCommandIds.has(command.commandId) || this.seenCommandNonces.has(command.nonce)) {
      return { valid: false, reason: 'Replay rejected: commandId or nonce already processed.' };
    }

    const meta = this.resolveChildAppMetadata();
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const expectedAppId = appReg?.appId || meta.appId;
    if (command.appId !== expectedAppId) {
      return { valid: false, reason: `Command appId '${command.appId}' does not match '${expectedAppId}'.` };
    }

    const expectedRegId = appReg?.registrationId || meta.registrationId;
    if (expectedRegId && command.registrationId && command.registrationId !== expectedRegId) {
      return { valid: false, reason: 'Command registrationId mismatch.' };
    }

    const appSecret = this.authAdapter.getAppSecret();
    if (!appSecret) {
      return { valid: false, reason: 'No per-application secret available to verify command signature.' };
    }

    const appSecretHash = await sha256Hex(appSecret);
    const canonical = `${command.commandId}|${command.type}|${command.appId}|${command.registrationId || ''}|${command.issuedAt}|${command.expiresAt}|${command.nonce}`;
    const expectedSig = await hmacSha256Hex(appSecretHash, canonical);

    if (!timingSafeHexEqual(expectedSig, command.signature)) {
      return { valid: false, reason: 'Remote command HMAC signature verification failed.' };
    }

    return { valid: true };
  }

  public async processRemoteCommand(command: RemoteLifecycleCommand): Promise<RemoteCommandProcessResult> {
    const check = await this.verifyRemoteCommand(command);
    if (!check.valid) {
      this.pushDiagnostic('error', 'remote_command', `Rejected remote command '${command?.commandId}': ${check.reason}`);
      this.notify();
      return {
        accepted: false,
        type: command?.type || 'DISCONNECT',
        commandId: command?.commandId || '',
        connectionState: this.getCanonicalConnectionState(),
        trackingActive: this.locationAdapter.isSharingActive(),
        reason: check.reason,
      };
    }

    this.seenCommandIds.add(command.commandId);
    this.seenCommandNonces.add(command.nonce);
    this.persistCommandReplayCache();

    if (command.type === 'DISCONNECT') {
      this.applyLocalDisconnect('Disconnected via verified M2 Master remote command.');
      this.pushDiagnostic('info', 'remote_command', `Executed signed remote DISCONNECT (${command.commandId}).`);
      return {
        accepted: true,
        type: 'DISCONNECT',
        commandId: command.commandId,
        connectionState: this.getCanonicalConnectionState(),
        trackingActive: false,
      };
    }

    if (command.type === 'RECONNECT') {
      if (this.registrationRevoked) {
        return {
          accepted: false,
          type: 'RECONNECT',
          commandId: command.commandId,
          connectionState: 'REGISTRATION REVOKED',
          trackingActive: false,
          reason: 'Cannot reconnect after registration revocation.',
        };
      }
      const res = await this.remoteReconnect();
      this.pushDiagnostic(
        res.success ? 'info' : 'warn',
        'remote_command',
        `Processed signed remote RECONNECT (${command.commandId}): ${res.success ? 'Connected' : res.error}`
      );
      return {
        accepted: res.success,
        type: 'RECONNECT',
        commandId: command.commandId,
        connectionState: this.getCanonicalConnectionState(),
        trackingActive: false,
        reason: res.error,
      };
    }

    // DEREGISTER
    this.enforceLocalRegistrationRevoked('Connection permanently deleted/deregistered by M2 Master Father.');
    this.pushDiagnostic('warn', 'remote_command', `Executed signed remote DEREGISTER (${command.commandId}).`);
    return {
      accepted: true,
      type: 'DEREGISTER',
      commandId: command.commandId,
      connectionState: 'REGISTRATION REVOKED',
      trackingActive: false,
    };
  }

  private applyLocalDisconnect(message: string): void {
    this.stopHeartbeat();
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.apiConnector.disconnect();
    this.enrollmentAdapter.clearSessionPreservingRegistrationAndConsent();
    this.currentLocation = null;
    this.status = 'Disconnected';
    this.statusMessage = message;
    if (this.endpoint) {
      this.writeSavedState({
        endpoint: this.endpoint,
        appId: this.enrollmentAdapter.getAppRegistration()?.appId || '',
        registrationId: this.enrollmentAdapter.getAppRegistration()?.registrationId,
        appName: this.identity.getApplicationName(),
        deviceId: this.enrollmentAdapter.getDeviceEnrollment()?.deviceId || '',
        installationId: this.installationId,
        contractVersion: this.serverContractVersion,
        disconnected: true,
        registrationRevoked: false,
        lastAuthenticatedAt: this.savedState?.lastAuthenticatedAt,
        lastVerifiedAt: this.savedState?.lastVerifiedAt,
        lastHeartbeatAt: this.lastHeartbeatSuccessAt,
        lastOnlineAt: this.lastOnlineAt,
        savedAt: Date.now(),
      });
    }
    this.notify();
  }

  private enforceLocalRegistrationRevoked(message: string): void {
    this.stopHeartbeat();
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.apiConnector.disconnect();
    this.syncEngine.purgeOfflineQueue();
    this.enrollmentAdapter.markRegistrationRevoked();
    this.writeImportedConfig(null);
    this.currentLocation = null;
    this.registrationRevoked = true;
    this.status = 'Registration Revoked';
    this.lastError = message;
    this.statusMessage = message;
    this.writeSavedState({
      endpoint: this.endpoint,
      appId: this.enrollmentAdapter.getAppRegistration()?.appId || '',
      registrationId: this.enrollmentAdapter.getAppRegistration()?.registrationId,
      appName: this.identity.getApplicationName(),
      deviceId: '',
      installationId: this.installationId,
      contractVersion: this.serverContractVersion,
      disconnected: false,
      registrationRevoked: true,
      savedAt: Date.now(),
    });
    this.notify();
  }

  public async remoteDisconnect(): Promise<{
    success: boolean;
    connectionState: CanonicalConnectionState;
    command?: RemoteLifecycleCommand;
    error?: string;
  }> {
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    const appSecret = this.authAdapter.getAppSecret() || undefined;
    const res = await this.apiConnector.remoteDisconnect({
      appId: appReg?.appId,
      registrationId: appReg?.registrationId,
      appSecret,
      deviceId: devReg?.deviceId,
    });

    if (res.success) {
      const cmd = res.data?.command as unknown as RemoteLifecycleCommand | undefined;
      if (cmd && cmd.signature) {
        await this.processRemoteCommand(cmd);
      } else {
        this.applyLocalDisconnect('Disconnected from M2 Master. Registration & consent records preserved.');
      }
      return {
        success: true,
        connectionState: this.getCanonicalConnectionState(),
        command: cmd,
      };
    }

    if (res.error?.code === 'REGISTRATION_REVOKED') {
      this.enforceLocalRegistrationRevoked(res.error.message);
    }

    return {
      success: false,
      connectionState: this.getCanonicalConnectionState(),
      error: res.error?.message || 'Remote disconnect failed.',
    };
  }

  public async remoteReconnect(): Promise<{
    success: boolean;
    status: ConnectorConnectionStatus;
    trackingActive: boolean;
    error?: string;
  }> {
    if (this.registrationRevoked || this.status === 'Registration Revoked') {
      return {
        success: false,
        status: 'Registration Revoked',
        trackingActive: false,
        error: 'REGISTRATION REVOKED: Reconnect blocked until a fresh Child App registration is performed.',
      };
    }

    const appReg = this.enrollmentAdapter.getAppRegistration();
    const devReg = this.enrollmentAdapter.getDeviceEnrollment();
    const appSecret = this.authAdapter.getAppSecret();
    if (!appReg || !devReg || !appSecret) {
      return {
        success: false,
        status: 'Authorization Required',
        trackingActive: false,
        error: 'Missing stored registration or per-application credentials for reconnect.',
      };
    }

    const res = await this.apiConnector.remoteReconnect({
      appId: appReg.appId,
      registrationId: appReg.registrationId,
      appSecret,
      contractVersion: CANONICAL_API_CONTRACT,
      deviceId: devReg.deviceId,
      tenantId: devReg.tenantId,
      familyId: devReg.familyId,
      childId: devReg.childId,
      guardianId: this.enrollmentAdapter.getGuardianPairing()?.guardianId,
    });

    if (!res.success || !res.data?.tokens) {
      if (res.error?.code === 'REGISTRATION_REVOKED') {
        this.enforceLocalRegistrationRevoked(res.error.message);
        return { success: false, status: 'Registration Revoked', trackingActive: false, error: res.error.message };
      }
      this.lastError = res.error?.message || 'Reconnect rejected by M2 Master.';
      this.status = 'Authorization Required';
      this.statusMessage = this.lastError;
      this.notify();
      return { success: false, status: this.status, trackingActive: false, error: this.lastError };
    }

    // Reconnect reauthenticates without auto-restarting GPS tracking!
    this.enrollmentAdapter.markAppActiveAfterReconnect(res.data.tokens);
    this.locationAdapter.stopPeriodicCapture();
    this.status = 'Connected';
    this.lastError = undefined;
    this.statusMessage = 'Reconnected and reauthenticated with M2 Master. Tracking remains inactive until authorized.';

    this.writeSavedState({
      endpoint: this.endpoint,
      appId: appReg.appId,
      registrationId: appReg.registrationId,
      appName: appReg.appName,
      deviceId: devReg.deviceId,
      installationId: this.installationId,
      contractVersion: res.data.contractVersion || CANONICAL_API_CONTRACT,
      disconnected: false,
      registrationRevoked: false,
      lastAuthenticatedAt: Date.now(),
      lastVerifiedAt: Date.now(),
      lastOnlineAt: res.data.reconnectedAt,
      savedAt: Date.now(),
    });

    if (this.autoStartHeartbeat) {
      this.startHeartbeat();
      await this.sendHeartbeat();
    }

    this.pushDiagnostic('info', 'connection', 'Reconnected cleanly; location tracking stayed INACTIVE.');
    this.notify();
    return { success: true, status: 'Connected', trackingActive: false };
  }

  public async remoteDeregister(): Promise<{
    success: boolean;
    connectionState: CanonicalConnectionState;
    error?: string;
  }> {
    const appReg = this.enrollmentAdapter.getAppRegistration();
    const appSecret = this.authAdapter.getAppSecret() || undefined;
    const res = await this.apiConnector.deregisterApp({
      appId: appReg?.appId,
      registrationId: appReg?.registrationId,
      appSecret,
    });

    if (res.success) {
      const cmd = res.data?.command as unknown as RemoteLifecycleCommand | undefined;
      if (cmd && cmd.signature) {
        await this.processRemoteCommand(cmd);
      } else {
        this.enforceLocalRegistrationRevoked('Connection permanently deregistered.');
      }
      return { success: true, connectionState: 'REGISTRATION REVOKED' };
    }

    return {
      success: false,
      connectionState: this.getCanonicalConnectionState(),
      error: res.error?.message || 'Remote deregistration failed.',
    };
  }

  // =========================================================================
  // M2-UCTC Capability 6: disconnectFromM2Master()
  // =========================================================================
  public async disconnectFromM2Master(): Promise<void> {
    if (this.authAdapter.getValidAccessToken(0)) {
      await this.apiConnector
        .syncConnectionStatus({
          connectionState: 'DISCONNECTED',
          trackingActive: false,
          deviceStatus: 'offline',
        })
        .catch(() => undefined);
    }
    this.disconnect();
  }

  public disconnect(): void {
    this.stopHeartbeat();
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.apiConnector.disconnect();
    this.currentLocation = null;
    this.status = 'Disconnected';
    this.statusMessage = 'Disconnected from M2 Master Tracking API.';
    if (this.endpoint) {
      this.writeSavedState({
        endpoint: this.endpoint,
        appId: this.enrollmentAdapter.getAppRegistration()?.appId || '',
        registrationId: this.enrollmentAdapter.getAppRegistration()?.registrationId,
        appName: this.identity.getApplicationName(),
        deviceId: this.enrollmentAdapter.getDeviceEnrollment()?.deviceId || '',
        installationId: this.installationId,
        contractVersion: this.serverContractVersion,
        disconnected: true,
        registrationRevoked: this.registrationRevoked,
        lastAuthenticatedAt: this.savedState?.lastAuthenticatedAt,
        lastVerifiedAt: this.savedState?.lastVerifiedAt,
        lastHeartbeatAt: this.lastHeartbeatSuccessAt,
        lastOnlineAt: this.lastOnlineAt,
        savedAt: Date.now(),
      });
    }
    this.pushDiagnostic('info', 'connection', 'Disconnected from M2 Master.');
    this.notify();
  }

  // =========================================================================
  // M2-UCTC Capability 7: getM2ConnectionStatus()
  // =========================================================================
  public getM2ConnectionStatus(): M2ConnectionStatusReport {
    const snap = this.getSnapshot();
    const pairing = snap.guardianPairing;
    const perm = snap.permission;
    return {
      connectorPackage: M2_UCTC_PACKAGE_ID,
      connectorVersion: M2_UCTC_VERSION,
      fatherDashboardVersion: FATHER_DASHBOARD_VERSION,
      canonicalContract: CANONICAL_API_CONTRACT,
      status: snap.status,
      canonicalConnectionState: snap.canonicalConnectionState,
      canonicalTrackingState: snap.canonicalTrackingState,
      endpoint: snap.endpoint,
      isDevelopmentPreviewEndpoint: snap.isDevelopmentPreviewEndpoint,
      contractCompatible: snap.contractCompatible,
      registered: Boolean(snap.appRegistration && (snap.appRegistration.status === 'active' || snap.appRegistration.status === 'disconnected')),
      registrationRevoked: snap.registrationRevoked,
      authenticated: snap.tokenValid && snap.status === 'Connected',
      online: snap.canonicalConnectionState === 'ONLINE',
      pairingActive: Boolean(pairing && pairing.status === 'active' && pairing.consentGranted),
      explicitConsentGranted: perm.explicitConsentGranted && perm.userNotificationShown,
      osPermissionGranted: perm.foregroundAllowed || perm.backgroundAllowed,
      trackingActive: snap.locationSharingActive,
      metadata: snap.metadata,
      heartbeat: snap.heartbeat,
      locationTelemetry: snap.locationTelemetry,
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
      } else if (res.error?.code === 'REGISTRATION_REVOKED') {
        this.enforceLocalRegistrationRevoked(res.error.message);
      } else {
        this.status = 'Authorization Required';
      }
    }
    this.notify();
    return res;
  }

  // =========================================================================
  // M2-UCTC Capability 8: requestTrackingPermission()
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
  // M2-UCTC Capability 9: startAuthorizedTracking()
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
    if (this.registrationRevoked) {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Registration revoked: tracking cannot be activated.',
      };
    }

    const appReg = this.enrollmentAdapter.getAppRegistration();
    if (!appReg || appReg.status !== 'active') {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Step 1 required: Child App must be registered with M2 Master.',
      };
    }

    if (this.status !== 'Connected' || !this.authAdapter.getValidAccessToken(0)) {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Steps 2–3 required: Validate and connect to M2 Master with a valid Bearer token first.',
      };
    }

    const pairing = this.enrollmentAdapter.getGuardianPairing();
    if (!pairing || pairing.status !== 'active' || !pairing.consentGranted) {
      return {
        started: false,
        permission: this.permissionManager.getSnapshot(),
        error: 'Step 4 required: Complete authorized Parent/Guardian pairing before tracking.',
      };
    }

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

    this.trackingMode = mode;
    this.lastCaptureError = undefined;
    if (options?.periodicIntervalSeconds && options.periodicIntervalSeconds >= 5) {
      this.locationAdapter.startPeriodicCapture(options.periodicIntervalSeconds, mode, async () => {
        await this.synchronizeTrackingData();
      });
    } else {
      this.locationAdapter.setSharingActiveFlag(true);
    }

    await this.apiConnector
      .syncConnectionStatus({
        connectionState: 'TRACKING ACTIVE',
        trackingActive: true,
        deviceStatus: this.networkOnline ? 'online' : 'offline',
      })
      .catch(() => undefined);

    this.statusMessage = 'Authorized location tracking active.';
    this.pushDiagnostic('info', 'location', `Tracking activated (${mode}).`);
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
  // M2-UCTC Capability 10: stopTracking()
  // =========================================================================
  public async stopTracking(): Promise<void> {
    this.disableLocationSharing();
    if (this.status === 'Connected' && this.authAdapter.getValidAccessToken(0)) {
      await this.apiConnector
        .syncConnectionStatus({
          connectionState: 'TRACKING INACTIVE',
          trackingActive: false,
          deviceStatus: this.networkOnline ? 'online' : 'offline',
        })
        .catch(() => undefined);
    }
    this.statusMessage = 'Location tracking stopped.';
    this.pushDiagnostic('info', 'location', 'Location tracking stopped.');
    this.notify();
  }

  public disableLocationSharing(): void {
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.currentLocation = null;
    this.notify();
  }

  // =========================================================================
  // M2-UCTC Capability 11: synchronizeTrackingData()
  // Never fabricates coordinates or labels stale fixes as live!
  // =========================================================================
  public async synchronizeTrackingData(): Promise<{
    fix?: LocationFix;
    synced: boolean;
    queuedOffline: boolean;
    locationUnavailable?: boolean;
    availability?: LocationAvailabilityStatus;
    flushedOfflineCount?: number;
    error?: string;
  }> {
    if (this.registrationRevoked || this.status === 'Registration Revoked') {
      return { synced: false, queuedOffline: false, error: 'Registration revoked.' };
    }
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
        this.networkOnline ? this.apiConnector.getConnectivity() : 'offline'
      );
      const fix: LocationFix = {
        ...captured,
        deviceId: devReg?.deviceId,
        eventId: `evt_${captured.timestamp.toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      };
      this.currentLocation = fix;
      this.lastCapturedAt = fix.timestamp;
      this.lastCaptureError = undefined;

      if (!this.networkOnline) {
        this.syncEngine.enqueueOffline(fix);
        this.pushDiagnostic('warn', 'sync', 'Device offline: queued location fix locally.');
        this.notify();
        return {
          fix,
          synced: false,
          queuedOffline: true,
          availability: 'LIVE',
        };
      }

      const syncRes = await this.syncEngine.syncLocation(fix);
      if (!syncRes.synced && syncRes.error?.toLowerCase().includes('revoked')) {
        if (syncRes.error.toLowerCase().includes('registration')) {
          this.enforceLocalRegistrationRevoked(syncRes.error);
        } else {
          this.status = 'Authorization Required';
        }
      }
      if (syncRes.synced && this.savedState) {
        this.writeSavedState({
          ...this.savedState,
          lastSyncedAt: syncRes.lastSyncedAt || Date.now(),
          savedAt: Date.now(),
        });
      }
      this.notify();
      return { fix, ...syncRes, availability: 'LIVE' };
    } catch (err) {
      // Do NOT fabricate coordinates or label stale lastKnownLocation as live!
      const msg = err instanceof Error ? err.message : String(err);
      this.currentLocation = null;
      this.lastCaptureError = msg;
      const telemetry = this.getLocationTelemetryStatus();
      this.pushDiagnostic('warn', 'location', `${telemetry.availability}: ${msg}`);
      this.notify();
      return {
        synced: false,
        queuedOffline: false,
        locationUnavailable: true,
        availability: telemetry.availability,
        error: msg,
      };
    }
  }

  public async syncCurrentLocation(): Promise<{
    fix?: LocationFix;
    synced: boolean;
    queuedOffline: boolean;
    locationUnavailable?: boolean;
    availability?: LocationAvailabilityStatus;
    error?: string;
  }> {
    return this.synchronizeTrackingData();
  }

  public async flushOfflineQueue() {
    if (!this.networkOnline || this.registrationRevoked) {
      return {
        flushedCount: 0,
        remainingCount: this.syncEngine.getQueuedLocations().length,
        success: false,
        error: this.registrationRevoked ? 'Registration revoked.' : 'Device is offline.',
      };
    }
    const res = await this.syncEngine.flushOfflineQueue();
    if (res.success && res.flushedCount > 0) {
      this.pushDiagnostic('info', 'sync', `Recovered and flushed ${res.flushedCount} queued fix(es).`);
    }
    this.notify();
    return res;
  }

  // =========================================================================
  // M2-UCTC Capability 12: revokeM2Authorization()
  // =========================================================================
  public async revokeM2Authorization(): Promise<ApiStructuredResponse<{ revokedCount: number }>> {
    return this.revokeAuthorization();
  }

  public async revokeAuthorization(): Promise<ApiStructuredResponse<{ revokedCount: number }>> {
    this.stopHeartbeat();
    this.locationAdapter.stopPeriodicCapture();
    this.permissionManager.revokePermissions();
    this.currentLocation = null;
    const res = await this.enrollmentAdapter.revokeAuthorization({ revokeApp: false });
    this.status = 'Authorization Required';
    this.statusMessage = 'Authorization and device credentials revoked. Reconnect to re-authorize.';
    if (this.endpoint) {
      this.writeSavedState({
        endpoint: this.endpoint,
        appId: this.enrollmentAdapter.getAppRegistration()?.appId || '',
        registrationId: this.enrollmentAdapter.getAppRegistration()?.registrationId,
        appName: this.identity.getApplicationName(),
        deviceId: '',
        installationId: this.installationId,
        contractVersion: this.serverContractVersion,
        disconnected: false,
        registrationRevoked: false,
        savedAt: Date.now(),
      });
    }
    this.pushDiagnostic('warn', 'registration', 'Authorization and device credentials revoked.');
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
      registrationId: appReg.registrationId,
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
      fatherDashboardVersion: this.fatherDashboardVersion,
      canonicalContract: this.canonicalContract,
      status: this.status,
      canonicalConnectionState: this.getCanonicalConnectionState(),
      canonicalTrackingState: this.getCanonicalTrackingState(),
      endpoint: this.endpoint,
      isDevelopmentPreviewEndpoint: Boolean(endpointCheck?.isDevelopmentPreview),
      contractCompatible: this.contractCompatible,
      serverContractVersion: this.serverContractVersion,
      registrationRevoked: this.registrationRevoked,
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
      currentLocation: this.currentLocation,
      lastKnownLocation: this.locationAdapter.getLastKnownLocation(),
      locationTelemetry: this.getLocationTelemetryStatus(),
      heartbeat: this.getHeartbeatStatus(),
      syncStatus: this.syncEngine.getStatus(),
      tokenValid: Boolean(this.authAdapter.getValidAccessToken(0)),
      tokenExpiresAt: tokenBundle?.expiresAt,
      diagnosticLogs: [...this.diagnosticLogs],
    };
  }

  public destroy(): void {
    this.stopHeartbeat();
    this.locationAdapter.stopPeriodicCapture();
    this.detachNetworkListeners();
    this.listeners.clear();
  }
}

export function createM2ChildTrackingConnector(
  options: M2ChildTrackingConnectorOptions = {}
): M2ChildTrackingConnector {
  return new M2ChildTrackingConnector(options);
}
