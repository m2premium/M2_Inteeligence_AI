/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useId } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Database,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  HardDrive,
  Layers,
  RotateCcw,
  Play,
  Clock,
  Key,
} from 'lucide-react';
import type {
  BackupComponentCategory,
  BackupHistoryEntry,
  BackupPackage,
  BackupScopeType,
  IBackupRestoreRollbackEngine,
  ISettingsBackupRestoreService,
  RestoreExecutionResult,
  RestorePlan,
  StorageCapabilityProfile,
} from '../core/contracts/layers.js';

interface BackupRestoreStudioProps {
  backupEngine: IBackupRestoreRollbackEngine;
}

const ALL_COMPONENTS: Array<{ id: BackupComponentCategory; label: string; description: string }> = [
  { id: 'ai_configuration', label: 'AI Configuration', description: 'Core LLM configurations, temperature, policies' },
  { id: 'neural_intelligence', label: 'Neural Intelligence', description: 'Neural models, weights, fine-tune adapters' },
  { id: 'agent_state', label: 'Agent Ecosystem', description: 'Autonomous agent specs, runtime memories' },
  { id: 'knowledge_indexes', label: 'Knowledge & Research', description: 'Indexed documents, vector embeddings' },
  { id: 'memory_learned_knowledge', label: 'Memory Tiers', description: 'Episodic, semantic, working, learned memories' },
  { id: 'tool_configuration', label: 'Tool Registry', description: 'Custom tools, sandboxed execution rules' },
  { id: 'developer_projects', label: 'Developer Workspaces', description: 'Application codebases and source files' },
  { id: 'build_packages', label: 'Build Packages', description: 'Compiled bundles, distribution artifacts' },
  { id: 'deployment_records', label: 'Deployment Records', description: 'Active rollouts, environments, release logs' },
  { id: 'automation_workflows', label: 'Automation Workflows', description: 'Scheduled jobs, pipeline definitions' },
  { id: 'permissions_policies', label: 'Security & Permissions', description: 'RBAC roles, token credentials, boundaries' },
  { id: 'verification_audit', label: 'Verification Audits', description: 'Test suites, cryptographic compliance records' },
  { id: 'error_recovery_history', label: 'Error Recovery Logs', description: 'Self-healing records, incident diagnostics' },
  { id: 'update_upgrade_matrix', label: 'Update Lineage', description: 'Version matrices, patch histories' },
  { id: 'migration_metadata', label: 'Schema Migrations', description: 'Entity versions and migration scripts' },
  { id: 'application_settings', label: 'Application Settings', description: 'System preferences, registry configuration' },
  { id: 'user_preferences', label: 'User Preferences', description: 'Workspace customization, layout preferences' },
  { id: 'internal_state', label: 'System Diagnostics & State', description: 'Telemetry reports, invariant monitors' },
];

