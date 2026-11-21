/**
 * M2 Universal Child Tracking Module - Portable Contracts & Interfaces
 * Internal ID: m2UniversalChildTrackingModule
 * Display Name: M2 Child Tracking
 *
 * Completely independent of any specific Child App (zero hardcoded school routes,
 * tables, or app-specific roles). Any Child App integrates via IdentityAdapter,
 * StorageAdapter, and EndpointProvider.
 */

export const MODULE_INTERNAL_ID = 'm2UniversalChildTrackingModule' as const;
export const MODULE_DISPLAY_NAME = 'M2 Child Tracking' as const;
export const MODULE_VERSION = '1.0.0' as const;

export type TrackingPlatform = 'web' | 'android' | 'ios' | 'cross_platform';
export type TrackingMode = 'foreground' | 'background';
export type ConnectivityStatus = 'online' | 'offline' | 'degraded' | 'reconnected_batch';
export type PermissionGrantStatus = 'prompt' | 'granted_foreground' | 'granted_background' | 'denied' | 'restricted';

export type TrackingErrorCategory =
  | 'NETWORK'
  | 'AUTH'
  | 'PERMISSION'
  | 'CONSENT'
  | 'OWNERSHIP'
  | 'VALIDATION'
  | 'OFFLINE_QUEUED'
  | 'CONFIG'
  | 'INTERNAL';

export interface StructuredModuleError {
  readonly category: TrackingErrorCategory;
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly statusCode?: number;
  readonly timestamp: number;
  readonly details?: Record<string, unknown>;
}

export interface ApiStructuredResponse<T = unknown> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly data?: T;
  readonly error?: StructuredModuleError;
  readonly latencyMs: number;
  readonly timestamp: number;
  readonly attempts: number;
}

/**
 * Configurable Identity Adapter interface so ANY Child App maps its own
 * user, child, guardian, family, and device IDs without modifying the module.
 */
export interface IdentityAdapter {
  getApplicationId(): string;
  getApplicationName(): string;
  getApplicationClassification(): string;
  getTenantId(): string;
  getFamilyId(): string;
  getUserId(): string;
  getChildId(): string;
  getGuardianId(): string;
  getGuardianRole(): string;
  getDeviceId(): string;
  getPlatform(): TrackingPlatform;
}

/**
 * Abstract Storage Adapter supporting browser localStorage, mobile secure storage,
 * or isolated in-memory storage for headless/multi-app testing.
 */
export interface ModuleStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Endpoint Provider resolving approved central M2 Master API endpoint URLs.
 */
export interface CentralApiEndpointProvider {
  resolveDefaultEndpoint(): string;
  getProviderId(): string;
}

export interface RetentionPolicyConfig {
  readonly retentionDays: number;
  readonly autoPurgeEnabled: boolean;
  readonly minimizePrecisionForAudit: boolean;
}

export interface TrackingModuleConfiguration {
  readonly schemaVersion: string;
  readonly moduleVersion: string;
  readonly internalId: typeof MODULE_INTERNAL_ID;
  readonly displayName: typeof MODULE_DISPLAY_NAME;
  readonly apiEndpoint: string;
  readonly providerId: string;
  readonly appId: string;
  readonly appName: string;
  readonly appClassification: string;
  readonly tenantId: string;
  readonly familyId: string;
  readonly childId: string;
  readonly guardianId: string;
  readonly guardianRole: string;
  readonly deviceId: string;
  readonly platform: TrackingPlatform;
  readonly trackingMode: TrackingMode;
  readonly syncIntervalSeconds: number;
  readonly maxOfflineQueueSize: number;
  readonly requireExplicitConsentNotification: boolean;
  readonly retentionPolicy: RetentionPolicyConfig;
  readonly updatedAt: number;
}

export interface AuthTokenBundle {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly tokenType: 'Bearer';
  readonly expiresInSeconds: number;
  readonly expiresAt: number;
  readonly refreshExpiresAt: number;
  readonly issuedAt: number;
}

export interface AppRegistrationRecord {
  readonly appId: string;
  readonly registrationId?: string;
  readonly appName: string;
  readonly appVersion?: string;
  readonly apiIdentifier?: string;
  readonly contractVersion?: string;
  readonly capabilities?: readonly string[];
  readonly environment?: 'development' | 'preview' | 'production';
  readonly platform?: TrackingPlatform;
  readonly installationId?: string;
  readonly classification: string;
  readonly appCredentialId: string;
  readonly status: 'active' | 'disconnected' | 'revoked' | 'deleted';
  readonly registeredAt?: number;
  readonly createdAt: number;
}

export interface DeviceEnrollmentRecord {
  readonly deviceId: string;
  readonly appId: string;
  readonly platform: TrackingPlatform;
  readonly deviceLabel: string;
  readonly tenantId: string;
  readonly familyId: string;
  readonly childId: string;
  readonly status: 'active' | 'revoked';
  readonly enrolledAt: number;
}

