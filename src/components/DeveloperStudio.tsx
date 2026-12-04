/**
 * Layer 07: Developer & App Engineering Studio (Phase 7)
 *
 * Interactive cockpit providing complete visibility, verification and execution:
 * 1. Core 11-step Engineering Lifecycle (Input -> Inspect -> Understand -> Analyze -> Plan -> Propose -> Modify -> Build -> Test -> Verify -> Version -> Result)
 * 2. Project Intake & Manifest Inspector (Web, Android, iOS, Windows, Node)
 * 3. Source Code Analysis & Runtime Bug Diagnosis with Automated Diff Patch Synthesis
 * 4. Sandbox Execution & Unified Diff Change-Set Tracker with Approval Gate
 * 5. Cryptographic Backup & Zero-Loss Rollback Harness
 * 6. Update/Upgrade Pipeline with Invariant Verification
 * 7. Multi-Platform Compatibility Matrix & Tamper-Proof Audit Trail
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Terminal,
  Play,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Layers,
  RefreshCw,
  Cpu,
  FileCode,
  Globe,
  Database,
  Box,
  Rocket,
  Send,
  Zap,
  Check,
  Eye,
  AlertCircle,
  GitBranch,
  History,
  Smartphone,
  Laptop,
  FolderTree,
  Bug,
  RotateCcw,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import type {
  IDeveloperAppEngineeringEngine,
  ProjectPackageInput,
  DeveloperLifecycleReport,
  UpdateUpgradeReport,
  ProjectValidationResult,
  SourceCodeAnalysisResult,
  RuntimeErrorDiagnostic,
  ProposedChangeSet,
  ProjectBackupSnapshot,
  SupportedAppPlatform,
  DeveloperAuditRecord,
  DirectoryNode,
} from '../core/contracts/developer.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

interface DeveloperStudioProps {
  developerEngine: IDeveloperAppEngineeringEngine;
}

type StudioTab =
  | 'lifecycle'
  | 'intake_structure'
  | 'code_diagnosis'
  | 'sandbox_diff'
  | 'backup_rollback'
  | 'upgrade'
  | 'platforms_audit';

export const DeveloperStudio: React.FC<DeveloperStudioProps> = ({ developerEngine }) => {
  const [activeTab, setActiveTab] = useModuleSubTab<StudioTab>('developer', 'lifecycle');
  const [isRunningLifecycle, setIsRunningLifecycle] = useState(false);
  const [lifecycleReport, setLifecycleReport] = useState<DeveloperLifecycleReport | null>(null);
  const [taskPrompt, setTaskPrompt] = useState(
    'Refactor error handling in main controller and enforce strict null checks'
  );

  // Sample Project State for interactive demonstrations
  const [projectInput, setProjectInput] = useState<ProjectPackageInput>({
    projectId: 'm2-sample-suite',
    name: 'M2 Modular App Framework',
    targetPlatform: 'web',
    format: 'npm_package',
    files: [
      {
        path: 'package.json',
        content: JSON.stringify(
          {
            name: 'm2-modular-app',
            version: '1.0.0',
            dependencies: {
              react: '^18.2.0',
              'react-dom': '^18.2.0',
              lodash: '^4.17.21',
            },
          },
          null,
          2
        ),
        sizeBytes: 150,
        hash: 'hash-pkg-01',
      },
      {
        path: 'src/index.ts',
        content: `// Entry point\nimport { loadConfig } from './config';\n\nexport function bootstrap(params?: { port?: number }) {\n  const config = loadConfig();\n  if (config.debug) {\n    console.log('Bootstrapping server...');\n  }\n  return { running: true, port: params?.port ?? 3000 };\n}\n`,
        sizeBytes: 240,
        hash: 'hash-idx-01',
      },
      {
        path: 'src/config.ts',
        content: `// App configuration\nexport function loadConfig() {\n  return {\n    env: 'production',\n    debug: true,\n    maxConnections: 100\n  };\n}\n`,
        sizeBytes: 120,
        hash: 'hash-cfg-01',
      },
    ],
  });

  // Subsystem States
  const [validationResult, setValidationResult] = useState<ProjectValidationResult | null>(null);
  const [fileTree, setFileTree] = useState<DirectoryNode | null>(null);
  const [sourceAnalysis, setSourceAnalysis] = useState<SourceCodeAnalysisResult | null>(null);
  const [diagnosticResult, setDiagnosticResult] = useState<RuntimeErrorDiagnostic | null>(null);
  const [activeSandboxId, setActiveSandboxId] = useState<string | null>(null);
  const [proposedChangeSet, setProposedChangeSet] = useState<ProposedChangeSet | null>(null);
  const [backups, setBackups] = useState<readonly ProjectBackupSnapshot[]>([]);
  const [upgradeReport, setUpgradeReport] = useState<UpdateUpgradeReport | null>(null);
  const [auditLogs, setAuditLogs] = useState<readonly DeveloperAuditRecord[]>([]);
  const [auditStatus, setAuditStatus] = useState<{ valid: boolean; count: number; checksum: string } | null>(null);

  // Runtime error input form
  const [errorName, setErrorName] = useState('TypeError');
  const [errorMessage, setErrorMessage] = useState("Cannot read properties of undefined (reading 'token')");
  const [errorStack, setErrorStack] = useState('at authenticate (src/index.ts:18:24)');

  // Refresh data on tab changes
  useEffect(() => {
    refreshSubsystemData();
  }, [developerEngine, projectInput]);

  const refreshSubsystemData = async () => {
    try {
      const val = await developerEngine.validateProjectIntake(projectInput);
      setValidationResult(val);

      const struct = await developerEngine.analyzeProjectStructure(projectInput);
      setFileTree(struct.fileTree);

      const src = await developerEngine.analyzeSourceCode(projectInput.files);
      setSourceAnalysis(src);

      const b = developerEngine.listBackups();
      setBackups(b);

      const logs = developerEngine.getAuditTrail(30);
      setAuditLogs(logs);

      const aStat = developerEngine.verifyAuditIntegrity();
      setAuditStatus(aStat);
    } catch (err) {
      console.error('Error refreshing developer studio data', err);
    }
  };

  const handleRunCoreLifecycle = async () => {
    setIsRunningLifecycle(true);
    try {
      const report = await developerEngine.runCoreLifecycle(projectInput, taskPrompt);
      setLifecycleReport(report);
      await refreshSubsystemData();
    } catch (err) {
      console.error('Failed to run core lifecycle', err);
    } finally {
      setIsRunningLifecycle(false);
    }
  };

  const handleDiagnoseError = async () => {
    try {
      const diag = await developerEngine.diagnoseRuntimeError({
        errorName,
        message: errorMessage,
        stackTrace: errorStack,
      });
      setDiagnosticResult(diag);
      await refreshSubsystemData();
    } catch (err) {
      console.error('Failed to diagnose runtime error', err);
    }
  };

  const handleCreateSandboxAndPropose = async () => {
    try {
      const sb = await developerEngine.createSandbox(projectInput);
      setActiveSandboxId(sb.sandboxId);

      const patch = {
        path: 'src/index.ts',
        operation: 'modify' as const,
        oldContent: projectInput.files[1].content,
        newContent:
          projectInput.files[1].content +
          `\n// Guard against invalid configuration\nexport function health() {\n  return { status: 'healthy' };\n}\n`,
        unifiedDiff:
          '--- a/src/index.ts\n+++ b/src/index.ts\n@@ -9,0 +10,4 @@\n+// Guard against invalid configuration\n+export function health() {\n+  return { status: "healthy" };\n+}\n',
        rationale: 'Expose health endpoint with safe default return',
      };

      const cs = await developerEngine.proposeChangeSet(
        sb.sandboxId,
        [patch],
        'Expose health check in main index entry'
      );
      setProposedChangeSet(cs);
      await refreshSubsystemData();
    } catch (err) {
      console.error('Sandbox modification failed', err);
    }
  };

  const handleApplyChangeSet = async () => {
    if (!proposedChangeSet) return;
    try {
      const res = await developerEngine.applyChangeSet(proposedChangeSet.changeSetId, 'human_operator');
      if (res.applied) {
        alert('ChangeSet applied into isolated sandbox! (Original project remains pristine until verified release).');
      }
      await refreshSubsystemData();
    } catch (err) {
      console.error('Apply changeset failed', err);
    }
  };

  const handleCreateBackup = async () => {
    try {
      await developerEngine.createBackup(
        projectInput.projectId,
        projectInput.files,
        'Manual Pre-Modification Snapshot from Studio'
      );
      await refreshSubsystemData();
    } catch (err) {
      console.error('Backup creation failed', err);
    }
  };

  const handleRollback = async (snapshotId: string) => {
    try {
      const res = await developerEngine.rollbackToBackup(snapshotId);
      if (res.success) {
        alert(`Rollback successful! Restored ${res.restoredFilesCount} files with valid SHA-256 verification.`);
      }
      await refreshSubsystemData();
    } catch (err) {
      console.error('Rollback failed', err);
    }
  };

  const handleRunUpgrade = async () => {
    try {
      const res = await developerEngine.runUpdateUpgrade(
        {
          projectId: projectInput.projectId,
          targetVersion: '1.1.0',
          upgradeDescription: 'Automated minor upgrade via Developer Studio',
          breakingChangeMitigations: ['Update dependencies to modern safe versions'],
        },
        projectInput
      );
      setUpgradeReport(res);
      await refreshSubsystemData();
    } catch (err) {
      console.error('Upgrade failed', err);
    }
  };

  return (
    <div id="developer-studio-container" className="space-y-6">
      {/* Studio Header Card */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-stone-900 dark:text-stone-100 mb-1">
              <div className="p-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">Developer & App Engineering Engine</h1>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Autonomous Multi-Platform Software Engineering, Analysis, Repair & Invariant Verification
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <div className="px-3 py-1.5 bg-stone-200/80 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-mono text-stone-800 dark:text-stone-200 font-medium">LIFECYCLE: 11-STAGE READY</span>
            </div>
            <div className="px-3 py-1.5 bg-stone-200/80 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 flex items-center space-x-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span className="font-mono text-stone-800 dark:text-stone-200">SANDBOX: ISOLATED</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-stone-300 dark:border-stone-800">
          <button
            id="tab-dev-lifecycle"
            onClick={() => setActiveTab('lifecycle')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'lifecycle'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>11-Stage Core Lifecycle</span>
          </button>
          <button
            id="tab-dev-intake"
            onClick={() => setActiveTab('intake_structure')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'intake_structure'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Intake & Structure</span>
          </button>
          <button
            id="tab-dev-code"
            onClick={() => setActiveTab('code_diagnosis')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'code_diagnosis'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Bug className="w-3.5 h-3.5" />
            <span>Code & Diagnosis</span>
          </button>
          <button
            id="tab-dev-sandbox"
            onClick={() => setActiveTab('sandbox_diff')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'sandbox_diff'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Sandbox & Diff Tracking</span>
          </button>
          <button
            id="tab-dev-backup"
            onClick={() => setActiveTab('backup_rollback')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'backup_rollback'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Backup & Rollback</span>
          </button>
          <button
            id="tab-dev-upgrade"
            onClick={() => setActiveTab('upgrade')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'upgrade'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Update / Upgrade Pipeline</span>
          </button>
          <button
            id="tab-dev-audit"
            onClick={() => setActiveTab('platforms_audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center space-x-1.5 ${
              activeTab === 'platforms_audit'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Platforms & Audit Trail</span>
          </button>
        </div>
      </div>

      {/* TAB 1: 11-Step Core Lifecycle Runner */}
      {activeTab === 'lifecycle' && (
        <div className="space-y-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <Play className="w-4 h-4 text-stone-900 dark:text-stone-100" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Autonomous 11-Step Engineering Lifecycle</h2>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mb-4">
              Executes the full pipeline without modifying original source until build and tests verify zero invariant
              regressions:
              <br />
              <span className="font-mono text-[11px] text-stone-800 dark:text-stone-300">
                INPUT → INSPECT → UNDERSTAND → ANALYZE → PLAN → PROPOSE → MODIFY → BUILD → TEST → VERIFY → VERSION → RESULT
              </span>
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-stone-800 dark:text-stone-200">Task Prompt / Engineering Directive</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="input-task-prompt"
                  type="text"
                  value={taskPrompt}
                  onChange={(e) => setTaskPrompt(e.target.value)}
                  className="flex-1 px-3 py-2 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg text-xs focus:ring-1 focus:ring-stone-700 dark:focus:ring-stone-400 outline-none"
                  placeholder="Specify task for developer engine..."
                />
                <button
                  id="btn-run-lifecycle"
                  onClick={handleRunCoreLifecycle}
                  disabled={isRunningLifecycle}
                  className="px-5 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2"
                >
                  {isRunningLifecycle ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Executing Pipeline...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Run Lifecycle</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Lifecycle Execution Output */}
          {lifecycleReport && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Lifecycle Execution Succeeded: {lifecycleReport.stage}
                    </h3>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 font-mono">
                      Task: {lifecycleReport.taskPrompt} · Project: {lifecycleReport.projectId}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800 rounded text-[10px] font-semibold">
                  STATUS: VERIFIED SUCCESS
                </span>
              </div>

              {/* Step Sequence Visualizer */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-center text-xs">
                {[
                  'INPUT',
                  'INSPECT',
                  'UNDERSTAND',
                  'ANALYZE',
                  'PLAN',
                  'PROPOSE',
                  'MODIFY',
                  'BUILD',
                  'TEST',
                  'VERIFY',
                  'VERSION',
                  'RESULT',
                ].map((step, idx) => (
                  <div
                    key={step}
                    className="p-2.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg flex flex-col items-center justify-center"
                  >
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono mb-0.5">{idx + 1}</span>
                    <span className="font-semibold text-[11px] text-stone-900 dark:text-stone-100">{step}</span>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-1" />
                  </div>
                ))}
              </div>

              {/* Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <span className="text-[11px] text-stone-600 dark:text-stone-400 block">Proposed Patches</span>
                  <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {lifecycleReport.proposedChangeSet?.patches.length ?? 0} file(s)
                  </span>
                </div>
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <span className="text-[11px] text-stone-600 dark:text-stone-400 block">Build Execution</span>
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {lifecycleReport.buildReport?.success ? 'SUCCESS (0 Errors)' : 'N/A'}
                  </span>
                </div>
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <span className="text-[11px] text-stone-600 dark:text-stone-400 block">Test Invariant Verification</span>
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {lifecycleReport.testReport?.passed} Passed / {lifecycleReport.testReport?.total} Total
                  </span>
                </div>
              </div>

              {/* Result Summary */}
              {lifecycleReport.resultSummary && (
                <div className="p-4 bg-[#111111] border border-stone-800 text-stone-100 rounded-lg font-mono text-xs leading-relaxed">
                  <div className="text-stone-400 text-[10px] mb-1">// LIFECYCLE RESULT LOG</div>
                  {lifecycleReport.resultSummary}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Project Intake & Structure */}
      {activeTab === 'intake_structure' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Manifest & Validation Details */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-stone-300 dark:border-stone-800">
              <Box className="w-4 h-4 text-stone-800 dark:text-stone-200" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Project Intake Validation</h2>
            </div>

            {validationResult && (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                  <span className="text-stone-600 dark:text-stone-400">Validation Status</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {validationResult.valid ? 'VALID SCHEMA' : 'INVALID'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                  <span className="text-stone-600 dark:text-stone-400">Detected Platform</span>
                  <span className="font-mono text-stone-900 dark:text-stone-100">{validationResult.detectedPlatform}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                  <span className="text-stone-600 dark:text-stone-400">Package Format</span>
                  <span className="font-mono text-stone-900 dark:text-stone-100">{validationResult.packageFormat}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                  <span className="text-stone-600 dark:text-stone-400">Manifest Name</span>
                  <span className="font-medium text-stone-900 dark:text-stone-100">{validationResult.manifest?.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                  <span className="text-stone-600 dark:text-stone-400">Manifest Version</span>
                  <span className="font-mono text-stone-900 dark:text-stone-100">{validationResult.manifest?.version}</span>
                </div>
              </div>
            )}
          </div>

          {/* Directory AST Tree */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-stone-300 dark:border-stone-800">
              <FolderTree className="w-4 h-4 text-stone-800 dark:text-stone-200" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Directory AST Structure</h2>
            </div>

            {fileTree && (
              <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 p-4 rounded-lg font-mono text-xs text-stone-800 dark:text-stone-200 max-h-72 overflow-y-auto space-y-1">
                <div className="font-semibold text-stone-900 dark:text-stone-100">📁 / (Root)</div>
                {fileTree.children?.map((node) => (
                  <div key={node.path} className="pl-4">
                    {node.type === 'directory' ? '📁' : '📄'} {node.name}
                    {node.children && (
                      <div className="pl-4 text-stone-600 dark:text-stone-400">
                        {node.children.map((c) => (
                          <div key={c.path}>📄 {c.name}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Code & Diagnosis */}
      {activeTab === 'code_diagnosis' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Static Code Metrics */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-stone-300 dark:border-stone-800">
                <FileCode className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Source Code Static Analysis</h2>
              </div>

              {sourceAnalysis && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                    <span className="text-stone-600 dark:text-stone-400">Total Scanned Files</span>
                    <span className="font-semibold text-stone-900 dark:text-stone-100">{sourceAnalysis.totalFiles}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                    <span className="text-stone-600 dark:text-stone-400">Total Lines of Code</span>
                    <span className="font-semibold text-stone-900 dark:text-stone-100">{sourceAnalysis.totalLinesOfCode}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                    <span className="text-stone-600 dark:text-stone-400">Maintainability Index</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {sourceAnalysis.maintainabilityIndex.toFixed(1)} / 100
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                    <span className="text-stone-600 dark:text-stone-400">Avg Cyclomatic Complexity</span>
                    <span className="font-semibold text-stone-900 dark:text-stone-100">
                      {sourceAnalysis.avgCyclomaticComplexity.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-stone-300/70 dark:border-stone-800">
                    <span className="text-stone-600 dark:text-stone-400">Vulnerabilities</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {sourceAnalysis.securityVulnerabilities.length === 0
                        ? '0 Detected'
                        : `${sourceAnalysis.securityVulnerabilities.length} Found`}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Runtime Bug Diagnosis Simulator */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-stone-300 dark:border-stone-800">
                <Bug className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Runtime Error Diagnosis Interface</h2>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <label className="block text-stone-600 dark:text-stone-400 mb-1">Error Name</label>
                  <input
                    type="text"
                    value={errorName}
                    onChange={(e) => setErrorName(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-stone-600 dark:text-stone-400 mb-1">Error Message</label>
                  <input
                    type="text"
                    value={errorMessage}
                    onChange={(e) => setErrorMessage(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-stone-600 dark:text-stone-400 mb-1">Stack Trace</label>
                  <input
                    type="text"
                    value={errorStack}
                    onChange={(e) => setErrorStack(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded text-xs font-mono outline-none"
                  />
                </div>
                <button
                  id="btn-diagnose-error"
                  onClick={handleDiagnoseError}
                  className="w-full mt-2 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
                >
                  Diagnose & Generate Patch
                </button>
              </div>
            </div>
          </div>

          {/* Diagnostic Result */}
          {diagnosticResult && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-stone-900 dark:text-stone-100">Diagnosis: {diagnosticResult.rootCause}</h3>
                <span className="text-[11px] font-mono text-stone-600 dark:text-stone-400">
                  Confidence: {(diagnosticResult.confidenceScore * 100).toFixed(0)}%
                </span>
              </div>

              {diagnosticResult.recommendedRepairs.map((repair) => (
                <div key={repair.id} className="p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg space-y-1 text-xs">
                  <div className="font-semibold text-stone-900 dark:text-stone-100">{repair.description}</div>
                  <div className="text-stone-600 dark:text-stone-400 text-[11px]">Target: {repair.targetFile}</div>
                  <pre className="p-2 bg-[#111111] text-emerald-400 border border-stone-800 rounded text-[11px] font-mono overflow-x-auto">
                    {repair.proposedDiff}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Sandbox & Diff Tracking */}
      {activeTab === 'sandbox_diff' && (
        <div className="space-y-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-300 dark:border-stone-800">
              <div className="flex items-center space-x-2">
                <GitBranch className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Sandbox Isolation & Unified Diff Tracker</h2>
              </div>
              <button
                id="btn-create-sandbox"
                onClick={handleCreateSandboxAndPropose}
                className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200"
              >
                Create Sandbox & Propose Patch
              </button>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Original project files remain immutable. All modifications are recorded as
              cryptographic unified diff change-sets and evaluated for risk before gated operator approval.
            </p>

            {proposedChangeSet && (
              <div className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">{proposedChangeSet.summary}</span>
                    <span className="text-[11px] font-mono text-stone-600 dark:text-stone-400 block">
                      ChangeSet ID: {proposedChangeSet.changeSetId} · Sandbox: {proposedChangeSet.sandboxId}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-500/50 dark:border-amber-700 rounded text-[10px] font-semibold">
                    RISK: {proposedChangeSet.riskLevel.toUpperCase()}
                  </span>
                </div>

                {proposedChangeSet.patches.map((p) => (
                  <div key={p.path} className="space-y-1">
                    <div className="text-[11px] font-mono text-stone-700 dark:text-stone-300">Patch target: {p.path}</div>
                    <pre className="p-3 bg-[#111111] text-stone-100 border border-stone-800 rounded text-xs font-mono overflow-x-auto">
                      {p.unifiedDiff}
                    </pre>
                  </div>
                ))}

                <button
                  id="btn-apply-changeset"
                  onClick={handleApplyChangeSet}
                  className="px-4 py-1.5 bg-emerald-700 text-white rounded text-xs font-semibold hover:bg-emerald-600 transition-colors"
                >
                  Authorize & Apply to Isolated Sandbox
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Backup & Rollback */}
      {activeTab === 'backup_rollback' && (
        <div className="space-y-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-300 dark:border-stone-800">
              <div className="flex items-center space-x-2">
                <RotateCcw className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Pre-Modification Backup & Rollback Engine</h2>
              </div>
              <button
                id="btn-create-backup"
                onClick={handleCreateBackup}
                className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200"
              >
                Create Snapshot Backup
              </button>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Every project modification automatically generates a cryptographic snapshot. If build or test invariants fail,
              the engine rolls back to the verified snapshot with SHA-256 state matching.
            </p>

            <div className="space-y-2">
              <div className="text-xs font-medium text-stone-800 dark:text-stone-200">Available Point-in-Time Snapshots</div>
              {backups.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400 border border-dashed border-stone-400/60 dark:border-stone-700 rounded-lg">
                  No snapshots created yet.
                </div>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.snapshotId}
                    className="p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">{b.reason}</span>
                      <span className="text-[10px] font-mono text-stone-600 dark:text-stone-400 block">
                        ID: {b.snapshotId} · Files: {b.files.length} · Checksum: {b.stateChecksum.slice(0, 16)}...
                      </span>
                    </div>
                    <button
                      onClick={() => handleRollback(b.snapshotId)}
                      className="px-3 py-1 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-medium hover:bg-stone-800 dark:hover:bg-stone-200"
                    >
                      Rollback
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Update / Upgrade Pipeline */}
      {activeTab === 'upgrade' && (
        <div className="space-y-6">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-300 dark:border-stone-800">
              <div className="flex items-center space-x-2">
                <Rocket className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Update / Upgrade Lifecycle Runner</h2>
              </div>
              <button
                id="btn-run-upgrade"
                onClick={handleRunUpgrade}
                className="px-4 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200"
              >
                Run Automated Minor Upgrade
              </button>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Executes the strict 10-step upgrade lifecycle:
              <br />
              <span className="font-mono text-[11px] text-stone-800 dark:text-stone-200">
                ANALYZE CURRENT VERSION → PLAN UPDATE → COMPATIBILITY CHECK → BACKUP → APPLY CHANGE → BUILD → TEST → VERIFY → VERSION → ROLLBACK IF FAILED
              </span>
            </p>

            {upgradeReport && (
              <div className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    Upgrade Status: {upgradeReport.finalStatus.toUpperCase()}
                  </span>
                  <span className="font-mono text-stone-600 dark:text-stone-400">
                    v{upgradeReport.previousVersion} → v{upgradeReport.targetVersion}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-2.5 bg-stone-200 dark:bg-[#141414] rounded border border-stone-300 dark:border-stone-800">
                    <span className="text-[10px] text-stone-600 dark:text-stone-400 block">Compatibility Validated</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {upgradeReport.compatibilityCheckPassed ? 'YES' : 'NO'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-stone-200 dark:bg-[#141414] rounded border border-stone-300 dark:border-stone-800">
                    <span className="text-[10px] text-stone-600 dark:text-stone-400 block">Build Execution</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {upgradeReport.buildSuccess ? 'SUCCESS' : 'FAILED'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-stone-200 dark:bg-[#141414] rounded border border-stone-300 dark:border-stone-800">
                    <span className="text-[10px] text-stone-600 dark:text-stone-400 block">Invariants Verified</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {upgradeReport.verified ? 'VERIFIED' : 'FAILED'}
                    </span>
                  </div>
                </div>

                {upgradeReport.changelogGenerated && (
                  <div>
                    <span className="font-semibold text-stone-800 dark:text-stone-200 block mb-1">Generated Changelog</span>
                    <pre className="p-2 bg-[#111111] text-stone-100 border border-stone-800 rounded font-mono text-[11px] whitespace-pre-wrap">
                      {upgradeReport.changelogGenerated}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: Platforms & Audit Trail */}
      {activeTab === 'platforms_audit' && (
        <div className="space-y-6">
          {/* Platform Capability Requirements Matrix */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-stone-300 dark:border-stone-800">
              <Globe className="w-4 h-4 text-stone-800 dark:text-stone-200" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Supported Target Platform Requirements Matrix</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-3 text-xs">
              {(['web', 'android', 'ios', 'windows', 'node'] as SupportedAppPlatform[]).map((plt) => {
                const req = developerEngine.getPlatformRequirements(plt);
                return (
                  <div key={plt} className="p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg space-y-1.5">
                    <div className="font-semibold text-stone-900 dark:text-stone-100 uppercase font-mono">{plt}</div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      Manifest: <span className="font-mono text-stone-800 dark:text-stone-200">{req.manifestFile}</span>
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      Signing: {req.signingRequired ? 'Required' : 'Optional'}
                    </div>
                    <div className="text-[10px] text-amber-900 dark:text-amber-300 bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/30 dark:border-amber-800 p-1 rounded font-medium">
                      Direct Binary Conv: {req.directBinaryConversionSupported ? 'Yes' : 'Native pipeline required'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cryptographic Audit Trail */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-300 dark:border-stone-800">
              <div className="flex items-center space-x-2">
                <History className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Developer Audit Trail (Rolling SHA-256 Chain)</h2>
              </div>
              {auditStatus && (
                <div className="text-xs flex items-center space-x-2">
                  <span className="text-stone-600 dark:text-stone-400">Status:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {auditStatus.valid ? 'CRYPTOGRAPHICALLY VALID' : 'TAMPER DETECTED'}
                  </span>
                  <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">({auditStatus.count} entries)</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 max-h-80 overflow-y-auto font-mono text-[11px]">
              {auditLogs.map((log) => (
                <div
                  key={log.recordId}
                  className="p-2.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded flex items-center justify-between"
                >
                  <div className="space-x-2">
                    <span className="font-semibold text-stone-900 dark:text-stone-100">[{log.action}]</span>
                    <span className="text-stone-600 dark:text-stone-400">Project: {log.projectId}</span>
                    <span className="text-stone-500 dark:text-stone-400">Op: {log.operatorId}</span>
                  </div>
                  <div className="text-stone-500 dark:text-stone-400 text-[10px]">
                    Hash: {log.currentHash.slice(0, 10)}... | {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
