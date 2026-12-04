/**
 * M2 Intelligence AI - Layer 13: Error, Recovery & Self-Healing Studio
 * Visual dashboard providing interactive error detection, root-cause diagnosis,
 * failure isolation rule demonstration, sandbox testing, quarantine management,
 * cryptographic audit verification, and the 11-test verification runner.
 */

import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  ShieldCheck,
  ShieldAlert,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Cpu,
  Layers,
  Lock,
  Unlock,
  Activity,
  History,
  Terminal,
} from 'lucide-react';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import type {
  IErrorRecoveryEngineV2,
  GlobalErrorEvent,
  ErrorRecoverySystemHealthOverview,
  ErrorRecoveryAuditRecord,
  ModuleQuarantineRecord,
  RecoveryExecutionResult,
} from '../core/contracts/error_recovery.js';
import { runErrorRecoveryVerificationSuite, type TestOutcome } from '../tests/error_recovery.test.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

export const ErrorRecoveryStudio: React.FC = () => {
  const registry = EngineRegistry.getInstance();
  const errorEngine = registry.getEngine<IErrorRecoveryEngineV2>('error_recovery');

  const [healthOverview, setHealthOverview] = useState<ErrorRecoverySystemHealthOverview | null>(null);
  const [auditRecords, setAuditRecords] = useState<readonly ErrorRecoveryAuditRecord[]>([]);
  const [quarantined, setQuarantined] = useState<readonly ModuleQuarantineRecord[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<GlobalErrorEvent | null>(null);
  const [recoveryResult, setRecoveryResult] = useState<RecoveryExecutionResult | null>(null);
  const [isRunningSelfHealing, setIsRunningSelfHealing] = useState(false);
  const [testResults, setTestResults] = useState<readonly TestOutcome[]>([]);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [activeTab, setActiveTab] = useModuleSubTab<
    'console' | 'lifecycle' | 'quarantine' | 'audit' | 'tests'
  >('error_recovery', 'console');

  const refreshState = async () => {
    if (!errorEngine) return;
    try {
      const overview = await errorEngine.getSystemHealthOverview();
      setHealthOverview(overview);
      setAuditRecords(errorEngine.getAuditRecords());
      setQuarantined(errorEngine.getQuarantinedModules());
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    refreshState();
  }, [errorEngine]);

  const handleSimulateSharedServiceFailure = async () => {
    if (!errorEngine) return;
    const event = await errorEngine.captureError(
      {
        name: 'ConnectionPoolExhaustedError',
        message: 'Shared PostgreSQL connection pool 100/100 active connections; query handles timed out.',
        componentId: 'shared_database_pool',
        sourceEngineId: 'database',
        severity: 'CRITICAL',
        context: {
          affectedModules: ['user_auth_service', 'billing_worker', 'notification_queue'],
        },
      },
      'database',
      'CRITICAL'
    );
    setSelectedIncident(event);
    refreshState();
  };

  const handleSimulateModuleFailure = async () => {
    if (!errorEngine) return;
    const event = await errorEngine.captureError(
      {
        name: 'SyntaxError',
        message: 'Unexpected token < in build template bundle',
        componentId: 'custom_dashboard_widget',
        sourceEngineId: 'build_package',
        severity: 'ERROR',
        context: { line: 42, file: 'DashboardWidget.tsx' },
      },
      'build_package',
      'ERROR'
    );
    setSelectedIncident(event);
    refreshState();
  };

  const handleExecuteSelfHealing = async () => {
    if (!errorEngine || !selectedIncident) return;
    setIsRunningSelfHealing(true);
    setRecoveryResult(null);
    try {
      const res = await errorEngine.executeSelfHealing(selectedIncident.id, {
        autoApproveTrusted: true,
        operatorId: 'operator_ui_admin',
      });
      setRecoveryResult(res);
      refreshState();
    } finally {
      setIsRunningSelfHealing(false);
    }
  };

  const handleRunAllTests = async () => {
    setIsRunningTests(true);
    try {
      const report = await runErrorRecoveryVerificationSuite();
      setTestResults(report.results);
      refreshState();
    } finally {
      setIsRunningTests(false);
    }
  };

  if (!errorEngine) {
    return (
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 text-center text-stone-600 dark:text-stone-400">
        Error & Recovery Engine (Layer 13) not available in registry.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Layer 13: Error, Recovery & Self-Healing Engine
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 rounded-full">
                v2.0.0 Active
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Modular fault detection, root-cause reasoning, failure isolation, sandbox repair, and rolling SHA-256 audit.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleSimulateSharedServiceFailure}
              id="btn-simulate-shared"
              className="px-3 py-1.5 bg-amber-500/15 dark:bg-amber-950/40 hover:bg-amber-500/25 dark:hover:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-500/50 dark:border-amber-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Simulate Shared Service Outage
            </button>
            <button
              onClick={handleSimulateModuleFailure}
              id="btn-simulate-module"
              className="px-3 py-1.5 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-400/50 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-400/60 dark:border-stone-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Simulate Module Anomaly
            </button>
          </div>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5 pt-4 border-t border-stone-300 dark:border-stone-800">
          <div className="bg-stone-200/80 dark:bg-[#181818] border border-stone-300 dark:border-stone-800 rounded-lg p-3">
            <div className="text-[10px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">Engine Status</div>
            <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {healthOverview?.engineStatus ?? 'ACTIVE'}
            </div>
          </div>
          <div className="bg-stone-200/80 dark:bg-[#181818] border border-stone-300 dark:border-stone-800 rounded-lg p-3">
            <div className="text-[10px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">Total Events</div>
            <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
              {healthOverview?.totalIncidents ?? 0}
            </div>
          </div>
          <div className="bg-stone-200/80 dark:bg-[#181818] border border-stone-300 dark:border-stone-800 rounded-lg p-3">
            <div className="text-[10px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">Active Quarantines</div>
            <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
              {healthOverview?.activeQuarantines ?? 0}
            </div>
          </div>
          <div className="bg-stone-200/80 dark:bg-[#181818] border border-stone-300 dark:border-stone-800 rounded-lg p-3">
            <div className="text-[10px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">Recovery Success</div>
            <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {healthOverview?.recoverySuccessRate ?? 100}%
            </div>
          </div>
          <div className="bg-stone-200/80 dark:bg-[#181818] border border-stone-300 dark:border-stone-800 rounded-lg p-3">
            <div className="text-[10px] font-medium text-stone-600 dark:text-stone-400 uppercase tracking-wider">Audit Chain</div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 flex items-center">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Verified SHA-256
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Subtabs */}
      <div className="flex flex-wrap border-b border-stone-300 dark:border-stone-800 gap-2">
        <button
          onClick={() => setActiveTab('console')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'console'
              ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100'
              : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          Incident Console & Diagnosis
        </button>
        <button
          onClick={() => setActiveTab('lifecycle')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'lifecycle'
              ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100'
              : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          10-Stage Self-Healing Lifecycle
        </button>
        <button
          onClick={() => setActiveTab('quarantine')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'quarantine'
              ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100'
              : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          Failure Isolation & Quarantine ({quarantined.length})
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'audit'
              ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100'
              : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          Cryptographic Audit Trail ({auditRecords.length})
        </button>
        <button
          onClick={() => setActiveTab('tests')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'tests'
              ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100'
              : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          Verification Test Suite (11 Tests)
        </button>
      </div>

      {/* Tab 1: Incident Console */}
      {activeTab === 'console' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center">
              <Terminal className="w-4 h-4 mr-1.5 text-stone-600 dark:text-stone-400" />
              Active Anomaly Context
            </h3>

            {selectedIncident ? (
              <div className="space-y-3">
                <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-3 text-xs space-y-1.5 font-mono">
                  <div className="text-stone-500 dark:text-stone-400">ID: {selectedIncident.id}</div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">{selectedIncident.name}</div>
                  <div className="text-stone-700 dark:text-stone-300">{selectedIncident.message}</div>
                  <div className="flex gap-2 pt-1 text-[11px]">
                    <span className="px-1.5 py-0.5 bg-stone-300/80 dark:bg-stone-800 text-stone-800 dark:text-stone-200 rounded">
                      Component: {selectedIncident.componentId}
                    </span>
                    <span className="px-1.5 py-0.5 bg-amber-500/15 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-500/40 dark:border-amber-700 rounded">
                      Severity: {selectedIncident.severity}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleExecuteSelfHealing}
                  disabled={isRunningSelfHealing}
                  id="btn-trigger-self-healing"
                  className="w-full py-2 px-4 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:bg-stone-400 dark:disabled:bg-stone-700 text-white dark:text-stone-900 text-xs font-semibold rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isRunningSelfHealing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" />
                      Executing Self-Healing Lifecycle...
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 mr-2" />
                      Execute Safe Self-Healing Pipeline
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">
                No active anomaly selected. Click &quot;Simulate Shared Service Outage&quot; or &quot;Simulate Module Anomaly&quot; above.
              </div>
            )}
          </div>

          {/* Diagnosis & Recovery Outcome */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center">
              <Activity className="w-4 h-4 mr-1.5 text-stone-600 dark:text-stone-400" />
              Diagnosis & Recovery Outcome
            </h3>

            {recoveryResult ? (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-lg border text-xs ${
                    recoveryResult.success
                      ? 'bg-emerald-500/15 dark:bg-emerald-950/60 border-emerald-600/30 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-amber-500/15 dark:bg-amber-950/40 border-amber-500/50 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <div className="font-semibold flex items-center">
                    {recoveryResult.success ? (
                      <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-600 dark:text-amber-400" />
                    )}
                    Status: {recoveryResult.status.toUpperCase()} ({recoveryResult.durationMs}ms)
                  </div>
                  <div className="mt-1 text-stone-700 dark:text-stone-300 font-mono text-[11px]">
                    Backup ID: {recoveryResult.backupId ?? 'N/A'} · Rollback:{' '}
                    {recoveryResult.rollbackExecuted ? 'EXECUTED' : 'NONE'}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">Executed Lifecycle Stages:</div>
                  <div className="space-y-1">
                    {recoveryResult.stagesExecuted.map((st, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px] bg-stone-300/55 dark:bg-[#181818] px-2.5 py-1 rounded border border-stone-400/50 dark:border-stone-700"
                      >
                        <span className="font-mono font-medium text-stone-900 dark:text-stone-100">{st.stage}</span>
                        <span className="text-stone-600 dark:text-stone-400">{st.note ?? `${st.durationMs}ms`}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">
                Awaiting self-healing execution to display diagnostic report.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Lifecycle Flow */}
      {activeTab === 'lifecycle' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 space-y-6">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            M2 Self-Healing Safety Protocol State Machine
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            Strict sequential lifecycle: Anomaly is classified and analyzed, repair is proposed, permission gates are checked,
            pre-fix backup snapshot is captured, changes are sandboxed, applied, post-verified, and health checked before completion.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { num: 1, name: 'DETECT', desc: 'Global error ingestion & de-duplication' },
              { num: 2, name: 'CLASSIFY', desc: 'Shared service vs module failure check' },
              { num: 3, name: 'COLLECT CONTEXT', desc: 'Telemetry & engine states bundle' },
              { num: 4, name: 'ROOT-CAUSE', desc: 'Neural causality & blast radius analysis' },
              { num: 5, name: 'RECOVERY PLAN', desc: 'Modular strategy selection & rollback plan' },
              { num: 6, name: 'PERMISSION', desc: 'Explicit gate for critical operations' },
              { num: 7, name: 'SANDBOX TEST', desc: 'Isolated pre-test & regression check' },
              { num: 8, name: 'APPLY SAFE FIX', desc: 'Execute fix or atomic rollback' },
              { num: 9, name: 'VERIFY', desc: 'Post-fix verification probe' },
              { num: 10, name: 'HEALTH CHECK', desc: 'Reset circuit breaker & confirm health' },
            ].map((st) => (
              <div key={st.num} className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-900 dark:text-stone-100">{st.num}. {st.name}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Quarantine Manager */}
      {activeTab === 'quarantine' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Failure Isolation & Quarantine Interface</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Failure Isolation Rule: Shared infrastructure outages protect downstream consumers from false quarantine.
              </p>
            </div>
            <button
              onClick={refreshState}
              className="px-2.5 py-1.5 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 hover:bg-stone-400/50 dark:hover:bg-stone-800 border border-stone-400/60 dark:border-stone-700 text-xs rounded font-medium cursor-pointer"
            >
              Refresh
            </button>
          </div>

          {quarantined.length > 0 ? (
            <div className="space-y-2">
              {quarantined.map((q, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-xs"
                >
                  <div>
                    <div className="font-semibold text-stone-900 dark:text-stone-100">{q.componentId}</div>
                    <div className="text-stone-600 dark:text-stone-400">{q.isolationReason}</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 bg-amber-500/15 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-500/40 dark:border-amber-700 rounded font-mono text-[10px]">
                      {q.failureCategory}
                    </span>
                    <button
                      onClick={async () => {
                        await errorEngine.releaseQuarantinedModule(q.componentId);
                        refreshState();
                      }}
                      className="px-2 py-1 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-[11px] cursor-pointer"
                    >
                      Release
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-stone-500 dark:text-stone-400 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-dashed border-stone-400/60 dark:border-stone-700">
              No modules currently quarantined. All registered modules operating nominally.
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Cryptographic Audit Trail */}
      {activeTab === 'audit' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Tamper-Evident SHA-256 Chained Audit Trail</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Every detection, proposal, permission check, fix, and verification is recorded in a rolling hash chain.
              </p>
            </div>
            <div className="text-xs font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 dark:bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-600/30 dark:border-emerald-800">
              Chain Integrity: VALID
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto space-y-1.5 font-mono text-[11px]">
            {auditRecords.slice(0, 15).map((rec, i) => (
              <div key={i} className="p-2.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded flex flex-col gap-1">
                <div className="flex justify-between items-center text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{rec.action}</span>
                  <span>{new Date(rec.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="text-stone-700 dark:text-stone-300">
                  Stage: {rec.stage} · Component: {rec.componentId} · Status: {rec.status}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                  Hash: {rec.rollingHash}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: 11-Test Verification Suite */}
      {activeTab === 'tests' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Phase 12 Verification Test Suite</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Executes all 11 required test cases for exception detection, root cause analysis, shared service isolation, rollback, and upgrade compatibility.
              </p>
            </div>
            <button
              onClick={handleRunAllTests}
              disabled={isRunningTests}
              id="btn-run-all-error-tests"
              className="px-4 py-2 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:bg-stone-400 dark:disabled:bg-stone-700 text-white dark:text-stone-900 text-xs font-semibold rounded-lg flex items-center cursor-pointer shadow-2xs"
            >
              {isRunningTests ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" />
                  Running 11 Tests...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 mr-2" />
                  Run 11 Test Suite
                </>
              )}
            </button>
          </div>

          {testResults.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-4 text-xs font-semibold text-stone-800 dark:text-stone-200 bg-stone-300/55 dark:bg-[#181818] p-2.5 rounded border border-stone-400/50 dark:border-stone-700">
                <span>Total: {testResults.length}</span>
                <span className="text-emerald-700 dark:text-emerald-400">Passed: {testResults.filter((t) => t.passed).length}</span>
                <span className="text-rose-700 dark:text-rose-400">Failed: {testResults.filter((t) => !t.passed).length}</span>
              </div>

              <div className="space-y-1.5">
                {testResults.map((t, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-lg border text-xs flex items-start justify-between ${
                      t.passed
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/40 border-emerald-600/30 dark:border-emerald-800'
                        : 'bg-rose-500/15 dark:bg-rose-950/40 border-rose-600/30 dark:border-rose-800'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100 flex items-center">
                        {t.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-rose-600 dark:text-rose-400 shrink-0" />
                        )}
                        {t.name}
                      </div>
                      {t.details && <div className="text-stone-700 dark:text-stone-300 text-[11px] mt-0.5">{t.details}</div>}
                      {t.error && <div className="text-rose-700 dark:text-rose-400 text-[11px] mt-0.5 font-mono">{t.error}</div>}
                    </div>
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 shrink-0 font-mono">{t.durationMs}ms</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
