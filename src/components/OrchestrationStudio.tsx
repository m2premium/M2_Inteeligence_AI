/**
 * M2 Intelligence AI - Phase 18: Core Orchestration Studio (Layer 21)
 * Interactive UI displaying the 12-stage unified pipeline, live engine connectivity graph,
 * the 15-scenario end-to-end integration test matrix, active task controls, and tamper-evident provenance.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  Cpu,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Shield,
  Workflow,
  RefreshCw,
  Activity,
  Database,
  Network,
  Terminal,
  FileCode,
  Wifi,
  WifiOff,
  Sparkles,
} from 'lucide-react';

import type {
  ICoreOrchestrationEngine,
  OrchestrationTask,
  OrchestrationDiagnostics,
  EndToEndTestMatrixReport,
  PipelineStage,
} from '../core/contracts/layers.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

interface OrchestrationStudioProps {
  orchestrator: ICoreOrchestrationEngine;
}

const PIPELINE_STAGES: { id: PipelineStage; label: string; desc: string }[] = [
  { id: 'INPUT_INTAKE', label: '1. Input Intake', desc: 'Multimodal / text / voice / package validation' },
  { id: 'AI_CORE_ROUTING', label: '2. AI Core Routing', desc: 'Gemini model selection & prompt normalization' },
  { id: 'INTENT_CONTEXT_ASSEMBLY', label: '3. Intent & Context', desc: 'Semantic extraction & multi-turn history' },
  { id: 'NEURAL_REASONING', label: '4. Neural Reasoning', desc: 'Embedding, tokenization & attention trace' },
  { id: 'AGENT_PLANNING', label: '5. Agent Planning', desc: 'Multi-step goal decomposition & orchestration' },
  { id: 'POLICY_ENFORCEMENT', label: '6. Policy Enforcement', desc: 'Permissions barrier, risk & authorization check' },
  { id: 'ENGINE_SELECTION', label: '7. Engine Selection', desc: 'Dynamic pipeline resolution (single or multi-engine)' },
  { id: 'MULTI_ENGINE_EXECUTION', label: '8. Multi-Engine Exec', desc: 'Coordinated execution across target layers' },
  { id: 'INDEPENDENT_VERIFICATION', label: '9. Verification', desc: 'Testing & contract invariant assertions' },
  { id: 'ERROR_RECOVERY_FALLBACK', label: '10. Error / Recovery', desc: 'Self-healing fault isolation without quarantine' },
  { id: 'KNOWLEDGE_MEMORY_COMMIT', label: '11. Memory Commit', desc: 'Authorized provenance-tracked indexing' },
  { id: 'FINAL_RESULT_SYNTHESIS', label: '12. Final Result', desc: 'Structured synthesis with verified artifacts' },
];

export const OrchestrationStudio: React.FC<OrchestrationStudioProps> = ({ orchestrator }) => {
  const [activeTab, setActiveTab] = useModuleSubTab<
    'pipeline' | 'connectivity' | 'test_matrix' | 'tasks' | 'provenance'
  >('orchestrator', 'pipeline');
  const [diagnostics, setDiagnostics] = useState<OrchestrationDiagnostics | null>(null);
  const [testReport, setTestReport] = useState<EndToEndTestMatrixReport | null>(null);
  const [tasks, setTasks] = useState<readonly OrchestrationTask[]>([]);
  const [selectedTask, setSelectedTask] = useState<OrchestrationTask | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [promptInput, setPromptInput] = useState('Inspect system health, analyze neural attention distribution, and verify API connectivity.');
  const [isOrchestrating, setIsOrchestrating] = useState(false);
  const [latestResult, setLatestResult] = useState<string | null>(null);
  const [onlineMode, setOnlineMode] = useState(true);

  const refreshDiagnostics = useCallback(async () => {
    try {
      const diag = await orchestrator.runDiagnostics();
      setDiagnostics(diag);
      const allTasks = orchestrator.listTasks();
      setTasks(allTasks);
      if (allTasks.length > 0) {
        setSelectedTask((prev) => prev ?? allTasks[0]);
      }
    } catch (err) {
      console.error('[OrchestrationStudio] Failed to load diagnostics:', err);
    }
  }, [orchestrator]);

  useEffect(() => {
    refreshDiagnostics();
    const interval = setInterval(refreshDiagnostics, 4000);
    return () => clearInterval(interval);
  }, [refreshDiagnostics]);

  const handleExecutePrompt = async () => {
    if (!promptInput.trim() || isOrchestrating) return;
    setIsOrchestrating(true);
    setLatestResult(null);

    try {
      const res = await orchestrator.orchestrate({
        prompt: promptInput,
        priority: 'high',
        callerRole: 'studio_operator',
      });
      setLatestResult(res.finalOutput);
      await refreshDiagnostics();
      const updated = orchestrator.getTask(res.taskId);
      if (updated) setSelectedTask(updated);
    } catch (err) {
      setLatestResult(`Execution failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsOrchestrating(false);
    }
  };

  const handleRunTestMatrix = async () => {
    setIsRunningTests(true);
    try {
      const report = await orchestrator.runEndToEndTestMatrix();
      setTestReport(report);
      await refreshDiagnostics();
    } catch (err) {
      console.error('[OrchestrationStudio] Test matrix error:', err);
    } finally {
      setIsRunningTests(false);
    }
  };

  const handlePause = async (id: string) => {
    await orchestrator.pauseTask(id);
    await refreshDiagnostics();
  };

  const handleResume = async (id: string) => {
    await orchestrator.resumeTask(id);
    await refreshDiagnostics();
  };

  const handleCancel = async (id: string) => {
    await orchestrator.cancelTask(id, 'Cancelled via Studio Console');
    await refreshDiagnostics();
  };

  const handleRetry = async (id: string) => {
    await orchestrator.retryTask(id);
    await refreshDiagnostics();
  };

  const handleFlushQueue = async () => {
    const res = await orchestrator.flushOfflineQueue();
    alert(`Offline Sync complete: ${res.succeeded} succeeded, ${res.failed} failed.`);
    await refreshDiagnostics();
  };

  return (
    <div className="flex flex-col h-full bg-stone-200 dark:bg-[#111111] text-stone-900 dark:text-stone-100 overflow-y-auto">
      {/* Top Header Bar */}
      <header className="border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] px-6 py-4 backdrop-blur flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-amber-600 to-indigo-600 rounded-xl shadow-lg">
            <Workflow className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">M2 Core Orchestration & Integration</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                Layer 21 • Unified Engine
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              12-Stage Unified Lifecycle • Circular Dependency Guard • Tamper-Evident SHA-256 Provenance • 15 E2E Scenarios
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button
            onClick={() => setOnlineMode(!onlineMode)}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              onlineMode
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
            }`}
          >
            {onlineMode ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{onlineMode ? 'System Online' : 'Offline Mode (Queue Active)'}</span>
          </button>

          <button
            onClick={refreshDiagnostics}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-xs font-medium text-stone-800 dark:text-stone-200 border border-stone-400/60 dark:border-stone-700 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
        </div>
      </header>

      {/* Primary Navigation Tabs */}
      <div className="border-b border-stone-300 dark:border-stone-800 bg-stone-300/50 dark:bg-[#141414] px-6 flex space-x-4 overflow-x-auto">
        {[
          { id: 'pipeline', label: '12-Stage Pipeline', icon: Workflow },
          { id: 'connectivity', label: 'Engine Connectivity (20 Layers)', icon: Network },
          { id: 'test_matrix', label: 'E2E Test Matrix (15 Scenarios)', icon: Activity },
          { id: 'tasks', label: 'Task Lifecycle Manager', icon: Clock },
          { id: 'provenance', label: 'Cryptographic Provenance', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center space-x-2 py-3 px-2 border-b-2 text-xs font-medium transition whitespace-nowrap ${
                isActive
                  ? 'border-indigo-600 dark:border-indigo-400 text-indigo-700 dark:text-indigo-400'
                  : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <div className="p-6 space-y-6 flex-1">
        {/* =================================================================== */}
        {/* TAB 1: 12-STAGE PIPELINE RUNNER & VISUALIZER */}
        {/* =================================================================== */}
        {activeTab === 'pipeline' && (
          <div className="space-y-6">
            {/* Interactive Prompt Dispatcher */}
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-sm font-semibold text-stone-900 dark:text-stone-200">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Dispatch Natural Orchestration Request</span>
                </div>
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  Routes through all 12 stages with policy gating and independent verification
                </span>
              </div>

              <div className="flex space-x-3">
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="e.g. Generate a KPI chart of engine latency and run AST repair on index.ts"
                  className="flex-1 bg-stone-200 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleExecutePrompt}
                  disabled={isOrchestrating}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium flex items-center space-x-2 shadow-sm transition"
                >
                  {isOrchestrating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>{isOrchestrating ? 'Orchestrating...' : 'Execute Pipeline'}</span>
                </button>
              </div>

              {/* Quick Preset Prompts */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { label: 'Deep Neural Reasoning', prompt: 'Perform deep neural chain of thought reasoning on quantum entropy.' },
                  { label: 'Universal API Invocation', prompt: 'Invoke external API registry endpoint for telemetry streaming.' },
                  { label: 'Telemetry Visualization', prompt: 'Generate a comparative visualization chart of memory and CPU telemetry.' },
                  { label: 'Developer Project Intake', prompt: 'Inspect project codebase structure, package dependencies, and verify AST integrity.' },
                  { label: 'Pre-Upgrade Snapshot', prompt: 'Create safety backup snapshot and run staged system upgrade.' },
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => setPromptInput(preset.prompt)}
                    className="text-xs bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-300 px-2.5 py-1 rounded-md border border-stone-400/60 dark:border-stone-700 transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Output Display if Available */}
            {latestResult && (
              <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-2">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Orchestrated Execution Response (Verified)</span>
                  </span>
                  <span className="text-xs text-stone-600 dark:text-stone-400">Layer 21 Core Orchestrator</span>
                </div>
                <div className="p-4 bg-[#111111] rounded-lg text-sm font-mono text-stone-200 whitespace-pre-wrap leading-relaxed border border-stone-800">
                  {latestResult}
                </div>
              </div>
            )}

            {/* 12-Stage Visual Stage Tracker */}
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-200">12-Stage Unified Execution Pipeline</h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  {selectedTask ? `Active Task: ${selectedTask.id} (${selectedTask.status.toUpperCase()})` : 'Awaiting Request'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {PIPELINE_STAGES.map((stage) => {
                  const executed = selectedTask?.stagesExecuted.find((s) => s.stage === stage.id);
                  const isCurrent = selectedTask?.currentStage === stage.id && selectedTask.status === 'running';

                  let statusColor = 'border-stone-400/60 dark:border-stone-800 bg-stone-300/55 dark:bg-[#181818] text-stone-700 dark:text-stone-400';
                  let badge = <span className="text-[10px] text-stone-600 dark:text-stone-500 font-mono">STANDBY</span>;

                  if (executed) {
                    if (executed.status === 'success') {
                      statusColor = 'border-emerald-600/35 dark:border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300';
                      badge = (
                        <span className="flex items-center space-x-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{executed.durationMs}ms</span>
                        </span>
                      );
                    } else if (executed.status === 'warning') {
                      statusColor = 'border-amber-600/35 dark:border-amber-500/40 bg-amber-500/10 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300';
                      badge = (
                        <span className="flex items-center space-x-1 text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                          <AlertTriangle className="w-3 h-3" />
                          <span>WARN</span>
                        </span>
                      );
                    } else {
                      statusColor = 'border-rose-600/35 dark:border-rose-500/40 bg-rose-500/10 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300';
                      badge = (
                        <span className="flex items-center space-x-1 text-[10px] text-rose-700 dark:text-rose-400 font-mono">
                          <XCircle className="w-3 h-3" />
                          <span>FAIL</span>
                        </span>
                      );
                    }
                  } else if (isCurrent) {
                    statusColor = 'border-indigo-500 bg-indigo-500/15 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 animate-pulse';
                    badge = <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-mono">EXECUTING</span>;
                  }

                  return (
                    <div
                      key={stage.id}
                      className={`p-3.5 rounded-lg border flex flex-col justify-between transition-all ${statusColor}`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold">{stage.label}</span>
                          {badge}
                        </div>
                        <p className="text-[11px] text-stone-600 dark:text-stone-400 line-clamp-2">{stage.desc}</p>
                      </div>

                      {executed && (
                        <div className="mt-3 pt-2 border-t border-stone-400/40 dark:border-stone-800 text-[10px] text-stone-700 dark:text-stone-300">
                          <p className="font-mono truncate">{executed.summary}</p>
                          <p className="text-[9px] text-stone-600 dark:text-stone-500 mt-0.5 truncate">Hash: {executed.provenanceHash.slice(0, 20)}...</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: LIVE ENGINE CONNECTIVITY GRAPH (20 LAYERS) */}
        {/* =================================================================== */}
        {activeTab === 'connectivity' && diagnostics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 flex items-center space-x-3">
                <div className="p-3 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-lg">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 font-medium">Total Registered Engines</div>
                  <div className="text-lg font-bold text-stone-900 dark:text-white">{diagnostics.totalRegisteredEngines} Layers</div>
                </div>
              </div>

              <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 flex items-center space-x-3">
                <div className="p-3 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 rounded-lg">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 font-medium">System Health Integrity</div>
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    {diagnostics.allEnginesHealthy ? '100% OPERATIONAL' : 'DEGRADED'}
                  </div>
                </div>
              </div>

              <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 flex items-center space-x-3">
                <div className="p-3 bg-amber-500/15 text-amber-700 dark:text-amber-400 rounded-lg">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 font-medium">Circular Dependency Guard</div>
                  <div className="text-lg font-bold text-stone-900 dark:text-stone-100">
                    {diagnostics.circularDependenciesDetected.length === 0 ? '0 Cycles (Clean DAG)' : `${diagnostics.circularDependenciesDetected.length} Detected`}
                  </div>
                </div>
              </div>

              <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 flex items-center space-x-3">
                <div className="p-3 bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 rounded-lg">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 font-medium">Offline Sync Queue</div>
                  <div className="text-lg font-bold text-stone-900 dark:text-white">
                    {diagnostics.offlineQueueSize} Buffered
                    {diagnostics.offlineQueueSize > 0 && (
                      <button onClick={handleFlushQueue} className="ml-2 text-xs text-cyan-700 dark:text-cyan-400 underline">
                        Flush
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Engine Directory Table */}
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-200">Integrated Foundation Engine Topology (Layers 01–21)</h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">Clean Dependency Inversion Container</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-700 dark:text-stone-300">
                  <thead className="bg-stone-300/60 dark:bg-[#111111] text-stone-600 dark:text-stone-400 uppercase text-[10px] tracking-wider border-b border-stone-300 dark:border-stone-800">
                    <tr>
                      <th className="px-4 py-3">Layer</th>
                      <th className="px-4 py-3">Engine Name</th>
                      <th className="px-4 py-3">Identifier</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Direct Dependencies</th>
                      <th className="px-4 py-3">Orchestration Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
                    {diagnostics.connectivityGraph.map((node) => (
                      <tr key={node.id} className="hover:bg-stone-300/50 dark:hover:bg-stone-800/40 transition">
                        <td className="px-4 py-3 font-mono text-indigo-700 dark:text-indigo-400">
                          L{node.layer.toString().padStart(2, '0')}
                        </td>
                        <td className="px-4 py-3 font-semibold text-stone-900 dark:text-stone-100">{node.name}</td>
                        <td className="px-4 py-3 font-mono text-stone-600 dark:text-stone-400">{node.id}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              node.healthy
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/20'
                            }`}
                          >
                            {node.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-stone-600 dark:text-stone-400">
                          {node.directDependencies.length > 0 ? (
                            <span className="truncate block max-w-xs">{node.directDependencies.join(', ')}</span>
                          ) : (
                            <span className="text-stone-500 dark:text-stone-600">None (Foundation Root)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-emerald-700 dark:text-emerald-400 text-[11px]">
                          core_orchestrator ⇄ {node.id}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: END-TO-END TEST MATRIX RUNNER (15 SCENARIOS) */}
        {/* =================================================================== */}
        {activeTab === 'test_matrix' && (
          <div className="space-y-6">
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 flex items-center justify-between shadow-sm">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">End-to-End Cross-Engine Integration Test Matrix</h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  Automated verification across all 15 required scenarios: Chat, Neural Reasoning, Research, Documents, Voice/Image, Code, Apps, Build, Deploy, Workflows, Memory, Backup, Upgrade, Self-Healing & Offline Sync.
                </p>
              </div>
              <button
                onClick={handleRunTestMatrix}
                disabled={isRunningTests}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium flex items-center space-x-2 shadow-sm transition"
              >
                {isRunningTests ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                <span>{isRunningTests ? 'Running Matrix...' : 'Run All 15 Tests'}</span>
              </button>
            </div>

            {testReport && (
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  testReport.overallSuccess
                    ? 'bg-emerald-500/10 dark:bg-emerald-950/20 border-emerald-600/30 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                    : 'bg-rose-500/10 dark:bg-rose-950/20 border-rose-600/30 dark:border-rose-500/30 text-rose-800 dark:text-rose-300'
                }`}
              >
                <div className="flex items-center space-x-3">
                  {testReport.overallSuccess ? <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> : <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
                  <div>
                    <div className="text-sm font-bold">{testReport.summary}</div>
                    <div className="text-xs opacity-80 mt-0.5">Verified on {new Date(testReport.timestamp).toLocaleTimeString()}</div>
                  </div>
                </div>
                <div className="text-sm font-mono font-bold">
                  {testReport.passedTests} / {testReport.totalTests} PASSED
                </div>
              </div>
            )}

            {/* Test Matrix Table */}
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-700 dark:text-stone-300">
                  <thead className="bg-stone-300/75 dark:bg-[#111111] text-stone-600 dark:text-stone-400 uppercase text-[10px] tracking-wider border-b border-stone-300 dark:border-stone-800">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Scenario Name</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Target Engines</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Verdict</th>
                      <th className="px-4 py-3">Details / Invariants</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
                    {(testReport?.testCases || []).length > 0 ? (
                      testReport?.testCases.map((tc) => (
                        <tr key={tc.id} className="hover:bg-stone-300/50 dark:hover:bg-stone-800/40 transition">
                          <td className="px-4 py-3 font-mono text-stone-600 dark:text-stone-500">{tc.id}</td>
                          <td className="px-4 py-3 font-semibold text-stone-900 dark:text-stone-100">{tc.name}</td>
                          <td className="px-4 py-3 font-mono text-indigo-700 dark:text-indigo-400">{tc.category}</td>
                          <td className="px-4 py-3 text-stone-600 dark:text-stone-400">{tc.enginesTested.join(', ')}</td>
                          <td className="px-4 py-3 font-mono text-stone-600 dark:text-stone-400">{tc.durationMs ? `${tc.durationMs}ms` : '-'}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                tc.status === 'passed'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                                  : tc.status === 'failed'
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/20'
                                  : 'bg-stone-300 dark:bg-stone-800 text-stone-700 dark:text-stone-400'
                              }`}
                            >
                              {tc.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-stone-600 dark:text-stone-400">{tc.details || tc.error || tc.description}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-stone-600 dark:text-stone-500">
                          No test run executed yet. Click &quot;Run All 15 Tests&quot; above to verify the end-to-end matrix.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 4: TASK LIFECYCLE MANAGER */}
        {/* =================================================================== */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 border-b border-stone-300 dark:border-stone-800 bg-stone-300/75 dark:bg-[#111111] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-200">Active & Historical Orchestrated Tasks</h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">{tasks.length} Recorded Tasks</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-700 dark:text-stone-300">
                  <thead className="bg-stone-300/60 dark:bg-[#111111] text-stone-600 dark:text-stone-400 uppercase text-[10px] tracking-wider border-b border-stone-300 dark:border-stone-800">
                    <tr>
                      <th className="px-4 py-3">Task ID</th>
                      <th className="px-4 py-3">Prompt</th>
                      <th className="px-4 py-3">Current Stage</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Started</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800">
                    {tasks.map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedTask(t)}
                        className={`hover:bg-stone-300/50 dark:hover:bg-stone-800/40 cursor-pointer transition ${
                          selectedTask?.id === t.id ? 'bg-stone-300/60 dark:bg-stone-800/50' : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-indigo-700 dark:text-indigo-400">{t.id}</td>
                        <td className="px-4 py-3 truncate max-w-xs">{t.request.prompt}</td>
                        <td className="px-4 py-3 font-mono text-stone-600 dark:text-stone-400">{t.currentStage}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              t.status === 'completed'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : t.status === 'running'
                                ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400'
                                : t.status === 'paused'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {t.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-stone-600 dark:text-stone-400">{new Date(t.startTime).toLocaleTimeString()}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {t.status === 'running' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePause(t.id);
                              }}
                              className="p-1 hover:bg-stone-300 dark:hover:bg-stone-700 rounded text-amber-700 dark:text-amber-400"
                              title="Pause Task"
                            >
                              <Pause className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {t.status === 'paused' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleResume(t.id);
                              }}
                              className="p-1 hover:bg-stone-300 dark:hover:bg-stone-700 rounded text-emerald-700 dark:text-emerald-400"
                              title="Resume Task"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {t.status !== 'completed' && t.status !== 'cancelled' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCancel(t.id);
                              }}
                              className="p-1 hover:bg-stone-300 dark:hover:bg-stone-700 rounded text-rose-700 dark:text-rose-400"
                              title="Cancel Task"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetry(t.id);
                            }}
                            className="p-1 hover:bg-stone-300 dark:hover:bg-stone-700 rounded text-stone-700 dark:text-stone-300"
                            title="Retry Task"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 5: CRYPTOGRAPHIC PROVENANCE & AUDIT TRAIL */}
        {/* =================================================================== */}
        {activeTab === 'provenance' && (
          <div className="space-y-6">
            <div className="bg-stone-300/45 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Tamper-Evident SHA-256 Provenance Chain</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    Immutable cryptographically linked records guaranteeing non-repudiation and traceability across cross-engine calls.
                  </p>
                </div>
                <span className="text-xs text-indigo-700 dark:text-indigo-400 font-mono">Blockchain-Style Digest Chain</span>
              </div>

              {selectedTask?.result?.provenanceChain && selectedTask.result.provenanceChain.length > 0 ? (
                <div className="space-y-2">
                  {selectedTask.result.provenanceChain.map((hash, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-stone-200 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-800 rounded-lg flex items-center justify-between font-mono text-xs text-stone-800 dark:text-stone-300"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="px-2 py-0.5 bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 rounded text-[10px]">
                          Block #{idx + 1}
                        </span>
                        <span>{hash}</span>
                      </div>
                      <span className="text-[10px] text-stone-600 dark:text-stone-500">Verified Linked Digest</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-stone-600 dark:text-stone-500 text-xs">
                  No task selected or no provenance records available. Execute a pipeline request to inspect chained hashes.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
