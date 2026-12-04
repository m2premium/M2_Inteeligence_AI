/**
 * Neural Studio Component (Phase 2)
 * Comprehensive visual inspection, interactive testing harness, and telemetry dashboard
 * for AI Core and Deep Neural Intelligence (Layer 01 & Layer 02).
 */

import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Play,
  Layers,
  Activity,
  ShieldCheck,
  Zap,
  Sliders,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Search,
  Eye,
  BookOpen,
  ArrowRight,
  Database,
  Lock,
} from 'lucide-react';
import type {
  IAICoreEngine,
  IDeepNeuralIntelligenceEngine,
  InferenceResult,
  IModelAdapter,
  NeuralDiagnosticsReport,
  CompatibilityCheckResult,
  LayerStackValidationResult,
  AttentionAnalysis,
} from '../core/contracts/layers.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

interface NeuralStudioProps {
  aiCore: IAICoreEngine;
  neuralEngine: IDeepNeuralIntelligenceEngine;
}

export const NeuralStudio: React.FC<NeuralStudioProps> = ({
  aiCore,
  neuralEngine,
}) => {
  const [activeSubTab, setActiveSubTab] = useModuleSubTab<
    'pipeline' | 'attention' | 'layers' | 'context' | 'telemetry' | 'compatibility'
  >('neural', 'pipeline');

  // Model Adapter State
  const [adapters, setAdapters] = useState<readonly IModelAdapter[]>([]);
  const [activeAdapterId, setActiveAdapterId] = useState<string>('');

  // Inference Execution State
  const [prompt, setPrompt] = useState(
    'Attention is a mechanism relating different positions of a single sequence in order to compute a representation of the sequence.'
  );
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastResult, setLastResult] = useState<InferenceResult | null>(null);
  const [selectedAttentionHead, setSelectedAttentionHead] = useState<number>(-1); // -1 = Averaged across heads

  // Layer Manager State
  const [layerCount, setLayerCount] = useState<number>(4);
  const [layerValidation, setLayerValidation] = useState<LayerStackValidationResult | null>(null);

  // Context Manager State
  const [contextLimit, setContextLimit] = useState<number>(8192);
  const [testPromptTokens, setTestPromptTokens] = useState<number>(1280);

  // Telemetry & Diagnostics State
  const [diagnostics, setDiagnostics] = useState<NeuralDiagnosticsReport | null>(null);

  // Compatibility Registry State
  const [compatResults, setCompatResults] = useState<CompatibilityCheckResult[]>([]);

  // Refresh and load initial data
  useEffect(() => {
    refreshAll();
  }, [aiCore, neuralEngine]);

  const refreshAll = () => {
    // 1. Adapters
    const registeredAdapters = aiCore.getAdapters();
    setAdapters(registeredAdapters);
    try {
      setActiveAdapterId(aiCore.getActiveAdapter().metadata.id);
    } catch {
      if (registeredAdapters.length > 0) {
        setActiveAdapterId(registeredAdapters[0].metadata.id);
      }
    }

    // 2. Layer validation
    const layerManager = neuralEngine.getLayerManager();
    setLayerCount(layerManager.getLayerCount());
    setLayerValidation(layerManager.validateLayerStack());

    // 3. Context limit
    setContextLimit(neuralEngine.getContextWindowManager().getMaxContextTokens());

    // 4. Telemetry
    setDiagnostics(neuralEngine.getTelemetryDiagnostics().getDiagnostics());

    // 5. Compatibility
    const registry = neuralEngine.getCompatibilityRegistry();
    const models = registry.listRegisteredModels();
    const results = models.map((m) => registry.verifyCompatibility(m.modelId, '1.0.0'));
    setCompatResults(results);
  };

  const handleSelectAdapter = (id: string) => {
    try {
      aiCore.setActiveAdapter(id);
      setActiveAdapterId(id);
    } catch (err) {
      console.error('Failed to set active adapter:', err);
    }
  };

  const handleRunInference = async () => {
    if (!prompt.trim() || isExecuting) return;
    setIsExecuting(true);

    try {
      const result = await neuralEngine.runInference({ prompt });
      setLastResult(result);
      setDiagnostics(neuralEngine.getTelemetryDiagnostics().getDiagnostics());
    } catch (err) {
      console.error('Inference error:', err);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleAddLayer = () => {
    const layerManager = neuralEngine.getLayerManager();
    layerManager.addBlock({
      modelDimension: 64,
      numHeads: 4,
      feedForwardDimension: 256,
      activation: 'GELU',
      normEpsilon: 1e-5,
    });
    setLayerCount(layerManager.getLayerCount());
    setLayerValidation(layerManager.validateLayerStack());
  };

  const handleRemoveLayer = () => {
    const layerManager = neuralEngine.getLayerManager();
    if (layerManager.getLayerCount() > 1) {
      layerManager.removeBlock(layerManager.getLayerCount() - 1);
      setLayerCount(layerManager.getLayerCount());
      setLayerValidation(layerManager.validateLayerStack());
    }
  };

  const handleContextLimitChange = (newLimit: number) => {
    setContextLimit(newLimit);
    neuralEngine.getContextWindowManager().setMaxContextTokens(newLimit);
  };

  // Sample prompt presets
  const presets = [
    {
      label: 'Transformer Attention',
      text: 'Attention is a mechanism relating different positions of a single sequence in order to compute a representation of the sequence.',
    },
    {
      label: 'Logical Deduction',
      text: 'Premise: All deterministic systems possess verifiable states. M2 is a deterministic architecture. Conclusion: M2 states are strictly verifiable.',
    },
    {
      label: 'Code Invariant Check',
      text: 'function verifySemVer(version: string): boolean { return /^\\d+\\.\\d+\\.\\d+/.test(version); }',
    },
  ];

  const activeAdapter = adapters.find((a) => a.metadata.id === activeAdapterId);
  const contextUtilization = neuralEngine
    .getContextWindowManager()
    .calculateUtilization(testPromptTokens);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900">
                LAYER 01 & 02
              </span>
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                AI Core & Deep Neural Intelligence Studio
              </h2>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 max-w-2xl">
              Model-agnostic shared intelligence layer providing deterministic tokenization,
              sinusoidal positional embeddings, multi-head causal attention, calibrated confidence
              estimation, and pluggable model adapters.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 dark:bg-emerald-950/60 border border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Zero-Network Offline Ready</span>
            </div>
            <button
              onClick={refreshAll}
              className="p-2 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 transition-colors"
              title="Refresh Neural Telemetry"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Studio Sub-Navigation */}
        <div className="flex flex-wrap gap-1 mt-6 pt-4 border-t border-stone-300 dark:border-stone-800">
          {[
            { id: 'pipeline', label: 'Inference Pipeline', icon: Play },
            { id: 'attention', label: 'Self-Attention Heatmap', icon: Eye },
            { id: 'layers', label: 'Transformer Layer Stack', icon: Layers },
            { id: 'context', label: 'Context Budget Manager', icon: Sliders },
            { id: 'telemetry', label: 'Diagnostics & Telemetry', icon: BarChart3 },
            { id: 'compatibility', label: 'Model Compatibility Registry', icon: CheckCircle2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                    : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200 dark:hover:bg-stone-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: INFERENCE PIPELINE & RUNNER */}
      {activeSubTab === 'pipeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Prompt Input & Adapter Configuration */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  1. Select Model Adapter
                </span>
                <span className="text-[11px] text-stone-600 dark:text-stone-400 font-mono">
                  {adapters.length} registered adapters
                </span>
              </div>

              {/* Adapter Radio Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {adapters.map((adapter) => {
                  const isSelected = adapter.metadata.id === activeAdapterId;
                  return (
                    <button
                      key={adapter.metadata.id}
                      onClick={() => handleSelectAdapter(adapter.metadata.id)}
                      className={`p-3 rounded-lg border text-left transition-all ${
                        isSelected
                          ? 'border-stone-900 dark:border-stone-200 bg-stone-300/75 dark:bg-[#181818] ring-1 ring-stone-900 dark:ring-stone-200'
                          : 'border-stone-400/50 dark:border-stone-700 hover:border-stone-500 bg-stone-300/40 dark:bg-[#181818]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {adapter.metadata.name}
                        </span>
                        {adapter.metadata.isOfflineCapable ? (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                            Offline
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-stone-300 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                            Remote
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
                        {adapter.metadata.description}
                      </p>
                      <div className="mt-2 text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                        Window: {adapter.metadata.contextWindow.toLocaleString()} tokens
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Prompt Input Area */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                    2. Input Sequence
                  </label>
                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] text-stone-600 dark:text-stone-400">Presets:</span>
                    {presets.map((p) => (
                      <button
                        key={p.label}
                        onClick={() => setPrompt(p.text)}
                        className="text-[10px] px-2 py-0.5 rounded bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700 font-medium transition-colors"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter input text for neural tokenization, embedding, and transformer processing..."
                  className="w-full text-xs font-mono p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-stone-700/30 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 resize-y"
                />

                <div className="flex items-center justify-between pt-1">
                  <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono">
                    Estimated Tokens: {Math.ceil(prompt.length / 4)} · Characters: {prompt.length}
                  </div>
                  <button
                    onClick={handleRunInference}
                    disabled={isExecuting || !prompt.trim()}
                    className="flex items-center space-x-2 px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors disabled:opacity-50 shadow-xs"
                  >
                    {isExecuting ? (
                      <>
                        <Activity className="w-3.5 h-3.5 animate-spin" />
                        <span>Running Forward Pass...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Execute Neural Inference</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Inference Result Box */}
            {lastResult && (
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Inference Result & Cognitive Trace
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-[11px] font-mono text-stone-600 dark:text-stone-400">
                    <span>Latency: {lastResult.totalLatencyMs}ms</span>
                    <span>·</span>
                    <span>Tokens: {lastResult.totalTokens}</span>
                    <span>·</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-medium">
                      Offline Zero-Network
                    </span>
                  </div>
                </div>

                {/* Output Text */}
                <div className="p-3.5 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-stone-100 leading-relaxed font-mono">
                  {lastResult.outputText}
                </div>

                {/* Pipeline Stage Latency Waterfall */}
                <div className="space-y-1.5 pt-2">
                  <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                    Pipeline Execution Waterfall
                  </span>
                  <div className="space-y-1">
                    {lastResult.stageTimings.map((stg) => {
                      const pct = Math.max(
                        4,
                        Math.round((stg.durationMs / (lastResult.totalLatencyMs || 1)) * 100)
                      );
                      return (
                        <div key={stg.stageName} className="text-[11px] font-mono space-y-0.5">
                          <div className="flex justify-between text-stone-700 dark:text-stone-300">
                            <span>{stg.stageName}</span>
                            <span>{stg.durationMs}ms</span>
                          </div>
                          <div className="w-full bg-stone-300 dark:bg-stone-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-stone-800 dark:bg-stone-300 h-1.5 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Confidence, Entropy & Tokenization Card */}
          <div className="space-y-6">
            {/* Confidence & Uncertainty Card */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center space-x-2 text-stone-900 dark:text-stone-100 font-semibold text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                <span>Calibrated Confidence</span>
              </div>

              {lastResult ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                        {(lastResult.confidence.calibratedConfidence * 100).toFixed(1)}%
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          lastResult.confidence.uncertaintyLevel === 'HIGH_CONFIDENCE'
                            ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : lastResult.confidence.uncertaintyLevel === 'MODERATE_CONFIDENCE'
                            ? 'bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                            : 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {lastResult.confidence.uncertaintyLevel}
                      </span>
                    </div>
                    <div className="w-full bg-stone-300 dark:bg-stone-800 rounded-full h-2 mt-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                        style={{
                          width: `${lastResult.confidence.calibratedConfidence * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-2 border-t border-stone-300 dark:border-stone-800">
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <div className="text-stone-600 dark:text-stone-400">Shannon Entropy</div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {lastResult.confidence.entropy} nats
                      </div>
                    </div>
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <div className="text-stone-600 dark:text-stone-400">Top-1 Prob</div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {(lastResult.confidence.top1Probability * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <div className="text-stone-600 dark:text-stone-400">Top-2 Margin</div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {(lastResult.confidence.top2Margin * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="p-2 bg-stone-300/55 dark:bg-[#181818] rounded border border-stone-400/50 dark:border-stone-700">
                      <div className="text-stone-600 dark:text-stone-400">Attention Sparsity</div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {(
                          lastResult.reasoningTrace.attentionAnalysis.selfAttentionSparsity * 100
                        ).toFixed(0)}
                        %
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed border-t border-stone-300 dark:border-stone-800 pt-2">
                    {lastResult.confidence.explanation}
                  </p>
                </div>
              ) : (
                <div className="text-xs text-stone-600 dark:text-stone-400 py-6 text-center leading-relaxed">
                  Execute inference above to evaluate Shannon entropy, softmax decision margins, and
                  calibrated uncertainty.
                </div>
              )}
            </div>

            {/* Tokenization Decomposition Preview */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  Lexical Token Units
                </span>
                <span className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                  Vocab: {neuralEngine.getTokenizationPipeline().getVocabSize().toLocaleString()}
                </span>
              </div>

              {lastResult ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-2 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                    {lastResult.reasoningTrace.attentionAnalysis.focalTokens.map((focal, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 shadow-2xs"
                      >
                        <span className="font-semibold mr-1">{focal.token}</span>
                        <span className="text-stone-600 dark:text-stone-400 text-[9px]">
                          {(focal.weight * 100).toFixed(0)}%
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="text-[10px] text-stone-600 dark:text-stone-400">
                    Top self-attention focal tokens identified via column-aggregated score matrix.
                  </div>
                </div>
              ) : (
                <div className="text-xs text-stone-600 dark:text-stone-400 py-4 text-center">
                  Tokens will be decomposed upon forward pass.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SELF-ATTENTION HEATMAP */}
      {activeSubTab === 'attention' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Multi-Head Self-Attention Matrix & Saliency
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Visual scaled dot-product attention scores Q K^T / sqrt(d_k) with autoregressive
                causal masking.
              </p>
            </div>

            {/* Head Selector */}
            <div className="flex items-center space-x-1 bg-stone-300/75 dark:bg-[#181818] p-1 rounded-lg border border-stone-400/50 dark:border-stone-700">
              <button
                onClick={() => setSelectedAttentionHead(-1)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  selectedAttentionHead === -1
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-2xs'
                    : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Averaged Heads
              </button>
              {[0, 1, 2, 3].map((h) => (
                <button
                  key={h}
                  onClick={() => setSelectedAttentionHead(h)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    selectedAttentionHead === h
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-2xs'
                      : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  Head {h + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Attention Weights Matrix Grid */}
          {(() => {
            const tokens = neuralEngine.tokenize(prompt).tokens.slice(0, 12);
            const mha = neuralEngine.getMultiHeadAttention();
            const weightsTensor = mha.getLastAttentionWeights();

            if (!weightsTensor || tokens.length === 0) {
              return (
                <div className="p-12 text-center border border-dashed border-stone-400/60 dark:border-stone-700 rounded-xl space-y-3 bg-stone-300/40 dark:bg-[#181818]/40">
                  <Eye className="w-8 h-8 text-stone-500 dark:text-stone-400 mx-auto" />
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    No attention tensor currently in memory. Run an inference in the Pipeline tab to
                    compute active attention weights.
                  </p>
                  <button
                    onClick={handleRunInference}
                    className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-medium"
                  >
                    Run Sample Attention Pass
                  </button>
                </div>
              );
            }

            const matrix =
              selectedAttentionHead === -1
                ? averageMatrixAcrossHeads(weightsTensor, tokens.length)
                : weightsTensor[selectedAttentionHead] || [];

            return (
              <div className="space-y-4">
                <div className="overflow-x-auto pb-2">
                  <table className="border-collapse text-xs font-mono">
                    <thead>
                      <tr>
                        <th className="p-2 border border-stone-300 dark:border-stone-700 bg-stone-300/75 dark:bg-[#111111] text-left text-[10px] text-stone-700 dark:text-stone-300">
                          Tokens (Q \ K)
                        </th>
                        {tokens.map((t, idx) => (
                          <th
                            key={idx}
                            className="p-1.5 border border-stone-300 dark:border-stone-700 bg-stone-300/60 dark:bg-[#111111] text-center font-normal text-[10px] text-stone-700 dark:text-stone-300 max-w-[60px] truncate"
                            title={t.text}
                          >
                            {t.text}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tokens.map((rowToken, i) => (
                        <tr key={i}>
                          <td className="p-1.5 border border-stone-300 dark:border-stone-700 bg-stone-300/60 dark:bg-[#181818] font-medium text-stone-900 dark:text-stone-100 text-[10px] max-w-[80px] truncate">
                            {rowToken.text}
                          </td>
                          {tokens.map((_, j) => {
                            const weight = matrix[i]?.[j] || 0;
                            const opacity = Math.max(0.05, Math.min(1.0, weight));
                            return (
                              <td
                                key={j}
                                className="p-2 border border-stone-300 dark:border-stone-700 text-center text-[10px] transition-colors text-stone-800 dark:text-stone-200"
                                style={{
                                  backgroundColor: `rgba(28, 25, 23, ${opacity * 0.85})`,
                                  color: opacity > 0.4 ? '#ffffff' : undefined,
                                }}
                                title={`Q: "${rowToken.text}" -> K: "${tokens[j]?.text}" : ${(weight * 100).toFixed(1)}%`}
                              >
                                {(weight * 100).toFixed(0)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 pt-2 border-t border-stone-300 dark:border-stone-800">
                  <div className="flex items-center space-x-3">
                    <span className="font-semibold text-stone-800 dark:text-stone-200">Legend:</span>
                    <span className="flex items-center space-x-1">
                      <span className="w-3 h-3 bg-stone-300 dark:bg-stone-800 border border-stone-400 dark:border-stone-600 rounded" />
                      <span className="text-[11px]">Low Attention (0-15%)</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <span className="w-3 h-3 bg-stone-900 dark:bg-stone-100 rounded" />
                      <span className="text-[11px]">High Saliency (50%+)</span>
                    </span>
                  </div>
                  <span className="text-[11px] font-mono">
                    Showing top {tokens.length} tokens
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SUB-TAB 3: TRANSFORMER LAYER STACK */}
      {activeSubTab === 'layers' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Configurable Transformer Layer Manager
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Inspect, add, or remove stacked canonical Transformer blocks with residual LayerNorm
                continuity checks.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleRemoveLayer}
                disabled={layerCount <= 1}
                className="px-3 py-1.5 border border-stone-400/60 dark:border-stone-700 bg-stone-300/75 dark:bg-[#181818] text-stone-800 dark:text-stone-200 rounded-lg text-xs font-medium hover:bg-stone-300 dark:hover:bg-stone-800 disabled:opacity-40 transition-colors"
              >
                - Remove Block
              </button>
              <button
                onClick={handleAddLayer}
                className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
              >
                + Add Block
              </button>
            </div>
          </div>

          {/* Validation Status */}
          {layerValidation && (
            <div
              className={`p-4 rounded-xl border flex items-start space-x-3 ${
                layerValidation.valid
                  ? 'bg-emerald-500/15 dark:bg-emerald-950/50 border-emerald-600/30 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                  : 'bg-rose-500/15 dark:bg-rose-950/50 border-rose-600/30 dark:border-rose-800 text-rose-950 dark:text-rose-200'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-semibold">
                  Layer Stack Invariant Status: {layerValidation.valid ? 'VALID' : 'INVALID'}
                </div>
                <div>
                  Stacked Layers: {layerValidation.totalLayers} · Estimated Parameters:{' '}
                  {layerValidation.totalParametersEst.toLocaleString()}
                </div>
                {layerValidation.issues.map((iss, i) => (
                  <div key={i} className="text-rose-700 dark:text-rose-300 font-mono">
                    • {iss}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Staged Layer List */}
          <div className="space-y-3">
            {neuralEngine
              .getLayerManager()
              .getBlocks()
              .map((block) => {
                const cfg = block.getConfig();
                return (
                  <div
                    key={cfg.layerIndex}
                    className="p-4 border border-stone-400/50 dark:border-stone-700 rounded-lg bg-stone-300/55 dark:bg-[#181818] hover:bg-stone-300/80 dark:hover:bg-stone-800/70 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-6 h-6 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-[11px] font-mono flex items-center justify-center font-bold">
                          {cfg.layerIndex}
                        </span>
                        <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                          Transformer Block {cfg.layerIndex}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                        Activation: {cfg.activation}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-stone-700 dark:text-stone-300">
                      <div>Model Dim: {cfg.modelDimension}</div>
                      <div>Attention Heads: {cfg.numHeads} (d_head={cfg.modelDimension / cfg.numHeads})</div>
                      <div>FFN Dim: {cfg.feedForwardDimension} (4x)</div>
                      <div>LayerNorm Epsilon: {cfg.normEpsilon}</div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CONTEXT BUDGET MANAGER */}
      {activeSubTab === 'context' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Context-Window & Multi-Role Token Budget Allocation
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Simulate and inspect token budgeting across System Prompts, Conversational History,
              Retrieval Chunks, and Generation Reserve.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                Context Window Boundary (Max Tokens)
              </label>
              <div className="flex items-center space-x-3">
                <input
                  type="range"
                  min={1024}
                  max={32768}
                  step={1024}
                  value={contextLimit}
                  onChange={(e) => handleContextLimitChange(Number(e.target.value))}
                  className="flex-1 accent-stone-900 dark:accent-stone-200"
                />
                <span className="text-xs font-mono font-semibold text-stone-900 dark:text-stone-100 w-24 text-right">
                  {contextLimit.toLocaleString()} tok
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                Active Prompt & History Consumption
              </label>
              <div className="flex items-center space-x-3">
                <input
                  type="range"
                  min={128}
                  max={contextLimit}
                  step={128}
                  value={testPromptTokens}
                  onChange={(e) => setTestPromptTokens(Number(e.target.value))}
                  className="flex-1 accent-stone-900 dark:accent-stone-200"
                />
                <span className="text-xs font-mono font-semibold text-stone-900 dark:text-stone-100 w-24 text-right">
                  {testPromptTokens.toLocaleString()} tok
                </span>
              </div>
            </div>
          </div>

          {/* Utilization Bar */}
          <div className="space-y-2 pt-4 border-t border-stone-300 dark:border-stone-800">
            <div className="flex justify-between text-xs font-mono">
              <span className="font-semibold text-stone-900 dark:text-stone-100">
                Window Utilization: {contextUtilization.utilizationPercentage}%
              </span>
              <span className="text-stone-600 dark:text-stone-400">
                Remaining: {contextUtilization.remainingTokens.toLocaleString()} tokens
              </span>
            </div>

            <div className="w-full bg-stone-300 dark:bg-stone-800 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-300 ${
                  contextUtilization.isCriticalThreshold
                    ? 'bg-rose-600'
                    : contextUtilization.isWarningThreshold
                    ? 'bg-amber-500'
                    : 'bg-stone-900 dark:bg-stone-200'
                }`}
                style={{ width: `${Math.min(100, contextUtilization.utilizationPercentage)}%` }}
              />
            </div>
          </div>

          {/* Budget Allocation Breakdown */}
          {(() => {
            const allocation = neuralEngine.getContextWindowManager().allocateContext([
              {
                id: 'sys-1',
                role: 'system',
                content: 'System prompt instructions',
                tokenCount: Math.round(testPromptTokens * 0.15),
                priority: 100,
                timestamp: Date.now() - 5000,
              },
              {
                id: 'ret-1',
                role: 'retrieval_chunk',
                content: 'Retrieved knowledge chunk A',
                tokenCount: Math.round(testPromptTokens * 0.35),
                priority: 80,
                timestamp: Date.now() - 4000,
              },
              {
                id: 'conv-1',
                role: 'user',
                content: 'User query history',
                tokenCount: Math.round(testPromptTokens * 0.5),
                priority: 90,
                timestamp: Date.now() - 2000,
              },
            ]);

            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase font-semibold">
                    System Tokens
                  </div>
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {allocation.budgetBreakdown.systemTokens}
                  </div>
                </div>
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase font-semibold">
                    Conversation
                  </div>
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {allocation.budgetBreakdown.conversationTokens}
                  </div>
                </div>
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase font-semibold">
                    Retrieval
                  </div>
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {allocation.budgetBreakdown.retrievalTokens}
                  </div>
                </div>
                <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700">
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase font-semibold">
                    Reserve for Gen
                  </div>
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {allocation.budgetBreakdown.generationReserve}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SUB-TAB 5: TELEMETRY & DIAGNOSTICS */}
      {activeSubTab === 'telemetry' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Neural Execution Telemetry & Diagnostics
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Stage latency breakdown, cumulative inferences, and zero-network operational metrics.
            </p>
          </div>

          {diagnostics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl">
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Total Inferences</div>
                  <div className="text-xl font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {diagnostics.totalInferences}
                  </div>
                </div>
                <div className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl">
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Offline Inferences</div>
                  <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 font-mono mt-1">
                    {diagnostics.offlineInferences}
                  </div>
                </div>
                <div className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl">
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Tokens Processed</div>
                  <div className="text-xl font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {diagnostics.totalTokensProcessed}
                  </div>
                </div>
                <div className="p-4 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-xl">
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Average Latency</div>
                  <div className="text-xl font-bold text-stone-900 dark:text-stone-100 font-mono mt-1">
                    {diagnostics.averageLatencyMs}ms
                  </div>
                </div>
              </div>

              {/* Stage Latency Table */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  Stage Latency Breakdown
                </h4>
                <div className="border border-stone-300 dark:border-stone-800 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-300/75 dark:bg-[#111111] border-b border-stone-300 dark:border-stone-800 text-stone-700 dark:text-stone-300 font-mono text-[11px]">
                      <tr>
                        <th className="p-3">Stage Name</th>
                        <th className="p-3">Calls</th>
                        <th className="p-3">Mean Latency</th>
                        <th className="p-3">Min</th>
                        <th className="p-3">Max</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 font-mono text-[11px]">
                      {diagnostics.stageLatencyBreakdown.map((stg) => (
                        <tr key={stg.stageName} className="hover:bg-stone-300/50 dark:hover:bg-stone-800/40">
                          <td className="p-3 font-semibold text-stone-900 dark:text-stone-100">{stg.stageName}</td>
                          <td className="p-3 text-stone-700 dark:text-stone-300">{stg.callCount}</td>
                          <td className="p-3 text-stone-900 dark:text-stone-100">{stg.meanDurationMs}ms</td>
                          <td className="p-3 text-stone-600 dark:text-stone-400">{stg.minDurationMs}ms</td>
                          <td className="p-3 text-stone-600 dark:text-stone-400">{stg.maxDurationMs}ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 6: MODEL COMPATIBILITY REGISTRY */}
      {activeSubTab === 'compatibility' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Neural Model / Version Metadata & Compatibility Checks
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Enforces SemVer validation, dimension invariants, and regression protection before model
              switches or updates.
            </p>
          </div>

          <div className="space-y-4">
            {compatResults.map((res) => {
              const meta = neuralEngine.getCompatibilityRegistry().getModelMetadata(res.modelId);
              return (
                <div
                  key={res.modelId}
                  className="p-4 border border-stone-400/50 dark:border-stone-700 rounded-xl bg-stone-300/55 dark:bg-[#181818] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-stone-900 dark:text-stone-100">{meta?.modelName}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-300 dark:bg-[#141414] text-stone-800 dark:text-stone-200 border border-stone-400/50 dark:border-stone-700">
                        v{meta?.modelVersion}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      {res.compatible ? (
                        <span className="flex items-center space-x-1 text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold bg-emerald-500/15 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-600/30 dark:border-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>COMPATIBLE</span>
                        </span>
                      ) : (
                        <span className="flex items-center space-x-1 text-[11px] text-rose-800 dark:text-rose-300 font-semibold bg-rose-500/15 dark:bg-rose-950/60 px-2 py-0.5 rounded border border-rose-600/30 dark:border-rose-800">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>INCOMPATIBLE</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-stone-700 dark:text-stone-300">
                    <div>Model ID: {res.modelId}</div>
                    <div>Embedding Dim: {meta?.embeddingDimension}</div>
                    <div>Context Limit: {meta?.contextWindow.toLocaleString()}</div>
                    <div>Supported Core: v{meta?.minCompatibleCoreVersion} - v{meta?.maxCompatibleCoreVersion}</div>
                  </div>

                  {res.warnings.length > 0 && (
                    <div className="text-[11px] text-amber-800 dark:text-amber-300 font-mono">
                      {res.warnings.map((w, idx) => (
                        <div key={idx}>⚠️ {w}</div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Safety Invariant Notice */}
          <div className="p-4 bg-stone-300/60 dark:bg-[#181818] rounded-xl border border-stone-400/50 dark:border-stone-700 flex items-start space-x-3 text-xs text-stone-800 dark:text-stone-200">
            <Lock className="w-4 h-4 text-stone-700 dark:text-stone-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-stone-900 dark:text-stone-100">
                Governance & Autonomous Training Invariant:
              </span>{' '}
              Autonomous self-training is strictly forbidden by foundational policy (
              <span className="font-mono text-[11px]">isAutonomousSelfTrainingAllowed() = false</span>
              ). Model fine-tuning proposals require explicit authorization from Layer 11
              (Permissions & Policy Engine).
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function averageMatrixAcrossHeads(headsTensor: number[][][], limit: number): number[][] {
  const numHeads = headsTensor.length;
  if (numHeads === 0) return [];
  const rows = Math.min(limit, headsTensor[0].length);

  const avg: number[][] = [];
  for (let i = 0; i < rows; i++) {
    avg[i] = new Array(rows).fill(0);
    for (let j = 0; j < rows; j++) {
      let sum = 0;
      for (let h = 0; h < numHeads; h++) {
        sum += headsTensor[h][i]?.[j] || 0;
      }
      avg[i][j] = sum / numHeads;
    }
  }
  return avg;
}
