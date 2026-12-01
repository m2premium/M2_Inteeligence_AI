import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  Languages,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  ExplanationLevel,
  KnowledgePartitionType,
  ResearchMode,
} from '../core/contracts/knowledge.js';
import type { GlobalDomainCategoryGroup } from '../core/knowledge/GlobalDomainRegistry.js';

const RESEARCH_MODES: { id: ResearchMode; label: string }[] = [
  { id: 'quick', label: 'Quick' },
  { id: 'deep', label: 'Deep' },
  { id: 'comparative', label: 'Comparative' },
  { id: 'historical', label: 'Historical' },
  { id: 'scientific', label: 'Scientific' },
  { id: 'legal', label: 'Legal' },
  { id: 'investigative', label: 'Investigative' },
  { id: 'technical', label: 'Technical' },
  { id: 'multidisciplinary', label: 'Multidisciplinary' },
];

const EXPLANATION_LEVELS: { id: ExplanationLevel; label: string }[] = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
  { id: 'expert', label: 'Expert' },
];

const DOMAIN_CATEGORIES: GlobalDomainCategoryGroup[] = [
  'Health & Life Sciences',
  'Law, Sharia & Governance',
  'Security & Computing',
  'Physical & Formal Sciences',
  'Society, Economy & Culture',
  'Infrastructure, Earth & Resources',
  'Custom Registered',
];

const PARTITION_LABELS: Record<KnowledgePartitionType, string> = {
  PERMANENT_REFERENCE: 'A. Permanent Reference',
  TEMPORARY_RESEARCH: 'B. Temporary Research',
  USER_CONVERSATION_MEMORY: 'C. Conversation Memory',
  UPLOADED_DOCUMENT: 'D. Uploaded Documents',
  OFFICIAL_EXTERNAL_SOURCE: 'E. Official External Sources',
};

function getMasterAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('m2_master_auth_token') : null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export const GlobalKnowledgePanel: React.FC = () => {
  const [section, setSection] = useState<'research' | 'domains' | 'connectors' | 'languages_memory'>('research');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [domains, setDomains] = useState<any[]>([]);
  const [connectors, setConnectors] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);
  const [memorySummary, setMemorySummary] = useState<Record<string, number>>({});
  const [memoryRecords, setMemoryRecords] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 15-Step Research Runner
  const [researchQuery, setResearchQuery] = useState(
    'Compare global WHO immunization guidelines and public health surveillance methods'
  );
  const [researchMode, setResearchMode] = useState<ResearchMode>('deep');
  const [explanationLevel, setExplanationLevel] = useState<ExplanationLevel>('intermediate');
  const [isResearching, setIsResearching] = useState(false);
  const [researchReport, setResearchReport] = useState<any>(null);

  // Domains Filter & Custom Registration
  const [domainSearch, setDomainSearch] = useState('');
  const [domainCategory, setDomainCategory] = useState<string>('ALL');
  const [selectedDomain, setSelectedDomain] = useState<any>(null);
  const [showAddDomain, setShowAddDomain] = useState(false);
  const [newDomainId, setNewDomainId] = useState('');
  const [newDomainName, setNewDomainName] = useState('');
  const [newDomainInstructions, setNewDomainInstructions] = useState('');
  const [domainActionMsg, setDomainActionMsg] = useState<string | null>(null);

  // Connectors Live Probing
  const [isProbingAll, setIsProbingAll] = useState(false);
  const [probingId, setProbingId] = useState<string | null>(null);
  const [probeMap, setProbeMap] = useState<Record<string, any>>({});

  // Partition Filter & Note Entry
  const [activePartition, setActivePartition] = useState<string>('ALL');
  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');
  const [memPartition, setMemPartition] = useState<KnowledgePartitionType>('USER_CONVERSATION_MEMORY');
  const [memStatusMsg, setMemStatusMsg] = useState<string | null>(null);

  const loadSnapshot = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ovRes, domRes, connRes, langRes, memRes] = await Promise.all([
        fetch('/api/knowledge/overview').then((r) => r.json()),
        fetch('/api/knowledge/domains').then((r) => r.json()),
        fetch('/api/knowledge/connectors').then((r) => r.json()),
        fetch('/api/knowledge/languages').then((r) => r.json()),
        fetch('/api/knowledge/memory/partitions').then((r) => r.json()),
      ]);
      if (ovRes.success) setOverview(ovRes);
      if (domRes.success) {
        setDomains(domRes.domains || []);
        if (!selectedDomain && domRes.domains?.length > 0) {
          setSelectedDomain(domRes.domains[0]);
        }
      }
      if (connRes.success) setConnectors(connRes.connectors || []);
      if (langRes.success) setLanguages(langRes.languages || []);
      if (memRes.success) {
        setMemorySummary(memRes.summary || {});
        setMemoryRecords(memRes.records || []);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load Global Knowledge status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
  }, []);

  const filteredDomains = useMemo(() => {
    const q = domainSearch.trim().toLowerCase();
    return domains.filter((d) => {
      if (domainCategory !== 'ALL' && d.categoryGroup !== domainCategory) return false;
      if (!q) return true;
      return (
        String(d.name).toLowerCase().includes(q) ||
        String(d.code).toLowerCase().includes(q) ||
        String(d.id).toLowerCase().includes(q) ||
        String(d.specializedInstructions).toLowerCase().includes(q) ||
        (Array.isArray(d.keywords) && d.keywords.some((k: string) => k.toLowerCase().includes(q)))
      );
    });
  }, [domains, domainSearch, domainCategory]);

  const filteredMemoryRecords = useMemo(() => {
    if (activePartition === 'ALL') return memoryRecords;
    return memoryRecords.filter((r) => r.partition === activePartition);
  }, [memoryRecords, activePartition]);

  const handleRunGlobalResearch = async () => {
    if (!researchQuery.trim()) return;
    setIsResearching(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/knowledge/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: researchQuery.trim(),
          mode: researchMode,
          explanationLevel,
          maxPerConnector: 3,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setErrorMsg(data.error || 'Research execution failed.');
      } else {
        setResearchReport(data.report);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Research request failed.');
    } finally {
      setIsResearching(false);
    }
  };

  const handleRegisterDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setDomainActionMsg(null);
    try {
      const res = await fetch('/api/knowledge/domains', {
        method: 'POST',
        headers: getMasterAuthHeaders(),
        body: JSON.stringify({
          id: newDomainId.trim(),
          name: newDomainName.trim(),
          categoryGroup: 'Custom Registered',
          specializedInstructions: newDomainInstructions.trim(),
          approvedSources: ['Peer-Reviewed Literature', 'Official Public Bodies'],
          searchConnectors: ['wikipedia', 'openalex'],
          verificationRules: ['Require cross-source corroboration before marking verified'],
          safetyPolicies: ['Maintain factual neutrality and epistemic honesty'],
          answerFormatting: 'Summary -> Verified Evidence -> Limitations -> Citations',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDomainActionMsg(
          res.status === 401 || res.status === 403
            ? 'M2 Master authorization token required to register custom domains.'
            : data.error || 'Could not register domain.'
        );
        return;
      }
      setDomainActionMsg(`Registered domain "${data.domain.name}" (${data.totalDomains} total domains).`);
      setNewDomainId('');
      setNewDomainName('');
      setNewDomainInstructions('');
      setShowAddDomain(false);
      await loadSnapshot();
    } catch (err) {
      setDomainActionMsg(err instanceof Error ? err.message : 'Domain registration error.');
    }
  };

  const handleProbeAllConnectors = async () => {
    setIsProbingAll(true);
    try {
      const res = await fetch('/api/knowledge/connectors/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.probes)) {
        const nextMap: Record<string, any> = {};
        for (const p of data.probes) {
          nextMap[p.id || p.connectorId] = p;
        }
        setProbeMap(nextMap);
        await loadSnapshot();
      }
    } finally {
      setIsProbingAll(false);
    }
  };

  const handleProbeSingleConnector = async (connectorId: string) => {
    setProbingId(connectorId);
    try {
      const res = await fetch('/api/knowledge/connectors/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectorId }),
      });
      const data = await res.json();
      if (data.success && data.probe) {
        setProbeMap((prev) => ({ ...prev, [connectorId]: data.probe }));
        await loadSnapshot();
      }
    } finally {
      setProbingId(null);
    }
  };

  const handleStoreMemoryRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemStatusMsg(null);
    if (!memTitle.trim() || !memContent.trim()) return;
    try {
      const res = await fetch('/api/knowledge/memory/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partition: memPartition,
          title: memTitle.trim(),
          content: memContent.trim(),
          verifiedByExternalSource: false,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setMemStatusMsg(data.error || 'Failed to save record.');
        return;
      }
      setMemStatusMsg(
        `Stored "${data.record.title}" in ${PARTITION_LABELS[data.record.partition as KnowledgePartitionType] || data.record.partition} (v${data.record.version}).`
      );
      setMemTitle('');
      setMemContent('');
      await loadSnapshot();
    } catch (err) {
      setMemStatusMsg(err instanceof Error ? err.message : 'Memory write error.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Single-Elevation Overview Strip */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Globe className="w-4 h-4 text-stone-800 dark:text-stone-200" />
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                M2 Global Knowledge & Intelligence System v1.0.0
              </h3>
              <span className="px-2 py-0.5 rounded border border-stone-400/50 dark:border-stone-700 bg-stone-300/60 dark:bg-[#1a1a1a] text-[10px] font-mono text-stone-800 dark:text-stone-200">
                40+ Domains · 15-Step Pipeline
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Multilingual, jurisdiction-aware universal research orchestrator, live HTTP knowledge connectors, 9-tier epistemic verification, and 5-partition memory.
            </p>
          </div>
          <button
            onClick={loadSnapshot}
            className="self-start md:self-auto px-3 py-1.5 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/60 dark:bg-[#1a1a1a] hover:bg-stone-300 dark:hover:bg-stone-800 text-xs font-medium text-stone-900 dark:text-stone-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh State</span>
          </button>
        </div>

        {/* Tabular KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
            <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase tracking-wide">Global Domains</div>
            <div className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-0.5">
              {overview?.counts?.domains ?? domains.length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
            <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase tracking-wide">HTTP Connectors</div>
            <div className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-0.5">
              {overview?.counts?.connectors ?? connectors.length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
            <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase tracking-wide">Operational Probes</div>
            <div className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-0.5">
              {overview?.counts?.operationalConnectors ?? 0} / {overview?.counts?.connectors ?? connectors.length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
            <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase tracking-wide">Specialized Modules</div>
            <div className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-0.5">
              {overview?.counts?.specializedModules ?? 7}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
            <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase tracking-wide">Languages</div>
            <div className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-0.5">
              {overview?.counts?.languages ?? languages.length}
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
            <div className="text-[10px] text-stone-600 dark:text-stone-400 uppercase tracking-wide">Epistemic Tiers</div>
            <div className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-0.5">
              {overview?.counts?.epistemicCategories ?? 9}
            </div>
          </div>
        </div>

        {/* Section Switcher */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-stone-300 dark:border-stone-800">
          {[
            { id: 'research', label: '15-Step Research Engine', icon: Sparkles },
            { id: 'domains', label: `Domains Registry (${domains.length})`, icon: Layers },
            { id: 'connectors', label: `Live Connectors (${connectors.length})`, icon: Globe },
            { id: 'languages_memory', label: 'Languages & 5 Memory Partitions', icon: Database },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id as typeof section)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                    : 'bg-stone-300/45 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-800 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* SECTION 1: 15-STEP RESEARCH ENGINE */}
      {section === 'research' && (
        <div className="space-y-4">
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
              Run 15-Step Universal Research & Cross-Verification
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={researchQuery}
                onChange={(e) => setResearchQuery(e.target.value)}
                placeholder="Ask a global scientific, legal, health, economic, or technical question..."
                className="md:col-span-6 px-3 py-2 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-600"
              />
              <select
                value={researchMode}
                onChange={(e) => setResearchMode(e.target.value as ResearchMode)}
                aria-label="Research Mode"
                className="md:col-span-2 px-2.5 py-2 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
              >
                {RESEARCH_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    Mode: {m.label}
                  </option>
                ))}
              </select>
              <select
                value={explanationLevel}
                onChange={(e) => setExplanationLevel(e.target.value as ExplanationLevel)}
                aria-label="Explanation Level"
                className="md:col-span-2 px-2.5 py-2 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
              >
                {EXPLANATION_LEVELS.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    Level: {lvl.label}
                  </option>
                ))}
              </select>
              <button
                onClick={handleRunGlobalResearch}
                disabled={isResearching || !researchQuery.trim()}
                className="md:col-span-2 px-4 py-2 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isResearching ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>Investigate</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {!researchReport && !isResearching && (
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-6 text-xs text-stone-600 dark:text-stone-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-stone-900 dark:text-stone-100">Ready for live 15-step execution</div>
                <div>
                  Select a research mode and explanation depth above, then run an investigation to trace domain routing, worldwide jurisdiction checks, live connector queries, and 9-tier epistemic classification.
                </div>
              </div>
              <button
                onClick={handleRunGlobalResearch}
                className="px-3.5 py-1.5 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/60 dark:bg-[#181818] text-stone-900 dark:text-stone-100 font-semibold whitespace-nowrap shrink-0"
              >
                Run Sample Research
              </button>
            </div>
          )}

          {researchReport && (
            <div className="space-y-4">
              {/* Context, Language & Jurisdiction Summary */}
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300 dark:border-stone-800 pb-2.5">
                  <div className="font-bold text-stone-900 dark:text-stone-100">
                    Session <span className="font-mono">{researchReport.sessionId}</span> · Mode:{' '}
                    <span className="font-mono uppercase">{researchReport.mode}</span> · Level:{' '}
                    <span className="font-mono uppercase">{researchReport.explanationLevel}</span>
                  </div>
                  <div className="font-mono text-[11px] tabular-nums text-stone-600 dark:text-stone-400">
                    {researchReport.sources?.length || 0} live sources · {researchReport.pipelineSteps?.length || 0}/15 steps
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] space-y-1">
                    <div className="text-[10px] uppercase font-semibold text-stone-600 dark:text-stone-400">Active Domains</div>
                    <div className="font-semibold text-stone-900 dark:text-stone-100">
                      {researchReport.matchedDomains?.map((d: any) => `${d.code}. ${d.name}`).join(', ')}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] space-y-1">
                    <div className="text-[10px] uppercase font-semibold text-stone-600 dark:text-stone-400">
                      Worldwide Jurisdiction Context
                    </div>
                    <div className="text-stone-800 dark:text-stone-200">
                      Jurisdiction: <strong>{researchReport.worldwideContext?.jurisdiction || researchReport.worldwideContext?.country || 'Global / Unspecified'}</strong>
                      {researchReport.worldwideContext?.referenceDate ? ` (${researchReport.worldwideContext.referenceDate})` : ''}
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      {researchReport.worldwideContext?.assumptionGuardNotice}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] space-y-1">
                    <div className="text-[10px] uppercase font-semibold text-stone-600 dark:text-stone-400">
                      Language & Fluency Tier
                    </div>
                    <div className="text-stone-800 dark:text-stone-200">
                      {researchReport.languageAnalysis?.detectedName} (
                      <span className="font-mono">{researchReport.languageAnalysis?.fluencyStatus}</span>)
                    </div>
                    {researchReport.languageAnalysis?.preservedTechnicalTerms?.length > 0 && (
                      <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono">
                        Preserved: {researchReport.languageAnalysis.preservedTechnicalTerms.join(', ')}
                      </div>
                    )}
                  </div>
                </div>

                {researchReport.worldwideContext?.requiresClarification &&
                  researchReport.worldwideContext?.clarificationQuestions?.length > 0 && (
                    <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Jurisdiction Clarification Needed: </span>
                        {researchReport.worldwideContext.clarificationQuestions[0]}
                      </div>
                    </div>
                  )}
              </div>

              {/* Synthesized Adaptive Output & Epistemic Assessments */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-2 gap-2">
                    <span className="font-bold text-stone-900 dark:text-stone-100 truncate">
                      {researchReport.recommendedFormat || 'Structured Answer Synthesis'}
                    </span>
                    <span className="font-mono text-[10px] text-stone-600 dark:text-stone-400 shrink-0">
                      {researchReport.verificationAssessments?.[0]?.epistemicClass || 'Categorized Evidence'}
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs bg-stone-300/45 dark:bg-[#181818] p-3.5 rounded-lg border border-stone-300 dark:border-stone-800 text-stone-900 dark:text-stone-100 max-h-96 overflow-y-auto leading-relaxed">
                    {researchReport.synthesizedBriefing}
                  </pre>

                  {researchReport.knowledgeGaps?.unverifiedAreas?.length > 0 && (
                    <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200">
                      <div className="font-semibold">Unverified / Missing Information Gaps Reported:</div>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[11px]">
                        {researchReport.knowledgeGaps.unverifiedAreas.map((g: string, idx: number) => (
                          <li key={idx}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Live Sources & 15-Step Pipeline Trace */}
                <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3 text-xs">
                  <div className="font-bold text-stone-900 dark:text-stone-100 border-b border-stone-300 dark:border-stone-800 pb-2">
                    15-Step Pipeline Trace & Live Sources ({researchReport.sources?.length || 0})
                  </div>

                  <div className="max-h-56 overflow-y-auto border border-stone-300 dark:border-stone-800 rounded-lg divide-y divide-stone-300 dark:divide-stone-800">
                    {(researchReport.pipelineSteps || []).map((st: any) => (
                      <div key={st.stepNumber} className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                        <div className="truncate">
                          <span className="font-mono tabular-nums font-bold text-stone-700 dark:text-stone-300 mr-2">
                            {String(st.stepNumber).padStart(2, '0')}
                          </span>
                          <span className="font-semibold text-stone-900 dark:text-stone-100">{st.label}:</span>{' '}
                          <span className="text-stone-600 dark:text-stone-400">{st.summary}</span>
                        </div>
                        <span className="font-mono tabular-nums text-[10px] text-stone-600 dark:text-stone-400 shrink-0">
                          {st.durationMs}ms
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="font-semibold text-stone-900 dark:text-stone-100 pt-1">Retrieved Sources:</div>
                  {researchReport.sources?.length > 0 ? (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {researchReport.sources.map((src: any, idx: number) => (
                        <div
                          key={`${src.url}-${idx}`}
                          className="p-2 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">{src.title}</div>
                            <div className="font-mono text-[10px] text-stone-600 dark:text-stone-400 truncate">
                              {src.sourceTier} · {src.url}
                            </div>
                          </div>
                          {src.url?.startsWith('http') && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      No external documents returned for this run (unavailable connectors: {researchReport.unavailableConnectors?.join(', ') || 'none'}).
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: 40+ GLOBAL DOMAINS REGISTRY */}
      {section === 'domains' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-500" />
                <input
                  type="text"
                  value={domainSearch}
                  onChange={(e) => setDomainSearch(e.target.value)}
                  placeholder="Filter 40+ domains by name, keyword, or code..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
                />
              </div>
              <select
                value={domainCategory}
                onChange={(e) => setDomainCategory(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
              >
                <option value="ALL">All Categories ({domains.length})</option>
                {DOMAIN_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowAddDomain((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Domain</span>
              </button>
            </div>

            {domainActionMsg && (
              <div className="p-2.5 rounded-lg border border-stone-400/50 dark:border-stone-700 bg-stone-300/60 dark:bg-[#181818] text-xs text-stone-900 dark:text-stone-100">
                {domainActionMsg}
              </div>
            )}

            {showAddDomain && (
              <form
                onSubmit={handleRegisterDomain}
                className="p-3.5 rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/45 dark:bg-[#181818] space-y-2.5 text-xs"
              >
                <div className="font-semibold text-stone-900 dark:text-stone-100">
                  Register Custom Global Knowledge Domain (M2 Master Auth Required)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newDomainId}
                    onChange={(e) => setNewDomainId(e.target.value)}
                    placeholder="Domain ID (e.g., marine_robotics)"
                    className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] font-mono text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={newDomainName}
                    onChange={(e) => setNewDomainName(e.target.value)}
                    placeholder="Display Name (e.g., Marine Robotics)"
                    className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={newDomainInstructions}
                  onChange={(e) => setNewDomainInstructions(e.target.value)}
                  placeholder="Specialized instructions, safety scope, and verification requirements..."
                  className="w-full px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold"
                >
                  Save Domain
                </button>
              </form>
            )}

            <div className="max-h-[460px] overflow-y-auto border border-stone-300 dark:border-stone-800 rounded-lg divide-y divide-stone-300 dark:divide-stone-800">
              {filteredDomains.map((d) => {
                const isSelected = selectedDomain?.id === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDomain(d)}
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs transition-colors ${
                      isSelected
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                        : 'hover:bg-stone-300/50 dark:hover:bg-[#1a1a1a] text-stone-900 dark:text-stone-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        <span className="font-mono tabular-nums mr-2 opacity-75">{d.code}.</span>
                        {d.name}
                      </div>
                      <div className={`text-[10px] truncate ${isSelected ? 'opacity-80' : 'text-stone-600 dark:text-stone-400'}`}>
                        {d.categoryGroup} · Module: {d.specializedModuleId}
                      </div>
                    </div>
                    {d.jurisdictionSensitive && (
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                          isSelected
                            ? 'border-white/40 dark:border-stone-900/40'
                            : 'border-amber-600/40 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        JURISDICTION
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3 text-xs">
            {selectedDomain ? (
              <>
                <div className="border-b border-stone-300 dark:border-stone-800 pb-3">
                  <div className="font-mono text-[11px] text-stone-600 dark:text-stone-400">
                    Domain {selectedDomain.code} · {selectedDomain.id}
                  </div>
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-0.5">{selectedDomain.name}</h4>
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Specialized Instructions</div>
                  <p className="text-stone-700 dark:text-stone-300 mt-0.5 leading-relaxed">
                    {selectedDomain.specializedInstructions}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Approved Sources</div>
                  <p className="text-stone-700 dark:text-stone-300 mt-0.5">
                    {selectedDomain.approvedSources?.join(' · ')}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Search Connectors</div>
                  <p className="font-mono text-[11px] text-stone-700 dark:text-stone-300 mt-0.5">
                    {selectedDomain.searchConnectors?.join(', ')}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Verification Rules</div>
                  <ul className="list-disc pl-4 text-stone-700 dark:text-stone-300 mt-0.5 space-y-0.5">
                    {selectedDomain.verificationRules?.map((r: string, i: number) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Safety Policies</div>
                  <ul className="list-disc pl-4 text-stone-700 dark:text-stone-300 mt-0.5 space-y-0.5">
                    {selectedDomain.safetyPolicies?.map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818]">
                  <span className="font-semibold">Answer Structure:</span> {selectedDomain.answerFormatting}
                </div>
              </>
            ) : (
              <div className="text-stone-600 dark:text-stone-400">Select a domain to inspect its configuration.</div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: LIVE SOURCE CONNECTORS & PROBES */}
      {section === 'connectors' && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-300 dark:border-stone-800 pb-3">
            <div>
              <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Unified Global Knowledge Source Connectors
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Every connector enforces SSRF guardrails, per-connector rate limits, TTL response caching, and real HTTP health verification.
              </p>
            </div>
            <button
              onClick={handleProbeAllConnectors}
              disabled={isProbingAll}
              className="px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {isProbingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{isProbingAll ? 'Probing All Live HTTP...' : 'Run Live HTTP Probe (All)'}</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-stone-300 dark:border-stone-800 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-300/60 dark:bg-[#181818] border-b border-stone-300 dark:border-stone-800 text-[11px] uppercase text-stone-700 dark:text-stone-300">
                <tr>
                  <th className="py-2 px-3">Connector</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">License / Provenance</th>
                  <th className="py-2 px-3 text-right">Rate/Min</th>
                  <th className="py-2 px-3">Live HTTP Status</th>
                  <th className="py-2 px-3 text-right">Latency</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-300 dark:divide-stone-800">
                {connectors.map((c) => {
                  const probe = probeMap[c.id];
                  const status = probe ? (probe.operational ? 'operational' : 'offline') : c.healthStatus || 'unprobed';
                  return (
                    <tr key={c.id} className="hover:bg-stone-300/35 dark:hover:bg-[#181818]">
                      <td className="py-2 px-3">
                        <div className="font-semibold text-stone-900 dark:text-stone-100">{c.name}</div>
                        <div className="font-mono text-[10px] text-stone-600 dark:text-stone-400">{c.id}</div>
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-stone-700 dark:text-stone-300">{c.category}</td>
                      <td className="py-2 px-3 text-[11px] text-stone-700 dark:text-stone-300">{c.license}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{c.rateLimitPerMin ?? c.rateLimitPerMinute ?? '—'}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                            status === 'operational'
                              ? 'bg-emerald-500/15 border-emerald-600/30 text-emerald-800 dark:text-emerald-300'
                              : status === 'offline' || status === 'degraded'
                              ? 'bg-red-500/15 border-red-600/30 text-red-800 dark:text-red-300'
                              : 'bg-stone-300/70 dark:bg-stone-800 border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          {status.toUpperCase()}
                        </span>
                        {probe?.error && (
                          <div className="text-[10px] text-red-700 dark:text-red-400 mt-0.5 truncate max-w-[180px]">
                            {probe.error}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[11px]">
                        {probe?.latencyMs != null
                          ? `${probe.latencyMs}ms`
                          : c.lastLatencyMs != null
                          ? `${c.lastLatencyMs}ms`
                          : '—'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => handleProbeSingleConnector(c.id)}
                          disabled={probingId === c.id}
                          className="px-2.5 py-1 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#1a1a1a] hover:bg-stone-300 dark:hover:bg-stone-800 text-[11px] font-medium"
                        >
                          {probingId === c.id ? 'Testing...' : 'Probe'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 4: LANGUAGES & 5 KNOWLEDGE MEMORY PARTITIONS */}
      {section === 'languages_memory' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Dynamic Language Registry */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-2.5">
              <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Languages className="w-4 h-4" />
                <span>Multilingual Registry & Honest Fluency Limits</span>
              </div>
              <span className="font-mono text-[11px] tabular-nums">{languages.length} Languages</span>
            </div>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {languages.map((lang) => (
                <div
                  key={lang.code}
                  className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-stone-900 dark:text-stone-100">
                      {lang.name} ({lang.nativeName}) <span className="font-mono text-[10px] opacity-75">[{lang.code}]</span>
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                        lang.fluencyStatus === 'VERIFIED_FLUENT'
                          ? 'bg-emerald-500/15 border-emerald-600/30 text-emerald-800 dark:text-emerald-300'
                          : lang.fluencyStatus === 'TESTED_INTERMEDIATE'
                          ? 'bg-amber-500/15 border-amber-600/30 text-amber-800 dark:text-amber-300'
                          : 'bg-stone-300 dark:bg-stone-800 border-stone-400/50 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {lang.fluencyStatus}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">{lang.honestCapabilityNote}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Partition Knowledge Memory */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-stone-300 dark:border-stone-800 pb-2.5">
              <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>5-Partitioned Knowledge Memory (A–E)</span>
              </div>
              <span className="font-mono text-[11px] tabular-nums">{memoryRecords.length} Records</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setActivePartition('ALL')}
                className={`px-2 py-1 rounded text-[10px] font-mono border ${
                  activePartition === 'ALL'
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                    : 'border-stone-400/50 dark:border-stone-700'
                }`}
              >
                ALL ({memoryRecords.length})
              </button>
              {Object.entries(memorySummary).map(([partition, count]) => (
                <button
                  key={partition}
                  onClick={() => setActivePartition(partition)}
                  className={`px-2 py-1 rounded text-[10px] font-mono border ${
                    activePartition === partition
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                      : 'border-stone-400/50 dark:border-stone-700'
                  }`}
                >
                  {PARTITION_LABELS[partition as KnowledgePartitionType] || partition}: {count}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleStoreMemoryRecord}
              className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] space-y-2"
            >
              <div className="font-semibold text-stone-900 dark:text-stone-100">
                Add Knowledge Entry (Unverified entries cannot enter Permanent Reference)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={memTitle}
                  onChange={(e) => setMemTitle(e.target.value)}
                  placeholder="Entry title"
                  className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs"
                />
                <select
                  value={memPartition}
                  onChange={(e) => setMemPartition(e.target.value as KnowledgePartitionType)}
                  className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs"
                >
                  <option value="USER_CONVERSATION_MEMORY">C. Conversation Memory</option>
                  <option value="TEMPORARY_RESEARCH">B. Temporary Research</option>
                  <option value="UPLOADED_DOCUMENT">D. Uploaded Document</option>
                  <option value="PERMANENT_REFERENCE">A. Permanent Reference (Demotes if Unverified)</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={memContent}
                onChange={(e) => setMemContent(e.target.value)}
                placeholder="Verified facts, notes, or document summary..."
                className="w-full px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="submit"
                  className="px-3 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold"
                >
                  Save Entry
                </button>
                {memStatusMsg && <span className="text-[11px] text-emerald-700 dark:text-emerald-300">{memStatusMsg}</span>}
              </div>
            </form>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {filteredMemoryRecords.length === 0 ? (
                <div className="p-3 rounded-lg border border-stone-300 dark:border-stone-800 text-stone-600 dark:text-stone-400">
                  No records in this partition yet. Run a 15-step research query or store an entry above.
                </div>
              ) : (
                filteredMemoryRecords.map((r) => (
                  <div
                    key={r.id}
                    className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-800 bg-stone-300/40 dark:bg-[#181818] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-900 dark:text-stone-100 truncate">{r.title}</span>
                      <span className="font-mono text-[10px] text-stone-600 dark:text-stone-400 shrink-0">
                        v{r.version} · {r.verifiedByExternalSource ? 'VERIFIED' : 'INTERNAL'}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-700 dark:text-stone-300 line-clamp-2">{r.content}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