export interface GuardianPairingRecord {
  readonly pairingId: string;
  readonly appId: string;
  readonly deviceId: string;
  readonly tenantId: string;
  readonly familyId: string;
  readonly guardianId: string;
  readonly guardianRole: string;
  readonly childId: string;
  readonly consentGranted: boolean;
  readonly consentScope: readonly TrackingMode[];
  readonly consentRecordedAt: number;
  readonly status: 'active' | 'revoked';
  readonly retentionDays: number;
}

export interface LocationFix {
  readonly recordId?: string;
  readonly eventId?: string;
  readonly deviceId?: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number;
  readonly timestamp: number;
  readonly syncedAt?: number;
  readonly sourceMode: TrackingMode;
  readonly connectivityStatus: ConnectivityStatus;
  readonly providerSource: string;
}

export interface PermissionSnapshot {
  readonly platform: TrackingPlatform;
  readonly status: PermissionGrantStatus;
  readonly foregroundAllowed: boolean;
  readonly backgroundAllowed: boolean;
  readonly explicitConsentGranted: boolean;
  readonly userNotificationShown: boolean;
  readonly lastPromptedAt?: number;
  readonly rationale: string;
}

export interface SyncStatusSnapshot {
  readonly state: 'idle' | 'syncing' | 'offline_queued' | 'error';
  readonly connectivity: ConnectivityStatus;
  readonly pendingQueueCount: number;
  readonly lastSyncAttemptAt?: number;
  readonly lastSuccessfulSyncAt?: number;
  readonly lastError?: string;
}

export interface DiagnosticLogEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly level: 'info' | 'warn' | 'error';
  readonly component: string;
  readonly message: string;
  readonly redactedMeta?: Record<string, unknown>;
}

export interface ConnectionDiagnosticsReport {
  readonly internalId: string;
  readonly displayName: string;
  readonly moduleVersion: string;
  readonly apiConnected: boolean;
  readonly apiEndpoint: string;
  readonly apiHealthLatencyMs?: number;
  readonly appRegistered: boolean;
  readonly deviceEnrolled: boolean;
  readonly guardianPaired: boolean;
  readonly locationSharingActive: boolean;
  readonly tokenValid: boolean;
  readonly tokenExpiresAt?: number;
  readonly permissionStatus: PermissionGrantStatus;
  readonly syncStatus: SyncStatusSnapshot;
  readonly recentLogs: readonly DiagnosticLogEntry[];
  readonly checkedAt: number;
}

export interface ModuleManifest {
  readonly internalId: typeof MODULE_INTERNAL_ID;
  readonly displayName: typeof MODULE_DISPLAY_NAME;
  readonly version: string;
  readonly schemaVersion: string;
  readonly apiCompatibility: string;
  readonly minM2CoreVersion: string;
  readonly maxM2CoreVersion: string;
  readonly category: 'tracking' | 'safety' | 'telemetry';
  readonly portable: boolean;
  readonly entryPoint: string;
  readonly configSchemaPath: string;
  readonly dependencies: readonly { readonly name: string; readonly versionRange: string }[];
  readonly capabilities: readonly string[];
  readonly supportedPlatforms: readonly TrackingPlatform[];
  readonly rollbackVersions: readonly string[];
  readonly checksumSha256?: string;
}

export type TrackingModuleEventType =
  | 'MODULE_INITIALIZED'
  | 'API_CONNECTED'
  | 'API_DISCONNECTED'
  | 'APP_REGISTERED'
  | 'DEVICE_ENROLLED'
  | 'GUARDIAN_PAIRED'
  | 'PERMISSION_UPDATED'
  | 'LOCATION_CAPTURED'
  | 'LOCATION_SYNCED'
  | 'OFFLINE_QUEUED'
  | 'TOKEN_REFRESHED'
  | 'AUTHORIZATION_REVOKED'
  | 'CONFIG_SAVED'
  | 'ERROR';

export interface TrackingModuleEvent<T = unknown> {
  readonly type: TrackingModuleEventType;
  readonly timestamp: number;
  readonly payload: T;
}

export interface TrackingPositionProvider {
  getCurrentPosition(): Promise<{
    latitude: number;
    longitude: number;
    accuracyMeters: number;
    timestamp: number;
    providerSource: string;
  }>;
}

export interface M2ChildTrackingModuleOptions {
  readonly identityAdapter?: IdentityAdapter;
  readonly storageAdapter?: ModuleStorageAdapter;
  readonly endpointProvider?: CentralApiEndpointProvider;
  readonly positionProvider?: TrackingPositionProvider;
  readonly fetchFn?: typeof fetch;
  readonly namespace?: string;
}
