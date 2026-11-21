/**
 * Architecture Matrix Component
 * Inspects all 17 Foundation Layers, their metadata, contracts, capabilities, and dependencies.
 */

import React, { useState } from 'react';
import type { IEngine } from '../core/contracts/engine.js';
import {
  Shield,
  Layers,
  ArrowUpRight,
  Activity,
  CheckCircle,
  Code2,
  Box,
  Terminal,
  Cpu,
} from 'lucide-react';

interface ArchitectureMatrixProps {
  engines: readonly IEngine[];
}

export const ArchitectureMatrix: React.FC<ArchitectureMatrixProps> = ({ engines }) => {
  const [selectedEngineId, setSelectedEngineId] = useState<string>(engines[0]?.metadata.id || 'ai_core');

  const selectedEngine = engines.find((e) => e.metadata.id === selectedEngineId) || engines[0];

  const tierColors: Record<string, { bg: string; text: string; border: string }> = {
    intelligence: { bg: 'bg-indigo-500/15 dark:bg-indigo-950/60', text: 'text-indigo-800 dark:text-indigo-300', border: 'border-indigo-500/30 dark:border-indigo-800' },
    memory_knowledge: { bg: 'bg-emerald-500/15 dark:bg-emerald-950/60', text: 'text-emerald-800 dark:text-emerald-300', border: 'border-emerald-500/30 dark:border-emerald-800' },
    execution: { bg: 'bg-amber-500/15 dark:bg-amber-950/60', text: 'text-amber-800 dark:text-amber-300', border: 'border-amber-500/30 dark:border-amber-800' },
    governance: { bg: 'bg-rose-500/15 dark:bg-rose-950/60', text: 'text-rose-800 dark:text-rose-300', border: 'border-rose-500/30 dark:border-rose-800' },
    lifecycle: { bg: 'bg-cyan-500/15 dark:bg-cyan-950/60', text: 'text-cyan-800 dark:text-cyan-300', border: 'border-cyan-500/30 dark:border-cyan-800' },
    interface: { bg: 'bg-purple-500/15 dark:bg-purple-950/60', text: 'text-purple-800 dark:text-purple-300', border: 'border-purple-500/30 dark:border-purple-800' },
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Summary */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              17 Foundation Engine Layers
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Each layer is strictly decoupled, exposes a stable contract, and declares SemVer compatibility.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border border-stone-400/60 dark:border-stone-700">
              <Layers className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
              <span>17 Registered</span>
            </span>
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-emerald-500/15 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Zero Duplicates</span>
            </span>
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 border border-stone-400/60 dark:border-stone-700">
              <Shield className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
              <span>Dependency Inversion Enforced</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid & Inspector View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 17 Layer Matrix List */}
        <div className="lg:col-span-7 space-y-2.5">
          {engines.map((engine) => {
            const meta = engine.metadata;
            const isSelected = meta.id === selectedEngineId;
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
                    ? 'bg-stone-300/80 dark:bg-[#181818] border-stone-900 dark:border-stone-200 shadow-sm ring-1 ring-stone-900 dark:ring-stone-200'
                    : 'bg-stone-200 dark:bg-[#141414] border-stone-300 dark:border-stone-800 hover:border-stone-500 dark:hover:border-stone-600 hover:bg-stone-300/50 dark:hover:bg-[#181818]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 rounded-lg bg-stone-300/80 dark:bg-[#111111] text-stone-900 dark:text-stone-100 font-mono text-xs font-semibold flex items-center justify-center border border-stone-400/60 dark:border-stone-700 shrink-0">
                      {String(meta.layer).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {meta.name}
                        </h3>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-300/75 dark:bg-[#111111] text-stone-700 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700">
                          v{meta.version}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-1 mt-0.5">
                        {meta.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <span
                      className={`text-[10px] font-medium uppercase px-2 py-0.5 rounded-full border ${tierStyle.bg} ${tierStyle.text} ${tierStyle.border}`}
                    >
                      {meta.tier.replace('_', ' ')}
                    </span>
                    <ArrowUpRight className={`w-4 h-4 ${isSelected ? 'text-stone-900 dark:text-stone-100' : 'text-stone-500'}`} />
                  </div>
                </div>

                {/* Capabilities pills */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {meta.capabilities.slice(0, 3).map((cap) => (
                    <span
                      key={cap}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-300/70 dark:bg-[#111111] text-stone-800 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700"
                    >
                      {cap}
                    </span>
                  ))}
                  {meta.capabilities.length > 3 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-300/70 dark:bg-[#111111] text-stone-600 dark:text-stone-400">
                      +{meta.capabilities.length - 3}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Layer Inspector Drawer */}
        {selectedEngine && (
          <div className="lg:col-span-5 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-5 sticky top-24 shadow-xs">
            <div className="flex items-start justify-between border-b border-stone-300 dark:border-stone-800 pb-4">
              <div>
                <span className="text-xs font-mono font-medium text-stone-600 dark:text-stone-400">
                  Layer {String(selectedEngine.metadata.layer).padStart(2, '0')} · {selectedEngine.metadata.tier}
                </span>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
                  {selectedEngine.metadata.name}
                </h3>
              </div>
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-xs font-medium border border-emerald-600/30 dark:border-emerald-800">
                <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{selectedEngine.getStatus().toUpperCase()}</span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200 uppercase tracking-wider">
                Responsibility & Scope
              </h4>
              <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">
                {selectedEngine.metadata.description}
              </p>
            </div>

            {/* Versioning & Compatibility */}
            <div className="grid grid-cols-2 gap-3 bg-stone-300/60 dark:bg-[#181818] p-3 rounded-lg border border-stone-400/50 dark:border-stone-700">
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
                  <span className="text-xs text-stone-600 dark:text-stone-400 italic">None (Root Primitive Layer)</span>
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
            <div className="p-3 bg-stone-300/60 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 text-xs text-stone-700 dark:text-stone-300">
              <div className="flex items-center space-x-1 font-medium text-stone-900 dark:text-stone-100 mb-1">
                <Code2 className="w-3.5 h-3.5 text-stone-700 dark:text-stone-300" />
                <span>Controlled Future Upgrade Contract</span>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-600 dark:text-stone-400">
                This engine implements universal lifecycle hooks (<code className="font-mono text-stone-800 dark:text-stone-200">initialize()</code>,{' '}
                <code className="font-mono text-stone-800 dark:text-stone-200">healthCheck()</code>). New capabilities can be attached via registry extension points without modifying sibling modules.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
