/**
 * Architecture Matrix Component
 * Live inspector for all registered Foundation Engine Layers with search,
 * tier filters, live health checks, latency metrics, and direct Studio jump.
 */

import React, { useMemo, useState } from 'react';
import type { EngineHealthReport, IEngine } from '../core/contracts/engine.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import {
  Shield,
  Layers,
  ArrowUpRight,
  Activity,
  CheckCircle,
  Code2,
  Box,
  Cpu,
  Search,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  X,
} from 'lucide-react';
import type { ActiveTab } from './Header.js';

interface ArchitectureMatrixProps {
  engines: readonly IEngine[];
  onSelectTab?: (tab: ActiveTab) => void;
}

const LAYER_TO_STUDIO_TAB: Record<number, ActiveTab> = {
  2: 'neural',
  3: 'agent',
  4: 'knowledge',
  5: 'memory',
  6: 'tool',
  7: 'developer',
  8: 'build',
  9: 'deployment',
  13: 'error_recovery',
  14: 'upgrade',
  16: 'backup',
  17: 'chat',
  18: 'verification',
  19: 'visualization',
  20: 'api_engine',
  21: 'orchestrator',
  22: 'optimization',
  23: 'api_engine',
};

const TIER_LABELS: Record<string, string> = {
  all: 'All Tiers',
  intelligence: 'Intelligence',
  memory_knowledge: 'Memory & Knowledge',
  execution: 'Execution',
  governance: 'Governance',
  lifecycle: 'Lifecycle',
  interface: 'Interface',
};

