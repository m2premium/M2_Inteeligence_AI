/**
 * Layer 04: Knowledge & Research Studio (Phase 4 Component)
 * Interactive dashboard for the complete 11-stage research lifecycle:
 * REQUEST -> SOURCE DISCOVERY -> RETRIEVE -> EXTRACT -> INDEX -> ANALYZE
 * -> CROSS-CHECK -> VERIFY -> STORE -> RETRIEVE KNOWLEDGE -> CITE/TRACE
 *
 * Enforces:
 * - Multi-source provider abstraction
 * - Authorized web connectors with robots.txt, rate limits, and paywall guards
 * - Local document ingestion and chunking with token overlap
 * - Hybrid lexical + dense vector search
 * - Epistemic verification badges (VERIFIED, SOURCE_SUPPORTED, USER_PROVIDED, AI_GENERATED, UNVERIFIED)
 * - Cross-source fact comparison and prominent contradiction exposure
 * - Cryptographic SHA-256 source provenance and bibliographies
 * - Offline caching and online synchronization architecture
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  FileText,
  Shield,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Layers,
  Database,
  ArrowRight,
  Globe,
  Hash,
  Clock,
  History,
  RefreshCw,
  Wifi,
  WifiOff,
  ExternalLink,
  Split,
  Tag,
  Calendar,
  Sparkles,
  Loader2,
  FileCheck,
  GraduationCap,
  ShieldCheck,
  Server,
} from 'lucide-react';
import { UniversalAcademyPanel } from './UniversalAcademyPanel.js';
import { HumanityAutonomyPanel } from './HumanityAutonomyPanel.js';
import { HybridProvidersPanel } from './HybridProvidersPanel.js';
import { GlobalKnowledgePanel } from './GlobalKnowledgePanel.js';
import type {
  IKnowledgeResearchEngine,
  InformationVerificationStatus,
  ResearchLifecycleStage,
  ResearchSessionState,
  SearchResultItem,
  SourceCredibilityTier,
} from '../core/contracts/layers.js';
import { useModuleSubTab } from '../core/navigation/useBackNavigation.js';

interface KnowledgeStudioProps {
  knowledgeEngine: IKnowledgeResearchEngine;
}

const LIFECYCLE_STAGES: { id: ResearchLifecycleStage; label: string; short: string }[] = [
  { id: 'REQUEST', label: '1. Request', short: 'Req' },
  { id: 'SOURCE_DISCOVERY', label: '2. Discovery', short: 'Disc' },
  { id: 'RETRIEVE', label: '3. Retrieve', short: 'Ret' },
  { id: 'EXTRACT', label: '4. Extract', short: 'Ext' },
  { id: 'INDEX', label: '5. Index', short: 'Idx' },
  { id: 'ANALYZE', label: '6. Analyze', short: 'Anl' },
  { id: 'CROSS_CHECK', label: '7. Cross-Check', short: 'Cross' },
  { id: 'VERIFY', label: '8. Verify', short: 'Ver' },
  { id: 'STORE', label: '9. Store', short: 'Store' },
  { id: 'RETRIEVE_KNOWLEDGE', label: '10. Knowledge RAG', short: 'RAG' },
  { id: 'CITE_TRACE', label: '11. Cite & Trace', short: 'Cite' },
];

export const KnowledgeStudio: React.FC<KnowledgeStudioProps> = ({ knowledgeEngine }) => {
  const [activeSubTab, setActiveSubTab] = useModuleSubTab<
    | 'global_knowledge'
    | 'lifecycle'
    | 'academy'
    | 'humanity_autonomy'
    | 'providers_updates'
    | 'providers'
    | 'ingestion'
    | 'search'
    | 'facts_conflicts'
    | 'graph'
    | 'cache_sync'
  >('knowledge', 'global_knowledge');

  // --- Research Lifecycle State ---
  const [queryInput, setQueryInput] = useState('Quantum Fault-Tolerant Surface Codes & Operating Temperature');
  const [isResearching, setIsResearching] = useState(false);
  const [activeSession, setActiveSession] = useState<ResearchSessionState | null>(null);
  const [allSessions, setAllSessions] = useState<readonly ResearchSessionState[]>([]);

  // --- Connector Policy Tester State ---
  const [testUrl, setTestUrl] = useState('https://arxiv.org/abs/2401.08992');
  const [connectorResult, setConnectorResult] = useState<string | null>(null);

  // --- Ingestion Sandbox State ---
  const [ingestFilename, setIngestFilename] = useState('quantum_benchmark_notes.md');
  const [ingestContent, setIngestContent] = useState(
    '# Laboratory Measurements\n\nCryogenic microwave testing revealed that superconducting qubits operate at 25 millikelvin under heavy RF drive pulses.\n\nTopological braiding error rates remain below 1.0% physical error threshold.'
  );
  const [ingestStatus, setIngestStatus] = useState<string | null>(null);

  // --- Hybrid Search State ---
  const [searchQuery, setSearchQuery] = useState('quantum');
  const [semanticWeight, setSemanticWeight] = useState(0.5);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // --- Cache & Sync State ---
  const [isOnline, setIsOnline] = useState(true);
  const [cacheStats, setCacheStats] = useState({ totalItems: 0, offlineAvailableCount: 0, estimatedBytes: 0 });

  useEffect(() => {
    refreshSessionList();
    refreshCacheStats();
  }, [knowledgeEngine]);

  const refreshSessionList = () => {
    const list = knowledgeEngine.getSessionManager().listSessions();
    setAllSessions(list);
    if (list.length > 0 && !activeSession) {
      setActiveSession(list[0]);
    }
  };

  const refreshCacheStats = () => {
    setCacheStats(knowledgeEngine.getKnowledgeCache().getCacheStats());
    setIsOnline(knowledgeEngine.getSyncManager().isOnline());
  };

  const runResearchDirective = async () => {
    if (!queryInput.trim()) return;
    setIsResearching(true);
    try {
      const session = await knowledgeEngine.executeResearchDirective(queryInput.trim(), {
        researchGoal: `Multi-source investigation and epistemic cross-checking for: ${queryInput.trim()}`,
        maxSources: 4,
        requireMultiSourceCrossCheck: true,
      });
      setActiveSession(session);
      refreshSessionList();
      refreshCacheStats();
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsResearching(false);
    }
  };

  const handleTestConnector = async (url: string) => {
    const connector = knowledgeEngine.getSourceConnector();
    const isRobots = await connector.checkRobotsAllowed(url);
    const fetchRes = await connector.fetchAuthorizedContent(url);

    setConnectorResult(
      JSON.stringify(
        {
          url,
          robotsAllowed: isRobots,
          fetchSuccess: fetchRes.success,
          statusCode: fetchRes.statusCode,
          contentHash: fetchRes.contentHashSha256 || 'none',
          error: fetchRes.error || null,
        },
        null,
        2
      )
    );
  };

  const handleIngestDocument = async () => {
    try {
      const parser = knowledgeEngine.getDocumentParser();
      const parsed = await parser.parse(ingestContent, 'text/markdown', {
        documentId: `doc-${Date.now()}`,
        title: ingestFilename,
        sourceUrl: `file://local/${ingestFilename}`,
        chunkSize: 150,
        chunkOverlap: 30,
      });

      await knowledgeEngine.getKnowledgeIndex().indexDocument(parsed, 'USER_SUPPLIED_DOCUMENT');
      knowledgeEngine.getVersioning().createVersionSnapshot(parsed, 'Ingested via Knowledge Studio Sandbox');

      setIngestStatus(
        `Successfully parsed and indexed "${ingestFilename}". Created ${parsed.chunks.length} chunks. Content SHA256: ${parsed.contentHashSha256.slice(0, 16)}...`
      );
      refreshCacheStats();
    } catch (err: any) {
      setIngestStatus(`Ingestion failed: ${err.message}`);
    }
  };

  const handleExecuteHybridSearch = async () => {
    const res = await knowledgeEngine.getKnowledgeIndex().searchHybrid(searchQuery, {
      limit: 5,
      semanticWeight,
    });
    setSearchResults(res as any[]);
  };

  const toggleOnlineMode = () => {
    const newStatus = !isOnline;
    knowledgeEngine.getSyncManager().setOnline(newStatus);
    setIsOnline(newStatus);
  };

  const renderStatusBadge = (status: InformationVerificationStatus) => {
    switch (status) {
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 mr-1" /> VERIFIED
          </span>
        );
      case 'SOURCE_SUPPORTED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-600/30 dark:border-blue-800">
            <BookOpen className="w-3 h-3 mr-1" /> SOURCE-SUPPORTED
          </span>
        );
      case 'USER_PROVIDED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-500/15 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-600/30 dark:border-purple-800">
            <Tag className="w-3 h-3 mr-1" /> USER-PROVIDED
          </span>
        );
      case 'AI_GENERATED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-600/30 dark:border-amber-800">
            <Sparkles className="w-3 h-3 mr-1" /> AI-GENERATED
          </span>
        );
      case 'UNVERIFIED':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-300/75 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-400/50 dark:border-stone-700">
            <AlertTriangle className="w-3 h-3 mr-1 text-stone-600 dark:text-stone-400" /> UNVERIFIED
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-stone-300/75 dark:bg-[#111111] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-mono">
                Layer 04
              </span>
              <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                M2 Knowledge & Research Engine
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">
                Phase 4 Certified
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
              Model-agnostic autonomous research lifecycle with multi-source provider abstraction, robots.txt authorization, cross-source contradiction detection, and cryptographic citation provenance.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center space-x-3 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-stone-200 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200 flex items-center space-x-1.5">
              <Database className="w-4 h-4 text-stone-600 dark:text-stone-400" />
              <span>Records: <strong className="text-stone-900 dark:text-stone-100">{knowledgeEngine.getKnowledgeIndex().getAllRecords().length}</strong></span>
            </div>

            <button
              onClick={toggleOnlineMode}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 font-medium transition-colors ${
                isOnline
                  ? 'bg-emerald-500/15 dark:bg-emerald-950/60 border-emerald-600/30 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-500/15 dark:bg-amber-950/40 border-amber-500/50 dark:border-amber-700 text-amber-800 dark:text-amber-300'
              }`}
            >
              {isOnline ? <Wifi className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> : <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-400" />}
              <span>{isOnline ? 'Online Mode' : 'Offline Mode (Cached)'}</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex overflow-x-auto no-scrollbar space-x-1 border-b border-stone-400/50 dark:border-stone-800 mt-6 pt-2 text-xs font-medium">
          <button
            onClick={() => setActiveSubTab('global_knowledge')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'global_knowledge'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Global Knowledge (40+)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('lifecycle')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'lifecycle'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Research Lifecycle</span>
          </button>

          <button
            onClick={() => setActiveSubTab('providers')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'providers'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Search Providers & Connectors</span>
          </button>

          <button
            onClick={() => setActiveSubTab('ingestion')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'ingestion'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Local Ingestion & Chunking</span>
          </button>

          <button
            onClick={() => setActiveSubTab('search')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'search'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Hybrid Sparse/Dense Search</span>
          </button>

          <button
            onClick={() => setActiveSubTab('facts_conflicts')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'facts_conflicts'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Facts & Contradiction Detection</span>
          </button>

          <button
            onClick={() => setActiveSubTab('graph')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'graph'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Knowledge Graph & Provenance</span>
          </button>

          <button
            onClick={() => setActiveSubTab('cache_sync')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'cache_sync'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Cache & Versioning</span>
          </button>

          <button
            onClick={() => setActiveSubTab('academy')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'academy'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Universal Academy</span>
          </button>

          <button
            onClick={() => setActiveSubTab('humanity_autonomy')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'humanity_autonomy'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Humanity Shield & Autonomy</span>
          </button>

          <button
            onClick={() => setActiveSubTab('providers_updates')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'providers_updates'
                ? 'border-stone-900 dark:border-stone-100 text-stone-900 dark:text-stone-100 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Hybrid Providers & Safe Updates</span>
          </button>
        </div>
      </div>

      {/* TAB 0: GLOBAL KNOWLEDGE & INTELLIGENCE SYSTEM v1.0.0 */}
      {activeSubTab === 'global_knowledge' && <GlobalKnowledgePanel />}

      {/* TAB 1: 11-Stage Research Lifecycle Runner */}
      {activeSubTab === 'lifecycle' && (
        <div className="space-y-6">
          {/* Query Bar */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
            <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100">
              Execute Controlled Research Directive:
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Enter research topic (e.g., Quantum Fault-Tolerant Surface Codes)..."
                className="flex-1 px-3.5 py-2 text-xs border border-stone-400/60 dark:border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-600 bg-stone-300/55 dark:bg-[#181818] text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400"
              />
              <button
                onClick={runResearchDirective}
                disabled={isResearching || !queryInput.trim()}
                className="px-5 py-2 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
              >
                {isResearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Executing 11 Stages...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Launch Research</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 11-Stage Stepper Track */}
          {activeSession && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  11-Stage Research State Machine
                </span>
                <span className="text-[11px] font-mono text-stone-600 dark:text-stone-400">
                  Session ID: {activeSession.sessionId}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
                {LIFECYCLE_STAGES.map((st, idx) => {
                  const stepDone = activeSession.stepHistory.some((s) => s.stage === st.id);
                  const isCurrent = activeSession.currentStage === st.id;

                  return (
                    <div
                      key={st.id}
                      className={`p-2 rounded-lg border text-center transition-all ${
                        isCurrent
                          ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 ring-2 ring-stone-900/20 dark:ring-stone-100/20 shadow-xs'
                          : stepDone
                          ? 'bg-emerald-500/15 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-800'
                          : 'bg-stone-300/55 dark:bg-[#181818] text-stone-600 dark:text-stone-400 border-stone-400/50 dark:border-stone-800'
                      }`}
                    >
                      <div className="text-[10px] font-mono font-semibold">Stage {idx + 1}</div>
                      <div className="text-xs font-bold truncate mt-0.5">{st.short}</div>
                      <div className="text-[9px] mt-1 opacity-80">
                        {stepDone ? '✓ Verified' : isCurrent ? 'Running...' : 'Pending'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Research Results Display */}
          {activeSession && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Executive Summary & Facts */}
              <div className="lg:col-span-2 space-y-6">
                {/* Contradiction Alert (Exposed prominently!) */}
                {activeSession.contradictionsFound.length > 0 && (
                  <div className="bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/50 dark:border-amber-700 rounded-xl p-5 space-y-3">
                    <div className="flex items-center space-x-2 text-amber-950 dark:text-amber-200 font-bold text-sm">
                      <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400" />
                      <span>CRITICAL INVARIANT: Cross-Source Contradiction Exposed</span>
                    </div>
                    <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
                      The engine detected <strong>{activeSession.contradictionsFound.length} conflicting claim(s)</strong> across independent sources. In accordance with epistemic integrity rules, the discrepancy is exposed rather than silently chosen:
                    </p>
                    <div className="space-y-2 mt-2">
                      {activeSession.contradictionsFound.map((contra) => (
                        <div
                          key={contra.contradictionId}
                          className="bg-stone-200/90 dark:bg-[#141414] p-3 rounded-lg border border-amber-500/40 dark:border-amber-800 text-xs space-y-1.5"
                        >
                          <div className="font-semibold text-amber-950 dark:text-amber-200">Topic: {contra.topic}</div>
                          <div className="text-stone-800 dark:text-stone-200">
                            <strong>Claim A:</strong> "{contra.claimA.assertion}" <span className="text-[10px] text-stone-600 dark:text-stone-400">({contra.claimA.sourceTitle} - {contra.claimA.sourceTier})</span>
                          </div>
                          <div className="text-stone-800 dark:text-stone-200">
                            <strong>Claim B:</strong> "{contra.claimB.assertion}" <span className="text-[10px] text-stone-600 dark:text-stone-400">({contra.claimB.sourceTitle} - {contra.claimB.sourceTier})</span>
                          </div>
                          <div className="text-[11px] text-amber-900 dark:text-amber-300 italic pt-1 border-t border-amber-500/30 dark:border-amber-800/60">
                            Resolution Status: Discrepancy logged. Both claims preserved with provenance headers.
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Synthesized Briefing */}
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                      <FileCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>Synthesized Executive Research Briefing</span>
                    </h3>
                    <span className="text-[11px] font-mono text-stone-600 dark:text-stone-400">
                      Markdown / APA Grounded
                    </span>
                  </div>

                  <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed space-y-3">
                    <pre className="whitespace-pre-wrap font-sans text-xs bg-stone-300/55 dark:bg-[#181818] p-4 rounded-lg border border-stone-400/50 dark:border-stone-700 text-stone-900 dark:text-stone-100 leading-relaxed">
                      {activeSession.synthesizedBriefing || 'Generating executive briefing...'}
                    </pre>
                  </div>
                </div>

                {/* Extracted Structured Claims */}
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      Extracted Fact Claims ({activeSession.extractedFacts.length})
                    </h3>
                    <span className="text-[11px] text-stone-600 dark:text-stone-400">Multi-source verified knowledge</span>
                  </div>

                  <div className="space-y-2">
                    {activeSession.extractedFacts.map((f) => (
                      <div
                        key={f.claimId}
                        className="p-3 rounded-lg border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-stone-900 dark:text-stone-100">
                            {f.subject} <span className="font-mono text-stone-600 dark:text-stone-400 font-normal">[{f.predicate}]</span> {f.objectValue}
                          </div>
                          <div className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">
                            Source: {f.sourceTitle} · Tier: {f.sourceTier}
                          </div>
                        </div>
                        <div>
                          {renderStatusBadge(
                            f.sourceTier === 'PEER_REVIEWED_ACADEMIC' || f.sourceTier === 'OFFICIAL_DOCUMENTATION'
                              ? 'SOURCE_SUPPORTED'
                              : 'UNVERIFIED'
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Col: Discovered Sources & Citations */}
              <div className="space-y-6">
                {/* Discovered Sources with SHA-256 Checksums */}
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
                  <h3 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center space-x-1.5">
                    <Globe className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                    <span>Discovered Sources ({activeSession.discoveredSources.length})</span>
                  </h3>

                  <div className="space-y-2.5">
                    {activeSession.discoveredSources.map((s) => (
                      <div
                        key={s.id}
                        className="p-3 rounded-lg border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] text-xs space-y-1.5 hover:border-stone-500 dark:hover:border-stone-500 transition-colors"
                      >
                        <div className="font-semibold text-stone-900 dark:text-stone-100 leading-snug">{s.title}</div>
                        <div className="text-[10px] font-mono text-stone-600 dark:text-stone-400 truncate">{s.url}</div>
                        <div className="flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400 pt-1 border-t border-stone-400/40 dark:border-stone-700">
                          <span className="font-medium text-stone-800 dark:text-stone-200">{s.sourceTier}</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {(s.reliabilityScore * 100).toFixed(0)}% Reliable
                          </span>
                        </div>
                        {s.contentHashSha256 && (
                          <div className="text-[9px] font-mono text-stone-600 dark:text-stone-400 truncate">
                            SHA256: {s.contentHashSha256}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Provenance Citations */}
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 shadow-sm space-y-3">
                  <h3 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center space-x-1.5">
                    <Hash className="w-4 h-4 text-stone-600 dark:text-stone-400" />
                    <span>Generated Provenance Citations ({activeSession.citationsGenerated.length})</span>
                  </h3>

                  <div className="space-y-2">
                    {activeSession.citationsGenerated.slice(0, 5).map((c) => (
                      <div
                        key={c.citationId}
                        className="p-2.5 rounded-lg border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] text-[11px] space-y-1"
                      >
                        <div className="font-semibold text-stone-900 dark:text-stone-100">
                          [{c.citationId}] {c.sourceTitle}
                        </div>
                        <div className="text-[10px] text-stone-600 dark:text-stone-400">
                          Retrieved: {new Date(c.retrievalTimestamp).toLocaleTimeString()}
                        </div>
                        <div className="text-[9px] font-mono text-stone-600 dark:text-stone-400 truncate">
                          Hash: {c.contentHashSha256.slice(0, 16)}...
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Search Providers & Connector Access Policy */}
      {activeSubTab === 'providers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Provider Registry */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Registered Search Provider Adapters
              </h3>
              <span className="text-xs font-mono text-stone-600 dark:text-stone-400">
                {knowledgeEngine.getSearchProviderRegistry().listProviders().length} Active Adapters
              </span>
            </div>

            <div className="space-y-3">
              {knowledgeEngine.getSearchProviderRegistry().listProviders().map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900 dark:text-stone-100">{p.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 dark:border-emerald-800">
                      {p.enabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </div>
                  <p className="text-stone-700 dark:text-stone-300 text-[11px] leading-relaxed">{p.description}</p>
                  <div className="flex flex-wrap gap-2 text-[10px] text-stone-700 dark:text-stone-300 pt-1">
                    <span className="bg-stone-200 dark:bg-[#141414] px-2 py-0.5 rounded border border-stone-400/50 dark:border-stone-700">Tier: <strong>{p.defaultTier}</strong></span>
                    <span className="bg-stone-200 dark:bg-[#141414] px-2 py-0.5 rounded border border-stone-400/50 dark:border-stone-700">Rate Limit: <strong>{p.rateLimitPerMinute}/min</strong></span>
                    <span className="bg-stone-200 dark:bg-[#141414] px-2 py-0.5 rounded border border-stone-400/50 dark:border-stone-700">Semantic: <strong>{p.supportsSemanticSearch ? 'Yes' : 'No'}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Authorized Connector Policy Tester */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Authorized Source Connector Policy Tester
              </h3>
              <span className="text-xs text-stone-600 dark:text-stone-400">Enforces robots.txt & paywall rules</span>
            </div>

            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              All external and internal requests pass through the authorized connector. The connector automatically parses <code className="bg-stone-300/75 dark:bg-stone-800 px-1 py-0.5 rounded font-mono text-stone-900 dark:text-stone-100">robots.txt</code>, enforces per-domain rate limits, and <strong>strictly refuses to bypass paywalls or authentication barriers</strong>.
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-stone-800 dark:text-stone-200">Test Target URL:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-600 font-mono"
                />
                <button
                  onClick={() => handleTestConnector(testUrl)}
                  className="px-4 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200"
                >
                  Verify Access
                </button>
              </div>

              {/* Sample Presets */}
              <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                <button
                  onClick={() => {
                    setTestUrl('https://arxiv.org/abs/2401.08992');
                    handleTestConnector('https://arxiv.org/abs/2401.08992');
                  }}
                  className="px-2 py-1 rounded bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                >
                  Allowed: arXiv.org
                </button>
                <button
                  onClick={() => {
                    setTestUrl('https://disallowed-site.org/private/doc');
                    handleTestConnector('https://disallowed-site.org/private/doc');
                  }}
                  className="px-2 py-1 rounded bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                >
                  Robots Disallow: disallowed-site.org
                </button>
                <button
                  onClick={() => {
                    setTestUrl('https://paywalled-news.example/premium/story');
                    handleTestConnector('https://paywalled-news.example/premium/story');
                  }}
                  className="px-2 py-1 rounded bg-stone-300/75 dark:bg-[#181818] hover:bg-stone-300 dark:hover:bg-stone-800 border border-stone-400/50 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                >
                  Paywall Block: paywalled-news.example
                </button>
              </div>

              {connectorResult && (
                <div className="mt-4">
                  <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">Connector Audit Log:</div>
                  <pre className="p-3 bg-[#111111] border border-stone-800 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto">
                    {connectorResult}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Local Ingestion & Chunking */}
      {activeSubTab === 'ingestion' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Local File Ingestion & Token Chunking Sandbox
            </h3>
            <span className="text-xs text-stone-600 dark:text-stone-400">MIME Parsing + Semantic Overlap + SHA256</span>
          </div>

          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
            Ingest local markdown, text, or structured JSON files. The parser extracts sections, estimates tokens, generates chunks with configurable overlap, and creates an immutable cryptographic SHA-256 hash.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">Filename:</label>
              <input
                type="text"
                value={ingestFilename}
                onChange={(e) => setIngestFilename(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">Source Tier:</label>
              <div className="text-xs py-1.5 px-3 bg-stone-300/60 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 rounded-lg text-stone-800 dark:text-stone-200 font-medium">
                USER_SUPPLIED_DOCUMENT (Trust Score ~0.70)
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">Document Content:</label>
            <textarea
              rows={6}
              value={ingestContent}
              onChange={(e) => setIngestContent(e.target.value)}
              className="w-full p-3 text-xs font-mono border border-stone-400/60 dark:border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-600 bg-stone-300/55 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
            />
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleIngestDocument}
              className="px-5 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
            >
              Parse, Chunk & Index Document
            </button>
          </div>

          {ingestStatus && (
            <div className="p-3 bg-emerald-500/15 dark:bg-emerald-950/60 border border-emerald-600/30 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-lg text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>{ingestStatus}</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Hybrid Sparse/Dense Search */}
      {activeSubTab === 'search' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Hybrid Sparse-Dense Search Console
            </h3>
            <span className="text-xs text-stone-600 dark:text-stone-400">BM25 Lexical + Cosine Vector Similarity</span>
          </div>

          <div className="space-y-3">
            <div className="flex gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search knowledge corpus..."
                className="flex-1 px-3.5 py-2 text-xs bg-stone-300/55 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-600"
              />
              <button
                onClick={handleExecuteHybridSearch}
                className="px-5 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200"
              >
                Execute Hybrid Search
              </button>
            </div>

            {/* Semantic Weight Slider */}
            <div className="p-4 bg-stone-300/55 dark:bg-[#181818] rounded-xl border border-stone-400/50 dark:border-stone-700 space-y-2">
              <div className="flex justify-between text-xs font-medium text-stone-800 dark:text-stone-200">
                <span>BM25 Keyword Frequency ({((1 - semanticWeight) * 100).toFixed(0)}%)</span>
                <span>Semantic Weight Balance</span>
                <span>Dense Vector Similarity ({(semanticWeight * 100).toFixed(0)}%)</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={semanticWeight}
                onChange={(e) => setSemanticWeight(parseFloat(e.target.value))}
                className="w-full accent-stone-900 dark:accent-stone-100 cursor-pointer"
              />
            </div>

            {/* Results list */}
            {searchResults.length > 0 && (
              <div className="space-y-3 mt-4">
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  Search Results ({searchResults.length} matches):
                </div>
                {searchResults.map((r, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] space-y-2 text-xs shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-900 dark:text-stone-100 text-sm">{r.record.title}</span>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-stone-300 dark:bg-stone-800 text-stone-800 dark:text-stone-200 font-mono font-semibold">
                          Score: {(r.combinedScore * 100).toFixed(1)}%
                        </span>
                        {renderStatusBadge(r.verificationStatus)}
                      </div>
                    </div>
                    <p className="text-stone-700 dark:text-stone-300 text-xs italic bg-stone-200/80 dark:bg-[#141414] p-2.5 rounded-lg border border-stone-400/40 dark:border-stone-800">
                      "{r.matchedSnippet}"
                    </p>
                    <div className="flex items-center space-x-4 text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                      <span>Source: {r.record.source}</span>
                      <span>·</span>
                      <span>Keyword: {(r.keywordScore * 100).toFixed(0)}%</span>
                      <span>·</span>
                      <span>Semantic: {(r.semanticScore * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Facts & Contradiction Detection */}
      {activeSubTab === 'facts_conflicts' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Cross-Source Fact Comparison & Contradiction Detection
            </h3>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Epistemic Honesty Guarantee
            </span>
          </div>

          <div className="p-4 rounded-xl bg-blue-500/15 dark:bg-blue-950/40 border border-blue-600/30 dark:border-blue-800 text-xs text-blue-950 dark:text-blue-200 leading-relaxed">
            <strong>Core Invariant:</strong> When independent sources contradict each other (e.g. numeric discrepancies such as 15 mK vs 25 mK, or direct semantic negations), the engine is strictly forbidden from silently picking one. It exposes the disagreement explicitly to the user with full source citations.
          </div>

          <div className="space-y-4">
            <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
              Demonstration Discrepancy Case: Operating Temperature Under RF Load
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 dark:text-stone-100">Source A: Tech News Industry Report</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-600/30 dark:border-blue-800">
                    REPUTABLE_NEWS_MEDIA
                  </span>
                </div>
                <p className="text-stone-800 dark:text-stone-200 italic">
                  "Quantum hardware operates at 15 millikelvin in commercial dilution refrigerators."
                </p>
                <div className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                  Reliability: 82% · Published: 2026-02-10
                </div>
              </div>

              <div className="p-4 rounded-xl border border-amber-500/50 dark:border-amber-700 bg-amber-500/10 dark:bg-amber-950/30 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 dark:text-stone-100">Source B: CryoLab Community Benchmark</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-500/15 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-600/30 dark:border-purple-800">
                    COMMUNITY_KNOWLEDGE_BASE
                  </span>
                </div>
                <p className="text-stone-800 dark:text-stone-200 italic">
                  "Laboratory measurements demonstrate mixing chamber operating temperature rises to 25 millikelvin under continuous RF drive."
                </p>
                <div className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                  Reliability: 68% · Published: 2026-02-14
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-amber-500/50 dark:border-amber-700 bg-amber-500/15 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-200 space-y-1.5">
              <div className="font-bold flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span>Exposed Discrepancy Report:</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                <strong>Conflict Type:</strong> Numeric Discrepancy (15 mK idling vs 25 mK active drive load). Both statements are preserved in the knowledge index with independent provenance hashes. Neither claim was discarded.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Knowledge Graph & Provenance */}
      {activeSubTab === 'graph' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Knowledge Graph & Entity Relations
            </h3>
            <span className="text-xs font-mono text-stone-600 dark:text-stone-400">
              {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().nodes.length} Nodes ·{' '}
              {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().edges.length} Edges
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Graph Nodes */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-stone-900 dark:text-stone-100">Indexed Graph Entities & Facts:</div>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().nodes.map((node) => (
                  <div
                    key={node.id}
                    className="p-3 rounded-lg border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100">{node.label}</div>
                      <div className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">ID: {node.id}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-stone-300 dark:bg-stone-800 text-stone-800 dark:text-stone-200 uppercase">
                      {node.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Graph Relations (Edges) */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-stone-900 dark:text-stone-100">Relational Semantics (Edges):</div>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().edges.map((edge) => (
                  <div
                    key={edge.id}
                    className="p-3 rounded-lg border border-stone-400/50 dark:border-stone-700 bg-stone-300/55 dark:bg-[#181818] text-xs space-y-1"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-stone-700 dark:text-stone-300 truncate">{edge.sourceNodeId}</span>
                      <ArrowRight className="w-3 h-3 text-stone-500 dark:text-stone-400 shrink-0" />
                      <span className="font-mono text-stone-700 dark:text-stone-300 truncate">{edge.targetNodeId}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-semibold uppercase ${
                        edge.relation === 'contradicts' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
                      }`}>
                        Relation: {edge.relation}
                      </span>
                      <span className="text-stone-600 dark:text-stone-400">Conf: {(edge.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: Offline Cache & Versioning */}
      {activeSubTab === 'cache_sync' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cache & Sync Status */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Offline Knowledge Cache & Online Sync
              </h3>
              <span className="text-xs text-stone-600 dark:text-stone-400">TTL & Storage Quota</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-center">
                <div className="text-lg font-bold text-stone-900 dark:text-stone-100">{cacheStats.totalItems}</div>
                <div className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">Total Cached Items</div>
              </div>
              <div className="p-3 rounded-lg bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-center">
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{cacheStats.offlineAvailableCount}</div>
                <div className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">Offline Available</div>
              </div>
              <div className="p-3 rounded-lg bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 text-center">
                <div className="text-lg font-bold text-stone-900 dark:text-stone-100">{(cacheStats.estimatedBytes / 1024).toFixed(1)} KB</div>
                <div className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">Estimated Payload</div>
              </div>
            </div>

            <div className="p-3 bg-stone-300/55 dark:bg-[#181818] rounded-lg border border-stone-400/50 dark:border-stone-700 text-xs space-y-2">
              <div className="font-semibold text-stone-900 dark:text-stone-100">Pending Online Sync Queue:</div>
              <div className="text-stone-600 dark:text-stone-400 text-[11px]">
                {knowledgeEngine.getSyncManager().getPendingSyncQueue().length} pending action(s) queued for synchronization.
              </div>
              <button
                onClick={async () => {
                  await knowledgeEngine.getSyncManager().synchronizeOnline();
                  refreshCacheStats();
                }}
                disabled={!isOnline}
                className="px-3 py-1.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50"
              >
                Trigger Online Synchronization
              </button>
            </div>
          </div>

          {/* Versioning & Schema Migration */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Knowledge Versioning & Rollback
              </h3>
              <span className="text-xs text-stone-600 dark:text-stone-400">Phase 1 Rollback Baseline</span>
            </div>

            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              Every document revision generates a cryptographically signed snapshot. If an ingested revision is corrupted or invalid, it can be immediately rolled back to any previous version.
            </p>

            <div className="p-4 rounded-xl bg-stone-300/55 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 space-y-3">
              <div className="text-xs font-bold text-stone-900 dark:text-stone-100">Architecture Spec Baseline History:</div>
              <div className="space-y-2">
                {knowledgeEngine.getVersioning().getVersionHistory('seed-foundation-spec').map((v) => (
                  <div
                    key={v.version}
                    className="p-2.5 rounded bg-stone-200 dark:bg-[#141414] border border-stone-400/50 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-200 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono font-bold text-stone-900 dark:text-stone-100">v{v.version}</span> - {v.changeSummary}
                    </div>
                    <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                      {new Date(v.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: UNIVERSAL KNOWLEDGE ACADEMY */}
      {activeSubTab === 'academy' && <UniversalAcademyPanel />}

      {/* TAB 9: HUMANITY SHIELD & SUPERVISED AUTONOMY */}
      {activeSubTab === 'humanity_autonomy' && <HumanityAutonomyPanel />}

      {/* TAB 10: HYBRID PROVIDERS & SAFE KNOWLEDGE UPDATES */}
      {activeSubTab === 'providers_updates' && <HybridProvidersPanel />}
    </div>
  );
};
