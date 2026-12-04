/**
 * M2 Intelligence AI - Phase 13 Studio
 * Layer 14: Update, Upgrade, Version & Migration Studio
 *
 * Full production interface for:
 * - 12-Stage Staged Update Lifecycle
 * - AI Deep Intelligence Controlled Self-Upgrade
 * - Zero-Data-Loss Rollback & State Snapshots
 * - Global Version & Deprecation Matrix
 * - Cryptographic SHA-256 Rolling Audit Trail
 * - Automated 13-Test Verification Suite
 */

import React, { useState, useEffect } from 'react';
import type {
  IBackupRestoreRollbackEngine,
  IUpdateUpgradeEngine,
  IVersionMigrationManager,
  StateSnapshot,
} from '../core/contracts/layers.js';
import type {
  UpdatePlanV2,
  UpdateExecutionResultV2,
  UpdateManifest,
  SelfUpgradeProposal,
  ComponentVersionInfo,
  UpdateAuditRecord,
} from '../core/contracts/update_upgrade.js';
import {
  RefreshCw,
  ShieldCheck,
  RotateCcw,
  PlusCircle,
  Clock,
  ArrowRight,
  Database,
  Lock,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Activity,
  Zap,
  Layers,
  Terminal,
  Play,
  ShieldAlert,
  Sliders,
  Check,
  XCircle,
} from 'lucide-react';
import { runPhase13TestSuite, type Phase13SuiteReport } from '../tests/update_upgrade.test.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

interface UpgradeSimulatorProps {
  updateEngine: IUpdateUpgradeEngine;
  migrationManager: IVersionMigrationManager;
  backupEngine: IBackupRestoreRollbackEngine;
}

type StudioTab = 'staged_lifecycle' | 'self_upgrade' | 'rollback_snapshots' | 'version_matrix' | 'audit_trail' | 'test_suite';

