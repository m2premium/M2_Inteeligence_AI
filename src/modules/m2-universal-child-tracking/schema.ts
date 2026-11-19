/**
 * M2 Universal Child Tracking Module - Configuration Schema & Version Migration
 * Schema Version: 1.0.0
 */

import {
  MODULE_DISPLAY_NAME,
  MODULE_INTERNAL_ID,
  MODULE_VERSION,
  type TrackingModuleConfiguration,
  type TrackingPlatform,
} from './contracts.js';

export const CONFIG_SCHEMA_VERSION = '1.0.0' as const;

export const CHILD_TRACKING_CONFIG_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://m2.local/schemas/m2UniversalChildTrackingModule/config.schema.json',
  title: 'M2 Child Tracking Module Configuration Schema',
  type: 'object',
  required: [
    'schemaVersion',
    'moduleVersion',
    'internalId',
    'displayName',
    'apiEndpoint',
    'providerId',
    'tenantId',
    'familyId',
    'childId',
    'guardianId',
    'platform',
    'trackingMode',
    'syncIntervalSeconds',
    'retentionPolicy',
  ],
  properties: {
    schemaVersion: { type: 'string', const: CONFIG_SCHEMA_VERSION },
    moduleVersion: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
    internalId: { type: 'string', const: MODULE_INTERNAL_ID },
    displayName: { type: 'string', const: MODULE_DISPLAY_NAME },
    apiEndpoint: { type: 'string', minLength: 1 },
    providerId: { type: 'string', minLength: 1 },
    appId: { type: 'string' },
    appName: { type: 'string', minLength: 1 },
    appClassification: { type: 'string', minLength: 1 },
    tenantId: { type: 'string', minLength: 1 },
    familyId: { type: 'string', minLength: 1 },
    childId: { type: 'string', minLength: 1 },
    guardianId: { type: 'string', minLength: 1 },
    guardianRole: { type: 'string', minLength: 1 },
    deviceId: { type: 'string' },
    platform: { type: 'string', enum: ['web', 'android', 'ios', 'cross_platform'] },
    trackingMode: { type: 'string', enum: ['foreground', 'background'] },
    syncIntervalSeconds: { type: 'number', minimum: 5, maximum: 3600 },
    maxOfflineQueueSize: { type: 'number', minimum: 10, maximum: 5000 },
    requireExplicitConsentNotification: { type: 'boolean', const: true },
    retentionPolicy: {
      type: 'object',
      required: ['retentionDays', 'autoPurgeEnabled', 'minimizePrecisionForAudit'],
      properties: {
        retentionDays: { type: 'number', minimum: 1, maximum: 365 },
        autoPurgeEnabled: { type: 'boolean' },
        minimizePrecisionForAudit: { type: 'boolean' },
      },
    },
    updatedAt: { type: 'number' },
  },
} as const;

export function createDefaultConfiguration(overrides?: Partial<TrackingModuleConfiguration>): TrackingModuleConfiguration {
  const now = Date.now();
  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    moduleVersion: MODULE_VERSION,
    internalId: MODULE_INTERNAL_ID,
    displayName: MODULE_DISPLAY_NAME,
    apiEndpoint: '/api/tracking',
    providerId: 'm2_child_tracking_api',
    appId: '',
    appName: 'M2 Companion Client',
    appClassification: 'child_companion',
    tenantId: 'tenant_default',
    familyId: 'family_default',
    childId: 'child_primary',
    guardianId: 'guardian_primary',
    guardianRole: 'parent_guardian',
    deviceId: '',
    platform: 'web',
    trackingMode: 'foreground',
    syncIntervalSeconds: 30,
    maxOfflineQueueSize: 250,
    requireExplicitConsentNotification: true,
    retentionPolicy: {
      retentionDays: 30,
      autoPurgeEnabled: true,
      minimizePrecisionForAudit: true,
    },
    updatedAt: now,
    ...overrides,
  };
}