export const ArchitectureMatrix: React.FC<ArchitectureMatrixProps> = ({
  engines,
  onSelectTab,
}) => {
  const [selectedEngineId, setSelectedEngineId] = useState<string>(
    engines[0]?.metadata.id || 'ai_core'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTier, setActiveTier] = useState<string>('all');
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [healthMap, setHealthMap] = useState<Record<string, EngineHealthReport>>({});
  const [lastCheckAt, setLastCheckAt] = useState<number | null>(null);

  const tierColors: Record<string, { bg: string; text: string; border: string }> = {
    intelligence: {
      bg: 'bg-indigo-500/15 dark:bg-indigo-950/60',
      text: 'text-indigo-800 dark:text-indigo-300',
      border: 'border-indigo-500/30 dark:border-indigo-800',
    },
    memory_knowledge: {
      bg: 'bg-emerald-500/15 dark:bg-emerald-950/60',
      text: 'text-emerald-800 dark:text-emerald-300',
      border: 'border-emerald-500/30 dark:border-emerald-800',
    },
    execution: {
      bg: 'bg-amber-500/15 dark:bg-amber-950/60',
      text: 'text-amber-800 dark:text-amber-300',
      border: 'border-amber-500/30 dark:border-amber-800',
    },
    governance: {
      bg: 'bg-rose-500/15 dark:bg-rose-950/60',
      text: 'text-rose-800 dark:text-rose-300',
      border: 'border-rose-500/30 dark:border-rose-800',
    },
    lifecycle: {
      bg: 'bg-cyan-500/15 dark:bg-cyan-950/60',
      text: 'text-cyan-800 dark:text-cyan-300',
      border: 'border-cyan-500/30 dark:border-cyan-800',
    },
    interface: {
      bg: 'bg-purple-500/15 dark:bg-purple-950/60',
      text: 'text-purple-800 dark:text-purple-300',
      border: 'border-purple-500/30 dark:border-purple-800',
    },
  };

  const availableTiers = useMemo(() => {
    const set = new Set<string>(engines.map((e) => e.metadata.tier));
    return ['all', ...Array.from(set)];
  }, [engines]);

  const filteredEngines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return engines.filter((engine) => {
      const meta = engine.metadata;
      if (activeTier !== 'all' && meta.tier !== activeTier) return false;
      if (!q) return true;
      return (
        meta.name.toLowerCase().includes(q) ||
        meta.id.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q) ||
        `layer ${meta.layer}`.includes(q) ||
        `l${String(meta.layer).padStart(2, '0')}`.includes(q) ||
        meta.capabilities.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [engines, searchQuery, activeTier]);

  const selectedEngine =
    filteredEngines.find((e) => e.metadata.id === selectedEngineId) ||
    engines.find((e) => e.metadata.id === selectedEngineId) ||
    filteredEngines[0] ||
    engines[0];

  const selectedHealth = selectedEngine ? healthMap[selectedEngine.metadata.id] : undefined;
  const selectedStudioTab = selectedEngine
    ? LAYER_TO_STUDIO_TAB[selectedEngine.metadata.layer]
    : undefined;

  const healthStats = useMemo(() => {
    const reports: EngineHealthReport[] = Object.values(healthMap);
    if (reports.length === 0) return null;
    const healthy = reports.filter((r) => r.healthy).length;
    const avgLatency =
      reports.reduce((acc, r) => acc + (Number.isFinite(r.latencyMs) ? r.latencyMs : 0), 0) /
      Math.max(1, reports.length);
    return { total: reports.length, healthy, avgLatency: Math.round(avgLatency * 10) / 10 };
  }, [healthMap]);

  const handleRunHealthCheck = async () => {
    setIsCheckingHealth(true);
    try {
      const reports = await EngineRegistry.getInstance().healthCheckAll();
      const map: Record<string, EngineHealthReport> = {};
      for (const report of reports) {
        map[report.engineId] = report;
      }
      setHealthMap(map);
      setLastCheckAt(Date.now());
    } finally {
      setIsCheckingHealth(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Top Banner Summary + Live Health Control */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 tracking-tight">
              {engines.length} Foundation Engine Layers
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Live decoupled architecture registry with contract verification, dependency inspection, and real-time diagnostics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-stone-300/75 dark:bg-[#1b1b1b] text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700">
              <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{engines.length} Registered</span>
            </span>
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-emerald-500/15 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {healthStats
                  ? `${healthStats.healthy}/${healthStats.total} Healthy (${healthStats.avgLatency}ms avg)`
                  : 'Zero Duplicates'}
              </span>
            </span>
            <button
              type="button"
              id="btn-architecture-health-check"
              onClick={handleRunHealthCheck}
              disabled={isCheckingHealth}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-emerald-600 text-white hover:opacity-90 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingHealth ? 'animate-spin' : ''}`} />
              <span>{isCheckingHealth ? 'Checking...' : 'Run Health Check'}</span>
            </button>
          </div>
        </div>

        {/* Search + Tier Filter Chips */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-500 dark:text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter engines, layers, or capabilities..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/80 dark:bg-[#1a1a1a] border border-stone-400/50 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 m2-scroll-clean">
            {availableTiers.map((tier) => {
              const isSelected = activeTier === tier;
              const count =
                tier === 'all'
                  ? engines.length
                  : engines.filter((e) => e.metadata.tier === tier).length;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setActiveTier(tier)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer border ${
                    isSelected
                      ? 'bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-stone-900 dark:border-white'
                      : 'bg-stone-300/60 dark:bg-[#1b1b1b] text-stone-700 dark:text-stone-300 border-stone-400/40 dark:border-stone-700 hover:border-emerald-500/60'
                  }`}
                >
                  {TIER_LABELS[tier] || tier} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Grid & Inspector View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Filtered Layer Matrix List */}
        <div className="lg:col-span-7 space-y-2.5">
          {filteredEngines.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-stone-400 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-400">
              No foundation layers match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredEngines.map((engine) => {
              const meta = engine.metadata;
              const isSelected = meta.id === selectedEngine?.metadata.id;
              const report = healthMap[meta.id];
              const tierStyle = tierColors[meta.tier] || {
                bg: 'bg-stone-300/60 dark:bg-[#181818]',
                text: 'text-stone-800 dark:text-stone-200',
                border: 'border-stone-400/60 dark:border-stone-700',
              };

              return (
                <div
                  key={meta.id}
                  id={`engine-card-${meta.id}`}
                  onClick={() => setSelectedEngineId(meta.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-stone-300/80 dark:bg-[#181818] border-emerald-600 dark:border-emerald-500 shadow-sm ring-1 ring-emerald-600/30'
                      : 'bg-stone-200 dark:bg-[#141414] border-stone-300 dark:border-stone-800 hover:border-stone-500 dark:hover:border-stone-600 hover:bg-stone-300/50 dark:hover:bg-[#181818]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-stone-300/80 dark:bg-[#101010] text-stone-900 dark:text-stone-100 font-mono text-xs font-bold flex items-center justify-center border border-stone-400/60 dark:border-stone-700 shrink-0">
                        L{String(meta.layer).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                            {meta.name}
                          </h3>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-300/75 dark:bg-[#111111] text-stone-700 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700">
                            v{meta.version}
                          </span>
                          {report && (
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded inline-flex items-center gap-1 border ${
                                report.healthy
                                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/30'
                                  : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-600/30'
                              }`}
                            >
                              {report.healthy ? (
                                <CheckCircle className="w-2.5 h-2.5" />
                              ) : (
                                <AlertTriangle className="w-2.5 h-2.5" />
                              )}
                              <span>{Math.round(report.latencyMs * 10) / 10}ms</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 mt-1 leading-relaxed">
                          {meta.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span
                        className={`hidden sm:inline-block text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${tierStyle.bg} ${tierStyle.text} ${tierStyle.border}`}
                      >
                        {meta.tier.replace('_', ' ')}
                      </span>
                      <ArrowUpRight
                        className={`w-4 h-4 ${
                          isSelected
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-stone-500'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Capabilities */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {meta.capabilities.slice(0, 4).map((cap) => (
                      <span
                        key={cap}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-300/70 dark:bg-[#111111] text-stone-800 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700"
                      >
                        {cap}
                      </span>
                    ))}
                    {meta.capabilities.length > 4 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-300/70 dark:bg-[#111111] text-stone-600 dark:text-stone-400">
                        +{meta.capabilities.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Layer Inspector Drawer */}
        {selectedEngine && (
          <div className="lg:col-span-5 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-5 space-y-5 sticky top-20 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-stone-300 dark:border-stone-800 pb-4">
              <div className="min-w-0">
                <span className="text-xs font-mono font-medium text-stone-600 dark:text-stone-400">
                  Layer {String(selectedEngine.metadata.layer).padStart(2, '0')} ·{' '}
                  {selectedEngine.metadata.tier.replace('_', ' ')}
                </span>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                  {selectedEngine.metadata.name}
                </h3>
              </div>
              <div
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border shrink-0 ${
                  selectedHealth && !selectedHealth.healthy
                    ? 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-600/30'
                    : 'bg-emerald-500/15 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>{selectedEngine.getStatus().toUpperCase()}</span>
              </div>
            </div>

            {selectedStudioTab && onSelectTab && (
              <button
                type="button"
                id="btn-matrix-open-studio"
                onClick={() => onSelectTab(selectedStudioTab)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-semibold flex items-center justify-between transition cursor-pointer shadow-xs"
              >
                <span>Open {selectedEngine.metadata.name} Studio</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </button>
            )}

            {/* Live Health Diagnostic Card */}
            {selectedHealth && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  selectedHealth.healthy
                    ? 'bg-emerald-500/10 border-emerald-600/30 text-emerald-900 dark:text-emerald-200'
                    : 'bg-rose-500/10 border-rose-600/30 text-rose-900 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{selectedHealth.healthy ? 'Health Check Passed' : 'Attention Required'}</span>
                  <span className="font-mono text-[11px]">{Math.round(selectedHealth.latencyMs * 10) / 10}ms</span>
                </div>
                <p className="text-[11px] opacity-90">{selectedHealth.message}</p>
                {lastCheckAt && (
                  <p className="text-[10px] font-mono opacity-75">
                    Checked at {new Date(lastCheckAt).toLocaleTimeString()}
                  </p>
                )}
              </div>
            )}

            {/* Description */}
            <div>
              <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200 uppercase tracking-wider">
                Responsibility &amp; Scope
              </h4>
              <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">
                {selectedEngine.metadata.description}
              </p>
            </div>

            {/* Versioning & Compatibility */}
            <div className="grid grid-cols-2 gap-3 bg-stone-300/60 dark:bg-[#181818] p-3.5 rounded-xl border border-stone-400/50 dark:border-stone-700">
              <div>
                <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium">SemVer</span>
                <p className="text-xs font-mono font-semibold text-stone-900 dark:text-stone-100">
                  v{selectedEngine.metadata.version}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium">Supported APIs</span>
                <p className="text-xs font-mono font-semibold text-stone-900 dark:text-stone-100">
                  {selectedEngine.metadata.supportedApiVersions.join(', ') || 'v1'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium">Canonical ID</span>
                <p className="text-xs font-mono text-stone-900 dark:text-stone-100 truncate">
                  {selectedEngine.metadata.id}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-stone-600 dark:text-stone-400 font-medium">Layer Tier</span>
                <p className="text-xs font-mono text-stone-900 dark:text-stone-100 capitalize">
                  {selectedEngine.metadata.tier.replace('_', ' ')}
                </p>
              </div>
            </div>

            {/* Dependencies */}
            <div>
              <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200 uppercase tracking-wider flex items-center space-x-1">
                <Box className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
                <span>Declared Dependencies ({selectedEngine.metadata.dependencies.length})</span>
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedEngine.metadata.dependencies.length > 0 ? (
                  selectedEngine.metadata.dependencies.map((dep) => (
                    <span
                      key={dep}
                      className="text-xs font-mono px-2 py-0.5 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 rounded border border-stone-400/50 dark:border-stone-700"
                    >
                      {dep}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-stone-600 dark:text-stone-400 italic">
                    None (Root Primitive Layer)
                  </span>
                )}
              </div>
            </div>

            {/* Capabilities */}
            <div>
              <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200 uppercase tracking-wider flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
                <span>Declared Capabilities ({selectedEngine.metadata.capabilities.length})</span>
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedEngine.metadata.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="text-xs font-mono px-2 py-0.5 bg-stone-300/60 dark:bg-[#181818] text-stone-800 dark:text-stone-200 rounded border border-stone-400/50 dark:border-stone-700"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            {/* Extension Points Guidance */}
            <div className="p-3.5 bg-stone-300/60 dark:bg-[#181818] rounded-xl border border-stone-400/50 dark:border-stone-700 text-xs text-stone-700 dark:text-stone-300">
              <div className="flex items-center space-x-1.5 font-semibold text-stone-900 dark:text-stone-100 mb-1">
                <Code2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Controlled Future Upgrade Contract</span>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-600 dark:text-stone-400">
                Implements lifecycle hooks (
                <code className="font-mono text-stone-800 dark:text-stone-200">initialize()</code>,{' '}
                <code className="font-mono text-stone-800 dark:text-stone-200">healthCheck()</code>
                ). Dependency inversion enforced by{' '}
                <Shield className="w-3 h-3 inline text-emerald-600 dark:text-emerald-400 -mt-0.5" />{' '}
                EngineRegistry.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
