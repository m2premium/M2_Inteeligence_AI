/**
 * Layer 06: Tool & Execution Studio (Phase 6)
 *
 * Interactive cockpit providing complete visibility and execution governance:
 * 1. Universal Tool Registry Explorer (Capabilities, Parameter Schemas, Risk Levels, Online Mode)
 * 2. Intelligent Core Flow Pipeline (Request -> Understanding -> Neural -> Plan -> Selection -> Permission -> Execute -> Verify -> Result)
 * 3. Direct Adapter Runner & Invariant Verification Playground
 * 4. Background Task Queue & Gated Operator Approval Gate for High/Critical Actions
 * 5. Cryptographic Audit Trail Inspector with Tamper Detection
 * 6. Offline/Online Connectivity Simulator
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Wrench,
  Play,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Layers,
  Terminal,
  RefreshCw,
  Lock,
  Unlock,
  Wifi,
  WifiOff,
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
  Menu,
  Car,
} from 'lucide-react';
import type {
  IToolEngine,
  IToolAdapter,
  ToolMetadata,
  ToolCategory,
  ToolRiskLevel,
  ToolExecutionRecord,
  IntelligentExecutionReport,
  ToolExecutionStatus,
} from '../core/contracts/tools.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import {
  useHistoryOverlay,
  useModuleSubTab,
  usePreservedScreenState,
} from '../core/navigation/useBackNavigation.js';

interface ToolStudioProps {
  toolEngine: IToolEngine;
  onOpenNav?: () => void;
}

type StudioTab = 'live_server' | 'core_flow' | 'registry' | 'direct_runner' | 'tasks' | 'audit';

interface ServerCatalogTool {
  readonly name: string;
  readonly title: string;
  readonly category: string;
  readonly riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly readOnly: boolean;
  readonly requiresApproval: boolean;
  readonly description: string;
  readonly parameters: {
    readonly type: string;
    readonly properties: Record<string, { type?: string; description?: string }>;
    readonly required?: readonly string[];
  };
}

export const ToolStudio: React.FC<ToolStudioProps> = ({ toolEngine, onOpenNav }) => {
  const [activeTab, setActiveTab] = useModuleSubTab<StudioTab>('tool', 'live_server');
  const [adapters, setAdapters] = useState<readonly IToolAdapter[]>([]);
  const [tasks, setTasks] = useState<readonly ToolExecutionRecord[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [auditStats, setAuditStats] = useState<{ valid: boolean; count: number; checksum: string }>({
    valid: true,
    count: 0,
    checksum: '',
  });

  // Intelligent Core Flow State
  const [userPrompt, setUserPrompt] = useState<string>('Please calculate 14 * 18 + 52');
  const [isExecutingFlow, setIsExecutingFlow] = useState<boolean>(false);
  const [intelligentReport, setIntelligentReport] = useState<IntelligentExecutionReport | null>(null);
  const [flowError, setFlowError] = useState<string | null>(null);

  // Direct Runner State
  const [selectedToolId, setSelectedToolId] = useState<string>('calculate');
  const [paramInputs, setParamInputs] = useState<Record<string, string>>({ expression: '25 * 4 + 10' });
  const [runnerResult, setRunnerResult] = useState<ToolExecutionRecord | null>(null);
  const [isDirectRunning, setIsDirectRunning] = useState<boolean>(false);

  // Registry Filter State
  const [searchQuery, setSearchQuery] = usePreservedScreenState<string>('tool', 'searchQuery', '');
  const [selectedCategory, setSelectedCategory] = usePreservedScreenState<string>('tool', 'category', 'all');
  const [selectedRisk, setSelectedRisk] = usePreservedScreenState<string>('tool', 'risk', 'all');
  const [selectedAdapterDetail, setSelectedAdapterDetail] = useState<IToolAdapter | null>(null);

  // Live Server Agentic Tool Framework State
  const [serverTools, setServerTools] = useState<readonly ServerCatalogTool[]>([]);
  const [serverConstitutionVersion, setServerConstitutionVersion] = useState<string>('');
  const [serverMaxSteps, setServerMaxSteps] = useState<number>(6);
  const [selectedServerToolName, setSelectedServerToolName] = useState<string>('calculate_math');
  const [serverArgsJson, setServerArgsJson] = useState<string>('{\n  "expression": "(125000 * 0.075) + sqrt(144)",\n  "unit": "NGN"\n}');
  const [serverExecLoading, setServerExecLoading] = useState<boolean>(false);
  const [serverExecError, setServerExecError] = useState<string | null>(null);
  const [serverExecOutput, setServerExecOutput] = useState<Record<string, unknown> | null>(null);

  const loadServerToolsCatalog = async () => {
    try {
      const res = await fetch('/api/agent/tools', { credentials: 'include' });
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.tools)) {
        setServerTools(data.tools);
        setServerConstitutionVersion(String(data.constitutionVersion || ''));
        setServerMaxSteps(Number(data.maxSteps || 6));
      }
    } catch {
      // Non-fatal if offline
    }
  };

  useHistoryOverlay({
    id: 'modal:tool_adapter_detail',
    isOpen: selectedAdapterDetail !== null,
    tier: 'modal',
    label: selectedAdapterDetail?.metadata?.name || 'Tool Adapter Details',
    onClose: () => setSelectedAdapterDetail(null),
  });

  // Load initial engine state
  useEffect(() => {
    refreshEngineState();
    loadServerToolsCatalog();
    const interval = setInterval(refreshEngineState, 2500);
    return () => clearInterval(interval);
  }, [toolEngine]);

  const refreshEngineState = () => {
    try {
      const reg = toolEngine.getRegistry();
      const list = reg.listAdapters();
      setAdapters(list);

      const bg = toolEngine.getBackgroundManager();
      setTasks([...bg.listTasks()].reverse());

      const audit = toolEngine.getAuditLogger();
      setAuditStats(audit.verifyIntegrity());

      setIsOnline(toolEngine.isOnline());
    } catch (err) {
      console.error('Failed to sync tool engine state:', err);
    }
  };

  // Toggle online/offline mode
  const handleToggleOnline = () => {
    const nextState = !isOnline;
    toolEngine.setOnline(nextState);
    setIsOnline(nextState);
  };

  // Preset intelligent prompts
  const samplePrompts = [
    { label: 'Calculate Arithmetic', prompt: 'Calculate (125 / 5) * 4 + 12' },
    { label: 'System Diagnostics', prompt: 'Run system health check and inspect device RAM' },
    { label: 'Read Sandbox File', prompt: 'Read file /workspace/readme.md' },
    { label: 'Write Sandbox Output', prompt: 'Write system status report to /workspace/output.txt' },
    { label: 'Verify Code Syntax', prompt: 'Validate syntax for TypeScript function calculateMetrics()' },
    { label: 'Canary Deployment (Critical)', prompt: 'Deploy green container with 35% traffic canary shift' },
    { label: 'Dispatch Webhook (High Risk)', prompt: 'Dispatch webhook notification to external API' },
    { label: 'Query Relational Table', prompt: 'Select all active users from users table' },
  ];

  // Execute Intelligent Core Flow
  const handleExecuteIntelligent = async (promptToRun?: string) => {
    const prompt = promptToRun || userPrompt;
    if (!prompt.trim()) return;

    setIsExecutingFlow(true);
    setFlowError(null);
    try {
      const report = await toolEngine.executeIntelligent({
        userRequest: prompt,
        callerId: 'operator_ui_console',
      });
      setIntelligentReport(report);
      refreshEngineState();
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsExecutingFlow(false);
    }
  };

  const handleSelectServerTool = (toolName: string) => {
    setSelectedServerToolName(toolName);
    setServerExecError(null);
    setServerExecOutput(null);
    const presets: Record<string, Record<string, unknown>> = {
      calculate_math: { expression: '(125000 * 0.075) + sqrt(144)', unit: 'NGN' },
      get_system_datetime: { timeZone: 'Africa/Lagos' },
      web_search_live: { query: 'Google Gemini Interactions API tools' },
      fetch_url_content: { url: 'https://example.com' },
      query_knowledge_memory: { query: 'M2 Intelligence', limit: 5 },
      validate_code_or_json: { code: '{"status":"ok","items":[1,2,3]}', language: 'json' },
      analyze_attached_data: { query: '' },
      verify_reasoning_plan: {
        goal: 'Compute net settlement fee accurately',
        assumptions: ['Fee rate is 7.5%', 'No negative tax brackets'],
        candidateConclusion: 'Settlement fee is 9387 NGN using calculate_math verification.',
        evidenceCited: ['calculate_math result = 9387'],
      },
      propose_supervised_action: {
        title: 'Stage configuration update',
        description: 'Request Master approval before applying runtime update',
        targetSubsystem: 'automation',
      },
    };
    setServerArgsJson(JSON.stringify(presets[toolName] || {}, null, 2));
  };

  const handleExecuteServerTool = async () => {
    setServerExecLoading(true);
    setServerExecError(null);
    try {
      const parsedArgs = serverArgsJson.trim() ? JSON.parse(serverArgsJson) : {};
      const res = await fetch('/api/agent/execute-tool', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolName: selectedServerToolName, args: parsedArgs }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerExecError(data?.error || `HTTP ${res.status}`);
      }
      setServerExecOutput(data);
    } catch (err: any) {
      setServerExecError(err?.message || 'Invalid JSON arguments or network error.');
    } finally {
      setServerExecLoading(false);
    }
  };

  // Direct tool execution
  const handleExecuteDirect = async () => {
    if (!selectedToolId) return;
    setIsDirectRunning(true);
    try {
      const adapter = adapters.find((a) => a.metadata.id === selectedToolId);
      if (!adapter) throw new Error('Adapter not found');

      // Convert param inputs into typed parameters
      const parsedParams: Record<string, unknown> = {};
      for (const p of adapter.metadata.parameters) {
        const rawVal = paramInputs[p.name];
        if (rawVal !== undefined && rawVal !== '') {
          if (p.type === 'number') {
            parsedParams[p.name] = Number(rawVal);
          } else if (p.type === 'boolean') {
            parsedParams[p.name] = rawVal === 'true';
          } else if (p.type === 'array' || p.type === 'object') {
            try {
              parsedParams[p.name] = JSON.parse(rawVal);
            } catch {
              parsedParams[p.name] = rawVal;
            }
          } else {
            parsedParams[p.name] = rawVal;
          }
        }
      }

      const record = await toolEngine.executeAdapter(selectedToolId, parsedParams, 'direct_runner_ui');
      setRunnerResult(record);
      refreshEngineState();
    } catch (err) {
      alert(`Execution Failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsDirectRunning(false);
    }
  };

  // Operator approval of gated task
  const handleApproveTask = async (taskId: string) => {
    try {
      const bg = toolEngine.getBackgroundManager();
      const approved = await bg.approveGatedTask(taskId, 'operator_console_admin');
      refreshEngineState();
      if (intelligentReport && intelligentReport.executionRecord?.executionId === taskId) {
        setIntelligentReport({
          ...intelligentReport,
          executionRecord: approved,
          finalStatus: approved.status === 'completed' && approved.verification?.verified ? 'completed' : 'failed',
          output: approved.verifiedOutput || approved.rawOutput,
          verified: approved.verification?.verified ?? false,
        });
      }
    } catch (err) {
      alert(`Approval error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // Task cancellation
  const handleCancelTask = async (taskId: string) => {
    try {
      const bg = toolEngine.getBackgroundManager();
      await bg.cancelTask(taskId, 'Operator requested task cancellation via Studio UI');
      refreshEngineState();
    } catch (err) {
      alert(`Cancellation error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // Filtered adapters for registry explorer
  const filteredAdapters = useMemo(() => {
    return adapters.filter((a) => {
      const m = a.metadata;
      const matchesSearch =
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.capabilities.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat = selectedCategory === 'all' || m.category === selectedCategory;
      const matchesRisk = selectedRisk === 'all' || m.riskLevel === selectedRisk;

      return matchesSearch && matchesCat && matchesRisk;
    });
  }, [adapters, searchQuery, selectedCategory, selectedRisk]);

  const getRiskBadgeColor = (risk: ToolRiskLevel) => {
    switch (risk) {
      case 'read_only':
        return 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800';
      case 'low':
        return 'bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-600/30 dark:border-blue-800';
      case 'moderate':
        return 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700';
      case 'high':
        return 'bg-orange-500/15 dark:bg-orange-950/60 text-orange-900 dark:text-orange-300 border-orange-600/30 dark:border-orange-800';
      case 'critical':
        return 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800';
      default:
        return 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700';
    }
  };

  const getCategoryIcon = (cat: ToolCategory) => {
    switch (cat) {
      case 'filesystem':
        return <FileCode className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case 'web_search':
        return <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />;
      case 'database':
        return <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'code_dev':
        return <Terminal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
      case 'build_package':
        return <Box className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />;
      case 'deployment':
        return <Rocket className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      case 'communication':
        return <Send className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />;
      case 'automation':
        return <Zap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case 'device':
        return <Cpu className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />;
      default:
        return <Wrench className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />;
    }
  };

  const selectedAdapter = adapters.find((a) => a.metadata.id === selectedToolId) || adapters[0];

  return (
    <div className="space-y-6">
      {/* Top Banner & Governance Status */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            {onOpenNav && (
              <button
                id="toolstudio-navbar-trigger-btn"
                type="button"
                onClick={onOpenNav}
                title="Open Navigation Bar"
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 transition text-xs font-semibold cursor-pointer shadow-xs shrink-0"
              >
                <Menu className="w-3.5 h-3.5" />
                <span>Nav bar</span>
              </button>
            )}
            <div className="w-10 h-10 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-bold shadow-sm">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">Tool & Execution Engine</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-[#181818] text-stone-700 dark:text-stone-300 font-mono border border-stone-400/50 dark:border-stone-700">
                  SemVer 1.0.0 · Core Flow Active
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Universal modular tool adapter layer with sandboxing, independent invariant verification, and gated operator controls.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Online/Offline Toggle */}
            <button
              onClick={handleToggleOnline}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isOnline
                  ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700 hover:bg-amber-500/25'
              }`}
              title="Toggle network connectivity mode to test offline/online tool behavior"
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'Online Mode' : 'Offline Sandbox'}</span>
            </button>

            {/* Audit Status Badge */}
            <div
              className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-mono border ${
                auditStats.valid
                  ? 'bg-stone-200/80 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border-stone-400/50 dark:border-stone-700'
                  : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
              <span>Audit: {auditStats.count} records</span>
            </div>

            <button
              onClick={refreshEngineState}
              className="p-1.5 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200 dark:hover:bg-stone-800 rounded-lg transition-colors"
              title="Refresh engine state"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap border-b border-stone-300 dark:border-stone-800 mt-5 gap-x-6 gap-y-2">
          <button
            onClick={() => setActiveTab('live_server')}
            className={`pb-2.5 text-xs font-medium flex items-center space-x-1.5 transition-colors border-b-2 -mb-px cursor-pointer ${
              activeTab === 'live_server'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Live Server Tools ({serverTools.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('core_flow')}
            className={`pb-2.5 text-xs font-medium flex items-center space-x-1.5 transition-colors border-b-2 -mb-px ${
              activeTab === 'core_flow'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Intelligent Core Flow</span>
          </button>

          <button
            onClick={() => setActiveTab('registry')}
            className={`pb-2.5 text-xs font-medium flex items-center space-x-1.5 transition-colors border-b-2 -mb-px ${
              activeTab === 'registry'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Universal Tool Registry ({adapters.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('direct_runner')}
            className={`pb-2.5 text-xs font-medium flex items-center space-x-1.5 transition-colors border-b-2 -mb-px ${
              activeTab === 'direct_runner'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Direct Tool Invoker</span>
          </button>

          <button
            onClick={() => setActiveTab('tasks')}
            className={`pb-2.5 text-xs font-medium flex items-center space-x-1.5 transition-colors border-b-2 -mb-px ${
              activeTab === 'tasks'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              Background Execution Queue ({tasks.filter((t) => t.status === 'awaiting_permission' || t.status === 'executing').length})
            </span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-2.5 text-xs font-medium flex items-center space-x-1.5 transition-colors border-b-2 -mb-px ${
              activeTab === 'audit'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Cryptographic Audit Trail</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 0: LIVE SERVER AGENTIC TOOL FRAMEWORK                            */}
      {/* ==================================================================== */}
      {activeTab === 'live_server' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-300 dark:border-stone-800">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Server Agentic Tool-Use Runtime
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Live canonical JSON-schema tools executed server-side with Humanity Constitution gating, SSRF defense, and loop protection.
              </p>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-stone-600 dark:text-stone-400">
              <span>Max Steps: {serverMaxSteps}</span>
              {serverConstitutionVersion && <span> · Constitution {serverConstitutionVersion}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 divide-y divide-stone-300 dark:divide-stone-800 border border-stone-300 dark:border-stone-800 rounded-lg bg-stone-100/70 dark:bg-[#181818] max-h-96 overflow-y-auto">
              {serverTools.map((t) => {
                const isSelected = t.name === selectedServerToolName;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => handleSelectServerTool(t.name)}
                    className={`w-full text-left px-3.5 py-2.5 transition cursor-pointer ${
                      isSelected
                        ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950'
                        : 'hover:bg-stone-200/80 dark:hover:bg-[#222222] text-stone-900 dark:text-stone-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold truncate">{t.name}</span>
                      <span className={`text-[10px] font-mono ${isSelected ? 'opacity-80' : 'text-stone-500 dark:text-stone-400'}`}>
                        {t.category} · {t.riskLevel}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-1 line-clamp-2 ${isSelected ? 'opacity-90' : 'text-stone-600 dark:text-stone-400'}`}>
                      {t.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-stone-800 dark:text-stone-200 font-mono">
                  Arguments JSON ({selectedServerToolName})
                </label>
                <button
                  type="button"
                  onClick={handleExecuteServerTool}
                  disabled={serverExecLoading}
                  className="px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{serverExecLoading ? 'Executing...' : 'Execute Live Server Tool'}</span>
                </button>
              </div>

              <textarea
                value={serverArgsJson}
                onChange={(e) => setServerArgsJson(e.target.value)}
                rows={7}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-[#101010] p-3 font-mono text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden"
              />

              {serverExecError && (
                <div className="p-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200">
                  {serverExecError}
                </div>
              )}

              {serverExecOutput && (
                <pre className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-100 dark:bg-[#101010] font-mono text-[11px] text-stone-800 dark:text-stone-200 overflow-x-auto max-h-64">
                  {JSON.stringify(serverExecOutput, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: INTELLIGENT CORE FLOW */}
      {/* ==================================================================== */}
      {activeTab === 'core_flow' && (
        <div className="space-y-5">
          {/* User Request Bar */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex flex-wrap items-center gap-2">
                <span>Autonomous 9-Step Execution Pipeline</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-300/75 dark:bg-[#181818] text-stone-700 dark:text-stone-300 font-mono border border-stone-400/50 dark:border-stone-700">
                  USER → UNDERSTANDING → NEURAL → PLAN → TOOL → PERMISSION → EXECUTE → VERIFY → RESULT
                </span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Enter any natural language task. The pipeline analyzes intent, queries neural scoring for tool match, evaluates permissions, executes through an isolated adapter, and enforces independent post-verification.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleExecuteIntelligent()}
                placeholder="e.g. Calculate (125 * 4) + 50, or Read /workspace/readme.md, or Check code syntax..."
                className="flex-1 px-3 py-2 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-700 dark:focus:ring-stone-400"
              />
              <button
                onClick={() => handleExecuteIntelligent()}
                disabled={isExecutingFlow || !userPrompt.trim()}
                className="flex items-center justify-center space-x-2 px-5 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 transition-colors shrink-0"
              >
                {isExecutingFlow ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Orchestrating...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Run Core Flow</span>
                  </>
                )}
              </button>
            </div>

            {/* Prompt presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium mr-1">Presets:</span>
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setUserPrompt(p.prompt);
                    handleExecuteIntelligent(p.prompt);
                  }}
                  className="px-2.5 py-1 text-[11px] rounded-md bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 hover:bg-stone-400/50 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {flowError && (
              <div className="p-3 bg-rose-500/15 dark:bg-rose-950/60 border border-rose-600/30 dark:border-rose-800 rounded-lg text-xs text-rose-800 dark:text-rose-300 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{flowError}</span>
              </div>
            )}
          </div>

          {/* Interactive 9-Step Flow Visualizer */}
          {intelligentReport && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-stone-800 dark:text-stone-200">Execution Report:</span>
                  <span className="font-mono text-xs text-stone-600 dark:text-stone-400">{intelligentReport.requestId}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] text-stone-600 dark:text-stone-400">Duration: {intelligentReport.totalDurationMs}ms</span>
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${
                      intelligentReport.finalStatus === 'completed'
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                        : intelligentReport.finalStatus === 'awaiting_approval'
                        ? 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700'
                        : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800'
                    }`}
                  >
                    STATUS: {intelligentReport.finalStatus.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Step Sequence Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Step 1 & 2: Understanding & Neural */}
                <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                      <span className="w-5 h-5 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center text-[10px]">1-2</span>
                      <span>Understanding & Neural</span>
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-stone-200/80 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 rounded text-stone-700 dark:text-stone-300">
                      Score: {Math.round(intelligentReport.neuralAnalysis.confidence * 100)}%
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed italic bg-stone-200/80 dark:bg-[#141414] p-2 rounded border border-stone-300 dark:border-stone-800">
                    "{intelligentReport.understanding}"
                  </p>
                  <div className="text-[11px] space-y-1">
                    <div className="text-stone-600 dark:text-stone-400">
                      Recommended: <strong className="text-stone-900 dark:text-stone-100">{intelligentReport.neuralAnalysis.recommendedTool}</strong>
                    </div>
                    {intelligentReport.neuralAnalysis.alternativeTools.length > 0 && (
                      <div className="text-[10px] text-stone-500 dark:text-stone-400">
                        Alternatives: {intelligentReport.neuralAnalysis.alternativeTools.join(', ')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Step 3 & 4: Plan & Tool Selection */}
                <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                      <span className="w-5 h-5 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center text-[10px]">3-4</span>
                      <span>Plan & Selection</span>
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${getRiskBadgeColor(intelligentReport.plan.riskAssessment)}`}>
                      {intelligentReport.plan.riskAssessment.toUpperCase()}
                    </span>
                  </div>
                  <div className="bg-stone-200/80 dark:bg-[#141414] p-2 rounded border border-stone-300 dark:border-stone-800 text-[11px] space-y-1">
                    <div>Tool: <strong className="font-mono text-stone-900 dark:text-stone-100">{intelligentReport.plan.selectedToolId}</strong></div>
                    <div>Category: <span className="text-stone-700 dark:text-stone-300">{intelligentReport.plan.toolCategory}</span></div>
                    <div className="text-[10px] text-stone-600 dark:text-stone-400">{intelligentReport.plan.rationale}</div>
                  </div>
                  <div className="text-[10px] font-mono text-stone-600 dark:text-stone-400 overflow-x-auto">
                    Params: {JSON.stringify(intelligentReport.plan.parameters)}
                  </div>
                </div>

                {/* Step 5: Permission & Policy Check */}
                <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                      <span className="w-5 h-5 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center text-[10px]">5</span>
                      <span>Permission Evaluation</span>
                    </span>
                    {intelligentReport.permissionEvaluation.permitted ? (
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center space-x-1 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>PERMITTED</span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-rose-700 dark:text-rose-400 flex items-center space-x-1 font-medium">
                        <XCircle className="w-3 h-3" />
                        <span>DENIED</span>
                      </span>
                    )}
                  </div>
                  <div className="bg-stone-200/80 dark:bg-[#141414] p-2 rounded border border-stone-300 dark:border-stone-800 text-[11px] space-y-1">
                    <div className="text-stone-700 dark:text-stone-300">{intelligentReport.permissionEvaluation.reason}</div>
                    {intelligentReport.permissionEvaluation.requiredUserApproval && (
                      <div className="text-amber-900 dark:text-amber-300 font-medium flex items-center space-x-1 text-[10px] bg-amber-500/15 dark:bg-amber-950/40 p-1 rounded border border-amber-500/50 dark:border-amber-700">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>Gated: Explicit operator approval required for high/critical execution.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Operator Approval Action Banner (if awaiting approval) */}
              {intelligentReport.finalStatus === 'awaiting_approval' && intelligentReport.executionRecord && (
                <div className="bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/50 dark:border-amber-700 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <h4 className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        High/Critical Risk Tool Awaiting Authorization
                      </h4>
                      <p className="text-[11px] text-amber-800 dark:text-amber-300">
                        Tool "{intelligentReport.plan.selectedToolId}" is classified as{' '}
                        <strong>{intelligentReport.plan.riskAssessment}</strong>. System policy prevents execution until explicit operator approval is granted.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => handleApproveTask(intelligentReport.executionRecord!.executionId)}
                      className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 transition-colors flex items-center space-x-1.5"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Approve Execution</span>
                    </button>
                    <button
                      onClick={() => handleCancelTask(intelligentReport.executionRecord!.executionId)}
                      className="px-3 py-1.5 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border border-stone-400/60 dark:border-stone-700 rounded-lg text-xs font-semibold hover:bg-stone-400/50 dark:hover:bg-stone-800 transition-colors"
                    >
                      Reject & Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Step 7 & 8: Verification & Output Result */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Independent Verification Invariant */}
                <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Independent Post-Verification Invariants</span>
                    </h4>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold border ${
                        intelligentReport.verified
                          ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                          : 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700'
                      }`}
                    >
                      {intelligentReport.verified ? 'INVARIANTS CONFIRMED' : 'UNVERIFIED'}
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {intelligentReport.verificationDetails.map((detail, idx) => (
                      <li key={idx} className="text-[11px] text-stone-700 dark:text-stone-300 flex items-start space-x-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Final Result Payload */}
                <div className="bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                      <Terminal className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                      <span>Verified Result Payload</span>
                    </h4>
                    <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
                      {new Date(intelligentReport.executionTimestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <pre className="p-2.5 bg-[#111111] border border-stone-800 text-stone-100 rounded text-[11px] font-mono overflow-x-auto max-h-44 leading-relaxed">
                    {JSON.stringify(intelligentReport.output, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: UNIVERSAL TOOL REGISTRY */}
      {/* ==================================================================== */}
      {activeTab === 'registry' && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="flex items-center space-x-2 w-full md:w-80">
              <Search className="w-4 h-4 text-stone-500 dark:text-stone-400" />
              <input
                type="text"
                placeholder="Search tools, capabilities, descriptions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-transparent border-none text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] text-stone-800 dark:text-stone-200"
              >
                <option value="all">All Domains (10)</option>
                <option value="filesystem">Filesystem</option>
                <option value="web_search">Web & Search</option>
                <option value="database">Database & Storage</option>
                <option value="code_dev">Code & Dev</option>
                <option value="build_package">Build & Package</option>
                <option value="deployment">Deployment</option>
                <option value="communication">Communication</option>
                <option value="automation">Automation</option>
                <option value="device">Device</option>
                <option value="utility">Utility</option>
              </select>

              <select
                value={selectedRisk}
                onChange={(e) => setSelectedRisk(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] text-stone-800 dark:text-stone-200"
              >
                <option value="all">All Risk Levels</option>
                <option value="read_only">Read Only</option>
                <option value="low">Low Risk</option>
                <option value="moderate">Moderate</option>
                <option value="high">High Risk</option>
                <option value="critical">Critical (Gated)</option>
              </select>
            </div>
          </div>

          {/* Adapters Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAdapters.map((adapter) => {
              const meta = adapter.metadata;
              const isVehicle = meta.id.includes('vehicle') || meta.id.includes('car') || meta.name.toLowerCase().includes('vehicle') || meta.name.toLowerCase().includes('car');
              return (
                <div
                  key={meta.id}
                  id={isVehicle ? 'vehicle-car-device-control-card-tool' : `tool-card-${meta.id}`}
                  onClick={() => setSelectedAdapterDetail(adapter)}
                  className={`bg-stone-200 dark:bg-[#141414] border rounded-xl p-4 shadow-sm cursor-pointer transition-all duration-300 ease-out transform flex flex-col justify-between ${
                    isVehicle
                      ? 'hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(6,182,212,0.35)] hover:border-cyan-400 dark:hover:border-cyan-400 hover:ring-2 hover:ring-cyan-400/30 ring-1 ring-cyan-500/20 border-cyan-500/40 dark:border-cyan-700'
                      : 'border-stone-300 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <div className={`p-1.5 rounded-lg ${isVehicle ? 'bg-cyan-500/15 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300' : 'bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200'}`}>
                          {isVehicle ? <Car className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> : getCategoryIcon(meta.category)}
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">{meta.name}</h4>
                          <span className="font-mono text-[10px] text-stone-500 dark:text-stone-400">{meta.id}</span>
                        </div>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${getRiskBadgeColor(meta.riskLevel)}`}>
                        {meta.riskLevel.toUpperCase()}
                      </span>
                    </div>

                    <p className="text-[11px] text-stone-700 dark:text-stone-300 line-clamp-2 leading-relaxed">
                      {meta.description}
                    </p>

                    {/* Capabilities Tags */}
                    <div className="flex flex-wrap gap-1">
                      {meta.capabilities.slice(0, 3).map((c, i) => (
                        <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-stone-300/75 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700 font-mono">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-stone-300 dark:border-stone-800 flex items-center justify-between text-[10px] text-stone-500 dark:text-stone-400 font-mono">
                    <span>v{meta.version}</span>
                    <span>{meta.onlineRequirement}</span>
                    <span>{meta.timeoutMs}ms</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Adapter Details Modal */}
          {selectedAdapterDetail && (
            <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-6 max-w-lg w-full shadow-lg space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 rounded-lg border border-stone-400/50 dark:border-stone-700">
                      {getCategoryIcon(selectedAdapterDetail.metadata.category)}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">{selectedAdapterDetail.metadata.name}</h3>
                      <p className="text-xs font-mono text-stone-500 dark:text-stone-400">{selectedAdapterDetail.metadata.id}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => BackNavigationManager.getInstance().requestBack('modal:tool_adapter_detail')}
                    className="text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-100 text-lg leading-none"
                  >
                    ×
                  </button>
                </div>

                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  {selectedAdapterDetail.metadata.description}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                    <span className="text-stone-500 dark:text-stone-400 block text-[10px]">Risk Level</span>
                    <strong className="text-stone-900 dark:text-stone-100">{selectedAdapterDetail.metadata.riskLevel.toUpperCase()}</strong>
                  </div>
                  <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                    <span className="text-stone-500 dark:text-stone-400 block text-[10px]">Category</span>
                    <strong className="text-stone-900 dark:text-stone-100">{selectedAdapterDetail.metadata.category}</strong>
                  </div>
                  <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                    <span className="text-stone-500 dark:text-stone-400 block text-[10px]">Connectivity</span>
                    <strong className="text-stone-900 dark:text-stone-100">{selectedAdapterDetail.metadata.onlineRequirement}</strong>
                  </div>
                  <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                    <span className="text-stone-500 dark:text-stone-400 block text-[10px]">Timeout</span>
                    <strong className="text-stone-900 dark:text-stone-100">{selectedAdapterDetail.metadata.timeoutMs}ms</strong>
                  </div>
                </div>

                {/* Parameter Schema */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">Parameter Schema:</h4>
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {selectedAdapterDetail.metadata.parameters.map((param, i) => (
                      <div key={i} className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-medium text-stone-900 dark:text-stone-100">{param.name}</span>
                          <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                            {param.type} {param.required ? '(required)' : '(optional)'}
                          </span>
                        </div>
                        <div className="text-stone-700 dark:text-stone-300 text-[10px] mt-0.5">{param.description}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-300 dark:border-stone-800">
                  <button
                    onClick={() => {
                      setSelectedToolId(selectedAdapterDetail.metadata.id);
                      BackNavigationManager.getInstance().dismissSafely('modal:tool_adapter_detail');
                      setActiveTab('direct_runner');
                    }}
                    className="px-4 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
                  >
                    Open in Invoker
                  </button>
                  <button
                    onClick={() => BackNavigationManager.getInstance().requestBack('modal:tool_adapter_detail')}
                    className="px-4 py-1.5 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700 rounded-lg text-xs font-medium hover:bg-stone-300 dark:hover:bg-stone-800 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: DIRECT TOOL INVOKER */}
      {/* ==================================================================== */}
      {activeTab === 'direct_runner' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tool Selector & Input Parameters Form */}
          <div className="lg:col-span-1 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Tool Invocation Console</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">Configure parameters and execute any registered domain adapter.</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-800 dark:text-stone-200 mb-1">Select Adapter:</label>
              <select
                value={selectedToolId}
                onChange={(e) => {
                  setSelectedToolId(e.target.value);
                  setParamInputs({});
                  setRunnerResult(null);
                }}
                className="w-full text-xs px-3 py-2 border border-stone-400/60 dark:border-stone-700 rounded-lg bg-stone-300/55 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
              >
                {adapters.map((a) => (
                  <option key={a.metadata.id} value={a.metadata.id}>
                    {a.metadata.name} ({a.metadata.category})
                  </option>
                ))}
              </select>
            </div>

            {/* Adapter Specs */}
            {selectedAdapter && (
              <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-stone-600 dark:text-stone-400">{selectedAdapter.metadata.id}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getRiskBadgeColor(selectedAdapter.metadata.riskLevel)}`}>
                    {selectedAdapter.metadata.riskLevel.toUpperCase()}
                  </span>
                </div>
                <p className="text-[11px] text-stone-700 dark:text-stone-300">{selectedAdapter.metadata.description}</p>
              </div>
            )}

            {/* Dynamic Parameter Fields */}
            {selectedAdapter && (
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">Parameters:</h4>
                {selectedAdapter.metadata.parameters.length === 0 ? (
                  <p className="text-xs text-stone-500 dark:text-stone-400 italic">This tool takes no parameters.</p>
                ) : (
                  selectedAdapter.metadata.parameters.map((p) => (
                    <div key={p.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-medium text-stone-800 dark:text-stone-200">
                          {p.name} {p.required && <span className="text-rose-600 dark:text-rose-400">*</span>}
                        </label>
                        <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">{p.type}</span>
                      </div>
                      <input
                        type="text"
                        value={paramInputs[p.name] ?? (p.default !== undefined ? String(p.default) : '')}
                        onChange={(e) => setParamInputs({ ...paramInputs, [p.name]: e.target.value })}
                        placeholder={p.description}
                        className="w-full px-3 py-1.5 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 dark:focus:ring-stone-200 font-mono"
                      />
                    </div>
                  ))
                )}
              </div>
            )}

            <button
              onClick={handleExecuteDirect}
              disabled={isDirectRunning}
              className="w-full py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 transition-colors flex items-center justify-center space-x-1.5"
            >
              {isDirectRunning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Executing...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Execute Tool Adapter</span>
                </>
              )}
            </button>
          </div>

          {/* Execution Output & Verification Panel */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4 min-h-[360px]">
              <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                  <span>Execution Outcome & Post-Verification Invariants</span>
                </h3>
                {runnerResult && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                      runnerResult.status === 'completed'
                        ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                        : runnerResult.status === 'awaiting_permission'
                        ? 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700'
                        : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800'
                    }`}
                  >
                    {runnerResult.status.toUpperCase()}
                  </span>
                )}
              </div>

              {!runnerResult ? (
                <div className="py-16 text-center text-xs text-stone-500 dark:text-stone-400">
                  Select a tool adapter on the left and click "Execute Tool Adapter" to run.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Task Metadata Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <span className="text-[10px] text-stone-500 dark:text-stone-400 block">Execution ID</span>
                      <span className="text-stone-900 dark:text-stone-100 truncate block">{runnerResult.executionId}</span>
                    </div>
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <span className="text-[10px] text-stone-500 dark:text-stone-400 block">Duration</span>
                      <span className="text-stone-900 dark:text-stone-100">{runnerResult.durationMs ?? 0}ms</span>
                    </div>
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <span className="text-[10px] text-stone-500 dark:text-stone-400 block">Retries</span>
                      <span className="text-stone-900 dark:text-stone-100">{runnerResult.retryCount}</span>
                    </div>
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <span className="text-[10px] text-stone-500 dark:text-stone-400 block">Verified</span>
                      <span className={runnerResult.verification?.verified ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-800 dark:text-amber-400'}>
                        {runnerResult.verification?.verified ? 'YES (100%)' : 'NO'}
                      </span>
                    </div>
                  </div>

                  {/* If gated awaiting approval */}
                  {runnerResult.status === 'awaiting_permission' && (
                    <div className="p-3.5 bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/50 dark:border-amber-700 rounded-lg flex items-center justify-between">
                      <div className="text-xs text-amber-900 dark:text-amber-300">
                        <strong>Action Gated:</strong> This action is classified as critical and requires explicit operator approval.
                      </div>
                      <button
                        onClick={() => handleApproveTask(runnerResult.executionId)}
                        className="px-3 py-1.5 bg-amber-600 text-white rounded text-xs font-medium hover:bg-amber-700"
                      >
                        Authorize Task
                      </button>
                    </div>
                  )}

                  {/* Verification Check Details */}
                  {runnerResult.verification && (
                    <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 space-y-1.5">
                      <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Invariant Verification Result</span>
                      </div>
                      <ul className="space-y-1">
                        {runnerResult.verification.checkDetails.map((chk, i) => (
                          <li key={i} className="text-[11px] text-stone-700 dark:text-stone-300 flex items-start space-x-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>{chk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Raw and Verified Output */}
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-stone-800 dark:text-stone-200">Verified Output Data:</span>
                    <pre className="p-3 bg-[#111111] text-stone-100 border border-stone-800 rounded-lg text-xs font-mono overflow-x-auto max-h-56 leading-relaxed">
                      {JSON.stringify(runnerResult.verifiedOutput || runnerResult.rawOutput, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: BACKGROUND TASK QUEUE */}
      {/* ==================================================================== */}
      {activeTab === 'tasks' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Background Task State Machine</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Monitors running tasks, timeouts, retry backoff, and gated actions awaiting operator confirmation.
              </p>
            </div>
            <span className="text-xs font-mono text-stone-600 dark:text-stone-400">{tasks.length} tasks registered</span>
          </div>

          {tasks.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500 dark:text-stone-400">
              No tasks have been enqueued yet. Run tools via Intelligent Core Flow or Direct Runner.
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => (
                <div
                  key={task.executionId}
                  className="p-3.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-semibold text-stone-900 dark:text-stone-100">{task.toolName}</span>
                      <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">{task.executionId}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded border ${getRiskBadgeColor(task.riskLevel)}`}>
                        {task.riskLevel.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                          task.status === 'completed'
                            ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                            : task.status === 'awaiting_permission'
                            ? 'bg-amber-500/15 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-500/50 dark:border-amber-700'
                            : task.status === 'executing'
                            ? 'bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-600/30 dark:border-blue-800'
                            : 'bg-rose-500/15 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-600/30 dark:border-rose-800'
                        }`}
                      >
                        {task.status.toUpperCase()}
                      </span>

                      {task.status === 'awaiting_permission' && (
                        <button
                          onClick={() => handleApproveTask(task.executionId)}
                          className="px-2.5 py-1 bg-amber-600 text-white rounded text-xs font-semibold hover:bg-amber-700"
                        >
                          Approve
                        </button>
                      )}

                      {(task.status === 'executing' || task.status === 'awaiting_permission') && (
                        <button
                          onClick={() => handleCancelTask(task.executionId)}
                          className="px-2.5 py-1 bg-stone-300 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700 rounded text-xs font-semibold hover:bg-stone-400/50 dark:hover:bg-stone-700"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-stone-300 dark:bg-stone-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        task.status === 'completed' ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-stone-900 dark:bg-stone-100'
                      }`}
                      style={{ width: `${task.progressPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                    <span>{task.progressMessage || 'Idle'}</span>
                    <span>
                      {task.durationMs !== undefined ? `${task.durationMs}ms` : ''} · {new Date(task.startTime).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 5: CRYPTOGRAPHIC AUDIT TRAIL */}
      {/* ==================================================================== */}
      {activeTab === 'audit' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Immutable Execution Audit Trail</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Tamper-evident log with sanitized arguments, post-execution verification proofs, and SHA-256 state checksums.
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 dark:bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-600/30 dark:border-emerald-800">
                INTEGRITY: {auditStats.valid ? 'VALID (MATCHED)' : 'COMPROMISED'}
              </span>
              <div className="text-[10px] font-mono text-stone-500 dark:text-stone-400 mt-1">
                Checksum: {auditStats.checksum.substring(0, 24)}...
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {toolEngine.getAuditLogger().listLogs({ limit: 15 }).map((log) => (
              <div key={log.executionId} className="p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-stone-900 dark:text-stone-100 font-mono">{log.toolName}</span>
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono">{log.executionId}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded border ${getRiskBadgeColor(log.riskLevel)}`}>
                      {log.riskLevel.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
                    {new Date(log.startTime).toISOString()}
                  </span>
                </div>

                <div className="text-[11px] text-stone-700 dark:text-stone-300 flex items-center space-x-2">
                  <span>Status: <strong className="text-stone-900 dark:text-stone-100">{log.status}</strong></span>
                  <span>·</span>
                  <span>Duration: <strong className="text-stone-900 dark:text-stone-100">{log.durationMs ?? 0}ms</strong></span>
                  <span>·</span>
                  <span>
                    Verified:{' '}
                    <strong className={log.verification?.verified ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-600 dark:text-stone-400'}>
                      {log.verification?.verified ? 'TRUE' : 'FALSE'}
                    </strong>
                  </span>
                </div>

                {log.auditTrail.length > 0 && (
                  <div className="text-[10px] text-stone-700 dark:text-stone-300 font-mono bg-stone-200 dark:bg-[#141414] p-1.5 rounded border border-stone-300 dark:border-stone-800">
                    {log.auditTrail[log.auditTrail.length - 1]}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
