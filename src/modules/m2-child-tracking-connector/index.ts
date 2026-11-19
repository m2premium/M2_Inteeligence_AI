/**
 * M2 Universal Child Tracking Connector (M2-UCTC v1.0.0) - Entry Point
 * Internal ID: m2ChildTrackingConnector
 * Display Name: M2 Child Tracking
 * Canonical Father API Contract: 4.0.0-M2FT
 */

import {
  M2ChildTrackingConnector,
  createM2ChildTrackingConnector,
} from './M2ChildTrackingConnector.js';
import type { M2ChildTrackingConnectorOptions } from './contracts.js';

export * from './contracts.js';
export * from './manifest.js';
export * from './endpointValidator.js';
export * from './M2ChildTrackingConnector.js';

let defaultConnector: M2ChildTrackingConnector | null = null;

function getConnector(connector?: M2ChildTrackingConnector): M2ChildTrackingConnector {
  if (connector) return connector;
  if (!defaultConnector) {
    defaultConnector = createM2ChildTrackingConnector();
  }
  return defaultConnector;
}

export async function initializeM2Tracking(
  options?: M2ChildTrackingConnectorOptions
) {
  if (options) {
    defaultConnector = createM2ChildTrackingConnector(options);
  }
  return getConnector().initializeM2Tracking();
}

export function importM2TrackingConfiguration(
  rawConfig: string | Record<string, unknown>,
  connector?: M2ChildTrackingConnector
) {
  return getConnector(connector).importM2TrackingConfiguration(rawConfig);
}

export async function registerChildApp(
  endpointOverride?: string,
  connector?: M2ChildTrackingConnector
) {
  return getConnector(connector).registerChildApp(endpointOverride);
}

export async function validateM2Connection(
  endpointOverride?: string,
  connector?: M2ChildTrackingConnector
) {
  return getConnector(connector).validateM2Connection(endpointOverride);
}

export async function connectToM2Master(
  endpointOverride?: string,
  connector?: M2ChildTrackingConnector
) {
  return getConnector(connector).connectToM2Master(endpointOverride);
}

export async function disconnectFromM2Master(connector?: M2ChildTrackingConnector) {
  return getConnector(connector).disconnectFromM2Master();
}

export function getM2ConnectionStatus(connector?: M2ChildTrackingConnector) {
  return getConnector(connector).getM2ConnectionStatus();
}

export async function requestTrackingPermission(
  options: {
    explicitUserConsent: boolean;
    notificationAcknowledged: boolean;
    mode?: 'foreground' | 'background';
  },
  connector?: M2ChildTrackingConnector
) {
  return getConnector(connector).requestTrackingPermission(options);
}

export async function startAuthorizedTracking(
  options?: {
    explicitUserConsent?: boolean;
    notificationAcknowledged?: boolean;
    mode?: 'foreground' | 'background';
    periodicIntervalSeconds?: number;
  },
  connector?: M2ChildTrackingConnector
) {
  return getConnector(connector).startAuthorizedTracking(options);
}

export async function stopTracking(connector?: M2ChildTrackingConnector) {
  return getConnector(connector).stopTracking();
}

export async function synchronizeTrackingData(connector?: M2ChildTrackingConnector) {
  return getConnector(connector).synchronizeTrackingData();
}

export async function revokeM2Authorization(connector?: M2ChildTrackingConnector) {
  return getConnector(connector).revokeM2Authorization();
}
