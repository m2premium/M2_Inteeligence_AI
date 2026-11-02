/**
 * Layer 03: Agent Engine Studio (Phase 3 Component)
 * Interactive console for testing the complete controlled agent lifecycle:
 * UNDERSTAND -> CONTEXT -> PLAN -> PERMISSION -> EXECUTE -> VERIFY -> RESULT -> AUDIT
 * Enforces human authorization gates, result verification, and cryptographic audit chains.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Play,
  Pause,
  RotateCcw,
  XCircle,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Key,
  Database,
  Terminal,
  Activity,
  ArrowRight,
  ShieldCheck,
  Search,
  FileCode,
  Lock,
  Layers,
  Sparkles,
} from 'lucide-react';
import type {
  ActionRiskLevel,
  AgentAuditRecord,
  AgentLifecycleStage,
  AgentTaskState,
  IAgentEngine,
  PlannedStep,
  StepRuntimeState,
} from '../core/contracts/layers.js';

interface AgentStudioProps {
  agentEngine: IAgentEngine;
}

const LIFECYCLE_STAGES: AgentLifecycleStage[] = [
  'UNDERSTAND',
  'CONTEXT',
  'PLAN',
  'PERMISSION',
  'EXECUTE',
  'VERIFY',
  'RESULT',
  'AUDIT',
];

const PRESET_TASKS = [
  {
    label: '🔬 Research & Synthesis',
    prompt: 'Research quantum error correction invariants and compile a synthesized intelligence briefing with citations.',
    role: 'researcher',
    description: 'Read-only research workflow. Exercises vector search, token budgeting, and fact grounding.',
  },
  {
    label: '💻 Code AST Engineering',
    prompt: 'Inspect codebase abstract syntax trees for engine interfaces and validate syntactic regression invariants.',
    role: 'software_engineer',
    description: 'Moderate risk code analysis. Executes AST inspection and patch formulation.',
  },
  {
    label: '🛡️ Privileged Automation (Auth Gate Demo)',
    prompt: 'Deploy container cluster to production sandbox and configure privileged network ingress barriers.',
    role: 'security_governance',
    description: 'Critical privileged action! Triggers human authorization gate before deployment execution.',
  },
  {
    label: '⚡ General Deductive Task',
    prompt: 'Evaluate cognitive reasoning consistency across foundation agent lifecycle contracts.',
    role: 'general',
    description: 'Multi-stage cognitive reasoning trace with acceptance invariant verification.',
  },
];

export const AgentStudio: React.FC<AgentStudioProps> = ({ agentEngine }) => {
  const [selectedPrompt, setSelectedPrompt] = useState(PRESET_TASKS[0].prompt);
  const [selectedRole, setSelectedRole] = useState<string>('researcher');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTask, setActiveTask] = useState<AgentTaskState | null>(null);
  const [auditRecords, setAuditRecords] = useState<readonly AgentAuditRecord[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<{ valid: boolean; brokenIndex?: number } | null>(null);
  const [expandedStepIndex, setExpandedStepIndex] = useState<number | null>(0);
  const [authTokenInput, setAuthTokenInput] = useState('M2_SUPERVISOR_KEY_SIG994');
  const pollTimerRef = useRef<number | null>(null);

  // Poll for active task state updates
  useEffect(() => {
    if (!activeTask) return;

    const poll = () => {
      const current = agentEngine.getTask(activeTask.taskId);
      if (current) {
        setActiveTask({ ...current });
        const trail = agentEngine.getAuditLogger().getAuditTrail(current.taskId);
        setAuditRecords([...trail]);
      }
    };

    pollTimerRef.current = window.setInterval(poll, 300);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [activeTask?.taskId, agentEngine]);

  const handleStartTask = async () => {
    if (!selectedPrompt.trim()) return;
    setIsSubmitting(true);
    try {
      const task = await agentEngine.submitTask(selectedPrompt, {
        specializedAgentRole: selectedRole !== 'general' ? selectedRole : undefined,
        autoApproveReadOnly: true,
        executionTimeoutMs: 45000,
      });
      setActiveTask(task);
      setAuditRecords(agentEngine.getAuditLogger().getAuditTrail(task.taskId));
      setAuditIntegrity(null);
    } catch (err) {
      console.error('Failed to submit task:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePause = async () => {
    if (!activeTask) return;
    await agentEngine.pauseTask(activeTask.taskId);
    refreshTask();
  };

  const handleResume = async () => {
    if (!activeTask) return;
    await agentEngine.resumeTask(activeTask.taskId);
    refreshTask();
  };

  const handleCancel = async () => {
    if (!activeTask) return;
    await agentEngine.cancelTask(activeTask.taskId, 'User clicked Cancel in Agent Studio');
    refreshTask();
  };

  const handleAuthorize = async (stepNumber: number) => {
    if (!activeTask) return;
    await agentEngine.authorizeStep(activeTask.taskId, stepNumber, authTokenInput);
    refreshTask();
  };

  const handleRetry = async (stepNumber: number) => {
    if (!activeTask) return;
    await agentEngine.retryStep(activeTask.taskId, stepNumber);
    refreshTask();
  };

  const handleVerifyAuditChain = () => {
    if (!activeTask) return;
    const result = agentEngine.getAuditLogger().verifyAuditIntegrity(activeTask.taskId);
    setAuditIntegrity(result);
  };

  const refreshTask = () => {
    if (!activeTask) return;
    const t = agentEngine.getTask(activeTask.taskId);
    if (t) {
      setActiveTask({ ...t });
      setAuditRecords(agentEngine.getAuditLogger().getAuditTrail(t.taskId));
    }
  };

  const progressMetrics = activeTask
    ? agentEngine.getProgressTracker().getProgressMetrics(activeTask)
    : null;

  const confidenceReport = activeTask
    ? agentEngine.getConfidenceEvaluator().evaluateTaskConfidence(activeTask)
    : null;

  const memoryHandoff = activeTask && activeTask.status === 'COMPLETED'
    ? agentEngine.getMemoryHandoff().exportMemoryHandoff(activeTask)
    : null;

  const pendingAuthStep = activeTask?.stepStates.find(
    (s) => s.status === 'AWAITING_AUTHORIZATION' || (s.step.requiresAuthorization && !s.authorizationGranted)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center font-bold text-sm">
                <Bot className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-semibold text-stone-900">
                Agent Engine Studio
              </h2>
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                Production Ready
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1 max-w-2xl">
              Model-agnostic controlled agent lifecycle: UNDERSTAND → CONTEXT → PLAN → PERMISSION → EXECUTE → VERIFY → RESULT → AUDIT.
              Enforces human authorization barriers, post-condition result verification, and cryptographic hash chains.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="text-right">
              <div className="text-xs font-medium text-stone-900">Engine Health</div>
              <div className="text-[11px] text-emerald-600 font-medium flex items-center justify-end space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Active & Invariant Certified</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Task Initiation Console */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-stone-700" />
            <span>Formulate Agent Task Directive</span>
          </h3>
          <div className="flex items-center space-x-2 text-xs text-stone-600">
            <span>Specialized Role:</span>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="bg-stone-50 border border-stone-300 rounded px-2 py-1 text-xs text-stone-800 font-medium"
            >
              <option value="general">General Autonomous Agent</option>
              <option value="researcher">🔬 Researcher Intelligence Agent</option>
              <option value="software_engineer">💻 Code Engineering Agent</option>
              <option value="security_governance">🛡️ Security & Governance Agent</option>
            </select>
          </div>
        </div>

        {/* Preset Task Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
          {PRESET_TASKS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelectedPrompt(preset.prompt);
                setSelectedRole(preset.role);
              }}
              className={`p-3 rounded-lg border text-left transition-all ${
                selectedPrompt === preset.prompt
                  ? 'border-stone-900 bg-stone-50/80 shadow-xs'
                  : 'border-stone-200 hover:border-stone-300 bg-white'
              }`}
            >
              <div className="text-xs font-semibold text-stone-900">{preset.label}</div>
              <div className="text-[11px] text-stone-500 line-clamp-2 mt-1">{preset.description}</div>
            </button>
          ))}
        </div>

        {/* Prompt Input & Trigger */}
        <div className="space-y-2">
          <textarea
            value={selectedPrompt}
            onChange={(e) => setSelectedPrompt(e.target.value)}
            rows={2}
            className="w-full text-xs font-mono bg-stone-50 border border-stone-200 rounded-lg p-3 text-stone-800 focus:outline-hidden focus:ring-1 focus:ring-stone-400"
            placeholder="Enter goal or task directive for M2 Agent Engine..."
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-stone-500">
              Plans are treated as proposals until required authorization is granted.
            </span>
            <button
              onClick={handleStartTask}
              disabled={isSubmitting || !selectedPrompt.trim()}
              className="flex items-center space-x-2 px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isSubmitting ? 'Initializing...' : 'Initiate Controlled Task'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Task Workspace */}
      {activeTask && (
        <div className="space-y-6">
          {/* Lifecycle Stage Bar */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Controlled Lifecycle Stage Progression
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono text-stone-500">
                  Task: <span className="font-semibold text-stone-800">{activeTask.taskId}</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                    activeTask.status === 'COMPLETED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : activeTask.status === 'AWAITING_PERMISSION'
                      ? 'bg-amber-100 text-amber-800 animate-pulse'
                      : activeTask.status === 'PAUSED'
                      ? 'bg-blue-100 text-blue-800'
                      : activeTask.status === 'FAILED'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-stone-100 text-stone-800'
                  }`}
                >
                  {activeTask.status}
                </span>
              </div>
            </div>

            {/* Stage Flow Nodes */}
            <div className="grid grid-cols-4 md:grid-cols-8 gap-1 pt-1">
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const currentStageIdx = LIFECYCLE_STAGES.indexOf(activeTask.currentStage);
                const isPast =
                  activeTask.status === 'COMPLETED' || idx < currentStageIdx;
                const isCurrent = activeTask.currentStage === stage && activeTask.status !== 'COMPLETED';

                return (
                  <div
                    key={stage}
                    className={`flex flex-col items-center p-2 rounded-lg border text-center transition-all ${
                      isCurrent
                        ? 'border-stone-900 bg-stone-900 text-white font-bold shadow-xs'
                        : isPast
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900 font-medium'
                        : 'border-stone-100 bg-stone-50 text-stone-400'
                    }`}
                  >
                    <span className="text-[10px] font-mono opacity-80">{idx + 1}</span>
                    <span className="text-[11px] tracking-tight">{stage}</span>
                  </div>
                );
              })}
            </div>

            {/* Task Controls and Metrics Strip */}
            <div className="flex flex-wrap items-center justify-between pt-3 border-t border-stone-100 gap-3">
              <div className="flex items-center space-x-4 text-xs text-stone-600">
                <div>
                  <span className="text-stone-400">Progress:</span>{' '}
                  <span className="font-semibold text-stone-900">
                    {progressMetrics?.percentComplete}% ({progressMetrics?.completedSteps}/{progressMetrics?.totalSteps} steps)
                  </span>
                </div>
                <div>
                  <span className="text-stone-400">Elapsed:</span>{' '}
                  <span className="font-semibold text-stone-900">{progressMetrics?.elapsedDurationMs}ms</span>
                </div>
                <div>
                  <span className="text-stone-400">Certainty:</span>{' '}
                  <span className="font-semibold text-emerald-700">
                    {activeTask.overallConfidence ? Math.round(activeTask.overallConfidence * 100) : 0}%
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                {activeTask.status === 'EXECUTING' && (
                  <button
                    onClick={handlePause}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-stone-200 text-stone-700 bg-white hover:bg-stone-50 text-xs font-medium"
                  >
                    <Pause className="w-3 h-3" />
                    <span>Pause</span>
                  </button>
                )}

                {activeTask.status === 'PAUSED' && (
                  <button
                    onClick={handleResume}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Resume</span>
                  </button>
                )}

                {activeTask.status !== 'COMPLETED' && activeTask.status !== 'FAILED' && activeTask.status !== 'CANCELLED' && (
                  <button
                    onClick={handleCancel}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs font-medium"
                  >
                    <XCircle className="w-3 h-3" />
                    <span>Cancel</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* CRITICAL AUTHORIZATION GATE BANNER (Safety Rule Requirement) */}
          {activeTask.status === 'AWAITING_PERMISSION' && pendingAuthStep && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start space-x-3">
                <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-900">
                    ACTION PROPOSAL GATE: Explicit Human Authorization Required
                  </h4>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    M2 Agent Safety Invariant: Destructive, privileged, or critical infrastructure actions remain
                    pure proposals until authorization is granted. The agent is halted in the PERMISSION stage.
                  </p>
                </div>
              </div>

              <div className="bg-white/80 border border-amber-200 rounded-lg p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-stone-500 font-mono">Proposed Step:</span>
                  <span className="font-semibold text-stone-900">
                    Step {pendingAuthStep.step.stepNumber}: {pendingAuthStep.step.title}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-mono">Tool / Target:</span>
                  <span className="font-mono text-stone-900">{pendingAuthStep.step.toolName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-mono">Risk Classification:</span>
                  <span className="px-2 py-0.5 bg-rose-100 text-rose-800 font-bold rounded uppercase text-[10px]">
                    {pendingAuthStep.step.riskLevel}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 font-mono">Bound Parameters:</span>
                  <pre className="text-[11px] bg-stone-50 p-2 rounded border border-stone-200 font-mono mt-1 overflow-x-auto text-stone-800">
                    {JSON.stringify(pendingAuthStep.step.actionParameters, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center space-x-2 text-xs">
                  <Key className="w-4 h-4 text-amber-800" />
                  <span className="font-medium text-amber-900">Supervisor Token:</span>
                  <input
                    type="text"
                    value={authTokenInput}
                    onChange={(e) => setAuthTokenInput(e.target.value)}
                    className="bg-white border border-amber-300 rounded px-2 py-1 text-xs font-mono text-stone-800"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCancel}
                    className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-900 bg-white hover:bg-amber-100 text-xs font-medium"
                  >
                    Decline & Cancel
                  </button>
                  <button
                    onClick={() => handleAuthorize(pendingAuthStep.step.stepNumber)}
                    className="px-4 py-1.5 rounded-lg bg-amber-900 text-white hover:bg-amber-800 text-xs font-bold shadow-xs flex items-center space-x-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Grant Authorization Token</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Multi-Step Execution Grid & Verification Traces */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Steps & Verification (2 cols) */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-stone-900 flex items-center justify-between">
                  <span>Planned Steps & Verification Verdicts</span>
                  <span className="text-xs font-normal text-stone-500">
                    Never claimed successful until verification confirms
                  </span>
                </h3>

                <div className="space-y-3">
                  {activeTask.stepStates.map((stepState, idx) => {
                    const isExpanded = expandedStepIndex === idx;
                    const step = stepState.step;

                    return (
                      <div
                        key={step.stepId}
                        className={`border rounded-lg transition-all ${
                          stepState.status === 'COMPLETED'
                            ? 'border-emerald-200 bg-emerald-50/20'
                            : stepState.status === 'AWAITING_AUTHORIZATION'
                            ? 'border-amber-300 bg-amber-50/30'
                            : stepState.status === 'IN_PROGRESS' || stepState.status === 'VERIFYING'
                            ? 'border-stone-900 bg-stone-50/40'
                            : stepState.status === 'FAILED'
                            ? 'border-rose-300 bg-rose-50/20'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        {/* Step Header */}
                        <div
                          onClick={() => setExpandedStepIndex(isExpanded ? null : idx)}
                          className="p-3.5 flex items-center justify-between cursor-pointer select-none"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="w-6 h-6 rounded-full bg-stone-100 flex items-center justify-center text-xs font-mono font-semibold text-stone-800">
                              {step.stepNumber}
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-stone-900 flex items-center space-x-2">
                                <span>{step.title}</span>
                                <span className="font-mono text-[10px] text-stone-500">[{step.toolName}]</span>
                              </div>
                              <div className="text-[11px] text-stone-500 line-clamp-1">{step.description}</div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold uppercase ${
                                step.riskLevel === 'critical'
                                  ? 'bg-rose-100 text-rose-800'
                                  : step.riskLevel === 'high'
                                  ? 'bg-amber-100 text-amber-800'
                                  : step.riskLevel === 'moderate'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-stone-100 text-stone-600'
                              }`}
                            >
                              {step.riskLevel}
                            </span>

                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                                stepState.status === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : stepState.status === 'AWAITING_AUTHORIZATION'
                                  ? 'bg-amber-100 text-amber-800'
                                  : stepState.status === 'FAILED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : stepState.status === 'IN_PROGRESS' || stepState.status === 'VERIFYING'
                                  ? 'bg-stone-900 text-white'
                                  : 'bg-stone-100 text-stone-500'
                              }`}
                            >
                              {stepState.status}
                            </span>
                          </div>
                        </div>

                        {/* Expanded Step Details */}
                        {isExpanded && (
                          <div className="p-3.5 pt-0 border-t border-stone-100 space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-600 bg-stone-50 p-2.5 rounded">
                              <div>
                                <span className="font-medium text-stone-800">Expected Outcome:</span>{' '}
                                {step.expectedOutcome}
                              </div>
                              <div>
                                <span className="font-medium text-stone-800">Preconditions:</span>{' '}
                                {step.preconditions.join(', ') || 'None'}
                              </div>
                            </div>

                            {/* Verification Result Card */}
                            {stepState.verification && (
                              <div className="border border-stone-200 rounded-lg p-3 bg-white space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-stone-900 flex items-center space-x-1.5">
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Result Verification (Acceptance Criteria)</span>
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      stepState.verification.verdict === 'VERIFIED_SUCCESS'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {stepState.verification.verdict}
                                  </span>
                                </div>
                                <p className="text-[11px] text-stone-600">
                                  {stepState.verification.explanation}
                                </p>
                                <div className="space-y-1">
                                  {stepState.verification.criteriaChecked.map((c, cIdx) => (
                                    <div
                                      key={cIdx}
                                      className="flex items-center space-x-1.5 text-[11px] text-stone-700 font-mono"
                                    >
                                      {c.met ? (
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      ) : (
                                        <XCircle className="w-3 h-3 text-rose-600" />
                                      )}
                                      <span>{c.criterion}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Execution Output Artifact */}
                            {stepState.output && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-mono text-stone-500">Output Artifact:</span>
                                <pre className="text-[11px] bg-stone-900 text-stone-100 p-2.5 rounded font-mono overflow-x-auto max-h-36">
                                  {JSON.stringify(stepState.output.rawResult, null, 2)}
                                </pre>
                              </div>
                            )}

                            {/* Failure Retry Action */}
                            {stepState.status === 'FAILED' && (
                              <div className="flex justify-end pt-1">
                                <button
                                  onClick={() => handleRetry(step.stepNumber)}
                                  className="flex items-center space-x-1 px-3 py-1 bg-stone-900 text-white rounded text-xs font-medium hover:bg-stone-800"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Retry Step {step.stepNumber}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Memory Handoff Preview on Completion */}
              {memoryHandoff && (
                <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-stone-900 flex items-center space-x-1.5">
                      <Database className="w-4 h-4 text-stone-700" />
                      <span>Memory & Knowledge Handoff Payload</span>
                    </h3>
                    <span className="text-xs font-mono text-emerald-700 font-medium">Exported</span>
                  </div>
                  <div className="bg-stone-50 rounded-lg p-3 border border-stone-200 text-xs space-y-2">
                    <div>
                      <span className="font-semibold text-stone-800">Finalized Facts:</span>
                      <ul className="list-disc list-inside text-stone-600 space-y-0.5 mt-0.5">
                        {memoryHandoff.finalizedFacts.map((fact, fIdx) => (
                          <li key={fIdx}>{fact}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="font-semibold text-stone-800">Key Execution Decisions:</span>
                      <ul className="list-disc list-inside text-stone-600 space-y-0.5 mt-0.5">
                        {memoryHandoff.keyDecisions.map((dec, dIdx) => (
                          <li key={dIdx}>{dec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Diagnostics, Confidence, and Cryptographic Audit (1 col) */}
            <div className="space-y-4">
              {/* Confidence Radar Card */}
              {confidenceReport && (
                <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-semibold text-stone-900 flex items-center space-x-1.5">
                    <Activity className="w-4 h-4 text-stone-700" />
                    <span>Agent Confidence & Uncertainty</span>
                  </h3>

                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-stone-700">Overall Certainty Index</span>
                        <span className="font-bold text-stone-900">
                          {Math.round(confidenceReport.overallCertaintyIndex * 100)}%
                        </span>
                      </div>
                      <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            confidenceReport.overallCertaintyIndex > 0.75
                              ? 'bg-emerald-600'
                              : confidenceReport.overallCertaintyIndex > 0.5
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.round(confidenceReport.overallCertaintyIndex * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 text-stone-600">
                      <div className="bg-stone-50 p-2 rounded">
                        <span className="block text-stone-400">Intention:</span>
                        <span className="font-semibold text-stone-900">
                          {Math.round(confidenceReport.intentionConfidence * 100)}%
                        </span>
                      </div>
                      <div className="bg-stone-50 p-2 rounded">
                        <span className="block text-stone-400">Plan Feasibility:</span>
                        <span className="font-semibold text-stone-900">
                          {Math.round(confidenceReport.planFeasibilityConfidence * 100)}%
                        </span>
                      </div>
                      <div className="bg-stone-50 p-2 rounded">
                        <span className="block text-stone-400">Execution:</span>
                        <span className="font-semibold text-stone-900">
                          {Math.round(confidenceReport.executionConfidence * 100)}%
                        </span>
                      </div>
                      <div className="bg-stone-50 p-2 rounded">
                        <span className="block text-stone-400">Verification:</span>
                        <span className="font-semibold text-stone-900">
                          {Math.round(confidenceReport.verificationConfidence * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-500 pt-1">
                      {confidenceReport.recommendations[0]}
                    </div>
                  </div>
                </div>
              )}

              {/* Cryptographic Audit Trail Hash Chain */}
              <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-stone-900 flex items-center space-x-1.5">
                    <Lock className="w-4 h-4 text-stone-700" />
                    <span>Cryptographic Audit Trail</span>
                  </h3>
                  <button
                    onClick={handleVerifyAuditChain}
                    className="text-xs px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded font-medium transition-colors"
                  >
                    Verify Hash Chain
                  </button>
                </div>

                {auditIntegrity && (
                  <div
                    className={`p-2.5 rounded-lg text-xs font-medium flex items-center space-x-1.5 ${
                      auditIntegrity.valid
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {auditIntegrity.valid ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>All {auditRecords.length} records cryptographically valid & unbroken!</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Hash integrity broken at record #{auditIntegrity.brokenIndex}!</span>
                      </>
                    )}
                  </div>
                )}

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {auditRecords.map((record) => (
                    <div
                      key={record.recordId}
                      className="p-2.5 rounded-lg bg-stone-50 border border-stone-200 text-[11px] space-y-1 font-mono"
                    >
                      <div className="flex justify-between items-center text-stone-700 font-sans">
                        <span className="font-bold text-stone-900">
                          #{record.sequenceNumber} [{record.stage}]
                        </span>
                        <span className="text-[10px] text-stone-400">
                          {new Date(record.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-stone-600 font-sans font-medium">{record.eventType}</div>
                      <div className="text-[10px] text-stone-500 truncate">
                        Prev: <span className="text-stone-700">{record.previousRecordHash.slice(0, 16)}...</span>
                      </div>
                      <div className="text-[10px] text-stone-500 truncate">
                        Hash: <span className="text-stone-900 font-semibold">{record.recordHash.slice(0, 16)}...</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
