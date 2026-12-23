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
  Cpu,
  Globe,
} from 'lucide-react';
import type {
  ActionRiskLevel,
  AgentAuditRecord,
  AgentLifecycleStage,
  AgentTaskState,
  AgentToolStepTrace,
  GroundingSource,
  IAgentEngine,
  PlannedStep,
  ReasoningEngineProfile,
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

  // Live Server Autonomous Agent & Deep Reasoning Runner
  const [studioMode, setStudioMode] = useState<'live_agent' | 'controlled_lifecycle'>('live_agent');
  const [liveAgentPrompt, setLiveAgentPrompt] = useState(
    'Calculate (245000 * 0.075) + (18 * 420), check current UTC time, and verify assumptions using verify_reasoning_plan.'
  );
  const [liveDeepReasoning, setLiveDeepReasoning] = useState(true);
  const [liveRunning, setLiveRunning] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>('');
  const [liveToolSteps, setLiveToolSteps] = useState<AgentToolStepTrace[]>([]);
  const [liveThoughts, setLiveThoughts] = useState<string>('');
  const [liveOutput, setLiveOutput] = useState<string>('');
  const [liveSources, setLiveSources] = useState<GroundingSource[]>([]);
  const [liveReasoningProfile, setLiveReasoningProfile] = useState<ReasoningEngineProfile | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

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

  const handleRunLiveAgent = async () => {
    if (!liveAgentPrompt.trim() || liveRunning) return;
    setLiveRunning(true);
    setLiveStatus('initializing');
    setLiveToolSteps([]);
    setLiveThoughts('');
    setLiveOutput('');
    setLiveSources([]);
    setLiveReasoningProfile(null);
    setLiveError(null);

    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          prompt: liveAgentPrompt,
          thinkHarder: liveDeepReasoning,
          reasoningDepth: liveDeepReasoning ? 'deep' : 'balanced',
          stream: true,
        }),
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const handleEvt = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) return;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') return;
        try {
          const evt = JSON.parse(payload);
          if (evt.error) setLiveError(String(evt.error));
          if (evt.status) setLiveStatus(String(evt.status));
          if (evt.toolStep && typeof evt.toolStep.toolName === 'string') {
            const step = evt.toolStep as AgentToolStepTrace;
            setLiveToolSteps((prev) => {
              const idx = prev.findIndex((s) => s.id === step.id);
              if (idx >= 0) return prev.map((s, i) => (i === idx ? step : s));
              return [...prev, step];
            });
          }
          if (typeof evt.thoughtChunk === 'string') {
            setLiveThoughts((prev) => `${prev}${prev ? '\n' : ''}${evt.thoughtChunk}`);
          }
          if (typeof evt.chunk === 'string') {
            setLiveOutput((prev) => `${prev}${evt.chunk}`);
          }
          if (Array.isArray(evt.sources)) {
            setLiveSources(evt.sources);
          }
          if (evt.reasoningProfile) {
            setLiveReasoningProfile(evt.reasoningProfile as ReasoningEngineProfile);
          }
          if (evt.done) {
            if (Array.isArray(evt.toolSteps)) setLiveToolSteps(evt.toolSteps);
            setLiveStatus('completed');
          }
        } catch {
          // ignore partial JSON line
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const l of lines) handleEvt(l);
      }
      if (buffer.trim()) handleEvt(buffer);
    } catch (err: any) {
      setLiveError(err?.message || 'Live agent execution failed.');
    } finally {
      setLiveRunning(false);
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
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-bold text-sm">
                <Bot className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                Agent Engine Studio
              </h2>
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">
                Production Ready
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 max-w-2xl">
              Model-agnostic controlled agent lifecycle: UNDERSTAND → CONTEXT → PLAN → PERMISSION → EXECUTE → VERIFY → RESULT → AUDIT.
              Enforces human authorization barriers, post-condition result verification, and cryptographic hash chains.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStudioMode('live_agent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                studioMode === 'live_agent'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 border-stone-900 dark:border-stone-100'
                  : 'border-stone-400/60 dark:border-stone-700 text-stone-700 dark:text-stone-300'
              }`}
            >
              Live Agentic Runtime
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('controlled_lifecycle')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                studioMode === 'controlled_lifecycle'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 border-stone-900 dark:border-stone-100'
                  : 'border-stone-400/60 dark:border-stone-700 text-stone-700 dark:text-stone-300'
              }`}
            >
              Controlled Lifecycle
            </button>
          </div>
        </div>
      </div>

      {studioMode === 'live_agent' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                <span>Live Autonomous Agent &amp; Deep Reasoning Runner</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Streams multi-step Gemini Interactions tool-use traces, math/code/web verification, and Deep Reasoning synthesis.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-800 dark:text-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={liveDeepReasoning}
                onChange={(e) => setLiveDeepReasoning(e.target.checked)}
                className="rounded border-stone-400"
              />
              <span>Deep Reasoning Engine</span>
            </label>
          </div>

          <textarea
            value={liveAgentPrompt}
            onChange={(e) => setLiveAgentPrompt(e.target.value)}
            rows={3}
            className="w-full text-xs font-mono bg-stone-100 dark:bg-[#101010] border border-stone-300 dark:border-stone-700 rounded-lg p-3 text-stone-900 dark:text-stone-100 focus:outline-hidden"
            placeholder="Enter a multi-step analytical, calculation, research, or code validation goal..."
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono tabular-nums text-stone-600 dark:text-stone-400">
              {liveStatus ? `Status: ${liveStatus}` : 'Ready'}
              {liveReasoningProfile ? ` · ${liveReasoningProfile.modelId} (${liveReasoningProfile.thinkingLevel})` : ''}
            </span>
            <button
              type="button"
              onClick={handleRunLiveAgent}
              disabled={liveRunning || !liveAgentPrompt.trim()}
              className="px-4 py-2 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{liveRunning ? 'Running Agent Loop...' : 'Run Autonomous Agent'}</span>
            </button>
          </div>

          {liveError && (
            <div className="p-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200">
              {liveError}
            </div>
          )}

          {liveToolSteps.length > 0 && (
            <div className="border border-stone-300 dark:border-stone-800 rounded-lg bg-stone-100/80 dark:bg-[#181818] divide-y divide-stone-300 dark:divide-stone-800">
              {liveToolSteps.map((step) => (
                <div key={step.id} className="px-3.5 py-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                      #{String(step.stepIndex).padStart(2, '0')} {step.toolName} · {step.riskLevel}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-stone-600 dark:text-stone-400">
                      {step.status}
                      {typeof step.durationMs === 'number' ? ` · ${step.durationMs}ms` : ''}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-stone-600 dark:text-stone-400 truncate">
                    {step.argsSummary}
                  </div>
                  {step.resultSummary && (
                    <div className="text-[11.5px] text-stone-800 dark:text-stone-200">{step.resultSummary}</div>
                  )}
                  {step.error && (
                    <div className="text-[11.5px] text-rose-700 dark:text-rose-300">{step.error}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {liveThoughts && (
            <div className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-100/60 dark:bg-[#161616] text-xs text-stone-700 dark:text-stone-300 whitespace-pre-wrap">
              <div className="font-semibold mb-1 text-stone-900 dark:text-stone-100">Reasoning Trace</div>
              {liveThoughts}
            </div>
          )}

          {liveOutput && (
            <div className="p-4 rounded-lg border border-stone-300 dark:border-stone-800 bg-white dark:bg-[#101010] text-sm text-stone-900 dark:text-stone-100 whitespace-pre-wrap leading-relaxed">
              {liveOutput}
            </div>
          )}

          {liveSources.length > 0 && (
            <div className="flex flex-wrap gap-3 text-xs text-stone-700 dark:text-stone-300">
              <span className="inline-flex items-center gap-1 font-medium">
                <Globe className="w-3.5 h-3.5" />
                <span>Sources:</span>
              </span>
              {liveSources.map((s) => (
                <a
                  key={s.uri}
                  href={s.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  {s.title || s.uri}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Task Initiation Console */}
      {studioMode === 'controlled_lifecycle' && (
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-stone-700 dark:text-stone-300" />
            <span>Formulate Agent Task Directive</span>
          </h3>
          <div className="flex items-center space-x-2 text-xs text-stone-700 dark:text-stone-300">
            <span>Specialized Role:</span>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded px-2 py-1 text-xs text-stone-900 dark:text-stone-100 font-medium"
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
                  ? 'border-stone-900 dark:border-stone-200 bg-stone-300/75 dark:bg-[#181818] shadow-xs'
                  : 'border-stone-400/50 dark:border-stone-700 hover:border-stone-500 bg-stone-300/40 dark:bg-[#181818]/60'
              }`}
            >
              <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">{preset.label}</div>
              <div className="text-[11px] text-stone-600 dark:text-stone-400 line-clamp-2 mt-1">{preset.description}</div>
            </button>
          ))}
        </div>

        {/* Prompt Input & Trigger */}
        <div className="space-y-2">
          <textarea
            value={selectedPrompt}
            onChange={(e) => setSelectedPrompt(e.target.value)}
            rows={2}
            className="w-full text-xs font-mono bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg p-3 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden focus:ring-1 focus:ring-stone-600"
            placeholder="Enter goal or task directive for M2 Agent Engine..."
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-stone-600 dark:text-stone-400">
              Plans are treated as proposals until required authorization is granted.
            </span>
            <button
              onClick={handleStartTask}
              disabled={isSubmitting || !selectedPrompt.trim()}
              className="flex items-center space-x-2 px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 transition-colors shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isSubmitting ? 'Initializing...' : 'Initiate Controlled Task'}</span>
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Active Task Workspace */}
      {studioMode === 'controlled_lifecycle' && activeTask && (
        <div className="space-y-6">
          {/* Lifecycle Stage Bar */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 uppercase tracking-wider">
                Controlled Lifecycle Stage Progression
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono text-stone-600 dark:text-stone-400">
                  Task: <span className="font-semibold text-stone-900 dark:text-stone-100">{activeTask.taskId}</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                    activeTask.status === 'COMPLETED'
                      ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : activeTask.status === 'AWAITING_PERMISSION'
                      ? 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 animate-pulse'
                      : activeTask.status === 'PAUSED'
                      ? 'bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                      : activeTask.status === 'FAILED'
                      ? 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                      : 'bg-stone-300 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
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
                        ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold shadow-xs'
                        : isPast
                        ? 'border-emerald-600/30 dark:border-emerald-800 bg-emerald-500/15 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 font-medium'
                        : 'border-stone-400/50 dark:border-stone-800 bg-stone-300/55 dark:bg-[#181818] text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <span className="text-[10px] font-mono opacity-80">{idx + 1}</span>
                    <span className="text-[11px] tracking-tight">{stage}</span>
                  </div>
                );
              })}
            </div>

            {/* Task Controls and Metrics Strip */}
            <div className="flex flex-wrap items-center justify-between pt-3 border-t border-stone-300 dark:border-stone-800 gap-3">
              <div className="flex items-center space-x-4 text-xs text-stone-700 dark:text-stone-300">
                <div>
                  <span className="text-stone-600 dark:text-stone-400">Progress:</span>{' '}
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    {progressMetrics?.percentComplete}% ({progressMetrics?.completedSteps}/{progressMetrics?.totalSteps} steps)
                  </span>
                </div>
                <div>
                  <span className="text-stone-600 dark:text-stone-400">Elapsed:</span>{' '}
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{progressMetrics?.elapsedDurationMs}ms</span>
                </div>
                <div>
                  <span className="text-stone-600 dark:text-stone-400">Certainty:</span>{' '}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {activeTask.overallConfidence ? Math.round(activeTask.overallConfidence * 100) : 0}%
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                {activeTask.status === 'EXECUTING' && (
                  <button
                    onClick={handlePause}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-stone-400/60 dark:border-stone-700 text-stone-800 dark:text-stone-200 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-xs font-medium"
                  >
                    <Pause className="w-3 h-3" />
                    <span>Pause</span>
                  </button>
                )}

                {activeTask.status === 'PAUSED' && (
                  <button
                    onClick={handleResume}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 text-xs font-medium"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Resume</span>
                  </button>
                )}

                {activeTask.status !== 'COMPLETED' && activeTask.status !== 'FAILED' && activeTask.status !== 'CANCELLED' && (
                  <button
                    onClick={handleCancel}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-rose-600/30 dark:border-rose-800 text-rose-800 dark:text-rose-300 bg-rose-500/15 dark:bg-rose-950/50 hover:bg-rose-500/25 text-xs font-medium"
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
            <div className="bg-amber-500/15 dark:bg-amber-950/40 border-2 border-amber-500/50 dark:border-amber-700 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start space-x-3">
                <ShieldAlert className="w-6 h-6 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                    ACTION PROPOSAL GATE: Explicit Human Authorization Required
                  </h4>
                  <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
                    M2 Agent Safety Invariant: Destructive, privileged, or critical infrastructure actions remain
                    pure proposals until authorization is granted. The agent is halted in the PERMISSION stage.
                  </p>
                </div>
              </div>

              <div className="bg-stone-200/90 dark:bg-[#141414] border border-amber-500/40 dark:border-amber-800 rounded-lg p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-stone-600 dark:text-stone-400 font-mono">Proposed Step:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    Step {pendingAuthStep.step.stepNumber}: {pendingAuthStep.step.title}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600 dark:text-stone-400 font-mono">Tool / Target:</span>
                  <span className="font-mono text-stone-900 dark:text-stone-100">{pendingAuthStep.step.toolName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600 dark:text-stone-400 font-mono">Risk Classification:</span>
                  <span className="px-2 py-0.5 bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold rounded uppercase text-[10px]">
                    {pendingAuthStep.step.riskLevel}
                  </span>
                </div>
                <div>
                  <span className="text-stone-600 dark:text-stone-400 font-mono">Bound Parameters:</span>
                  <pre className="text-[11px] bg-stone-300/60 dark:bg-[#181818] p-2 rounded border border-stone-400/50 dark:border-stone-700 font-mono mt-1 overflow-x-auto text-stone-900 dark:text-stone-100">
                    {JSON.stringify(pendingAuthStep.step.actionParameters, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center space-x-2 text-xs">
                  <Key className="w-4 h-4 text-amber-800 dark:text-amber-300" />
                  <span className="font-medium text-amber-950 dark:text-amber-200">Supervisor Token:</span>
                  <input
                    type="text"
                    value={authTokenInput}
                    onChange={(e) => setAuthTokenInput(e.target.value)}
                    className="bg-stone-200 dark:bg-[#181818] border border-amber-500/50 dark:border-amber-700 rounded px-2 py-1 text-xs font-mono text-stone-900 dark:text-stone-100"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCancel}
                    className="px-3 py-1.5 rounded-lg border border-amber-600/40 dark:border-amber-700 text-amber-950 dark:text-amber-200 bg-stone-200 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-xs font-medium"
                  >
                    Decline & Cancel
                  </button>
                  <button
                    onClick={() => handleAuthorize(pendingAuthStep.step.stepNumber)}
                    className="px-4 py-1.5 rounded-lg bg-amber-900 dark:bg-amber-600 text-white hover:bg-amber-800 dark:hover:bg-amber-500 text-xs font-bold shadow-xs flex items-center space-x-1.5"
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
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center justify-between">
                  <span>Planned Steps & Verification Verdicts</span>
                  <span className="text-xs font-normal text-stone-600 dark:text-stone-400">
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
                            ? 'border-emerald-600/30 dark:border-emerald-800 bg-emerald-500/10 dark:bg-emerald-950/30'
                            : stepState.status === 'AWAITING_AUTHORIZATION'
                            ? 'border-amber-500/50 dark:border-amber-700 bg-amber-500/15 dark:bg-amber-950/40'
                            : stepState.status === 'IN_PROGRESS' || stepState.status === 'VERIFYING'
                            ? 'border-stone-900 dark:border-stone-300 bg-stone-300/60 dark:bg-[#1c1c1c]'
                            : stepState.status === 'FAILED'
                            ? 'border-rose-500/40 dark:border-rose-800 bg-rose-500/15 dark:bg-rose-950/30'
                            : 'border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818]'
                        }`}
                      >
                        {/* Step Header */}
                        <div
                          onClick={() => setExpandedStepIndex(isExpanded ? null : idx)}
                          className="p-3.5 flex items-center justify-between cursor-pointer select-none"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="w-6 h-6 rounded-full bg-stone-300 dark:bg-stone-800 flex items-center justify-center text-xs font-mono font-semibold text-stone-800 dark:text-stone-200">
                              {step.stepNumber}
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                                <span>{step.title}</span>
                                <span className="font-mono text-[10px] text-stone-600 dark:text-stone-400">[{step.toolName}]</span>
                              </div>
                              <div className="text-[11px] text-stone-600 dark:text-stone-400 line-clamp-1">{step.description}</div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold uppercase ${
                                step.riskLevel === 'critical'
                                  ? 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                  : step.riskLevel === 'high'
                                  ? 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  : step.riskLevel === 'moderate'
                                  ? 'bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                                  : 'bg-stone-300 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              {step.riskLevel}
                            </span>

                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                                stepState.status === 'COMPLETED'
                                  ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                  : stepState.status === 'AWAITING_AUTHORIZATION'
                                  ? 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  : stepState.status === 'FAILED'
                                  ? 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                  : stepState.status === 'IN_PROGRESS' || stepState.status === 'VERIFYING'
                                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                                  : 'bg-stone-300 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              {stepState.status}
                            </span>
                          </div>
                        </div>

                        {/* Expanded Step Details */}
                        {isExpanded && (
                          <div className="p-3.5 pt-0 border-t border-stone-300/70 dark:border-stone-800 space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-700 dark:text-stone-300 bg-stone-300/60 dark:bg-[#111111] p-2.5 rounded mt-2">
                              <div>
                                <span className="font-medium text-stone-900 dark:text-stone-100">Expected Outcome:</span>{' '}
                                {step.expectedOutcome}
                              </div>
                              <div>
                                <span className="font-medium text-stone-900 dark:text-stone-100">Preconditions:</span>{' '}
                                {step.preconditions.join(', ') || 'None'}
                              </div>
                            </div>

                            {/* Verification Result Card */}
                            {stepState.verification && (
                              <div className="border border-stone-400/50 dark:border-stone-700 rounded-lg p-3 bg-stone-200/80 dark:bg-[#141414] space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                                    <span>Result Verification (Acceptance Criteria)</span>
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      stepState.verification.verdict === 'VERIFIED_SUCCESS'
                                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                        : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                    }`}
                                  >
                                    {stepState.verification.verdict}
                                  </span>
                                </div>
                                <p className="text-[11px] text-stone-700 dark:text-stone-300">
                                  {stepState.verification.explanation}
                                </p>
                                <div className="space-y-1">
                                  {stepState.verification.criteriaChecked.map((c, cIdx) => (
                                    <div
                                      key={cIdx}
                                      className="flex items-center space-x-1.5 text-[11px] text-stone-800 dark:text-stone-200 font-mono"
                                    >
                                      {c.met ? (
                                        <CheckCircle2 className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                                      ) : (
                                        <XCircle className="w-3 h-3 text-rose-700 dark:text-rose-400" />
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
                                <span className="text-[11px] font-mono text-stone-600 dark:text-stone-400">Output Artifact:</span>
                                <pre className="text-[11px] bg-[#111111] text-stone-100 p-2.5 rounded border border-stone-800 font-mono overflow-x-auto max-h-36">
                                  {JSON.stringify(stepState.output.rawResult, null, 2)}
                                </pre>
                              </div>
                            )}

                            {/* Failure Retry Action */}
                            {stepState.status === 'FAILED' && (
                              <div className="flex justify-end pt-1">
                                <button
                                  onClick={() => handleRetry(step.stepNumber)}
                                  className="flex items-center space-x-1 px-3 py-1 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-medium hover:bg-stone-800 dark:hover:bg-stone-200"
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
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                      <Database className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                      <span>Memory & Knowledge Handoff Payload</span>
                    </h3>
                    <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-medium">Exported</span>
                  </div>
                  <div className="bg-stone-300/55 dark:bg-[#181818] rounded-lg p-3 border border-stone-400/50 dark:border-stone-700 text-xs space-y-2">
                    <div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">Finalized Facts:</span>
                      <ul className="list-disc list-inside text-stone-700 dark:text-stone-300 space-y-0.5 mt-0.5">
                        {memoryHandoff.finalizedFacts.map((fact, fIdx) => (
                          <li key={fIdx}>{fact}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">Key Execution Decisions:</span>
                      <ul className="list-disc list-inside text-stone-700 dark:text-stone-300 space-y-0.5 mt-0.5">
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
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                    <Activity className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                    <span>Agent Confidence & Uncertainty</span>
                  </h3>

                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-stone-700 dark:text-stone-300">Overall Certainty Index</span>
                        <span className="font-bold text-stone-900 dark:text-stone-100">
                          {Math.round(confidenceReport.overallCertaintyIndex * 100)}%
                        </span>
                      </div>
                      <div className="w-full bg-stone-300 dark:bg-stone-800 rounded-full h-2 overflow-hidden">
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

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 text-stone-700 dark:text-stone-300">
                      <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-800 p-2 rounded">
                        <span className="block text-stone-600 dark:text-stone-400">Intention:</span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {Math.round(confidenceReport.intentionConfidence * 100)}%
                        </span>
                      </div>
                      <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-800 p-2 rounded">
                        <span className="block text-stone-600 dark:text-stone-400">Plan Feasibility:</span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {Math.round(confidenceReport.planFeasibilityConfidence * 100)}%
                        </span>
                      </div>
                      <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-800 p-2 rounded">
                        <span className="block text-stone-600 dark:text-stone-400">Execution:</span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {Math.round(confidenceReport.executionConfidence * 100)}%
                        </span>
                      </div>
                      <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-800 p-2 rounded">
                        <span className="block text-stone-600 dark:text-stone-400">Verification:</span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {Math.round(confidenceReport.verificationConfidence * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-600 dark:text-stone-400 pt-1">
                      {confidenceReport.recommendations[0]}
                    </div>
                  </div>
                </div>
              )}

              {/* Cryptographic Audit Trail Hash Chain */}
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                    <Lock className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                    <span>Cryptographic Audit Trail</span>
                  </h3>
                  <button
                    onClick={handleVerifyAuditChain}
                    className="text-xs px-2 py-1 bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 rounded font-medium transition-colors"
                  >
                    Verify Hash Chain
                  </button>
                </div>

                {auditIntegrity && (
                  <div
                    className={`p-2.5 rounded-lg text-xs font-medium flex items-center space-x-1.5 ${
                      auditIntegrity.valid
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800'
                        : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-600/30 dark:border-rose-800'
                    }`}
                  >
                    {auditIntegrity.valid ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>All {auditRecords.length} records cryptographically valid & unbroken!</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" />
                        <span>Hash integrity broken at record #{auditIntegrity.brokenIndex}!</span>
                      </>
                    )}
                  </div>
                )}

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {auditRecords.map((record) => (
                    <div
                      key={record.recordId}
                      className="p-2.5 rounded-lg bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-[11px] space-y-1 font-mono"
                    >
                      <div className="flex justify-between items-center text-stone-700 dark:text-stone-300 font-sans">
                        <span className="font-bold text-stone-900 dark:text-stone-100">
                          #{record.sequenceNumber} [{record.stage}]
                        </span>
                        <span className="text-[10px] text-stone-600 dark:text-stone-400">
                          {new Date(record.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-stone-700 dark:text-stone-300 font-sans font-medium">{record.eventType}</div>
                      <div className="text-[10px] text-stone-600 dark:text-stone-400 truncate">
                        Prev: <span className="text-stone-800 dark:text-stone-200">{record.previousRecordHash.slice(0, 16)}...</span>
                      </div>
                      <div className="text-[10px] text-stone-600 dark:text-stone-400 truncate">
                        Hash: <span className="text-stone-900 dark:text-stone-100 font-semibold">{record.recordHash.slice(0, 16)}...</span>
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