export const BackupRestoreStudio: React.FC<BackupRestoreStudioProps> = ({ backupEngine }) => {
  const scopeId = useId();
  const passphraseId = useId();
  const labelId = useId();

  const [settingsService, setSettingsService] = useState<ISettingsBackupRestoreService | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'create' | 'restore' | 'storage' | 'history'>('create');
  
  // Create Backup state
  const [backupScope, setBackupScope] = useState<BackupScopeType>('full');
  const [selectedComponents, setSelectedComponents] = useState<Set<BackupComponentCategory>>(
    new Set(ALL_COMPONENTS.map((c) => c.id))
  );
  const [backupLabel, setBackupLabel] = useState('M2 Foundation Checkpoint');
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [creationProgress, setCreationProgress] = useState<number | null>(null);
  const [creationStage, setCreationStage] = useState<string>('');

  // Packages and History state
  const [history, setHistory] = useState<readonly BackupHistoryEntry[]>([]);
  const [packages, setPackages] = useState<BackupPackage[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [storageCapabilities, setStorageCapabilities] = useState<StorageCapabilityProfile | null>(null);

  // Restore State
  const [currentPlan, setCurrentPlan] = useState<RestorePlan | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreStage, setRestoreStage] = useState<string>('');
  const [restoreProgress, setRestoreProgress] = useState<number | null>(null);
  const [restoreResult, setRestoreResult] = useState<RestoreExecutionResult | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Status message
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    try {
      const svc = backupEngine.getSettingsService();
      setSettingsService(svc);
      loadSystemData(svc);
    } catch (err) {
      console.error('Failed to get settings service:', err);
    }
  }, [backupEngine]);

  const loadSystemData = async (svc: ISettingsBackupRestoreService) => {
    try {
      const hist = await svc.getBackupHistory();
      setHistory(hist);

      const capsList = await svc.getStorageCapabilities();
      setStorageCapabilities(capsList[0] || null);

      // Collect instantiated packages
      const pkgs: BackupPackage[] = [];
      for (const h of hist) {
        const p = backupEngine.getPackage?.(h.packageId);
        if (p && !pkgs.some((x) => x.manifest.packageId === p.manifest.packageId)) {
          pkgs.push(p);
        }
      }
      setPackages(pkgs);
      if (pkgs.length > 0 && !selectedPackageId) {
        setSelectedPackageId(pkgs[0].manifest.packageId);
      }
    } catch (err) {
      console.error('Error loading backup system data:', err);
    }
  };

  const handleToggleComponent = (id: BackupComponentCategory) => {
    const next = new Set(selectedComponents);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedComponents(next);
  };

  const handleSelectAll = () => {
    setSelectedComponents(new Set(ALL_COMPONENTS.map((c) => c.id)));
  };

  const handleDeselectAll = () => {
    setSelectedComponents(new Set());
  };

  const handleCreateBackup = async () => {
    if (!settingsService) return;
    if (isEncrypted && !passphrase.trim()) {
      setStatusMessage({ type: 'error', text: 'Passphrase is required for encrypted backups.' });
      return;
    }
    if (backupScope === 'selective' && selectedComponents.size === 0) {
      setStatusMessage({ type: 'error', text: 'At least one component must be selected for selective backup.' });
      return;
    }

    setIsCreating(true);
    setCreationProgress(0);
    setCreationStage('Initializing backup job...');
    setStatusMessage(null);

    try {
      const pkg = await settingsService.createBackup(
        {
          label: backupLabel || `M2 Backup - ${new Date().toLocaleDateString()}`,
          scope: backupScope,
          selectedComponents: backupScope === 'selective' ? Array.from(selectedComponents) : undefined,
          encryption: isEncrypted
            ? {
                enabled: true,
                passphrase: passphrase.trim(),
                algorithm: 'AES-256-GCM',
              }
            : undefined,
        },
        (progress) => {
          setCreationProgress(progress.progressPercent);
          setCreationStage(progress.stageDescription);
        }
      );

      setStatusMessage({
        type: 'success',
        text: `Package '${pkg.manifest.packageId}' generated successfully with ${pkg.manifest.totalItemCount} items (${(pkg.manifest.totalSizeBytes / 1024).toFixed(1)} KB).`,
      });
      await loadSystemData(settingsService);
      setSelectedPackageId(pkg.manifest.packageId);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: `Failed to create backup: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setIsCreating(false);
      setCreationProgress(null);
      setCreationStage('');
    }
  };

  const handlePlanRestore = async () => {
    if (!settingsService || !selectedPackageId) return;
    setIsPlanning(true);
    setCurrentPlan(null);
    setRestoreResult(null);
    setRestoreError(null);

    try {
      const plan = await settingsService.planRestore(selectedPackageId);
      setCurrentPlan(plan);
      setStatusMessage({
        type: 'info',
        text: `Restore plan calculated: ${plan.componentsToRestore.length} components (${plan.riskLevel.toUpperCase()} risk level).`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: `Failed to plan restore: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setIsPlanning(false);
    }
  };

  const handleExecuteRestore = async (simulateRollback: boolean = false) => {
    if (!settingsService || !currentPlan) return;

    setIsRestoring(true);
    setRestoreProgress(0);
    setRestoreStage('Initiating 8-stage disaster recovery lifecycle...');
    setRestoreResult(null);
    setRestoreError(null);

    try {
      const result = await settingsService.restore(
        {
          packageId: currentPlan.packageId,
          scope: currentPlan.scope,
          selectedComponents: currentPlan.componentsToRestore,
          encryptionPassphrase: isEncrypted ? passphrase : (simulateRollback ? 'WRONG_TEST_KEY_TO_TRIGGER_ROLLBACK' : undefined),
          approvalConfirmed: true,
        },
        (progress) => {
          setRestoreProgress(progress.progressPercent);
          setRestoreStage(progress.stageDescription);
        }
      );

      setRestoreResult(result);
      if (result.success) {
        setStatusMessage({
          type: 'success',
          text: `Disaster recovery restore completed cleanly in ${result.durationMs}ms across all stages.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: `Restore triggered fail-safe rollback: ${result.error || 'Check details below'}.`,
        });
      }
      await loadSystemData(settingsService);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setRestoreError(msg);
      setStatusMessage({
        type: 'error',
        text: `Disaster recovery execution failed: ${msg}`,
      });
    } finally {
      setIsRestoring(false);
      setRestoreProgress(null);
      setRestoreStage('');
    }
  };

  const handleExportJson = async () => {
    if (!settingsService || !selectedPackageId) return;
    try {
      const res = await settingsService.exportBackupPackage({
        packageId: selectedPackageId,
        destinationProvider: 'device_file',
      });
      if (res.success && res.rawPayload) {
        const blob = new Blob([res.rawPayload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${selectedPackageId}.m2pkg`;
        a.click();
        URL.revokeObjectURL(url);
        setStatusMessage({ type: 'success', text: `Package exported to ${a.download}.` });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: `Export failed: ${err instanceof Error ? err.message : String(err)}` });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!settingsService || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    try {
      const text = await file.text();
      const res = await settingsService.importBackupPackage({ rawPackage: text });
      if (res.success && res.package) {
        setStatusMessage({
          type: 'success',
          text: `Imported package '${res.package.manifest.packageId}' (${res.package.manifest.totalItemCount} items).`,
        });
        await loadSystemData(settingsService);
        setSelectedPackageId(res.package.manifest.packageId);
      } else {
        setStatusMessage({
          type: 'error',
          text: `Package import failed: ${res.validationResult?.issues.map((i) => i.message).join('; ') || 'Invalid package'}`,
        });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: `File read error: ${err instanceof Error ? err.message : String(err)}` });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero Card */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-semibold text-stone-900">Backup, Restore & Disaster Recovery</h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  Layer 16
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                  Phase 14
                </span>
              </div>
              <p className="text-xs text-stone-600 mt-1 max-w-2xl leading-relaxed">
                Enterprise disaster recovery engine providing portable, encrypted state snapshots, SHA-256 tamper verification,
                an 8-stage restore pipeline, and fail-safe 5-stage atomic rollback across all 17 foundation engines.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs bg-stone-50 p-3 rounded-lg border border-stone-200 shrink-0">
            <div>
              <span className="text-stone-500 block text-[10px] uppercase font-mono">Snapshots</span>
              <span className="font-semibold text-stone-900">{packages.length} Packages</span>
            </div>
            <div className="h-6 w-px bg-stone-200" />
            <div>
              <span className="text-stone-500 block text-[10px] uppercase font-mono">Storage</span>
              <span className="font-semibold text-stone-900">
                {storageCapabilities ? `${(storageCapabilities.usedBytes / 1024).toFixed(1)} KB` : 'Active'}
              </span>
            </div>
            <div className="h-6 w-px bg-stone-200" />
            <div>
              <span className="text-stone-500 block text-[10px] uppercase font-mono">Fail-Safe</span>
              <span className="font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Armed
              </span>
            </div>
          </div>
        </div>

        {/* Studio Sub-Navigation Tabs */}
        <div className="flex items-center space-x-2 mt-6 border-b border-stone-100 pb-2">
          <button
            onClick={() => setActiveSubTab('create')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeSubTab === 'create'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Create Backup</span>
          </button>
          <button
            onClick={() => setActiveSubTab('restore')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeSubTab === 'restore'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Disaster Recovery Restore</span>
          </button>
          <button
            onClick={() => setActiveSubTab('storage')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeSubTab === 'storage'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Storage & Adapters</span>
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeSubTab === 'history'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Audit History ({history.length})</span>
          </button>
        </div>
      </div>

      {/* Global Status Banner */}
      {statusMessage && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center justify-between border ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : statusMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-blue-50 text-blue-800 border-blue-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : statusMessage.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            ) : (
              <Shield className="w-4 h-4 text-blue-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-stone-400 hover:text-stone-600 font-bold ml-4"
          >
            ×
          </button>
        </div>
      )}

      {/* SUB-TAB 1: CREATE BACKUP */}
      {activeSubTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
                <Database className="w-4 h-4 text-amber-600" />
                <span>Backup Specifications</span>
              </h2>

              <div className="space-y-3">
                <div>
                  <label htmlFor={labelId} className="block text-xs font-medium text-stone-700 mb-1">Backup Package Label</label>
                  <input
                    id={labelId}
                    type="text"
                    value={backupLabel}
                    onChange={(e) => setBackupLabel(e.target.value)}
                    placeholder="e.g., M2 Production Stable Baseline"
                    className="w-full text-xs px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900"
                  />
                </div>

                <div>
                  <label htmlFor={scopeId} className="block text-xs font-medium text-stone-700 mb-1">Backup Scope</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      id={scopeId}
                      type="button"
                      onClick={() => setBackupScope('full')}
                      className={`p-3 rounded-lg border text-left transition-all ${
                        backupScope === 'full'
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <div className="font-semibold text-xs flex items-center justify-between">
                        <span>Full Application Scope</span>
                        <Layers className="w-3.5 h-3.5 opacity-80" />
                      </div>
                      <p className="text-[11px] opacity-80 mt-1">
                        Extracts and captures all 17 foundation engines and state stores.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBackupScope('selective')}
                      className={`p-3 rounded-lg border text-left transition-all ${
                        backupScope === 'selective'
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <div className="font-semibold text-xs flex items-center justify-between">
                        <span>Selective Scope</span>
                        <CheckCircle2 className="w-3.5 h-3.5 opacity-80" />
                      </div>
                      <p className="text-[11px] opacity-80 mt-1">
                        Target specific components (e.g. models, workspaces, policies).
                      </p>
                    </button>
                  </div>
                </div>

                {/* Encryption Settings */}
                <div className="pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {isEncrypted ? <Lock className="w-4 h-4 text-emerald-600" /> : <Unlock className="w-4 h-4 text-stone-400" />}
                      <div>
                        <span className="text-xs font-medium text-stone-800">AES-256-GCM Payload Encryption</span>
                        <p className="text-[11px] text-stone-500">Cryptographically protects sensitive secrets and state data.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEncrypted(!isEncrypted)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        isEncrypted ? 'bg-stone-900' : 'bg-stone-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          isEncrypted ? 'translate-x-4' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {isEncrypted && (
                    <div className="mt-3">
                      <label htmlFor={passphraseId} className="block text-xs font-medium text-stone-700 mb-1">Passphrase</label>
                      <div className="relative">
                        <input
                          id={passphraseId}
                          type="password"
                          value={passphrase}
                          onChange={(e) => setPassphrase(e.target.value)}
                          placeholder="Enter strong encryption passphrase"
                          className="w-full text-xs px-3 py-2 pl-8 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900"
                        />
                        <Key className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Component Selection Grid (Only if selective) */}
            {backupScope === 'selective' && (
              <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-stone-900">Target Foundation Components</h2>
                    <p className="text-xs text-stone-500">Select which component stores will be archived into the package.</p>
                  </div>
                  <div className="flex space-x-2 text-[11px]">
                    <button
                      onClick={handleSelectAll}
                      className="text-stone-700 font-medium hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-stone-300">|</span>
                    <button
                      onClick={handleDeselectAll}
                      className="text-stone-700 font-medium hover:underline"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ALL_COMPONENTS.map((comp) => {
                    const isSelected = selectedComponents.has(comp.id);
                    return (
                      <div
                        key={comp.id}
                        onClick={() => handleToggleComponent(comp.id)}
                        className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-start space-x-2.5 ${
                          isSelected
                            ? 'border-stone-900 bg-stone-50'
                            : 'border-stone-200 bg-white hover:bg-stone-50/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} // Handled by parent div
                          className="mt-0.5 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                        />
                        <div>
                          <div className="text-xs font-semibold text-stone-800">{comp.label}</div>
                          <div className="text-[10px] text-stone-500 leading-tight">{comp.description}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar & Action Execution Card */}
          <div className="space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-stone-900">Execution Summary</h2>

              <div className="space-y-2 text-xs text-stone-600">
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Scope:</span>
                  <span className="font-semibold text-stone-900 uppercase font-mono">{backupScope}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Components:</span>
                  <span className="font-semibold text-stone-900">
                    {backupScope === 'full' ? 'All 17 Foundations' : `${selectedComponents.size} selected`}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Encryption:</span>
                  <span className="font-semibold text-stone-900">
                    {isEncrypted ? 'AES-256-GCM' : 'Disabled'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Tamper Protection:</span>
                  <span className="font-semibold text-stone-900">SHA-256 Hashes</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Storage Adapter:</span>
                  <span className="font-semibold text-stone-900">Universal M2 Provider</span>
                </div>
              </div>

              {isCreating && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-amber-900">
                    <span>Creating Backup...</span>
                    <span>{creationProgress !== null ? `${creationProgress}%` : ''}</span>
                  </div>
                  <div className="w-full bg-amber-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-amber-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${creationProgress ?? 0}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-amber-700 truncate">{creationStage}</div>
                </div>
              )}

              <button
                disabled={isCreating}
                onClick={handleCreateBackup}
                className="w-full py-2.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2 shadow-sm"
              >
                {isCreating ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Generate Cryptographic Backup</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DISASTER RECOVERY RESTORE */}
      {activeSubTab === 'restore' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
                <RotateCcw className="w-4 h-4 text-emerald-600" />
                <span>Select Target Backup Package</span>
              </h2>

              {packages.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500 bg-stone-50 rounded-lg border border-dashed border-stone-300">
                  No backup packages available in storage. Generate a backup from the Create Backup tab first.
                </div>
              ) : (
                <div className="space-y-2">
                  {packages.map((pkg) => {
                    const isSelected = selectedPackageId === pkg.manifest.packageId;
                    return (
                      <div
                        key={pkg.manifest.packageId}
                        onClick={() => {
                          setSelectedPackageId(pkg.manifest.packageId);
                          setCurrentPlan(null);
                        }}
                        className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'border-stone-900 bg-stone-50 shadow-xs'
                            : 'border-stone-200 bg-white hover:bg-stone-50/50'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold text-xs text-stone-900">{pkg.manifest.label}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
                              {pkg.manifest.packageId}
                            </span>
                            {pkg.manifest.isEncrypted && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> Encrypted
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-500 flex items-center space-x-3">
                            <span>v{pkg.manifest.versionMetadata.appVersion}</span>
                            <span>•</span>
                            <span>{pkg.manifest.totalItemCount} items</span>
                            <span>•</span>
                            <span>{(pkg.manifest.totalSizeBytes / 1024).toFixed(1)} KB</span>
                            <span>•</span>
                            <span>{new Date(pkg.manifest.createdAt).toLocaleString()}</span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPackageId(pkg.manifest.packageId);
                            handlePlanRestore();
                          }}
                          className="px-2.5 py-1 bg-stone-900 text-white text-xs font-semibold rounded hover:bg-stone-800 transition-colors"
                        >
                          Analyze Plan
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Restore Plan Analysis Card */}
            {currentPlan && (
              <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>8-Stage Disaster Recovery Lifecycle Plan</span>
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      currentPlan.riskLevel === 'critical'
                        ? 'bg-rose-100 text-rose-800'
                        : currentPlan.riskLevel === 'high'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    Risk Level: {currentPlan.riskLevel.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2 bg-stone-50 rounded border border-stone-100">
                    <span className="text-stone-400 block text-[10px]">Components</span>
                    <span className="font-semibold text-stone-900">{currentPlan.componentsToRestore.length}</span>
                  </div>
                  <div className="p-2 bg-stone-50 rounded border border-stone-100">
                    <span className="text-stone-400 block text-[10px]">Pre-Snapshot</span>
                    <span className="font-semibold text-stone-900">{currentPlan.requiresPreRestoreSnapshot ? 'Enforced' : 'No'}</span>
                  </div>
                  <div className="p-2 bg-stone-50 rounded border border-stone-100">
                    <span className="text-stone-400 block text-[10px]">Neural Assessment</span>
                    <span className="font-semibold text-stone-900">{currentPlan.compatibilityCheck.compatible ? 'Compatible' : 'Mismatch'}</span>
                  </div>
                  <div className="p-2 bg-stone-50 rounded border border-stone-100">
                    <span className="text-stone-400 block text-[10px]">Rollback Defense</span>
                    <span className="font-semibold text-emerald-700">5-Stage Atomic</span>
                  </div>
                </div>

                {/* 8-Stage Pipeline Visualization */}
                <div className="pt-3 border-t border-stone-100 space-y-2">
                  <div className="text-xs font-semibold text-stone-800">8-Stage Lifecycle Verification Order:</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                    {[
                      '1. VALIDATE_PACKAGE',
                      '2. CHECK_VERSION',
                      '3. CHECK_COMPATIBILITY',
                      '4. CREATE_CURRENT_STATE_BACKUP',
                      '5. PLAN_MIGRATION',
                      '6. REQUIRE_APPROVAL',
                      '7. RESTORE',
                      '8. VERIFY_HEALTH',
                    ].map((st, i) => (
                      <div key={st} className="p-1.5 rounded bg-stone-100 text-stone-700 font-mono text-[10px]">
                        {st}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Simulated Rollback Button for Demonstration */}
                <div className="pt-2 flex items-center justify-between">
                  <div className="text-xs text-stone-500">
                    Fail-safe rollback automatically protects state if any error occurs.
                  </div>
                  <button
                    onClick={() => handleExecuteRestore(true)}
                    className="text-xs text-rose-600 hover:text-rose-800 font-medium underline"
                  >
                    Simulate Restore Failure & Atomic Rollback
                  </button>
                </div>
              </div>
            )}

            {/* Execution / Rollback Result Display */}
            {restoreResult && (
              <div
                className={`p-5 rounded-xl border ${
                  restoreResult.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {restoreResult.success ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 text-rose-600" />
                    )}
                    <span className="font-semibold text-sm">
                      {restoreResult.success ? 'Restore Succeeded' : 'Restore Failed & Rolled Back'}
                    </span>
                  </div>
                  <span className="text-xs font-mono">{restoreResult.durationMs}ms</span>
                </div>

                <p className="text-xs mt-2 opacity-90 leading-relaxed">
                  {restoreResult.success
                    ? `Successfully restored ${restoreResult.restoredComponents.length} component stores into active engine context.`
                    : `Engine safely rolled back mutations using baseline snapshot. Rollback status: ${restoreResult.rollbackReport?.status.toUpperCase() || 'COMPLETED'}`}
                </p>

                {restoreResult.rollbackReport && (
                  <div className="mt-3 p-3 bg-white/70 rounded-lg border border-rose-200 text-xs space-y-1">
                    <div className="font-semibold text-rose-800">Atomic Rollback Execution Log:</div>
                    <div className="text-[11px] text-stone-600">Snapshot ID: {restoreResult.rollbackReport.snapshotId}</div>
                    <div className="text-[11px] text-stone-600">
                      Stages: STOP → ROLLBACK → RESTORE_PREVIOUS_STATE → VERIFY → REPORT
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Sidebar */}
          <div className="space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-stone-900">Execution Panel</h2>

              {isRestoring && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-blue-900">
                    <span>Disaster Recovery in Progress...</span>
                    <span>{restoreProgress !== null ? `${restoreProgress}%` : ''}</span>
                  </div>
                  <div className="w-full bg-blue-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${restoreProgress ?? 0}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-blue-700 truncate">{restoreStage}</div>
                </div>
              )}

              <button
                disabled={!selectedPackageId || isPlanning}
                onClick={handlePlanRestore}
                className="w-full py-2 bg-stone-100 text-stone-800 rounded-lg text-xs font-semibold hover:bg-stone-200 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2"
              >
                {isPlanning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>Pre-Validate & Plan Restore</span>
              </button>

              <button
                disabled={!currentPlan || isRestoring}
                onClick={() => handleExecuteRestore(false)}
                className="w-full py-2.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2 shadow-sm"
              >
                {isRestoring ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                <span>Execute Safe 8-Stage Restore</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: STORAGE & EXPORT/IMPORT */}
      {activeSubTab === 'storage' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
                <HardDrive className="w-4 h-4 text-stone-700" />
                <span>Device Storage Adapters</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                  <span className="text-[10px] uppercase font-mono text-stone-400">Adapter 1</span>
                  <div className="font-semibold text-xs text-stone-800 mt-1">Memory Adapter</div>
                  <p className="text-[11px] text-stone-500 mt-0.5">Volatile, zero-latency in-memory buffer.</p>
                  <span className="inline-block mt-2 px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                    Active
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                  <span className="text-[10px] uppercase font-mono text-stone-400">Adapter 2</span>
                  <div className="font-semibold text-xs text-stone-800 mt-1">Local Storage Adapter</div>
                  <p className="text-[11px] text-stone-500 mt-0.5">Browser client-side durable quota store.</p>
                  <span className="inline-block mt-2 px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                    Ready
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                  <span className="text-[10px] uppercase font-mono text-stone-400">Adapter 3</span>
                  <div className="font-semibold text-xs text-stone-800 mt-1">Device File Adapter</div>
                  <p className="text-[11px] text-stone-500 mt-0.5">Portable .m2pkg portable archive importer.</p>
                  <span className="inline-block mt-2 px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                    Ready
                  </span>
                </div>
              </div>

              {storageCapabilities && (
                <div className="p-4 bg-stone-50 rounded-lg border border-stone-200 space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-stone-800">
                    <span>Active Storage Quota</span>
                    <span>
                      {(storageCapabilities.usedBytes / 1024).toFixed(1)} KB / {(storageCapabilities.totalBytes / (1024 * 1024)).toFixed(0)} MB
                    </span>
                  </div>
                  <div className="w-full bg-stone-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-stone-900 h-2 rounded-full"
                      style={{
                        width: `${Math.max(2, Math.min(100, (storageCapabilities.usedBytes / storageCapabilities.totalBytes) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-stone-500 flex justify-between">
                    <span>Available: {(storageCapabilities.availableBytes / (1024 * 1024)).toFixed(1)} MB</span>
                    <span>Provider: {storageCapabilities.provider}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Export / Import Section */}
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
                <Download className="w-4 h-4 text-stone-700" />
                <span>Export & Import .m2pkg Archives</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 border border-stone-200 rounded-lg space-y-3">
                  <div className="text-xs font-semibold text-stone-900 flex items-center space-x-1.5">
                    <Download className="w-4 h-4 text-amber-600" />
                    <span>Export to Device</span>
                  </div>
                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    Downloads selected package ({selectedPackageId || 'none selected'}) as a standalone signed .m2pkg file.
                  </p>
                  <button
                    disabled={!selectedPackageId}
                    onClick={handleExportJson}
                    className="w-full py-2 bg-stone-900 text-white rounded text-xs font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors"
                  >
                    Export .m2pkg Bundle
                  </button>
                </div>

                <div className="p-4 border border-stone-200 rounded-lg space-y-3">
                  <div className="text-xs font-semibold text-stone-900 flex items-center space-x-1.5">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    <span>Import Archive</span>
                  </div>
                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    Upload an external .m2pkg archive file. Manifest and cryptographic signatures will be verified.
                  </p>
                  <label className="block w-full py-2 bg-stone-100 text-stone-800 text-center rounded text-xs font-semibold hover:bg-stone-200 cursor-pointer transition-colors">
                    <span>Select .m2pkg File</span>
                    <input
                      type="file"
                      accept=".m2pkg,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: AUDIT HISTORY */}
      {activeSubTab === 'history' && (
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-stone-600" />
              <span>Immutable Backup & Disaster Recovery Audit Trail</span>
            </h2>
            <button
              onClick={() => settingsService && loadSystemData(settingsService)}
              className="text-xs text-stone-600 hover:text-stone-900 flex items-center space-x-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {history.length === 0 ? (
            <div className="p-6 text-center text-xs text-stone-500 bg-stone-50 rounded-lg">
              No historical operations recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-mono text-stone-400 uppercase">
                    <th className="py-2.5 px-3">Operation</th>
                    <th className="py-2.5 px-3">Package ID</th>
                    <th className="py-2.5 px-3">Label</th>
                    <th className="py-2.5 px-3">Items</th>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-stone-50">
                      <td className="py-2.5 px-3 font-semibold text-stone-900">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] ${
                            h.operationType === 'backup'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {h.operationType.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-stone-600">{h.packageId}</td>
                      <td className="py-2.5 px-3 text-stone-800">{h.label}</td>
                      <td className="py-2.5 px-3 text-stone-600">{h.itemCount} items</td>
                      <td className="py-2.5 px-3 text-stone-600">{(h.totalSizeBytes / 1024).toFixed(1)} KB</td>
                      <td className="py-2.5 px-3 text-stone-400 font-mono text-[10px]">
                        {new Date(h.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
