/**
 * M2 Universal Child Tracking Module - Authoritative Module Manifest
 */

import {
  MODULE_DISPLAY_NAME,
  MODULE_INTERNAL_ID,
  MODULE_VERSION,
  type ModuleManifest,
} from './contracts.js';
import { CONFIG_SCHEMA_VERSION } from './schema.js';

export const CHILD_TRACKING_MODULE_MANIFEST: ModuleManifest = {
  internalId: MODULE_INTERNAL_ID,
  displayName: MODULE_DISPLAY_NAME,
  version: MODULE_VERSION,
  schemaVersion: CONFIG_SCHEMA_VERSION,
  apiCompatibility: 'v1',
  minM2CoreVersion: '1.0.0',
  maxM2CoreVersion: '2.x',
  category: 'safety',
  portable: true,
  entryPoint: 'index.ts',
  configSchemaPath: 'config.schema.json',
  dependencies: [
    { name: 'm2-universal-api-provider', versionRange: '>=1.0.0' },
  ],
  capabilities: [
    'app_registration',
    'device_enrollment',
    'guardian_pairing',
    'consent_gated_location_tracking',
    'foreground_background_permissions',
    'offline_queue_synchronization',
    'token_rotation_and_revocation',
    'multi_tenant_family_isolation',
  ],
  supportedPlatforms: ['web', 'android', 'ios', 'cross_platform'],
  rollbackVersions: ['0.9.0'],
};
