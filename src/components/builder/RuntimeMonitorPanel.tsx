/**
 * Runtime Monitor & Platform Engineering Panel
 * Embedded strictly inside the Development Environment for real-time observability
 * (FPS, Memory, API Latency, JS Errors, Long Tasks) and the 5-pillar M2 infrastructure blueprint.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Container,
  Download,
  GitBranch,
  KeyRound,
  Layers,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { M2_ECOSYSTEM_APPS } from '@m2/core-contracts';
import { RuntimeMonitor, type RuntimeMonitorSnapshot } from '../../core/observability/RuntimeMonitor.js';
import { useHistoryOverlay } from '../../core/navigation/useBackNavigation.js';

interface RuntimeMonitorPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

type FilterMode = 'all' | 'error' | 'performance' | 'network';

export const RuntimeMonitorPanel: React.FC<RuntimeMonitorPanelProps> = ({ isOpen, onClose }) => {
  const [snapshot, setSnapshot] = useState<RuntimeMonitorSnapshot>(() => RuntimeMonitor.getSnapshot());
  const [activeTab, setActiveTab] = useState<'telemetry' | 'platform'>('telemetry');
  const [filter, setFilter] = useState<FilterMode>('all');

  useHistoryOverlay({
    id: 'modal:runtime_monitor',
    isOpen,
    tier: 'modal',
    label: 'Live Runtime Monitor',
    onClose,
  });

  useEffect(() => {
    if (!isOpen) return;
    setSnapshot(RuntimeMonitor.getSnapshot());
    const unsub = RuntimeMonitor.subscribe(() => setSnapshot(RuntimeMonitor.getSnapshot()));
    const stopFps = RuntimeMonitor.startFpsSampling();
    return () => {
      unsub();
      stopFps();
    };
  }, [isOpen]);

  const filteredEvents = useMemo(() => {
    if (filter === 'all') return snapshot.events;
    if (filter === 'error') return snapshot.events.filter((e) => e.severity === 'error');
    return snapshot.events.filter((e) => e.category === filter);
  }, [snapshot.events, filter]);

  if (!isOpen) return null;

  const handleExport = () => {
    const json = RuntimeMonitor.exportDiagnosticsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `m2-runtime-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const ecosystemApps = Object.values(M2_ECOSYSTEM_APPS);

  return (
    <div
      id="runtime-monitor-panel"
      role="dialog"
      aria-label="Live Runtime Monitor"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f4f7fb] dark:bg-[#131924] text-stone-950 dark:text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/80 dark:bg-[#18202e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold tracking-tight truncate">
                Runtime Monitor &amp; Engineering Foundation
              </h3>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">
                Real-time errors, lag, API latency &amp; 5-pillar infrastructure status
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close monitor"
            className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-[#243044] text-stone-600 dark:text-stone-300 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 py-2 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-[#e9eff8] dark:bg-[#151d2a] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('telemetry')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
              activeTab === 'telemetry'
                ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                : 'text-stone-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-[#222d40]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Live Telemetry</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('platform')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
              activeTab === 'platform'
                ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                : 'text-stone-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-[#222d40]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>5-Pillar Foundation</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto m2-scroll-clean p-5 space-y-4">
          {activeTab === 'telemetry' ? (
            <>
              {/* Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e]">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Live Frame Rate</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-emerald-700 dark:text-emerald-300">
                    {snapshot.fps !== null ? `${snapshot.fps} FPS` : 'Sampling…'}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e]">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Avg API Latency</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    {snapshot.avgLatencyMs !== null ? `${snapshot.avgLatencyMs}ms` : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e]">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Runtime Errors</div>
                  <div
                    className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                      snapshot.totalErrors > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {snapshot.totalErrors}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e]">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400">JS Heap Memory</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    {snapshot.memoryUsedMb !== null ? `${snapshot.memoryUsedMb} MB` : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Filter + Actions Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      ['all', 'All'],
                      ['error', `Errors (${snapshot.totalErrors})`],
                      ['performance', `Heavy Tasks (${snapshot.longTaskCount})`],
                      ['network', `Slow/Failed API (${snapshot.slowRequestCount})`],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFilter(id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition ${
                        filter === id
                          ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100'
                          : 'bg-white dark:bg-[#1a2333] border-[#bfd0e6] dark:border-[#2a384d] text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="px-2.5 py-1 rounded-md border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2333] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-stone-100 dark:hover:bg-[#243044]"
                  >
                    <Download className="w-3 h-3" />
                    <span>Export</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => RuntimeMonitor.clearEvents()}
                    className="px-2.5 py-1 rounded-md border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2333] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-stone-100 dark:hover:bg-[#243044]"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {/* Live Event List */}
              <div className="rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#101620] divide-y divide-[#e1e8f2] dark:divide-[#202b3d]">
                {filteredEvents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-500 dark:text-stone-400 flex flex-col items-center gap-1.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span className="font-medium text-stone-700 dark:text-stone-200">
                      No issues recorded
                    </span>
                    <span>
                      Monitoring runtime errors, slow API calls, and main-thread lag automatically.
                    </span>
                  </div>
                ) : (
                  filteredEvents.map((evt) => (
                    <div key={evt.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs">
                      <div className="flex items-start gap-2 min-w-0">
                        {evt.severity === 'error' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        ) : evt.severity === 'warning' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        ) : (
                          <Activity className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium text-stone-900 dark:text-stone-100 break-words">
                            {evt.message}
                          </div>
                          <div className="text-[10px] font-mono uppercase text-stone-500 dark:text-stone-400 mt-0.5">
                            {evt.category.replace('_', ' ')}
                            {evt.durationMs !== undefined ? ` · ${evt.durationMs}ms` : ''}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400 shrink-0">
                        {formatTime(evt.timestamp)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    icon: Container,
                    title: '1. Uniform Docker & DevContainer',
                    desc: 'Multi-stage Dockerfile (dev + hardened non-root prod), docker-compose.yml & VS Code DevContainer.',
                    badge: 'Ready',
                  },
                  {
                    icon: Layers,
                    title: '2. Monorepo Shared Contracts',
                    desc: '@m2/core-contracts package with Auth, API envelope, validation guards & TS Project References.',
                    badge: 'Ready',
                  },
                  {
                    icon: GitBranch,
                    title: '3. Automated CI/CD Pipeline',
                    desc: 'GitHub Actions workflow: secret scan, monorepo typecheck, smoke tests, audit, Docker build & staging deploy.',
                    badge: 'Ready',
                  },
                  {
                    icon: KeyRound,
                    title: '4. Secrets & Vault Management',
                    desc: 'Static secret scanner, env schema validator & HashiCorp Vault / GitHub Secrets / dotenv-vault playbook.',
                    badge: 'Ready',
                  },
                  {
                    icon: Activity,
                    title: '5. Observability & Telemetry Layer',
                    desc: 'Live error capture, long-task lag detection, API latency observer, memory & FPS sampling.',
                    badge: 'Active',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-3.5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{item.title}</span>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e] p-3.5 space-y-2.5">
                <div className="text-xs font-bold">
                  Evergreen Up-to-Date Guards (6 Active Blueprints)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    ['Automated Updates', 'Weekly Dependabot + Renovate PRs (npm, Docker, Actions)'],
                    ['Version Pinning', '.nvmrc + .node-version (Node 22) + .editorconfig'],
                    ['Pre-Commit Guards', '.githooks/pre-commit (secrets, drift check, strict lint)'],
                    ['E2E Regression Suite', 'Playwright desktop & mobile smoke suite ready'],
                    ['Security & SBOM', 'Weekly CodeQL, Trivy FS/Image CVEs & CycloneDX SBOM'],
                    ['Budget & Alerting', 'Bundle budget script + opt-in throttled error beacon'],
                  ].map(([title, desc]) => (
                    <div
                      key={title}
                      className="px-3 py-2 rounded-lg border border-[#d6e1f0] dark:border-[#263245] bg-[#f4f7fb] dark:bg-[#121822]"
                    >
                      <div className="font-semibold text-stone-900 dark:text-stone-100">{title}</div>
                      <div className="text-[11px] text-stone-600 dark:text-stone-400">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shared Ecosystem Apps Registry from @m2/core-contracts */}
              <div className="rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e] p-3.5 space-y-2.5">
                <div className="text-xs font-bold">
                  Shared @m2/core-contracts Ecosystem Apps ({ecosystemApps.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ecosystemApps.map((app) => (
                    <div
                      key={app.id}
                      className="px-3 py-2 rounded-lg border border-[#d6e1f0] dark:border-[#263245] bg-[#f4f7fb] dark:bg-[#121822]"
                    >
                      <div className="text-xs font-semibold">{app.name}</div>
                      <div className="text-[11px] text-stone-600 dark:text-stone-400">{app.domain}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
