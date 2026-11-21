/**
 * M2 Universal Child Tracking Connector (M2-UCTC v1.1.0) - Client Contracts
 * Internal ID: m2ChildTrackingConnector
 * Display Name: M2 Child Tracking
 * Canonical Father API Contract: 4.0.0-M2FT
 * Father Dashboard Compatibility: v2.0
 *
 * Lightweight, portable client connector that authenticates and connects any Child App
 * (M2 Schools, M2 Hotels, M2 AI Intelligence, or future Child Apps) to the
 * centralized M2 Master Father Tracking Service.
 */

import type {
  IdentityAdapter,
  LocationFix,
  ModuleStorageAdapter,
  PermissionSnapshot,
  SyncStatusSnapshot,
  TrackingMode,
  TrackingPlatform,
  TrackingPositionProvider,
} from '../m2-universal-child-tracking/contracts.js';

export const CONNECTOR_INTERNAL_ID = 'm2ChildTrackingConnector' as const;
export const CONNECTOR_DISPLAY_NAME = 'M2 Child Tracking' as const;
export const CONNECTOR_VERSION = '2.0.0' as const;
export const M2_UCTC_PACKAGE_ID = 'M2-UCTC' as const;
export const M2_UCTC_VERSION = '1.1.0' as const;
export const FATHER_DASHBOARD_VERSION = '2.0' as const;
export const CANONICAL_API_CONTRACT = '4.0.0-M2FT' as const;
export const DEFAULT_API_IDENTIFIER = 'm2_father_tracking_api' as const;

export type ChildAppEnvironment = 'development' | 'preview' | 'production';

export type ConnectorConnectionStatus =
  | 'Not Connected'
  | 'Connecting'
  | 'Connected'
  | 'Connection Failed'
  | 'Authorization Required'
  | 'Disconnected'
  | 'Registration Revoked';

export type CanonicalConnectionState =
  | 'NOT CONFIGURED'
  | 'REGISTERED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'ONLINE'
  | 'OFFLINE'
  | 'DISCONNECTED'
  | 'CONNECTION FAILED'
  | 'AUTHORIZATION REQUIRED'
  | 'REGISTRATION REVOKED';

export type CanonicalTrackingState =
  | 'TRACKING INACTIVE'
  | 'TRACKING ACTIVE'
  | 'AUTHORIZATION REQUIRED';

export type LocationAvailabilityStatus =
  | 'LIVE'
  | 'LAST KNOWN LOCATION'
  | 'LOCATION UNAVAILABLE'
  | 'PERMISSION DENIED'
  | 'NOT ACTIVE';

export type RemoteLifecycleCommandType = 'DISCONNECT' | 'RECONNECT' | 'DEREGISTER';

export interface RemoteLifecycleCommand {
  readonly commandId: string;
  readonly type: RemoteLifecycleCommandType;
  readonly appId: string;
  readonly registrationId?: string;
  readonly issuedAt: number;
  readonly expiresAt: number;
  readonly nonce: string;
  readonly signature: string;
}

export interface RemoteCommandProcessResult {
  readonly accepted: boolean;
  readonly type: RemoteLifecycleCommandType;
  readonly commandId: string;
  readonly connectionState: CanonicalConnectionState;
  readonly trackingActive: boolean;
  readonly reason?: string;
}

export interface HeartbeatStatusSnapshot {
  readonly running: boolean;
  readonly intervalMs: number;
  readonly lastHeartbeatAttemptAt?: number;
  readonly lastHeartbeatSuccessAt?: number;
  readonly lastOnlineAt?: number;
  readonly consecutiveFailures: number;
  readonly deviceStatus: 'online' | 'offline';
  readonly lastHeartbeatId?: string;
  readonly lastError?: string;
}

export interface LocationTelemetryStatus {
  readonly availability: LocationAvailabilityStatus;
  readonly currentLocation: LocationFix | null;
  readonly lastKnownLocation: LocationFix | null;
  readonly permissionStatus: PermissionSnapshot['status'];
  readonly trackingState: CanonicalTrackingState;
  readonly lastCapturedAt?: number;
  readonly lastSyncedAt?: number;
  readonly unavailableReason?: string;
}

export interface DiagnosticEventEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly level: 'info' | 'warn' | 'error';
  readonly category: 'connection' | 'heartbeat' | 'location' | 'remote_command' | 'registration' | 'sync';
  readonly message: string;
  readonly detail?: Record<string, unknown>;
}

