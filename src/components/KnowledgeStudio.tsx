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
} from 'lucide-react';
import type {
  IKnowledgeResearchEngine,
  InformationVerificationStatus,
  ResearchLifecycleStage,
  ResearchSessionState,
  SearchResultItem,
  SourceCredibilityTier,
} from '../core/contracts/layers.js';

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
  const [activeSubTab, setActiveSubTab] = useState<
    'lifecycle' | 'providers' | 'ingestion' | 'search' | 'facts_conflicts' | 'graph' | 'cache_sync'
  >('lifecycle');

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
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 mr-1" /> VERIFIED
          </span>
        );
      case 'SOURCE_SUPPORTED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 border border-blue-300">
            <BookOpen className="w-3 h-3 mr-1" /> SOURCE-SUPPORTED
          </span>
        );
      case 'USER_PROVIDED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800 border border-purple-300">
            <Tag className="w-3 h-3 mr-1" /> USER-PROVIDED
          </span>
        );
      case 'AI_GENERATED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            <Sparkles className="w-3 h-3 mr-1" /> AI-GENERATED
          </span>
        );
      case 'UNVERIFIED':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-700 border border-stone-300">
            <AlertTriangle className="w-3 h-3 mr-1 text-stone-500" /> UNVERIFIED
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-900 text-white font-mono">
                Layer 04
              </span>
              <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                M2 Knowledge & Research Engine
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Phase 4 Certified
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              Model-agnostic autonomous research lifecycle with multi-source provider abstraction, robots.txt authorization, cross-source contradiction detection, and cryptographic citation provenance.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center space-x-3 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 flex items-center space-x-1.5">
              <Database className="w-4 h-4 text-stone-500" />
              <span>Records: <strong>{knowledgeEngine.getKnowledgeIndex().getAllRecords().length}</strong></span>
            </div>

            <button
              onClick={toggleOnlineMode}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 font-medium transition-colors ${
                isOnline
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {isOnline ? <Wifi className="w-4 h-4 text-emerald-600" /> : <WifiOff className="w-4 h-4 text-amber-600" />}
              <span>{isOnline ? 'Online Mode' : 'Offline Mode (Cached)'}</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex overflow-x-auto no-scrollbar space-x-1 border-b border-stone-200 mt-6 pt-2 text-xs font-medium">
          <button
            onClick={() => setActiveSubTab('lifecycle')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'lifecycle'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Research Lifecycle</span>
          </button>

          <button
            onClick={() => setActiveSubTab('providers')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'providers'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Search Providers & Connectors</span>
          </button>

          <button
            onClick={() => setActiveSubTab('ingestion')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'ingestion'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Local Ingestion & Chunking</span>
          </button>

          <button
            onClick={() => setActiveSubTab('search')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'search'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Hybrid Sparse/Dense Search</span>
          </button>

          <button
            onClick={() => setActiveSubTab('facts_conflicts')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'facts_conflicts'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Facts & Contradiction Detection</span>
          </button>

          <button
            onClick={() => setActiveSubTab('graph')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'graph'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Knowledge Graph & Provenance</span>
          </button>

          <button
            onClick={() => setActiveSubTab('cache_sync')}
            className={`pb-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeSubTab === 'cache_sync'
                ? 'border-stone-900 text-stone-900 font-semibold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Cache & Versioning</span>
          </button>
        </div>
      </div>

      {/* TAB 1: 11-Stage Research Lifecycle Runner */}
      {activeSubTab === 'lifecycle' && (
        <div className="space-y-6">
          {/* Query Bar */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
            <label className="block text-xs font-semibold text-stone-800">
              Execute Controlled Research Directive:
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Enter research topic (e.g., Quantum Fault-Tolerant Surface Codes)..."
                className="flex-1 px-3.5 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50/50"
              />
              <button
                onClick={runResearchDirective}
                disabled={isResearching || !queryInput.trim()}
                className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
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
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                  11-Stage Research State Machine
                </span>
                <span className="text-[11px] font-mono text-stone-500">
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
                          ? 'bg-stone-900 text-white border-stone-900 ring-2 ring-stone-900/20 shadow-xs'
                          : stepDone
                          ? 'bg-emerald-50/60 text-emerald-900 border-emerald-200'
                          : 'bg-stone-50 text-stone-400 border-stone-200'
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
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 space-y-3">
                    <div className="flex items-center space-x-2 text-amber-900 font-bold text-sm">
                      <ShieldAlert className="w-5 h-5 text-amber-700" />
                      <span>CRITICAL INVARIANT: Cross-Source Contradiction Exposed</span>
                    </div>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      The engine detected <strong>{activeSession.contradictionsFound.length} conflicting claim(s)</strong> across independent sources. In accordance with epistemic integrity rules, the discrepancy is exposed rather than silently chosen:
                    </p>
                    <div className="space-y-2 mt-2">
                      {activeSession.contradictionsFound.map((contra) => (
                        <div
                          key={contra.contradictionId}
                          className="bg-white/80 p-3 rounded-lg border border-amber-200 text-xs space-y-1.5"
                        >
                          <div className="font-semibold text-amber-950">Topic: {contra.topic}</div>
                          <div className="text-stone-700">
                            <strong>Claim A:</strong> "{contra.claimA.assertion}" <span className="text-[10px] text-stone-500">({contra.claimA.sourceTitle} - {contra.claimA.sourceTier})</span>
                          </div>
                          <div className="text-stone-700">
                            <strong>Claim B:</strong> "{contra.claimB.assertion}" <span className="text-[10px] text-stone-500">({contra.claimB.sourceTitle} - {contra.claimB.sourceTier})</span>
                          </div>
                          <div className="text-[11px] text-amber-800 italic pt-1 border-t border-amber-100">
                            Resolution Status: Discrepancy logged. Both claims preserved with provenance headers.
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Synthesized Briefing */}
                <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="text-sm font-bold text-stone-900 flex items-center space-x-2">
                      <FileCheck className="w-4 h-4 text-emerald-600" />
                      <span>Synthesized Executive Research Briefing</span>
                    </h3>
                    <span className="text-[11px] font-mono text-stone-400">
                      Markdown / APA Grounded
                    </span>
                  </div>

                  <div className="prose prose-stone text-xs text-stone-700 leading-relaxed space-y-3">
                    <pre className="whitespace-pre-wrap font-sans text-xs bg-stone-50 p-4 rounded-lg border border-stone-200 text-stone-800 leading-relaxed">
                      {activeSession.synthesizedBriefing || 'Generating executive briefing...'}
                    </pre>
                  </div>
                </div>

                {/* Extracted Structured Claims */}
                <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="text-sm font-bold text-stone-900">
                      Extracted Fact Claims ({activeSession.extractedFacts.length})
                    </h3>
                    <span className="text-[11px] text-stone-500">Multi-source verified knowledge</span>
                  </div>

                  <div className="space-y-2">
                    {activeSession.extractedFacts.map((f) => (
                      <div
                        key={f.claimId}
                        className="p-3 rounded-lg border border-stone-200 bg-stone-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-stone-900">
                            {f.subject} <span className="font-mono text-stone-500 font-normal">[{f.predicate}]</span> {f.objectValue}
                          </div>
                          <div className="text-[10px] text-stone-500 mt-0.5">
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
                <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
                  <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center space-x-1.5">
                    <Globe className="w-4 h-4 text-stone-600" />
                    <span>Discovered Sources ({activeSession.discoveredSources.length})</span>
                  </h3>

                  <div className="space-y-2.5">
                    {activeSession.discoveredSources.map((s) => (
                      <div
                        key={s.id}
                        className="p-3 rounded-lg border border-stone-200 bg-white text-xs space-y-1.5 hover:border-stone-400 transition-colors"
                      >
                        <div className="font-semibold text-stone-900 leading-snug">{s.title}</div>
                        <div className="text-[10px] font-mono text-stone-500 truncate">{s.url}</div>
                        <div className="flex items-center justify-between text-[10px] text-stone-500 pt-1 border-t border-stone-100">
                          <span className="font-medium text-stone-700">{s.sourceTier}</span>
                          <span className="font-semibold text-emerald-700">
                            {(s.reliabilityScore * 100).toFixed(0)}% Reliable
                          </span>
                        </div>
                        {s.contentHashSha256 && (
                          <div className="text-[9px] font-mono text-stone-400 truncate">
                            SHA256: {s.contentHashSha256}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Provenance Citations */}
                <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-3">
                  <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center space-x-1.5">
                    <Hash className="w-4 h-4 text-stone-600" />
                    <span>Generated Provenance Citations ({activeSession.citationsGenerated.length})</span>
                  </h3>

                  <div className="space-y-2">
                    {activeSession.citationsGenerated.slice(0, 5).map((c) => (
                      <div
                        key={c.citationId}
                        className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50 text-[11px] space-y-1"
                      >
                        <div className="font-semibold text-stone-800">
                          [{c.citationId}] {c.sourceTitle}
                        </div>
                        <div className="text-[10px] text-stone-500">
                          Retrieved: {new Date(c.retrievalTimestamp).toLocaleTimeString()}
                        </div>
                        <div className="text-[9px] font-mono text-stone-400 truncate">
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
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-sm font-bold text-stone-900">
                Registered Search Provider Adapters
              </h3>
              <span className="text-xs font-mono text-stone-500">
                {knowledgeEngine.getSearchProviderRegistry().listProviders().length} Active Adapters
              </span>
            </div>

            <div className="space-y-3">
              {knowledgeEngine.getSearchProviderRegistry().listProviders().map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-stone-200 bg-stone-50/40 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">{p.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {p.enabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">{p.description}</p>
                  <div className="flex flex-wrap gap-2 text-[10px] text-stone-500 pt-1">
                    <span className="bg-white px-2 py-0.5 rounded border">Tier: <strong>{p.defaultTier}</strong></span>
                    <span className="bg-white px-2 py-0.5 rounded border">Rate Limit: <strong>{p.rateLimitPerMinute}/min</strong></span>
                    <span className="bg-white px-2 py-0.5 rounded border">Semantic: <strong>{p.supportsSemanticSearch ? 'Yes' : 'No'}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Authorized Connector Policy Tester */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-sm font-bold text-stone-900">
                Authorized Source Connector Policy Tester
              </h3>
              <span className="text-xs text-stone-500">Enforces robots.txt & paywall rules</span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              All external and internal requests pass through the authorized connector. The connector automatically parses <code className="bg-stone-100 px-1 py-0.5 rounded font-mono text-stone-800">robots.txt</code>, enforces per-domain rate limits, and <strong>strictly refuses to bypass paywalls or authentication barriers</strong>.
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-stone-700">Test Target URL:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 font-mono"
                />
                <button
                  onClick={() => handleTestConnector(testUrl)}
                  className="px-4 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800"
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
                  className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700"
                >
                  Allowed: arXiv.org
                </button>
                <button
                  onClick={() => {
                    setTestUrl('https://disallowed-site.org/private/doc');
                    handleTestConnector('https://disallowed-site.org/private/doc');
                  }}
                  className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700"
                >
                  Robots Disallow: disallowed-site.org
                </button>
                <button
                  onClick={() => {
                    setTestUrl('https://paywalled-news.example/premium/story');
                    handleTestConnector('https://paywalled-news.example/premium/story');
                  }}
                  className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700"
                >
                  Paywall Block: paywalled-news.example
                </button>
              </div>

              {connectorResult && (
                <div className="mt-4">
                  <div className="text-xs font-semibold text-stone-700 mb-1">Connector Audit Log:</div>
                  <pre className="p-3 bg-stone-900 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto">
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
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900">
              Local File Ingestion & Token Chunking Sandbox
            </h3>
            <span className="text-xs text-stone-500">MIME Parsing + Semantic Overlap + SHA256</span>
          </div>

          <p className="text-xs text-stone-600 leading-relaxed">
            Ingest local markdown, text, or structured JSON files. The parser extracts sections, estimates tokens, generates chunks with configurable overlap, and creates an immutable cryptographic SHA-256 hash.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Filename:</label>
              <input
                type="text"
                value={ingestFilename}
                onChange={(e) => setIngestFilename(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Source Tier:</label>
              <div className="text-xs py-1.5 px-3 bg-stone-100 rounded-lg text-stone-700 font-medium">
                USER_SUPPLIED_DOCUMENT (Trust Score ~0.70)
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Document Content:</label>
            <textarea
              rows={6}
              value={ingestContent}
              onChange={(e) => setIngestContent(e.target.value)}
              className="w-full p-3 text-xs font-mono border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50/40"
            />
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleIngestDocument}
              className="px-5 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 transition-colors"
            >
              Parse, Chunk & Index Document
            </button>
          </div>

          {ingestStatus && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{ingestStatus}</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Hybrid Sparse/Dense Search */}
      {activeSubTab === 'search' && (
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900">
              Hybrid Sparse-Dense Search Console
            </h3>
            <span className="text-xs text-stone-500">BM25 Lexical + Cosine Vector Similarity</span>
          </div>

          <div className="space-y-3">
            <div className="flex gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search knowledge corpus..."
                className="flex-1 px-3.5 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
              <button
                onClick={handleExecuteHybridSearch}
                className="px-5 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800"
              >
                Execute Hybrid Search
              </button>
            </div>

            {/* Semantic Weight Slider */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
              <div className="flex justify-between text-xs font-medium text-stone-700">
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
                className="w-full accent-stone-900 cursor-pointer"
              />
            </div>

            {/* Results list */}
            {searchResults.length > 0 && (
              <div className="space-y-3 mt-4">
                <div className="text-xs font-bold text-stone-800">
                  Search Results ({searchResults.length} matches):
                </div>
                {searchResults.map((r, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-stone-200 bg-white space-y-2 text-xs shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-900 text-sm">{r.record.title}</span>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-stone-100 font-mono font-semibold">
                          Score: {(r.combinedScore * 100).toFixed(1)}%
                        </span>
                        {renderStatusBadge(r.verificationStatus)}
                      </div>
                    </div>
                    <p className="text-stone-600 text-xs italic bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                      "{r.matchedSnippet}"
                    </p>
                    <div className="flex items-center space-x-4 text-[10px] text-stone-400 font-mono">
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
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900">
              Cross-Source Fact Comparison & Contradiction Detection
            </h3>
            <span className="text-xs font-semibold text-emerald-700">
              Epistemic Honesty Guarantee
            </span>
          </div>

          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
            <strong>Core Invariant:</strong> When independent sources contradict each other (e.g. numeric discrepancies such as 15 mK vs 25 mK, or direct semantic negations), the engine is strictly forbidden from silently picking one. It exposes the disagreement explicitly to the user with full source citations.
          </div>

          <div className="space-y-4">
            <div className="text-xs font-bold text-stone-800">
              Demonstration Discrepancy Case: Operating Temperature Under RF Load
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">Source A: Tech News Industry Report</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800">
                    REPUTABLE_NEWS_MEDIA
                  </span>
                </div>
                <p className="text-stone-700 italic">
                  "Quantum hardware operates at 15 millikelvin in commercial dilution refrigerators."
                </p>
                <div className="text-[10px] text-stone-500 font-mono">
                  Reliability: 82% · Published: 2026-02-10
                </div>
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">Source B: CryoLab Community Benchmark</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800">
                    COMMUNITY_KNOWLEDGE_BASE
                  </span>
                </div>
                <p className="text-stone-700 italic">
                  "Laboratory measurements demonstrate mixing chamber operating temperature rises to 25 millikelvin under continuous RF drive."
                </p>
                <div className="text-[10px] text-stone-500 font-mono">
                  Reliability: 68% · Published: 2026-02-14
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/80 text-xs text-amber-900 space-y-1.5">
              <div className="font-bold flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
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
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900">
              Knowledge Graph & Entity Relations
            </h3>
            <span className="text-xs font-mono text-stone-500">
              {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().nodes.length} Nodes ·{' '}
              {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().edges.length} Edges
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Graph Nodes */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-stone-800">Indexed Graph Entities & Facts:</div>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().nodes.map((node) => (
                  <div
                    key={node.id}
                    className="p-3 rounded-lg border border-stone-200 bg-stone-50/50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-stone-900">{node.label}</div>
                      <div className="text-[10px] text-stone-500 font-mono">ID: {node.id}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-stone-200 text-stone-700 uppercase">
                      {node.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Graph Relations (Edges) */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-stone-800">Relational Semantics (Edges):</div>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {knowledgeEngine.getKnowledgeGraph().getGraphSnapshot().edges.map((edge) => (
                  <div
                    key={edge.id}
                    className="p-3 rounded-lg border border-stone-200 bg-white text-xs space-y-1"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-stone-600 truncate">{edge.sourceNodeId}</span>
                      <ArrowRight className="w-3 h-3 text-stone-400 shrink-0" />
                      <span className="font-mono text-stone-600 truncate">{edge.targetNodeId}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-semibold uppercase ${
                        edge.relation === 'contradicts' ? 'text-amber-700' : 'text-emerald-700'
                      }`}>
                        Relation: {edge.relation}
                      </span>
                      <span className="text-stone-400">Conf: {(edge.confidence * 100).toFixed(0)}%</span>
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
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-sm font-bold text-stone-900">
                Offline Knowledge Cache & Online Sync
              </h3>
              <span className="text-xs text-stone-500">TTL & Storage Quota</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-center">
                <div className="text-lg font-bold text-stone-900">{cacheStats.totalItems}</div>
                <div className="text-[10px] text-stone-500 mt-0.5">Total Cached Items</div>
              </div>
              <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-center">
                <div className="text-lg font-bold text-emerald-700">{cacheStats.offlineAvailableCount}</div>
                <div className="text-[10px] text-stone-500 mt-0.5">Offline Available</div>
              </div>
              <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-center">
                <div className="text-lg font-bold text-stone-900">{(cacheStats.estimatedBytes / 1024).toFixed(1)} KB</div>
                <div className="text-[10px] text-stone-500 mt-0.5">Estimated Payload</div>
              </div>
            </div>

            <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-2">
              <div className="font-semibold text-stone-800">Pending Online Sync Queue:</div>
              <div className="text-stone-500 text-[11px]">
                {knowledgeEngine.getSyncManager().getPendingSyncQueue().length} pending action(s) queued for synchronization.
              </div>
              <button
                onClick={async () => {
                  await knowledgeEngine.getSyncManager().synchronizeOnline();
                  refreshCacheStats();
                }}
                disabled={!isOnline}
                className="px-3 py-1.5 bg-stone-900 text-white rounded text-xs font-semibold hover:bg-stone-800 disabled:opacity-50"
              >
                Trigger Online Synchronization
              </button>
            </div>
          </div>

          {/* Versioning & Schema Migration */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-sm font-bold text-stone-900">
                Knowledge Versioning & Rollback
              </h3>
              <span className="text-xs text-stone-500">Phase 1 Rollback Baseline</span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Every document revision generates a cryptographically signed snapshot. If an ingested revision is corrupted or invalid, it can be immediately rolled back to any previous version.
            </p>

            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="text-xs font-bold text-stone-800">Architecture Spec Baseline History:</div>
              <div className="space-y-2">
                {knowledgeEngine.getVersioning().getVersionHistory('seed-foundation-spec').map((v) => (
                  <div
                    key={v.version}
                    className="p-2.5 rounded bg-white border border-stone-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono font-bold text-stone-900">v{v.version}</span> - {v.changeSummary}
                    </div>
                    <span className="text-[10px] text-stone-400 font-mono">
                      {new Date(v.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
