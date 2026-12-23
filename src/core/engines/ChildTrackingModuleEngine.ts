/**
 * Layer 24: Lightweight M2 Universal Child Tracking Connector Engine Adapter
 * Bridges m2ChildTrackingConnector (M2-UCTC v1.0.0 / Contract 4.0.0-M2FT)
 * into M2 Intelligence AI's EngineRegistry & ModuleRegistry without Father admin hubs,
 * ZIP packagers, or duplicate tracking management engines.
 */

import type {
  EngineContext,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
  IEngine,
} from '../contracts/engine.js';
import { AccountManager } from '../auth/AccountManager.js';
import { ModuleRegistry } from '../registry/ModuleRegistry.js';
import {
  CANONICAL_API_CONTRACT,
  CONNECTOR_DISPLAY_NAME,
  CONNECTOR_INTERNAL_ID,
  CONNECTOR_VERSION,
  M2ChildTrackingConnector,
  M2_CHILD_TRACKING_CONNECTOR_MANIFEST,
  createM2ChildTrackingConnector,
  isDevelopmentPreviewHost,
} from '../../modules/m2-child-tracking-connector/index.js';

function detectChildAppEnvironment(): 'development' | 'preview' | 'production' {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const h = window.location.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return 'development';
    if (isDevelopmentPreviewHost(h)) return 'preview';
    return 'production';
  }
  return typeof process !== 'undefined' && process.env?.NODE_ENV === 'production'
    ? 'production'
    : 'development';
}

function detectChildAppPlatform(): 'web' | 'android' | 'ios' | 'cross_platform' {
  if (typeof navigator !== 'undefined') {
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('android')) return 'android';
    if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return 'ios';
  }
  return 'web';
}

function isLocalBrowserLoopback(): boolean {
  if (typeof window === 'undefined' || !window.location?.hostname) {
    return typeof process !== 'undefined' ? process.env?.NODE_ENV !== 'production' : true;
  }
  const h = window.location.hostname.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '::1';
}

export class ChildTrackingModuleEngine implements IEngine {
  public readonly metadata: EngineMetadata = {
    id: CONNECTOR_INTERNAL_ID,
    name: CONNECTOR_DISPLAY_NAME,
    layer: 24,
    tier: 'execution',
    version: CONNECTOR_VERSION,
    supportedApiVersions: [CANONICAL_API_CONTRACT, 'v1'],
    dependencies: ['universal_api_engine', 'permissions_policy'],
    capabilities: [
      'm2_master_api_connector',
      'father_api_4_0_0_m2ft_handshake',
      'father_dashboard_v2_compatible',
      'https_endpoint_validation',
      'json_configuration_import',
      'child_app_registration_and_validation',
      'child_app_authentication',
      'automatic_heartbeat_reporting',
      'offline_detection_and_recovery',
      'device_enrollment',
      'guardian_pairing_client',
      'consent_gated_location_sharing',
      'remote_lifecycle_commands',
    ],
    description:
      'M2 Universal Child Tracking Connector (M2-UCTC v1.1.0) connecting this Child Application securely to the centralized M2 Master Father Tracking API (4.0.0-M2FT, Dashboard v2.0).',
  };

  private status: EngineStatus = 'registered';
  private connector?: M2ChildTrackingConnector;

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(_context: EngineContext): Promise<void> {
    this.status = 'initializing';

    const profile = AccountManager.getInstance().getProfile();

    this.connector = createM2ChildTrackingConnector({
      namespace: 'm2_ai_intelligence_connector_v2',
      defaultEndpoint: '',
      allowLocalLoopback: isLocalBrowserLoopback(),
      identityAdapter: {
        getApplicationId: () => 'm2_ai_intelligence',
        getApplicationName: () => 'M2 Intelligence AI',
        getApplicationVersion: () => '2.3.0',
        getApplicationClassification: () => 'ai_companion',
        getApiIdentifier: () => 'm2_father_tracking_api',
        getEnvironment: () => detectChildAppEnvironment(),
        getTenantId: () => 'm2_tenant_primary',
        getFamilyId: () => (profile.email ? `fam_${profile.email.split('@')[0]}` : 'family_primary'),
        getUserId: () => profile.id,
        getChildId: () => 'child_primary',
        getGuardianId: () => profile.email || profile.id,
        getGuardianRole: () => 'parent_guardian',
        getDeviceId: () => '',
        getPlatform: () => detectChildAppPlatform(),
      },
    });

    await this.connector.initializeM2Tracking();

    ModuleRegistry.getInstance().registerModule(M2_CHILD_TRACKING_CONNECTOR_MANIFEST, 'registered');
    this.status = 'active';
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.connector?.destroy();
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const snap = this.connector?.getSnapshot();
    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active' && Boolean(this.connector),
      status: this.status,
      latencyMs: snap?.lastLatencyMs ?? 1,
      message: `${CONNECTOR_DISPLAY_NAME} (${CONNECTOR_INTERNAL_ID} · M2-UCTC v${snap?.connectorVersion || '1.1.0'}) ready.`,
      details: {
        internalId: CONNECTOR_INTERNAL_ID,
        displayName: CONNECTOR_DISPLAY_NAME,
        connectorVersion: snap?.connectorVersion || '1.1.0',
        fatherDashboardVersion: snap?.fatherDashboardVersion || '2.0',
        canonicalContract: CANONICAL_API_CONTRACT,
        connectionStatus: snap?.status || 'Not Connected',
        canonicalConnectionState: snap?.canonicalConnectionState || 'NOT CONFIGURED',
        canonicalTrackingState: snap?.canonicalTrackingState || 'TRACKING INACTIVE',
        registrationId: snap?.metadata.registrationId || '',
        lastOnlineAt: snap?.heartbeat.lastOnlineAt,
        endpoint: snap?.endpoint || '',
      },
      timestamp: Date.now(),
    };
  }

  public getConnector(): M2ChildTrackingConnector {
    if (!this.connector) {
      this.connector = createM2ChildTrackingConnector({
        namespace: 'm2_ai_intelligence_connector_v2',
        defaultEndpoint: '',
        allowLocalLoopback: isLocalBrowserLoopback(),
      });
    }
    return this.connector;
  }
}
