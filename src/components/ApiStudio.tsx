/**
 * M2 Intelligence AI - Phase 17: Universal API Studio
 * Provider-agnostic API registry, intelligent selection workbench, sandboxed test bench,
 * credential vault manager, rate limit monitor, and cryptographic audit log viewer.
 */

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Key,
  Cpu,
  Search,
  CloudSun,
  MapPin,
  TrendingUp,
  Code2,
  BookOpen,
  Sparkles,
  Send,
  ShieldCheck,
  Zap,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  Layers,
  Activity,
  WifiOff,
  History,
  Compass,
} from 'lucide-react';
import { ApiDiscoveryTab } from './api/ApiDiscoveryTab.js';
import { useModuleSubTab, usePreservedScreenState } from '../core/navigation/useBackNavigation.js';

import type {
  IUniversalAPIEngine,
  ApiCategory,
  ApiProviderMetadata,
  ApiEndpointSpec,
  ApiSelectionResult,
  ApiInvocationResponse,
  ApiAuditRecord,
} from '../core/contracts/api_integration.js';

interface ApiStudioProps {
  apiEngine: IUniversalAPIEngine;
}

export const ApiStudio: React.FC<ApiStudioProps> = ({ apiEngine }) => {
  const [selectedCategory, setSelectedCategory] = usePreservedScreenState<ApiCategory | 'all'>(
    'api_engine',
    'category',
    'all'
  );
  const [providers, setProviders] = useState<readonly ApiProviderMetadata[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ApiProviderMetadata | null>(null);
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpointSpec | null>(null);

  // Invocation state
  const [queryParamsText, setQueryParamsText] = useState<string>('{"q": "Quantum computing", "format": "json"}');
  const [bodyText, setBodyText] = useState<string>('{}');
  const [isSandbox, setIsSandbox] = useState<boolean>(true);
  const [isInvoking, setIsInvoking] = useState<boolean>(false);
  const [invocationResponse, setInvocationResponse] = useState<ApiInvocationResponse | null>(null);
  const [invocationError, setInvocationError] = useState<string | null>(null);

  // Intelligent Selector state
  const [selectionIntent, setSelectionIntent] = useState<string>('search');
  const [selectionResult, setSelectionResult] = useState<ApiSelectionResult | null>(null);
  const [isSelecting, setIsSelecting] = useState<boolean>(false);

  // Active view tab
  const [activeTab, setActiveTab] = useModuleSubTab<
    'console' | 'health_limits' | 'queue' | 'audit' | 'discovery'
  >('api_engine', 'discovery');

  // Audit and queue states
  const [auditLogs, setAuditLogs] = useState<readonly ApiAuditRecord[]>([]);
  const [queuedRequests, setQueuedRequests] = useState<readonly unknown[]>([]);
  const [cacheSize, setCacheSize] = useState<number>(0);

  // Refresh provider list
  const refreshRegistry = () => {
    const list = apiEngine.listProviders(selectedCategory === 'all' ? undefined : selectedCategory);
    setProviders(list);
    if (list.length > 0 && (!selectedProvider || !list.some((p) => p.id === selectedProvider.id))) {
      setSelectedProvider(list[0]);
      setSelectedEndpoint(list[0].endpoints[0] || null);
    }
    setAuditLogs(apiEngine.getAuditTrail(50));
    setQueuedRequests(apiEngine.getQueuedRequests());
    setCacheSize(apiEngine.getApiCacheSize());
  };

  useEffect(() => {
    refreshRegistry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  // When provider changes, update endpoint and default query params
  useEffect(() => {
    if (selectedProvider) {
      const ep = selectedProvider.endpoints[0] || null;
      setSelectedEndpoint(ep);

      if (selectedProvider.category === 'search') {
        setQueryParamsText('{"q": "Neural architectures"}');
      } else if (selectedProvider.category === 'weather') {
        setQueryParamsText('{"city": "Tokyo", "days": 5}');
      } else if (selectedProvider.category === 'finance') {
        setQueryParamsText('{"symbol": "M2", "interval": "daily"}');
      } else if (selectedProvider.category === 'maps_geo') {
        setQueryParamsText('{"q": "San Francisco, CA"}');
      } else {
        setQueryParamsText('{}');
      }
    }
  }, [selectedProvider]);

  // Execute API Invocation
  const handleInvoke = async () => {
    if (!selectedProvider || !selectedEndpoint) return;
    setIsInvoking(true);
    setInvocationError(null);
    setInvocationResponse(null);

    try {
      let queryParams: Record<string, string | number | boolean> | undefined;
      try {
        queryParams = JSON.parse(queryParamsText);
      } catch {
        // empty
      }

      let body: unknown;
      try {
        body = JSON.parse(bodyText);
      } catch {
        // empty
      }

      const res = await apiEngine.invokeApi({
        providerId: selectedProvider.id,
        endpointId: selectedEndpoint.id,
        queryParams,
        body,
        sandboxResponse: isSandbox,
        callerId: 'studio_user',
        purpose: 'Interactive Console Execution',
      });

      setInvocationResponse(res);
      refreshRegistry();
    } catch (err) {
      setInvocationError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsInvoking(false);
    }
  };

  // Run Intelligent Provider Selector
  const handleRunSelector = async () => {
    setIsSelecting(true);
    try {
      const result = await apiEngine.discoverAndSelectProvider({
        requiredCapabilities: [selectionIntent],
        maxAcceptableLatencyMs: 500,
      });
      setSelectionResult(result);
      setSelectedProvider(result.selectedProvider);
      setSelectedEndpoint(result.selectedEndpoint);
    } catch (err) {
      setInvocationError(`Selection failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSelecting(false);
    }
  };

  // Flush Offline Queue
  const handleFlushQueue = async () => {
    try {
      await apiEngine.flushOfflineQueue();
      refreshRegistry();
    } catch (err) {
      setInvocationError(err instanceof Error ? err.message : String(err));
    }
  };

  const getCategoryIcon = (category: ApiCategory) => {
    switch (category) {
      case 'ai_models':
        return <Cpu className="w-4 h-4 text-purple-600" />;
      case 'search':
        return <Search className="w-4 h-4 text-blue-600" />;
      case 'weather':
        return <CloudSun className="w-4 h-4 text-amber-600" />;
      case 'maps_geo':
        return <MapPin className="w-4 h-4 text-emerald-600" />;
      case 'finance':
        return <TrendingUp className="w-4 h-4 text-teal-600" />;
      case 'developer_build':
        return <Code2 className="w-4 h-4 text-indigo-600" />;
      case 'knowledge_science':
        return <BookOpen className="w-4 h-4 text-rose-600" />;
      default:
        return <Globe className="w-4 h-4 text-stone-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/15 dark:bg-indigo-950/60 border border-indigo-600/30 dark:border-indigo-800 flex items-center justify-center text-indigo-700 dark:text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base font-semibold text-stone-900 dark:text-stone-100">Universal API Integration Engine</h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-500/15 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 rounded">
                  Layer 20 · Phase 17
                </span>
                <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3 mr-0.5 inline" /> Zero Key Leakage
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Provider-agnostic REST, GraphQL & WebSocket adapters with multi-criteria selection, rate limits, and audit logs.
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center space-x-3 text-xs text-stone-700 dark:text-stone-300">
            <div className="bg-stone-200 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 px-2.5 py-1.5 rounded-lg flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
              <span><strong>{providers.length}</strong> Registered APIs</span>
            </div>
            <div className="bg-stone-200 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 px-2.5 py-1.5 rounded-lg flex items-center space-x-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span><strong>{cacheSize}</strong> Cached Responses</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: API Directory & Intelligent Selector */}
        <div className="lg:col-span-4 space-y-4">
          {/* Intelligent Selection Card */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 shadow-sm space-y-3">
            <h2 className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Intelligent API Selector</span>
            </h2>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Evaluates capabilities, latency profiles, reliability history, and quota constraints.
            </p>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={selectionIntent}
                onChange={(e) => setSelectionIntent(e.target.value)}
                placeholder="e.g. search, weather_forecast, code_generation"
                className="flex-1 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg p-2 outline-none focus:ring-1 focus:ring-stone-700"
              />
              <button
                onClick={handleRunSelector}
                disabled={isSelecting}
                className="px-3 py-2 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 text-xs font-medium rounded-lg flex items-center space-x-1 transition-colors disabled:opacity-50"
              >
                {isSelecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-purple-400 dark:text-purple-600" />}
                <span>Match</span>
              </button>
            </div>

            {selectionResult && (
              <div className="p-2.5 bg-purple-500/10 dark:bg-purple-950/40 border border-purple-500/30 dark:border-purple-800 rounded-lg text-xs space-y-1">
                <div className="flex items-center justify-between text-purple-950 dark:text-purple-200 font-semibold">
                  <span>Selected: {selectionResult.selectedProvider.name}</span>
                  <span>{Math.round(selectionResult.confidenceScore * 100)}% Match</span>
                </div>
                <p className="text-[11px] text-purple-900/90 dark:text-purple-300/90">{selectionResult.selectionRationale}</p>
              </div>
            )}
          </div>

          {/* Directory & Filter */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center space-x-1.5">
                <Globe className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                <span>Authorized API Registry</span>
              </h2>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">No artificial limits</span>
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as ApiCategory | 'all')}
              className="w-full text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg p-2 outline-none focus:ring-1 focus:ring-stone-700"
            >
              <option value="all">All Categories ({providers.length})</option>
              <option value="ai_models">AI & Neural Models</option>
              <option value="search">Search & Web Discovery</option>
              <option value="weather">Weather & Climate Telemetry</option>
              <option value="maps_geo">Maps, Geocoding & POIs</option>
              <option value="finance">Finance & Equity Markets</option>
              <option value="developer_build">Developer & Build Platforms</option>
              <option value="knowledge_science">Scientific & arXiv Corpus</option>
            </select>

            {/* Provider List */}
            <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
              {providers.map((p) => {
                const isSelected = selectedProvider?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProvider(p)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                        : 'bg-stone-300/55 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {getCategoryIcon(p.category)}
                        <span className="text-xs font-semibold">{p.name}</span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-semibold rounded ${
                          isSelected
                            ? 'bg-stone-800 dark:bg-stone-200 text-stone-200 dark:text-stone-900'
                            : p.healthStatus === 'healthy'
                            ? 'bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {p.healthStatus}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 mt-1 text-[10px] opacity-80">
                      <span>{p.protocol}</span>
                      <span>·</span>
                      <span>{p.latencyP95Ms}ms P95</span>
                      <span>·</span>
                      <span>{(p.reliabilityScore * 100).toFixed(0)}% uptime</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Console, Health, Queue, and Audit */}
        <div className="lg:col-span-8 space-y-4">
          {/* Surface Tab Bar */}
          <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-2 shadow-sm flex items-center justify-between">
            <div className="flex items-center space-x-1 overflow-x-auto">
              <button
                onClick={() => setActiveTab('discovery')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'discovery'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-amber-300" />
                <span>Discovery & Onboarding (Layer 23)</span>
              </button>
              <button
                onClick={() => setActiveTab('console')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'console' ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' : 'text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Invocation Console</span>
              </button>
              <button
                onClick={() => setActiveTab('health_limits')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'health_limits' ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' : 'text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Limits & Circuit Breaker</span>
              </button>
              <button
                onClick={() => setActiveTab('queue')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'queue' ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' : 'text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline Queue ({queuedRequests.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('audit')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
                  activeTab === 'audit' ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' : 'text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>SHA-256 Audit Trail</span>
              </button>
            </div>

            {selectedProvider && (
              <span className="text-[11px] text-stone-600 dark:text-stone-400 font-mono hidden sm:inline pl-2">
                {selectedProvider.protocol} · {selectedProvider.baseUrl.slice(0, 32)}
              </span>
            )}
          </div>

          {invocationError && (
            <div className="p-3 bg-rose-500/15 dark:bg-rose-950/50 border border-rose-600/30 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{invocationError}</span>
            </div>
          )}

          {/* 0. Discovery & Onboarding Tab (Layer 23) */}
          {activeTab === 'discovery' && (
            <ApiDiscoveryTab
              apiEngine={apiEngine}
              onRefreshRegistry={refreshRegistry}
            />
          )}

          {/* 1. Invocation Console Tab */}
          {activeTab === 'console' && selectedProvider && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
              {/* Provider Metadata Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-stone-300 dark:border-stone-800 gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">{selectedProvider.name}</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">{selectedProvider.description}</p>
                </div>
                <div className="flex items-center space-x-2 text-[11px]">
                  <span className="px-2 py-0.5 bg-stone-300/75 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded text-stone-800 dark:text-stone-300 font-mono">
                    Auth: {selectedProvider.authMethod}
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-500/15 dark:bg-emerald-950/50 border border-emerald-600/30 dark:border-emerald-800 rounded text-emerald-800 dark:text-emerald-300 font-mono flex items-center space-x-1">
                    <Key className="w-3 h-3" />
                    <span>sk-••••••••a9b2</span>
                  </span>
                </div>
              </div>

              {/* Endpoint Selector */}
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Target Endpoint</label>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1.5 text-xs font-bold font-mono bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 rounded">
                    {selectedEndpoint?.method || 'GET'}
                  </span>
                  <select
                    value={selectedEndpoint?.id}
                    onChange={(e) => {
                      const ep = selectedProvider.endpoints.find((end) => end.id === e.target.value);
                      if (ep) setSelectedEndpoint(ep);
                    }}
                    className="flex-1 text-xs font-mono bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg p-2 outline-none"
                  >
                    {selectedProvider.endpoints.map((end) => (
                      <option key={end.id} value={end.id}>
                        {end.path} — {end.description}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Query Params Input */}
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Query Parameters (JSON)</label>
                <input
                  type="text"
                  value={queryParamsText}
                  onChange={(e) => setQueryParamsText(e.target.value)}
                  className="w-full text-xs font-mono bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg p-2 outline-none"
                />
              </div>

              {/* Body Input if POST/PUT */}
              {selectedEndpoint?.method !== 'GET' && (
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Request Body (JSON)</label>
                  <textarea
                    rows={3}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    className="w-full text-xs font-mono bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg p-2 outline-none resize-none"
                  />
                </div>
              )}

              {/* Actions & Sandbox Toggle */}
              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center space-x-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSandbox}
                    onChange={(e) => setIsSandbox(e.target.checked)}
                    className="rounded text-stone-900 focus:ring-stone-900"
                  />
                  <span className="flex items-center space-x-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Sandbox & Quarantine Untrusted Responses</span>
                  </span>
                </label>

                <button
                  onClick={handleInvoke}
                  disabled={isInvoking}
                  className="px-4 py-2 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition-colors disabled:opacity-50"
                >
                  {isInvoking ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{isInvoking ? 'Executing...' : 'Dispatch API Request'}</span>
                </button>
              </div>

              {/* Execution Result */}
              {invocationResponse && (
                <div className="space-y-2 pt-3 border-t border-stone-300 dark:border-stone-800">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center space-x-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>HTTP {invocationResponse.statusCode}</span>
                      </span>
                      <span className="text-stone-500">·</span>
                      <span className="text-stone-600 dark:text-stone-400 font-mono">{invocationResponse.latencyMs}ms latency</span>
                      {invocationResponse.fromCache && (
                        <span className="px-2 py-0.5 text-[10px] bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-medium rounded">
                          Cached
                        </span>
                      )}
                      {invocationResponse.sandboxed && (
                        <span className="px-2 py-0.5 text-[10px] bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-medium rounded">
                          Sandboxed
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-stone-600 dark:text-stone-400">{invocationResponse.provenanceId}</span>
                  </div>

                  <pre className="text-[11px] font-mono bg-[#111111] text-stone-100 p-3.5 rounded-lg overflow-x-auto max-h-[260px] leading-relaxed border border-stone-800">
                    {JSON.stringify(invocationResponse.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* 2. Limits & Circuit Breaker Tab */}
          {activeTab === 'health_limits' && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Token-Bucket Rate Limits & Circuit Breaker States</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {providers.map((p) => (
                  <div key={p.id} className="border border-stone-400/50 dark:border-stone-700 rounded-lg p-3 bg-stone-300/55 dark:bg-[#181818] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">{p.name}</span>
                      <span className="px-2 py-0.5 text-[9px] font-semibold bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded">
                        Circuit: CLOSED (Healthy)
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-stone-700 dark:text-stone-300">
                      <div className="flex justify-between text-[11px]">
                        <span>Minute Rate Limit</span>
                        <span>{p.limits.currentMinuteUsed} / {p.limits.requestsPerMinute} RPM</span>
                      </div>
                      <div className="w-full bg-stone-300 dark:bg-stone-800 rounded-full h-1.5">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, (p.limits.currentMinuteUsed / p.limits.requestsPerMinute) * 100)}%` }}
                        />
                      </div>

                      <div className="flex justify-between text-[11px] pt-1">
                        <span>Daily Quota</span>
                        <span>{p.limits.currentDayUsed} / {p.limits.requestsPerDay} RPD</span>
                      </div>
                      <div className="w-full bg-stone-300 dark:bg-stone-800 rounded-full h-1.5">
                        <div
                          className="bg-emerald-600 h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, (p.limits.currentDayUsed / p.limits.requestsPerDay) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Offline Queue Tab */}
          {activeTab === 'queue' && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Queued Offline Operations</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Operations waiting for network reconnection; executes safely in priority order.
                  </p>
                </div>
                <button
                  onClick={handleFlushQueue}
                  disabled={queuedRequests.length === 0}
                  className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 text-xs font-medium rounded-lg flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Flush Queue</span>
                </button>
              </div>

              {queuedRequests.length === 0 ? (
                <div className="p-8 text-center text-stone-600 dark:text-stone-400 text-xs">
                  No requests currently queued. All systems operating with live connectivity.
                </div>
              ) : (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {queuedRequests.map((q: any) => (
                    <div key={q.id} className="p-3 bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 rounded-lg flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">{q.request?.providerId}</span>
                        <span className="text-stone-600 dark:text-stone-400 ml-2">Endpoint: {q.request?.endpointId}</span>
                      </div>
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 rounded">
                        {q.priority} priority
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. Cryptographic Audit Log Tab */}
          {activeTab === 'audit' && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Tamper-Evident SHA-256 Chained Audit Trail</h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">{auditLogs.length} logged calls</span>
              </div>

              <div className="overflow-x-auto border border-stone-300 dark:border-stone-800 rounded-lg max-h-[360px]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-stone-300/75 dark:bg-[#111111] border-b border-stone-300 dark:border-stone-800 text-stone-700 dark:text-stone-300 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold text-[10px] uppercase">Timestamp</th>
                      <th className="py-2.5 px-3 font-semibold text-[10px] uppercase">Provider</th>
                      <th className="py-2.5 px-3 font-semibold text-[10px] uppercase">Endpoint</th>
                      <th className="py-2.5 px-3 font-semibold text-[10px] uppercase">Status</th>
                      <th className="py-2.5 px-3 font-semibold text-[10px] uppercase">Latency</th>
                      <th className="py-2.5 px-3 font-semibold text-[10px] uppercase">Provenance Hash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-300/70 dark:divide-stone-800 text-stone-800 dark:text-stone-200 font-mono text-[11px]">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-stone-300/50 dark:hover:bg-stone-800/40 transition-colors">
                        <td className="py-2 px-3 text-stone-600 dark:text-stone-400">{new Date(log.timestamp).toLocaleTimeString()}</td>
                        <td className="py-2 px-3 font-semibold text-stone-900 dark:text-stone-100">{log.providerId}</td>
                        <td className="py-2 px-3">{log.endpointId}</td>
                        <td className="py-2 px-3">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${log.success ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-800 dark:text-rose-300'}`}>
                            {log.statusCode}
                          </span>
                        </td>
                        <td className="py-2 px-3">{log.latencyMs}ms</td>
                        <td className="py-2 px-3 text-[10px] text-stone-600 dark:text-stone-400 truncate max-w-[140px]">{log.provenanceHash}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