export function validateConfiguration(config: Partial<TrackingModuleConfiguration>): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!config.apiEndpoint || !config.apiEndpoint.trim()) {
    errors.push('apiEndpoint must be a non-empty URL or path provided by the M2 Master API Provider.');
  } else {
    const ep = config.apiEndpoint.trim();
    const isHttps = ep.startsWith('https://');
    const isLocalSameOrigin = ep.startsWith('/api/') || ep.startsWith('http://localhost') || ep.startsWith('http://127.0.0.1');
    if (!isHttps && !isLocalSameOrigin) {
      errors.push('apiEndpoint must use HTTPS (or approved local/same-origin M2 Master API endpoint).');
    }
  }

  if (!config.tenantId || !config.tenantId.trim()) errors.push('tenantId is required.');
  if (!config.familyId || !config.familyId.trim()) errors.push('familyId is required.');
  if (!config.childId || !config.childId.trim()) errors.push('childId is required.');
  if (!config.guardianId || !config.guardianId.trim()) errors.push('guardianId is required.');

  const validPlatforms: TrackingPlatform[] = ['web', 'android', 'ios', 'cross_platform'];
  if (config.platform && !validPlatforms.includes(config.platform)) {
    errors.push(`Unsupported platform '${config.platform}'.`);
  }

  if (
    typeof config.syncIntervalSeconds === 'number' &&
    (config.syncIntervalSeconds < 5 || config.syncIntervalSeconds > 3600)
  ) {
    errors.push('syncIntervalSeconds must be between 5 and 3600 seconds.');
  }

  if (config.retentionPolicy) {
    if (config.retentionPolicy.retentionDays < 1 || config.retentionPolicy.retentionDays > 365) {
      errors.push('retentionPolicy.retentionDays must be between 1 and 365 days.');
    }
  }

  if (config.requireExplicitConsentNotification === false) {
    errors.push('requireExplicitConsentNotification cannot be disabled for privacy compliance.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Migrates older or partial configuration snapshots to the current schema cleanly.
 */
export function migrateConfiguration(rawConfig: Record<string, unknown>): TrackingModuleConfiguration {
  const defaults = createDefaultConfiguration();
  const rawRetention = (rawConfig.retentionPolicy || {}) as Record<string, unknown>;

  return createDefaultConfiguration({
    ...defaults,
    apiEndpoint: typeof rawConfig.apiEndpoint === 'string' && rawConfig.apiEndpoint.trim()
      ? rawConfig.apiEndpoint.trim()
      : defaults.apiEndpoint,
    providerId: typeof rawConfig.providerId === 'string' && rawConfig.providerId.trim()
      ? rawConfig.providerId
      : defaults.providerId,
    appId: typeof rawConfig.appId === 'string' ? rawConfig.appId : defaults.appId,
    appName: typeof rawConfig.appName === 'string' && rawConfig.appName.trim()
      ? rawConfig.appName
      : defaults.appName,
    appClassification: typeof rawConfig.appClassification === 'string' && rawConfig.appClassification.trim()
      ? rawConfig.appClassification
      : defaults.appClassification,
    tenantId: typeof rawConfig.tenantId === 'string' && rawConfig.tenantId.trim()
      ? rawConfig.tenantId
      : defaults.tenantId,
    familyId: typeof rawConfig.familyId === 'string' && rawConfig.familyId.trim()
      ? rawConfig.familyId
      : defaults.familyId,
    childId: typeof rawConfig.childId === 'string' && rawConfig.childId.trim()
      ? rawConfig.childId
      : defaults.childId,
    guardianId: typeof rawConfig.guardianId === 'string' && rawConfig.guardianId.trim()
      ? rawConfig.guardianId
      : defaults.guardianId,
    guardianRole: typeof rawConfig.guardianRole === 'string' && rawConfig.guardianRole.trim()
      ? rawConfig.guardianRole
      : defaults.guardianRole,
    deviceId: typeof rawConfig.deviceId === 'string' ? rawConfig.deviceId : defaults.deviceId,
    platform: (['web', 'android', 'ios', 'cross_platform'].includes(String(rawConfig.platform))
      ? rawConfig.platform
      : defaults.platform) as TrackingPlatform,
    trackingMode: rawConfig.trackingMode === 'background' ? 'background' : 'foreground',
    syncIntervalSeconds:
      typeof rawConfig.syncIntervalSeconds === 'number' && rawConfig.syncIntervalSeconds >= 5
        ? rawConfig.syncIntervalSeconds
        : defaults.syncIntervalSeconds,
    maxOfflineQueueSize:
      typeof rawConfig.maxOfflineQueueSize === 'number' && rawConfig.maxOfflineQueueSize >= 10
        ? rawConfig.maxOfflineQueueSize
        : defaults.maxOfflineQueueSize,
    requireExplicitConsentNotification: true,
    retentionPolicy: {
      retentionDays:
        typeof rawRetention.retentionDays === 'number' && rawRetention.retentionDays >= 1
          ? Math.min(365, rawRetention.retentionDays)
          : defaults.retentionPolicy.retentionDays,
      autoPurgeEnabled:
        typeof rawRetention.autoPurgeEnabled === 'boolean'
          ? rawRetention.autoPurgeEnabled
          : defaults.retentionPolicy.autoPurgeEnabled,
      minimizePrecisionForAudit:
        typeof rawRetention.minimizePrecisionForAudit === 'boolean'
          ? rawRetention.minimizePrecisionForAudit
          : defaults.retentionPolicy.minimizePrecisionForAudit,
    },
    schemaVersion: CONFIG_SCHEMA_VERSION,
    moduleVersion: MODULE_VERSION,
    updatedAt: Date.now(),
  });
}
