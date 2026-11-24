import React, { useEffect, useState } from 'react';
import { CheckCircle2, Cloud, Cpu, RefreshCw, RotateCcw, Server, Users } from 'lucide-react';

export const HybridProvidersPanel: React.FC = () => {
  const [providersState, setProvidersState] = useState<any>(null);
  const [updatesState, setUpdatesState] = useState<any>(null);
  const [checkpoint, setCheckpoint] = useState<any>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [propDomain, setPropDomain] = useState<'language' | 'technical' | 'law'>('language');
  const [propTargetId, setPropTargetId] = useState('sakkwatanci');
  const [propTitle, setPropTitle] = useState('Sakkwatanci Regional Note');
  const [propContent, setPropContent] = useState('Verified Western Hausa dialect lexical note for Talata Mafara / Sokoto usage.');

  const loadAll = async () => {
    const [pRes, uRes, cRes] = await Promise.all([
      fetch('/api/providers/status').then((r) => r.json()),
      fetch('/api/academy/updates').then((r) => r.json()),
      fetch('/api/platform/checkpoint').then((r) => r.json()),
    ]);
    setProvidersState(pRes);
    setUpdatesState(uRes);
    setCheckpoint(cRes.checkpoint);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const authHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('m2_master_auth_token') : null;
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  const handleProposeKnowledgeUpdate = async () => {
    const res = await fetch('/api/academy/updates/propose', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        domain: propDomain,
        targetId: propTargetId,
        title: propTitle,
        summary: 'Safe supervised knowledge addendum',
        content: propContent,
        source: 'M2 Academy Studio',
      }),
    });
    const data = await res.json();
    setActionMessage(data.success ? `Created knowledge update proposal ${data.proposal.id}` : data.error);
    loadAll();
  };

  const handleUpdateLifecycle = async (endpoint: 'apply' | 'rollback', proposalId: string) => {
    const res = await fetch(`/api/academy/updates/${endpoint}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ proposalId }),
    });
    const data = await res.json();
    setActionMessage(
      data.success
        ? `Proposal ${proposalId} is now ${data.proposal.status}`
        : data.error || 'M2 Master authorization required.'
    );
    loadAll();
  };

  return (
    <div className="space-y-5">
      {/* Free Community Access & Fair Resource Queue */}
      {providersState && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <span>Free Community Access & Hybrid AI Providers</span>
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                {providersState.communityAccess?.pricingTier} · Zero Daily Question Quota ·{' '}
                {providersState.communityAccess?.privacyGuarantee}
              </p>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-600/30 text-emerald-800 dark:text-emerald-300 font-semibold">
                {providersState.communityAccess?.pricingTier}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-stone-300 dark:bg-stone-800 font-mono text-[11px]">
                Queue: {providersState.communityAccess?.fairQueue?.activeInferences}/
                {providersState.communityAccess?.fairQueue?.maxConcurrentInferences}
              </span>
              <button onClick={loadAll} className="p-1.5 rounded-lg bg-stone-300 dark:bg-stone-800">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {providersState.providers?.map((p: any) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
                    {p.kind === 'cloud' ? (
                      <Cloud className="w-3.5 h-3.5" />
                    ) : p.kind === 'local' ? (
                      <Cpu className="w-3.5 h-3.5" />
                    ) : (
                      <Server className="w-3.5 h-3.5" />
                    )}
                    <span>{p.label}</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      p.healthy
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                        : p.configured
                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'bg-stone-300 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {p.healthy ? 'HEALTHY' : p.configured ? 'STANDBY' : 'OPTIONAL ENV'}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-stone-600 dark:text-stone-400">Model: {p.model}</div>
                {p.endpointConfiguredRedacted && (
                  <div className="font-mono text-[10px] text-stone-500">
                    Endpoint: {p.endpointConfiguredRedacted}
                  </div>
                )}
                <div className="text-[11px] text-stone-600 dark:text-stone-400">
                  Calls: {p.totalCalls} · Failures: {p.failures}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safe Knowledge Update & Rollback Workflow */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Safe Academy Knowledge Update & Rollback Ledger
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400">{updatesState?.governanceRule}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
          <select
            value={propDomain}
            onChange={(e) => setPropDomain(e.target.value as any)}
            className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
          >
            <option value="language">Domain: Language</option>
            <option value="technical">Domain: Technical</option>
            <option value="law">Domain: Law</option>
          </select>
          <input
            type="text"
            value={propTargetId}
            onChange={(e) => setPropTargetId(e.target.value)}
            className="px-3 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
            placeholder="Target ID"
          />
          <input
            type="text"
            value={propTitle}
            onChange={(e) => setPropTitle(e.target.value)}
            className="px-3 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
            placeholder="Proposal Title"
          />
          <button
            onClick={handleProposeKnowledgeUpdate}
            className="px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold"
          >
            Propose Update (Master Auth)
          </button>
        </div>

        <textarea
          value={propContent}
          onChange={(e) => setPropContent(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 text-xs rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
        />

        {actionMessage && (
          <div className="p-2.5 rounded bg-stone-300/70 dark:bg-[#181818] text-xs">{actionMessage}</div>
        )}

        <div className="space-y-2">
          {(updatesState?.proposals || []).slice(0, 6).map((p: any) => (
            <div
              key={p.id}
              className="p-3 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <div className="font-bold text-stone-900 dark:text-stone-100">
                  [{p.domain}] {p.title}{' '}
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#141414]">
                    {p.status}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                  SHA256: {p.checksumSha256?.slice(0, 16)}... · Target: {p.targetId}
                </div>
              </div>
              <div className="flex items-center space-x-1.5">
                {p.status === 'PENDING_REVIEW' && (
                  <button
                    onClick={() => handleUpdateLifecycle('apply', p.id)}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold flex items-center space-x-1"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Apply</span>
                  </button>
                )}
                {p.status === 'APPLIED' && (
                  <button
                    onClick={() => handleUpdateLifecycle('rollback', p.id)}
                    className="px-2.5 py-1 rounded bg-amber-600 text-white text-[11px] font-semibold flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Rollback</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Preservation Checkpoint Summary */}
      {checkpoint && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-2 text-xs">
          <div className="font-bold text-stone-900 dark:text-stone-100">
            Preservation Checkpoint v{checkpoint.checkpointVersion} · Stage: {checkpoint.stage}
          </div>
          <div className="text-stone-600 dark:text-stone-400">
            Preserved Modules: {checkpoint.preservedExistingModules?.length} · Integrated Extensions:{' '}
            {checkpoint.integratedNewModules?.length}
          </div>
        </div>
      )}
    </div>
  );
};