export const UpgradeSimulator: React.FC<UpgradeSimulatorProps> = ({
  updateEngine,
  migrationManager,
  backupEngine,
}) => {
  const [activeSubTab, setActiveSubTab] = useModuleSubTab<StudioTab>('upgrade', 'staged_lifecycle');
  const [currentVersion, setCurrentVersion] = useState<string>(() => updateEngine.getGlobalVersion());
  const [availableUpdates, setAvailableUpdates] = useState<readonly UpdateManifest[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('m2-update-v2.1.0-release');
  const [customVersion, setCustomVersion] = useState<string>('2.1.0');
  const [activePlan, setActivePlan] = useState<UpdatePlanV2 | null>(null);
  const [lastResult, setLastResult] = useState<UpdateExecutionResultV2 | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [snapshots, setSnapshots] = useState<readonly StateSnapshot[]>(() => backupEngine.listSnapshots());

  // Self-Upgrade state
  const [selfUpgradeTarget, setSelfUpgradeTarget] = useState<string>('2.2.0');
  const [selfUpgradeReason, setSelfUpgradeReason] = useState<string>(
    'Optimize DAG scheduling throughput and neural tensor streaming for low-latency multi-turn operations.'
  );
  const [currentProposal, setCurrentProposal] = useState<SelfUpgradeProposal | null>(null);
  const [proposalOperator, setProposalOperator] = useState<string>('authorized_admin_operator');

  // Audit state
  const [auditRecords, setAuditRecords] = useState<readonly UpdateAuditRecord[]>(() => updateEngine.getAuditRecords());
  const [auditVerification, setAuditVerification] = useState(() => updateEngine.verifyAuditIntegrity());

  // Version registry & deprecations state
  const [componentsList, setComponentsList] = useState<readonly ComponentVersionInfo[]>(() => updateEngine.getComponentVersions());

  // Test Suite state
  const [testReport, setTestReport] = useState<Phase13SuiteReport | null>(null);
  const [isRunningTests, setIsRunningTests] = useState<boolean>(false);

  // Initial load
  useEffect(() => {
    updateEngine.checkForUpdates('stable').then((manifests) => {
      setAvailableUpdates(manifests);
      if (manifests.length > 0) {
        setSelectedPackageId(manifests[0].packageId);
      }
    });
  }, [updateEngine]);

  const refreshState = () => {
    setCurrentVersion(updateEngine.getGlobalVersion());
    setSnapshots(backupEngine.listSnapshots());
    setAuditRecords(updateEngine.getAuditRecords());
    setAuditVerification(updateEngine.verifyAuditIntegrity());
    setComponentsList(updateEngine.getComponentVersions());
  };

  // --------------------------------------------------------------------------
  // Handlers: Staged 12-Step Lifecycle
  // --------------------------------------------------------------------------
  const handlePlanUpgrade = async () => {
    setIsProcessing(true);
    setLogs([`[Update Studio] Initiating planning for target package/version: ${selectedPackageId || customVersion}...`]);

    try {
      const plan = await updateEngine.planUpgrade(selectedPackageId || customVersion);
      setActivePlan(plan);
      setLogs((prev) => [
        ...prev,
        `[Update Studio] Plan ${plan.planId} generated successfully.`,
        `[Update Studio] Risk level: ${plan.riskLevel.toUpperCase()}, Urgency: ${plan.urgency.toUpperCase()}.`,
        `[Update Studio] Pre-flight checks passed: ${plan.preFlightChecksPassed}.`,
        `[Update Studio] Pre-update snapshot ID assigned: ${plan.backupSnapshotId}.`,
        `[Update Studio] 12 lifecycle stages mapped with dependency topology.`,
      ]);
      refreshState();
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        `[Update Studio Error]: ${err instanceof Error ? err.message : String(err)}`,
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteUpgrade = async () => {
    if (!activePlan) return;
    setIsProcessing(true);
    setLogs((prev) => [...prev, `[Update Studio] Executing 12-stage upgrade lifecycle for plan ${activePlan.planId}...`]);

    try {
      const result = await updateEngine.executeUpgrade(activePlan, { operatorId: 'console_admin' });
      setLastResult(result);
      setLogs((prev) => [...prev, ...result.logs]);
      refreshState();
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        `[Update Studio Error]: ${err instanceof Error ? err.message : String(err)}`,
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  // --------------------------------------------------------------------------
  // Handlers: Self-Upgrade
  // --------------------------------------------------------------------------
  const handleProposeSelfUpgrade = async () => {
    setIsProcessing(true);
    setLogs([`[Self-Upgrade] Deep Intelligence reasoning initiated for v${selfUpgradeTarget}...`]);

    try {
      const proposal = await updateEngine.proposeSelfUpgrade(selfUpgradeTarget, selfUpgradeReason);
      setCurrentProposal(proposal);
      setLogs((prev) => [
        ...prev,
        `[Self-Upgrade] Proposal generated: ${proposal.proposalId}`,
        `[Self-Upgrade] Risk score: ${(proposal.riskScore * 100).toFixed(0)}%`,
        `[Self-Upgrade] Safety gate: Permission evaluation mandatory via Layer 11 PermissionsPolicyEngine.`,
      ]);
      refreshState();
    } catch (err) {
      setLogs((prev) => [...prev, `[Self-Upgrade Error]: ${err instanceof Error ? err.message : String(err)}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteSelfUpgrade = async (operator: string) => {
    if (!currentProposal) return;
    setIsProcessing(true);
    setLogs((prev) => [...prev, `[Self-Upgrade] Submitting proposal ${currentProposal.proposalId} for operator "${operator}"...`]);

    try {
      const result = await updateEngine.approveAndExecuteSelfUpgrade(currentProposal.proposalId, operator);
      setLastResult(result);
      setLogs((prev) => [...prev, ...result.logs]);
      refreshState();
    } catch (err) {
      setLogs((prev) => [...prev, `[Self-Upgrade Gate Rejection]: ${err instanceof Error ? err.message : String(err)}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  // --------------------------------------------------------------------------
  // Handlers: Rollback & Snapshots
  // --------------------------------------------------------------------------
  const handleCreateSnapshot = async () => {
    setIsProcessing(true);
    try {
      const snap = await backupEngine.createSnapshot(`Manual Snapshot - ${new Date().toLocaleTimeString()}`);
      refreshState();
      setLogs((prev) => [...prev, `[Backup Engine] Created manual snapshot "${snap.label}" (ID: ${snap.id})`]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRollbackSnapshot = async (snapshotId: string) => {
    setIsProcessing(true);
    setLogs((prev) => [...prev, `[Rollback Manager] Triggering atomic rollback to snapshot ${snapshotId}...`]);

    try {
      const report = await updateEngine.executeRollback(snapshotId, 'Manual operator rollback trigger');
      setLogs((prev) => [
        ...prev,
        `[Rollback Manager] State snapshot ${report.snapshotId} restored: ${report.snapshotRestored}.`,
        `[Rollback Manager] Reverted to baseline version v${report.restoredVersion}.`,
        `[Rollback Manager] Post-rollback operational health verified: ${report.postRollbackHealthVerified}.`,
      ]);
      refreshState();
    } catch (err) {
      setLogs((prev) => [...prev, `[Rollback Error]: ${err instanceof Error ? err.message : String(err)}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  // --------------------------------------------------------------------------
  // Handlers: Test Suite
  // --------------------------------------------------------------------------
  const handleRunAllTests = async () => {
    setIsRunningTests(true);
    try {
      const report = await runPhase13TestSuite();
      setTestReport(report);
      refreshState();
    } finally {
      setIsRunningTests(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Overview */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <RefreshCw className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-spin-slow" />
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Layer 14: M2 Update, Upgrade, Version & Migration Studio
              </h2>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-500/15 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-600/30 dark:border-indigo-800">
                Phase 13 Active
              </span>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 mt-1">
              Production-ready 12-stage upgrade lifecycle, AI-driven self-upgrade, atomic zero-data-loss rollback, and cryptographic audit invariants.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-stone-600 dark:text-stone-400 block">
                Platform System Version
              </span>
              <span className="font-mono text-sm font-bold text-stone-900 dark:text-stone-100 bg-stone-200 dark:bg-[#141414] px-2.5 py-1 rounded border border-stone-300 dark:border-stone-800">
                v{currentVersion}
              </span>
            </div>

            <div className="h-8 w-px bg-stone-300 dark:bg-stone-800" />

            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-stone-600 dark:text-stone-400 block">
                Audit Status
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                auditVerification.valid
                  ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800'
                  : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-600/30 dark:border-rose-800'
              }`}>
                {auditVerification.valid ? <Check className="w-3 h-3 mr-1" /> : <AlertTriangle className="w-3 h-3 mr-1" />}
                {auditVerification.valid ? 'Cryptographically Sealed' : 'Tamper Detected'}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-tab bar */}
        <div className="flex flex-wrap gap-1 border-b border-stone-300 dark:border-stone-800 mt-5 pt-1">
          {[
            { id: 'staged_lifecycle', label: '12-Stage Lifecycle Runner', icon: <Zap className="w-3.5 h-3.5" /> },
            { id: 'self_upgrade', label: 'Controlled Self-Upgrade', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'rollback_snapshots', label: 'Zero-Data-Loss Rollback', icon: <RotateCcw className="w-3.5 h-3.5" /> },
            { id: 'version_matrix', label: 'Global Version Registry', icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'audit_trail', label: 'Cryptographic Audit Trail', icon: <Lock className="w-3.5 h-3.5" /> },
            { id: 'test_suite', label: 'Phase 13 Invariant Tests', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as StudioTab)}
              className={`flex items-center space-x-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeSubTab === tab.id
                  ? 'border-indigo-600 dark:border-indigo-400 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'border-transparent text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:border-stone-400 dark:hover:border-stone-600'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: 12-Stage Lifecycle Runner */}
      {/* ========================================================================= */}
      {activeSubTab === 'staged_lifecycle' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Package Discovery & Config */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-2xs">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-3 flex items-center space-x-2">
                <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>1. Select Update Package / Target Version</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-xs font-medium text-stone-700 dark:text-stone-300 block mb-1">
                    Discovered Online & Offline Packages
                  </label>
                  <select
                    value={selectedPackageId}
                    onChange={(e) => setSelectedPackageId(e.target.value)}
                    className="w-full bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg px-3 py-2 text-xs font-mono text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  >
                    {availableUpdates.map((u) => (
                      <option key={u.packageId} value={u.packageId}>
                        {u.packageId} (v{u.version} - {u.urgency.toUpperCase()})
                      </option>
                    ))}
                    <option value="">Custom Manual Target Version...</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-stone-700 dark:text-stone-300 block mb-1">
                    Manual Target Version (SemVer 2.0.0)
                  </label>
                  <input
                    type="text"
                    value={customVersion}
                    onChange={(e) => setCustomVersion(e.target.value)}
                    placeholder="e.g. 2.1.0"
                    className="w-full bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg px-3 py-2 text-xs font-mono text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Selected package manifest details */}
              {availableUpdates.find((u) => u.packageId === selectedPackageId) && (
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 mb-4 text-xs space-y-1.5">
                  {(() => {
                    const manifest = availableUpdates.find((u) => u.packageId === selectedPackageId)!;
                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-stone-900 dark:text-stone-100">{manifest.changelog.summary}</span>
                          <span className="px-2 py-0.5 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 font-semibold rounded text-[10px]">
                            {manifest.author.name} (Verified)
                          </span>
                        </div>
                        <p className="text-stone-700 dark:text-stone-300 text-[11px] font-mono">
                          SHA-256 Checksum: {manifest.signature.packageChecksum.substring(0, 32)}...
                        </p>
                        <div className="text-stone-600 dark:text-stone-400 text-[11px]">
                          Components: {manifest.components.map((c) => `${c.targetComponentId} -> v${c.toVersion}`).join(', ')}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handlePlanUpgrade}
                  disabled={isProcessing}
                  className="px-4 py-2 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Generate 12-Stage Update Plan</span>
                </button>

                {activePlan && (
                  <button
                    onClick={handleExecuteUpgrade}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Execute 12-Stage Upgrade Pipeline</span>
                  </button>
                )}
              </div>
            </div>

            {/* 12-Stage Visual Execution Pipeline */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-2xs">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-3 flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>2. 12-Stage Core Update Lifecycle Pipeline</span>
              </h3>

              {activePlan ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {activePlan.steps.map((step, idx) => {
                      const executed = lastResult?.stagesExecuted.find((s) => s.stage === step.stage);
                      let badge = 'bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300';
                      let icon = <Clock className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />;

                      if (executed) {
                        if (executed.status === 'success') {
                          badge = 'bg-emerald-500/15 dark:bg-emerald-950/60 border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300';
                          icon = <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
                        } else {
                          badge = 'bg-rose-500/15 dark:bg-rose-950/60 border-rose-600/30 dark:border-rose-800 text-rose-800 dark:text-rose-300';
                          icon = <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
                        }
                      }

                      return (
                        <div key={step.stepNumber} className={`p-2.5 rounded-lg border text-xs ${badge}`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-[10px] font-bold opacity-75">STAGE {idx + 1}</span>
                            {icon}
                          </div>
                          <div className="font-medium text-[11px] truncate">{step.name}</div>
                          <p className="text-[10px] opacity-75 mt-0.5 line-clamp-2">{step.description}</p>
                        </div>
                      );
                    })}
                  </div>

                  {lastResult && (
                    <div className={`p-3 rounded-lg border text-xs mt-4 ${
                      lastResult.success
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 border-emerald-600/30 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-rose-500/15 dark:bg-rose-950/60 border-rose-600/30 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                    }`}>
                      <div className="font-bold flex items-center space-x-1.5">
                        {lastResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
                        <span>
                          {lastResult.success
                            ? `Upgrade to v${lastResult.appliedVersion} Committed Successfully (${lastResult.executionTimeMs}ms)`
                            : `Upgrade Failed and Rolled Back cleanly to v${lastResult.appliedVersion}`}
                        </span>
                      </div>
                      <p className="text-[11px] mt-1 opacity-80">
                        Audit Signature Hash: <span className="font-mono">{lastResult.auditRecordHash}</span>
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-stone-500 dark:text-stone-400 text-xs border border-dashed border-stone-400/60 dark:border-stone-700 rounded-lg">
                  Select a target package and click "Generate 12-Stage Update Plan" to visualize the execution DAG.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Execution Logs Terminal */}
          <div className="space-y-6">
            <div className="bg-[#111111] border border-stone-800 rounded-xl p-4 text-stone-100 shadow-md">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800 mb-3">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-indigo-400" />
                  <span className="font-mono text-xs font-semibold">Lifecycle Event Terminal</span>
                </div>
                <span className="text-[10px] font-mono text-stone-400">{logs.length} events</span>
              </div>

              <div className="font-mono text-[11px] space-y-1.5 max-h-[480px] overflow-y-auto pr-1">
                {logs.length === 0 ? (
                  <div className="text-stone-500 italic">No update events logged yet. Ready for dispatch.</div>
                ) : (
                  logs.map((logMsg, i) => (
                    <div
                      key={i}
                      className={`leading-relaxed ${
                        logMsg.includes('ERROR') || logMsg.includes('FAILURE')
                          ? 'text-rose-400'
                          : logMsg.includes('ROLLBACK')
                          ? 'text-amber-400'
                          : logMsg.includes('SUCCESS') || logMsg.includes('committed') || logMsg.includes('verified')
                          ? 'text-emerald-400'
                          : 'text-stone-300'
                      }`}
                    >
                      {logMsg}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: Controlled Self-Upgrade */}
      {/* ========================================================================= */}
      {activeSubTab === 'self_upgrade' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Controlled Self-Upgrade Pipeline (M2 Deep Intelligence & Policy Gates)</span>
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Enables M2 Intelligence AI to propose self-improvements through deep reasoning across AI Core, Neural Intelligence,
              and Memory engines, strictly gated by Layer 11 Permissions & Policy Engine and sandbox dry-run testing.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-stone-800 dark:text-stone-200 block mb-1">
                  Proposed Target Self-Version
                </label>
                <input
                  type="text"
                  value={selfUpgradeTarget}
                  onChange={(e) => setSelfUpgradeTarget(e.target.value)}
                  className="w-full bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg px-3 py-2 text-xs font-mono text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-stone-800 dark:text-stone-200 block mb-1">
                  Self-Optimization Objective / Reasoning Prompt
                </label>
                <textarea
                  value={selfUpgradeReason}
                  onChange={(e) => setSelfUpgradeReason(e.target.value)}
                  rows={3}
                  className="w-full bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                />
              </div>

              <button
                onClick={handleProposeSelfUpgrade}
                disabled={isProcessing}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Generate AI Self-Upgrade Proposal</span>
              </button>
            </div>

            {/* Proposal Details & Policy Gating */}
            <div className="p-4 bg-stone-300/55 dark:bg-[#181818] rounded-xl border border-stone-400/50 dark:border-stone-700 space-y-4">
              <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                Self-Upgrade Safety Evaluation
              </h4>

              {currentProposal ? (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-300 dark:border-stone-700">
                    <span className="font-mono text-stone-700 dark:text-stone-300">Proposal ID: {currentProposal.proposalId}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      currentProposal.riskScore > 0.5
                        ? 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700'
                        : 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                    }`}>
                      Risk Score: {(currentProposal.riskScore * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div>
                    <span className="font-medium text-stone-800 dark:text-stone-200 block mb-1">Proposed Neural & Engine Enhancements:</span>
                    <ul className="list-disc pl-4 space-y-1 text-stone-700 dark:text-stone-300 text-[11px]">
                      {currentProposal.improvements.map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-2.5 bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/50 dark:border-amber-700 rounded text-amber-900 dark:text-amber-300 text-[11px] flex items-start space-x-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Strict Invariant:</strong> AI-generated self-updates CANNOT bypass Permissions & Policy Engine.
                      Unauthorized or unauthenticated users will be denied.
                    </span>
                  </div>

                  <div className="pt-2 border-t border-stone-300 dark:border-stone-700 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleExecuteSelfUpgrade('unauthorized_guest')}
                      disabled={isProcessing}
                      className="px-3 py-1.5 bg-stone-300/75 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700 rounded text-xs font-medium cursor-pointer"
                    >
                      Simulate Unauthorized Guest (Test Policy Gate)
                    </button>
                    <button
                      onClick={() => handleExecuteSelfUpgrade(proposalOperator)}
                      disabled={isProcessing}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded text-xs font-medium cursor-pointer"
                    >
                      Authorize & Execute (Human Admin Operator)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-stone-500 dark:text-stone-400 text-xs">
                  Generate a proposal to review the deep intelligence neural analysis and permission evaluation.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: Zero-Data-Loss Rollback & Snapshots */}
      {/* ========================================================================= */}
      {activeSubTab === 'rollback_snapshots' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <RotateCcw className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Layer 16 State Snapshots & Atomic Rollback Registry</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Every update automatically captures an immutable pre-update state snapshot. On failure or operator request,
                atomic rollback restores verified operational baselines with zero data loss.
              </p>
            </div>

            <button
              onClick={handleCreateSnapshot}
              disabled={isProcessing}
              className="px-3.5 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-medium flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Capture Pre-Update Snapshot</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-300/75 dark:bg-[#111111] text-stone-600 dark:text-stone-400 border-y border-stone-300 dark:border-stone-800 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Snapshot ID</th>
                  <th className="py-2.5 px-3">Label</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">SHA-256 Checksum</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 font-mono text-stone-700 dark:text-stone-300">
                {snapshots.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 px-3 text-center text-stone-500 dark:text-stone-400 italic">
                      No snapshots registered yet.
                    </td>
                  </tr>
                ) : (
                  snapshots.map((snap) => (
                    <tr key={snap.id} className="hover:bg-stone-300/40 dark:hover:bg-stone-800/40">
                      <td className="py-2.5 px-3 font-semibold text-stone-900 dark:text-stone-100">{snap.id}</td>
                      <td className="py-2.5 px-3 font-sans text-stone-700 dark:text-stone-300">{snap.label}</td>
                      <td className="py-2.5 px-3 text-stone-600 dark:text-stone-400">{new Date(snap.timestamp).toLocaleTimeString()}</td>
                      <td className="py-2.5 px-3 text-stone-600 dark:text-stone-400 text-[11px]">{snap.checksum.substring(0, 24)}...</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleRollbackSnapshot(snap.id)}
                          disabled={isProcessing}
                          className="px-2.5 py-1 bg-amber-500/15 dark:bg-amber-950/40 hover:bg-amber-500/25 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 rounded border border-amber-500/50 dark:border-amber-700 text-[11px] font-sans font-medium cursor-pointer"
                        >
                          Rollback State
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: Global Version & Deprecation Matrix */}
      {/* ========================================================================= */}
      {activeSubTab === 'version_matrix' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Global Version Registry (17 Foundation Layers & Engines)</span>
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Tracks SemVer 2.0.0 baselines, supported API contracts, and active deprecation notices across all registered engines.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-300/75 dark:bg-[#111111] text-stone-600 dark:text-stone-400 border-y border-stone-300 dark:border-stone-800 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Layer</th>
                  <th className="py-2.5 px-3">Engine ID</th>
                  <th className="py-2.5 px-3">Engine Name</th>
                  <th className="py-2.5 px-3">Active Version</th>
                  <th className="py-2.5 px-3">Supported APIs</th>
                  <th className="py-2.5 px-3">Dependencies</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 text-stone-700 dark:text-stone-300">
                {componentsList.map((comp) => (
                  <tr key={comp.componentId} className="hover:bg-stone-300/40 dark:hover:bg-stone-800/40">
                    <td className="py-2 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
                      {comp.layer ? `L${comp.layer.toString().padStart(2, '0')}` : 'CORE'}
                    </td>
                    <td className="py-2 px-3 font-mono text-indigo-700 dark:text-indigo-400 font-medium">{comp.componentId}</td>
                    <td className="py-2 px-3 text-stone-900 dark:text-stone-100">{comp.name}</td>
                    <td className="py-2 px-3 font-mono font-semibold">v{comp.version}</td>
                    <td className="py-2 px-3 font-mono text-stone-600 dark:text-stone-400">{comp.supportedApiVersions.join(', ')}</td>
                    <td className="py-2 px-3 text-stone-600 dark:text-stone-400 text-[11px]">
                      {comp.dependencies.length > 0
                        ? comp.dependencies.map((d) => d.componentId).join(', ')
                        : 'None'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: Cryptographic Audit Trail */}
      {/* ========================================================================= */}
      {activeSubTab === 'audit_trail' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Cryptographic SHA-256 Rolling Update Audit Ledger</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Every update event is cryptographically linked to the previous entry hash, establishing an immutable tamper-evident chain.
              </p>
            </div>

            <button
              onClick={() => setAuditVerification(updateEngine.verifyAuditIntegrity())}
              className="px-3.5 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-medium flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verify Cryptographic Chain</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-300/75 dark:bg-[#111111] text-stone-600 dark:text-stone-400 border-y border-stone-300 dark:border-stone-800 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Record ID</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Version Range</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Rolling Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 font-mono text-stone-700 dark:text-stone-300">
                {auditRecords.map((rec) => (
                  <tr key={rec.recordId} className="hover:bg-stone-300/40 dark:hover:bg-stone-800/40">
                    <td className="py-2 px-3 text-stone-900 dark:text-stone-100 font-semibold">{rec.recordId}</td>
                    <td className="py-2 px-3 font-sans font-medium text-stone-900 dark:text-stone-100">{rec.action}</td>
                    <td className="py-2 px-3 text-stone-700 dark:text-stone-300">v{rec.fromVersion} → v{rec.toVersion}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        rec.status === 'SUCCESS'
                          ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                          : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800'
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-stone-600 dark:text-stone-400 text-[11px]">{rec.rollingHash.substring(0, 24)}...</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: Phase 13 Invariant Tests */}
      {/* ========================================================================= */}
      {activeSubTab === 'test_suite' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Phase 13 Comprehensive Architecture Invariant Suite (13 Tests)</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Validates SemVer compliance, dependency trees, reversible migrations, zero-data-loss rollback, tamper detection,
                and controlled self-upgrade gates.
              </p>
            </div>

            <button
              onClick={handleRunAllTests}
              disabled={isRunningTests}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isRunningTests ? 'Running Invariant Tests...' : 'Run 13 Invariant Tests'}</span>
            </button>
          </div>

          {testReport && (
            <div className="p-4 rounded-xl border bg-stone-300/55 dark:bg-[#181818] border-stone-400/50 dark:border-stone-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-900 dark:text-stone-100 text-xs">{testReport.suiteName}</span>
                <span className={`px-2.5 py-1 rounded text-xs font-bold border ${
                  testReport.failed === 0
                    ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                    : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800'
                }`}>
                  {testReport.passed} / {testReport.total} Passed ({testReport.failed} Failed)
                </span>
              </div>

              <div className="space-y-2 pt-2">
                {testReport.results.map((res, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                      res.passed
                        ? 'bg-stone-200 dark:bg-[#141414] border-stone-300 dark:border-stone-800 text-stone-900 dark:text-stone-100'
                        : 'bg-rose-500/15 dark:bg-rose-950/60 border-rose-600/30 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      {res.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                      <span className="font-medium">{res.name}</span>
                    </div>

                    <div className="flex items-center space-x-3">
                      {res.error && <span className="text-rose-700 dark:text-rose-400 font-mono text-[10px] truncate max-w-xs">{res.error}</span>}
                      <span className="font-mono text-stone-500 dark:text-stone-400 text-[10px]">{res.durationMs}ms</span>
                    </div>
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