export interface ChildAppMetadata {
  readonly appName: string;
  readonly appId: string;
  readonly appVersion: string;
  readonly apiIdentifier: string;
  readonly contractVersion: string;
  readonly registrationId?: string;
  readonly registeredAt?: number;
  readonly environment: ChildAppEnvironment;
  readonly platform: TrackingPlatform;
  readonly installationId: string;
  readonly capabilities: readonly string[];
}

export interface EndpointValidationResult {
  readonly valid: boolean;
  readonly normalizedEndpoint: string;
  readonly isHttps: boolean;
  readonly isLocalLoopback: boolean;
  readonly isDevelopmentPreview: boolean;
  readonly isJsonPayload: boolean;
  readonly reason?: string;
}

export interface ImportedM2Configuration {
  readonly apiEndpoint: string;
  readonly contractVersion: string;
  readonly serviceName?: string;
  readonly apiIdentifier?: string;
  readonly environment?: ChildAppEnvironment;
  readonly tenantId?: string;
  readonly familyId?: string;
  readonly childId?: string;
  readonly guardianId?: string;
  readonly importedAt: number;
}

export interface ConfigImportResult {
  readonly valid: boolean;
  readonly config?: ImportedM2Configuration;
  readonly endpointValidation?: EndpointValidationResult;
  readonly errors: readonly string[];
}

export interface AuthorizedTrackingSummary {
  readonly appId: string;
  readonly registrationId?: string;
  readonly appName: string;
  readonly appCredentialId: string;
  readonly deviceId: string;
  readonly platform: TrackingPlatform;
  readonly trackingMode: TrackingMode;
  readonly retentionDays: number;
  readonly pairingId?: string;
  readonly pairingActive: boolean;
  readonly instructions: string;
}

export interface ConnectorSavedState {
  readonly endpoint: string;
  readonly appId: string;
  readonly registrationId?: string;
  readonly appName: string;
  readonly deviceId: string;
  readonly installationId?: string;
  readonly disconnected: boolean;
  readonly registrationRevoked?: boolean;
  readonly contractVersion?: string;
  readonly lastAuthenticatedAt?: number;
  readonly lastVerifiedAt?: number;
  readonly lastHeartbeatAt?: number;
  readonly lastOnlineAt?: number;
  readonly lastSyncedAt?: number;
  readonly savedAt: number;
}

export interface M2ConnectionStatusReport {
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
  readonly registered: boolean;
  readonly registrationRevoked: boolean;
  readonly authenticated: boolean;
  readonly online: boolean;
  readonly pairingActive: boolean;
  readonly explicitConsentGranted: boolean;
  readonly osPermissionGranted: boolean;
  readonly trackingActive: boolean;
  readonly metadata: ChildAppMetadata;
  readonly heartbeat: HeartbeatStatusSnapshot;
  readonly locationTelemetry: LocationTelemetryStatus;
  readonly permission: PermissionSnapshot;
  readonly syncStatus: SyncStatusSnapshot;
  readonly statusMessage: string;
}

export interface ConnectorManifest {
  readonly internalId: typeof CONNECTOR_INTERNAL_ID;
  readonly displayName: typeof CONNECTOR_DISPLAY_NAME;
  readonly version: string;
  readonly connectorPackage: typeof M2_UCTC_PACKAGE_ID;
  readonly connectorVersion: typeof M2_UCTC_VERSION;
  readonly fatherDashboardVersion: typeof FATHER_DASHBOARD_VERSION;
  readonly canonicalContract: typeof CANONICAL_API_CONTRACT;
  readonly schemaVersion: '2.1.0';
  readonly apiCompatibility: '4.0.0-M2FT';
  readonly category: 'connector';
  readonly portable: true;
  readonly entryPoint: string;
  readonly capabilities: readonly string[];
  readonly supportedPlatforms: readonly TrackingPlatform[];
}

export interface ExtendedChildAppIdentityAdapter extends IdentityAdapter {
  getApplicationVersion?: () => string;
  getEnvironment?: () => ChildAppEnvironment;
  getInstallationId?: () => string;
  getApiIdentifier?: () => string;
}

export type ChildAppIdentityAdapter = ExtendedChildAppIdentityAdapter;

export interface M2ChildTrackingConnectorOptions {
  readonly identityAdapter?: ChildAppIdentityAdapter;
  readonly storageAdapter?: ModuleStorageAdapter;
  readonly positionProvider?: TrackingPositionProvider;
  readonly fetchFn?: typeof fetch;
  readonly namespace?: string;
  readonly defaultEndpoint?: string;
  readonly allowLocalLoopback?: boolean;
  readonly heartbeatIntervalMs?: number;
  readonly autoStartHeartbeat?: boolean;
  readonly capabilities?: readonly string[];
}
