/**
 * M2 Universal Child Tracking Connector Panel (M2-UCTC v1.0.0)
 * Internal ID: m2ChildTrackingConnector
 * Display Name: M2 Child Tracking
 * Canonical Father API Contract: 4.0.0-M2FT
 *
 * Lightweight Child App connector screen inside Settings displaying ONLY:
 * 1. M2 Master API Address (Option A: HTTPS Endpoint URL | Option B: Import Config JSON)
 * 2. Child App Registration (Auto-detected metadata & unique installation ID)
 * 3. Connect to M2 Master
 * 4. Connection Status
 * 5. Authorized Tracking Status (Consent & OS permission gated)
 * 6. Disconnect / Revoke Authorization
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  FileJson,
  Link2,
  Lock,
  MapPin,
  RefreshCw,
  Save,
  ShieldCheck,
  Unplug,
  Upload,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { EngineRegistry } from '../../core/registry/EngineRegistry.js';
import { ChildTrackingModuleEngine } from '../../core/engines/ChildTrackingModuleEngine.js';
import {
  CONNECTOR_INTERNAL_ID,
  M2ChildTrackingConnector,
  createM2ChildTrackingConnector,
  looksLikeJsonInput,
  type ConnectorConnectionStatus,
  type ConnectorStateSnapshot,
} from '../../modules/m2-child-tracking-connector/index.js';
import type { TrackingMode } from '../../modules/m2-universal-child-tracking/contracts.js';

function formatTime(ts?: number): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(ts);
  }
}

function statusVisual(status: ConnectorConnectionStatus): {
  classes: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'Connected':
      return {
        classes:
          'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        icon: <Wifi className="w-3 h-3 shrink-0" />,
      };
    case 'Connecting':
      return {
        classes:
          'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        icon: <RefreshCw className="w-3 h-3 shrink-0 animate-spin" />,
      };
    case 'Connection Failed':
      return {
        classes:
          'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
      };
    case 'Authorization Required':
      return {
        classes:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        icon: <Lock className="w-3 h-3 shrink-0" />,
      };
    case 'Disconnected':
    case 'Not Connected':
    default:
      return {
        classes:
          'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700',
        icon: <WifiOff className="w-3 h-3 shrink-0" />,
      };
  }
}

export const M2ChildTrackingConnectorPanel: React.FC = () => {
  const connector = useMemo<M2ChildTrackingConnector>(() => {
    const registry = EngineRegistry.getInstance();
    const engine = registry.getEngine<ChildTrackingModuleEngine>(CONNECTOR_INTERNAL_ID);
    if (engine) {
      return engine.getConnector();
    }
    return createM2ChildTrackingConnector({
      namespace: 'm2_ai_intelligence_connector_v2',
      defaultEndpoint: '',
      allowLocalLoopback:
        typeof window !== 'undefined' &&
        ['localhost', '127.0.0.1', '::1'].includes((window.location?.hostname || '').toLowerCase()),
    });
  }, []);

  const [snapshot, setSnapshot] = useState<ConnectorStateSnapshot>(() => connector.getSnapshot());
  const [configMethod, setConfigMethod] = useState<'url' | 'json'>('url');
  const [endpointInput, setEndpointInput] = useState<string>(() => connector.getEndpoint());
  const [jsonInput, setJsonInput] = useState<string>('');
  const [showAdvancedPairing, setShowAdvancedPairing] = useState(false);

  const [familyId, setFamilyId] = useState(
    () => snapshot.importedConfig?.familyId || 'family_primary'
  );
  const [childId, setChildId] = useState(
    () => snapshot.importedConfig?.childId || 'child_primary'
  );
  const [guardianId, setGuardianId] = useState(
    () => snapshot.importedConfig?.guardianId || 'guardian_primary'
  );
  const [pairingConsent, setPairingConsent] = useState(false);
  const [sharingConsent, setSharingConsent] = useState(false);
  const [notificationAck, setNotificationAck] = useState(false);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>('foreground');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const syncFromConnector = useCallback((next: ConnectorStateSnapshot) => {
    setSnapshot(next);
    if (next.endpoint) {
      setEndpointInput((prev) => prev || next.endpoint);
    }
    if (next.importedConfig?.familyId) setFamilyId(next.importedConfig.familyId);
    if (next.importedConfig?.childId) setChildId(next.importedConfig.childId);
    if (next.importedConfig?.guardianId) setGuardianId(next.importedConfig.guardianId);
  }, []);

  useEffect(() => {
    void connector.initializeM2Tracking().then(syncFromConnector);
    return connector.subscribe(syncFromConnector);
  }, [connector, syncFromConnector]);

  const handleEndpointChange = (value: string) => {
    if (looksLikeJsonInput(value)) {
      setFeedback({
        type: 'error',
        message:
          'JSON configuration cannot be pasted into the HTTPS URL field. Use Option B (Import Config JSON).',
      });
      return;
    }
    setEndpointInput(value);
  };

  const handleImportJson = () => {
    setFeedback(null);
    const res = connector.importM2TrackingConfiguration(jsonInput);
    if (res.valid && res.config) {
      setEndpointInput(res.config.apiEndpoint);
      setFeedback({
        type: 'success',
        message: `Imported M2 API configuration (${res.config.contractVersion}). Ready to connect.`,
      });
    } else {
      setFeedback({
        type: 'error',
        message: res.errors[0] || 'Invalid M2 API configuration JSON.',
      });
    }
  };

  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setJsonInput(content);
      const res = connector.importM2TrackingConfiguration(content);
      if (res.valid && res.config) {
        setEndpointInput(res.config.apiEndpoint);
        setFeedback({
          type: 'success',
          message: `Imported '${file.name}' (${res.config.contractVersion}).`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.errors[0] || `Failed to import '${file.name}'.`,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRegisterApp = async () => {
    setBusyAction('register');
    setFeedback(null);
    try {
      const res = await connector.registerChildApp(endpointInput);
      if (res.success && res.data) {
        setFeedback({
          type: 'success',
          message: `Registered '${res.data.appName}' (${res.data.appCredentialId}).`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error?.message || 'Child App registration failed.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleConnect = async () => {
    setBusyAction('connect');
    setFeedback(null);
    try {
      const res = await connector.connectToM2Master(endpointInput);
      if (res.success) {
        setFeedback({
          type: 'success',
          message:
            res.summary?.instructions ||
            'Connected and authenticated with M2 Master Father Tracking Service.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to connect to M2 Master Tracking API.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestConnection = async () => {
    setBusyAction('test');
    setFeedback(null);
    try {
      const res = await connector.validateM2Connection(endpointInput);
      if (res.success) {
        setFeedback({
          type: 'info',
          message: `Father API reachable (${res.serverContractVersion || '4.0.0-M2FT'}, ${res.latencyMs ?? 0}ms). Status: ${res.status}.`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Connection validation failed.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveConnection = () => {
    setFeedback(null);
    const res = connector.saveConnection(endpointInput);
    if (res.success) {
      setFeedback({
        type: 'success',
        message: 'Verified M2 Master connection saved.',
      });
    } else {
      setFeedback({
        type: 'error',
        message: res.error || 'Could not save connection.',
      });
    }
  };

  const handleDisconnect = async () => {
    setBusyAction('disconnect');
    try {
      await connector.disconnectFromM2Master();
      setSharingConsent(false);
      setNotificationAck(false);
      setFeedback({
        type: 'info',
        message: 'Disconnected from M2 Master Tracking API.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCompletePairing = async () => {
    setBusyAction('pairing');
    setFeedback(null);
    try {
      const res = await connector.completeGuardianPairing({
        familyId,
        childId,
        guardianId,
        explicitConsent: pairingConsent,
        mode: trackingMode,
      });
      if (res.success) {
        setFeedback({
          type: 'success',
          message: 'Parent/Guardian pairing authorized by M2 Master.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error?.message || 'Pairing authorization failed.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleTracking = async () => {
    setFeedback(null);
    if (snapshot.locationSharingActive) {
      setBusyAction('stop');
      try {
        await connector.stopTracking();
        setFeedback({ type: 'info', message: 'Location tracking stopped.' });
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setBusyAction('sharing');
    try {
      const res = await connector.startAuthorizedTracking({
        explicitUserConsent: sharingConsent,
        notificationAcknowledged: notificationAck,
        mode: trackingMode,
      });
      if (res.started) {
        setFeedback({
          type: 'success',
          message: 'Authorized tracking active. Use "Sync Now" to transmit an immediate fix.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Location permission or authorization not granted.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncLocation = async () => {
    setBusyAction('sync');
    setFeedback(null);
    try {
      const res = await connector.synchronizeTrackingData();
      if (res.synced && res.fix) {
        setFeedback({
          type: 'success',
          message: `Synced fix (${res.fix.latitude.toFixed(4)}, ${res.fix.longitude.toFixed(4)}) to M2 Master.`,
        });
      } else if (res.queuedOffline) {
        setFeedback({
          type: 'info',
          message: 'Offline: location fix queued for delivery when connection resumes.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to capture or send location.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokeAuthorization = async () => {
    setBusyAction('revoke');
    setFeedback(null);
    try {
      await connector.revokeM2Authorization();
      setPairingConsent(false);
      setSharingConsent(false);
      setNotificationAck(false);
      setFeedback({
        type: 'info',
        message: 'Authorization and credentials revoked.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const badge = statusVisual(snapshot.status);

  return (
    <div className="space-y-4 text-xs text-stone-700 dark:text-stone-300">
      {/* 4. Connection Status & Header */}
      <div className="pb-3 border-b border-stone-200 dark:border-stone-800 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 leading-tight">
                Connect to M2 Master Tracking API
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 leading-snug">
                Connect this application to your authorized M2 Master Father Tracking Service.
              </p>
            </div>
          </div>
          <span
            data-testid="connector-status-badge"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap shrink-0 ${badge.classes}`}
          >
            {badge.icon}
            <span>{snapshot.status}</span>
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-stone-500 dark:text-stone-400 font-mono">
          <span>{snapshot.connectorPackage} v{snapshot.connectorVersion}</span>
          <span aria-hidden="true">·</span>
          <span>Contract {snapshot.canonicalContract}</span>
          {snapshot.contractCompatible && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Compatible</span>
            </>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {(feedback || snapshot.statusMessage) && (
        <div
          className={`p-2.5 rounded-lg border text-[11px] leading-snug ${
            feedback?.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
              : feedback?.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-stone-50 dark:bg-stone-800/60 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          {feedback ? feedback.message : snapshot.statusMessage}
        </div>
      )}

      {/* 1. M2 Master API Address (Option A & Option B) */}
      <div className="p-3 rounded-lg border border-stone-200 dark:border-stone-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-stone-900 dark:text-stone-100">
            1. M2 Master API Address
          </span>
          <div className="inline-flex rounded-md border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-stone-900">
            <button
              type="button"
              onClick={() => setConfigMethod('url')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                configMethod === 'url'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              Option A: HTTPS URL
            </button>
            <button
              type="button"
              onClick={() => setConfigMethod('json')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                configMethod === 'json'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              Option B: Import JSON
            </button>
          </div>
        </div>

        {configMethod === 'url' ? (
          <div className="space-y-2">
            <label
              htmlFor="m2-master-endpoint-input"
              className="flex items-center gap-1.5 text-[11px] font-medium text-stone-700 dark:text-stone-300"
            >
              <Link2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>M2 Master Tracking API Endpoint</span>
            </label>
            <input
              id="m2-master-endpoint-input"
              type="url"
              value={endpointInput}
              onChange={(e) => handleEndpointChange(e.target.value)}
              placeholder="https://father-api.example.com/api/tracking"
              className="w-full px-2.5 py-2 rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-[11px] text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {snapshot.isDevelopmentPreviewEndpoint && snapshot.endpoint && (
              <p className="text-[10px] text-amber-700 dark:text-amber-400">
                Preview/development endpoint detected. Do not rely on this URL for permanent production.
              </p>
            )}
            <p className="text-[10px] text-stone-500 dark:text-stone-400">
              HTTPS endpoint URL only. To paste a JSON configuration object, use Option B.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="m2-master-json-input"
                className="flex items-center gap-1.5 text-[11px] font-medium text-stone-700 dark:text-stone-300"
              >
                <FileJson className="w-3.5 h-3.5 text-emerald-600" />
                <span>Official M2 API Configuration JSON</span>
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-stone-200 dark:border-stone-700 text-[10px] font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <Upload className="w-3 h-3" />
                <span>Load .json</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleJsonFileUpload}
                className="hidden"
              />
            </div>
            <textarea
              id="m2-master-json-input"
              rows={4}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='{"apiEndpoint":"https://father-api.example.com/api/tracking","contractVersion":"4.0.0-M2FT"}'
              className="w-full px-2.5 py-2 rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-[10px] text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={handleImportJson}
              className="w-full py-1.5 px-3 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-[11px] font-semibold transition"
            >
              Import M2 API Configuration
            </button>
          </div>
        )}
      </div>

      {/* 2. Child App Registration */}
      <div className="p-3 rounded-lg border border-stone-200 dark:border-stone-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-stone-900 dark:text-stone-100">
            2. Child App Registration
          </span>
          <span
            className={`text-[10px] font-semibold ${
              snapshot.appRegistration?.status === 'active'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            {snapshot.appRegistration?.status === 'active' ? 'Registered' : 'Not Registered'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-y-1 text-[10px] font-mono tabular-nums">
          <span className="text-stone-500">Application</span>
          <span className="text-right text-stone-900 dark:text-stone-100 truncate">
            {snapshot.metadata.appName} (v{snapshot.metadata.appVersion})
          </span>
          <span className="text-stone-500">App ID</span>
          <span className="text-right text-stone-900 dark:text-stone-100 truncate">
            {snapshot.metadata.appId}
          </span>
          <span className="text-stone-500">Environment / Platform</span>
          <span className="text-right text-stone-900 dark:text-stone-100">
            {snapshot.metadata.environment} · {snapshot.metadata.platform}
          </span>
          <span className="text-stone-500">Installation ID</span>
          <span className="text-right text-stone-900 dark:text-stone-100 truncate">
            {snapshot.metadata.installationId}
          </span>
          {snapshot.appRegistration?.appCredentialId && (
            <>
              <span className="text-stone-500">Credential ID</span>
              <span className="text-right text-emerald-700 dark:text-emerald-400 truncate">
                {snapshot.appRegistration.appCredentialId}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleRegisterApp}
          disabled={busyAction !== null || !endpointInput}
          className="w-full py-1.5 px-3 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-[10px] font-semibold disabled:opacity-50 transition"
        >
          Register Child App
        </button>
      </div>

      {/* 3. Connect to M2 Master & 6. Disconnect */}
      <div className="p-3 rounded-lg border border-stone-200 dark:border-stone-800 space-y-2">
        <span className="text-[11px] font-semibold text-stone-900 dark:text-stone-100 block">
          3. Connect to M2 Master
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleConnect}
            disabled={busyAction !== null}
            className="px-3 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
          >
            <Wifi className="w-3.5 h-3.5 shrink-0" />
            <span>Connect to M2 Master</span>
          </button>

          <button
            type="button"
            onClick={handleTestConnection}
            disabled={busyAction !== null}
            className="px-3 py-2 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>Test Connection</span>
          </button>

          <button
            type="button"
            onClick={handleSaveConnection}
            disabled={busyAction !== null}
            className="px-3 py-2 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span>Save Connection</span>
          </button>

          <button
            type="button"
            onClick={handleDisconnect}
            disabled={busyAction !== null}
            className="px-3 py-2 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 text-stone-700 dark:text-stone-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
          >
            <Unplug className="w-3.5 h-3.5 shrink-0" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {/* 5. Authorized Tracking Status & 6. Revoke Authorization */}
      <div className="p-3 rounded-lg border border-stone-200 dark:border-stone-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>5. Authorized Tracking Status</span>
          </span>
          <span
            className={`text-[10px] font-semibold ${
              snapshot.locationSharingActive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            {snapshot.locationSharingActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        {snapshot.status !== 'Connected' && (
          <p className="text-[10px] text-stone-500 dark:text-stone-400">
            Tracking remains inactive until M2 Master connection, Parent/Guardian pairing, explicit consent, and OS location permission are confirmed.
          </p>
        )}

        {snapshot.status === 'Connected' && snapshot.authorizedSummary && !snapshot.authorizedSummary.pairingActive && (
          <div className="space-y-2 pt-1 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5 text-[11px]">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Parent / Guardian Pairing</span>
              </span>
              <button
                type="button"
                onClick={() => setShowAdvancedPairing((v) => !v)}
                className="text-[10px] text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 inline-flex items-center gap-0.5"
              >
                <span>Details</span>
                {showAdvancedPairing ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>

            {showAdvancedPairing && (
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  value={familyId}
                  onChange={(e) => setFamilyId(e.target.value)}
                  placeholder="Family ID"
                  className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-[10px]"
                />
                <input
                  type="text"
                  value={childId}
                  onChange={(e) => setChildId(e.target.value)}
                  placeholder="Child ID"
                  className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-[10px]"
                />
                <input
                  type="text"
                  value={guardianId}
                  onChange={(e) => setGuardianId(e.target.value)}
                  placeholder="Guardian ID"
                  className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-[10px]"
                />
              </div>
            )}

            <label className="flex items-start gap-2 text-[10px] cursor-pointer">
              <input
                type="checkbox"
                checked={pairingConsent}
                onChange={(e) => setPairingConsent(e.target.checked)}
                className="mt-0.5 rounded border-stone-300"
              />
              <span>Confirm authorized Parent/Guardian pairing consent for this Child App.</span>
            </label>
            <button
              type="button"
              onClick={handleCompletePairing}
              disabled={busyAction !== null}
              className="w-full py-1.5 px-3 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
            >
              Authorize Pairing
            </button>
          </div>
        )}

        {snapshot.status === 'Connected' && snapshot.authorizedSummary?.pairingActive && (
          <div className="space-y-2.5 pt-1 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Guardian Pairing Verified</span>
              </span>
              <select
                value={trackingMode}
                onChange={(e) => setTrackingMode(e.target.value as TrackingMode)}
                className="px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-[10px]"
              >
                <option value="foreground">Foreground</option>
                <option value="background">Background</option>
              </select>
            </div>

            {!snapshot.locationSharingActive && (
              <div className="space-y-1.5">
                <label className="flex items-start gap-2 text-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sharingConsent}
                    onChange={(e) => setSharingConsent(e.target.checked)}
                    className="mt-0.5 rounded border-stone-300"
                  />
                  <span>Explicitly grant OS location tracking consent (never activated silently).</span>
                </label>
                <label className="flex items-start gap-2 text-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationAck}
                    onChange={(e) => setNotificationAck(e.target.checked)}
                    className="mt-0.5 rounded border-stone-300"
                  />
                  <span>Display active location-sharing notice while tracking is active.</span>
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleToggleTracking}
                disabled={busyAction !== null}
                className={`px-2.5 py-1.5 rounded-md text-[10px] font-semibold whitespace-nowrap ${
                  snapshot.locationSharingActive
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {snapshot.locationSharingActive ? 'Stop Tracking' : 'Start Authorized Tracking'}
              </button>
              <button
                type="button"
                onClick={handleSyncLocation}
                disabled={busyAction !== null || !snapshot.locationSharingActive}
                className="px-2.5 py-1.5 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap disabled:opacity-50"
              >
                <Compass className="w-3 h-3" />
                <span>Sync Now</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-y-1 pt-2 border-t border-stone-200 dark:border-stone-800 text-[10px] font-mono tabular-nums">
              <span className="text-stone-500">Sync Queue</span>
              <span className="text-right">
                {snapshot.syncStatus.connectivity} · {snapshot.syncStatus.pendingQueueCount} queued
              </span>
              <span className="text-stone-500">Last Sync</span>
              <span className="text-right">{formatTime(snapshot.syncStatus.lastSuccessfulSyncAt)}</span>
            </div>
          </div>
        )}

        {/* 6. Revoke Authorization */}
        {(snapshot.status === 'Connected' || snapshot.appRegistration?.status === 'active') && (
          <button
            type="button"
            onClick={handleRevokeAuthorization}
            disabled={busyAction !== null}
            className="w-full py-1.5 px-2.5 rounded-md border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[10px] font-semibold whitespace-nowrap disabled:opacity-50"
          >
            Revoke Authorization
          </button>
        )}
      </div>
    </div>
  );
};
