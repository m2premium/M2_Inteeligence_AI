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
    intelligence: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    memory_knowledge: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
    execution: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    governance: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
    lifecycle: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
    interface: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Summary */}
      <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              17 Foundation Engine Layers
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Each layer is strictly decoupled, exposes a stable contract, and declares SemVer compatibility.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 border border-stone-200">
              <Layers className="w-3.5 h-3.5 text-stone-500" />
              <span>17 Registered</span>
            </span>
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Zero Duplicates</span>
            </span>
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 border border-stone-200">
              <Shield className="w-3.5 h-3.5 text-stone-500" />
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
              bg: 'bg-stone-50',
              text: 'text-stone-700',
              border: 'border-stone-200',
            };

            return (
              <div
                key={meta.id}
                id={`engine-card-${meta.id}`}
                onClick={() => setSelectedEngineId(meta.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white border-stone-900 shadow-sm ring-1 ring-stone-900'
                    : 'bg-white border-stone-200 hover:border-stone-400 hover:bg-stone-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 rounded-lg bg-stone-100 text-stone-800 font-mono text-xs font-semibold flex items-center justify-center border border-stone-200 shrink-0">
                      {String(meta.layer).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm font-semibold text-stone-900">
                          {meta.name}
                        </h3>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                          v{meta.version}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 line-clamp-1 mt-0.5">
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
                    <ArrowUpRight className={`w-4 h-4 ${isSelected ? 'text-stone-900' : 'text-stone-300'}`} />
                  </div>
                </div>

                {/* Capabilities pills */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {meta.capabilities.slice(0, 3).map((cap) => (
                    <span
                      key={cap}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-50 text-stone-600 border border-stone-200"
                    >
                      {cap}
                    </span>
                  ))}
                  {meta.capabilities.length > 3 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-50 text-stone-400">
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
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 space-y-5 sticky top-24 shadow-xs">
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div>
                <span className="text-xs font-mono font-medium text-stone-400">
                  Layer {String(selectedEngine.metadata.layer).padStart(2, '0')} · {selectedEngine.metadata.tier}
                </span>
                <h3 className="text-base font-semibold text-stone-900 mt-0.5">
                  {selectedEngine.metadata.name}
                </h3>
              </div>
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                <Activity className="w-3.5 h-3.5 text-emerald-600" />
                <span>{selectedEngine.getStatus().toUpperCase()}</span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Responsibility & Scope
              </h4>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {selectedEngine.metadata.description}
              </p>
            </div>

            {/* Versioning & Compatibility */}
            <div className="grid grid-cols-2 gap-3 bg-stone-50 p-3 rounded-lg border border-stone-200">
              <div>
                <span className="text-[11px] text-stone-400 font-medium">SemVer</span>
                <p className="text-xs font-mono font-semibold text-stone-800">
                  v{selectedEngine.metadata.version}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-stone-400 font-medium">Supported APIs</span>
                <p className="text-xs font-mono font-semibold text-stone-800">
                  {selectedEngine.metadata.supportedApiVersions.join(', ') || 'v1'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-stone-400 font-medium">Canonical ID</span>
                <p className="text-xs font-mono text-stone-800 truncate">
                  {selectedEngine.metadata.id}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-stone-400 font-medium">Layer Tier</span>
                <p className="text-xs font-mono text-stone-800 capitalize">
                  {selectedEngine.metadata.tier.replace('_', ' ')}
                </p>
              </div>
            </div>

            {/* Dependencies */}
            <div>
              <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center space-x-1">
                <Box className="w-3.5 h-3.5 text-stone-500" />
                <span>Declared Dependencies ({selectedEngine.metadata.dependencies.length})</span>
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedEngine.metadata.dependencies.length > 0 ? (
                  selectedEngine.metadata.dependencies.map((dep) => (
                    <span
                      key={dep}
                      className="text-xs font-mono px-2 py-0.5 bg-stone-100 text-stone-700 rounded border border-stone-200"
                    >
                      {dep}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-stone-400 italic">None (Root Primitive Layer)</span>
                )}
              </div>
            </div>

            {/* Capabilities */}
            <div>
              <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5 text-stone-500" />
                <span>Declared Capabilities ({selectedEngine.metadata.capabilities.length})</span>
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedEngine.metadata.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="text-xs font-mono px-2 py-0.5 bg-stone-50 text-stone-700 rounded border border-stone-200"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            {/* Extension Points Guidance */}
            <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs text-stone-600">
              <div className="flex items-center space-x-1 font-medium text-stone-800 mb-1">
                <Code2 className="w-3.5 h-3.5 text-stone-600" />
                <span>Controlled Future Upgrade Contract</span>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-500">
                This engine implements universal lifecycle hooks (<code className="font-mono text-stone-700">initialize()</code>,{' '}
                <code className="font-mono text-stone-700">healthCheck()</code>). New capabilities can be attached via registry extension points without modifying sibling modules.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
