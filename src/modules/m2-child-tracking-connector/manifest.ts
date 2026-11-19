/**
 * M2 Universal Child Tracking Connector Manifest (M2-UCTC v1.0.0)
 * Canonical Father API Contract: 4.0.0-M2FT
 * Lightweight client connector — zero Father admin dashboards, ZIP packagers, or module generators.
 */

import {
  CANONICAL_API_CONTRACT,
  CONNECTOR_DISPLAY_NAME,
  CONNECTOR_INTERNAL_ID,
  CONNECTOR_VERSION,
  M2_UCTC_PACKAGE_ID,
  M2_UCTC_VERSION,
  type ConnectorManifest,
} from './contracts.js';

export const M2_CHILD_TRACKING_CONNECTOR_MANIFEST: ConnectorManifest = {
  internalId: CONNECTOR_INTERNAL_ID,
  displayName: CONNECTOR_DISPLAY_NAME,
  version: CONNECTOR_VERSION,
  connectorPackage: M2_UCTC_PACKAGE_ID,
  connectorVersion: M2_UCTC_VERSION,
  canonicalContract: CANONICAL_API_CONTRACT,
  schemaVersion: '2.0.0',
  apiCompatibility: CANONICAL_API_CONTRACT,
  category: 'connector',
  portable: true,
  entryPoint: 'index.ts',
  capabilities: [
    'm2_master_api_connector',
    'father_api_4_0_0_m2ft_handshake',
    'https_endpoint_validation',
    'json_configuration_import',
    'child_app_registration',
    'child_app_authentication',
    'device_enrollment',
    'guardian_pairing_client',
    'consent_gated_location_sharing',
    'offline_queue_and_deduplication',
    'token_rotation_and_revocation',
  ],
  supportedPlatforms: ['web', 'android', 'ios', 'cross_platform'],
};
