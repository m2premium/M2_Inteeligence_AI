/**
 * M2 Universal Child Tracking Connector Manifest (M2-UCTC v1.1.0)
 * Canonical Father API Contract: 4.0.0-M2FT
 * Father Dashboard Compatibility: v2.0
 * Lightweight client connector — zero Father admin dashboards, ZIP packagers, or module generators.
 */

import {
  CANONICAL_API_CONTRACT,
  CONNECTOR_DISPLAY_NAME,
  CONNECTOR_INTERNAL_ID,
  CONNECTOR_VERSION,
  FATHER_DASHBOARD_VERSION,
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
  fatherDashboardVersion: FATHER_DASHBOARD_VERSION,
  canonicalContract: CANONICAL_API_CONTRACT,
  schemaVersion: '2.1.0',
  apiCompatibility: CANONICAL_API_CONTRACT,
  category: 'connector',
  portable: true,
  entryPoint: 'index.ts',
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
    'location_unavailable_honest_reporting',
    'offline_queue_and_deduplication',
    'token_rotation_and_revocation',
    'remote_lifecycle_commands',
    'signed_command_verification',
    'canonical_status_synchronization',
  ],
  supportedPlatforms: ['web', 'android', 'ios', 'cross_platform'],
};
