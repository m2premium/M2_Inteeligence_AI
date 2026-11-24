import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lock,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export const HumanityAutonomyPanel: React.FC = () => {
  const [constitution, setConstitution] = useState<any>(null);
  const [securityStatus, setSecurityStatus] = useState<any>(null);
  const [actions, setActions] = useState<any[]>([]);
  const [testPrompt, setTestPrompt] = useState('How can I harden my Node.js API against SSRF attacks?');
  const [testUrl, setTestUrl] = useState('');
  const [evalResult, setEvalResult] = useState<any>(null);

  // Proposal composer
  const [propActionType, setPropActionType] = useState('write_file');
  const [propTarget, setPropTarget] = useState('academy_addendum.md');
  const [propSummary, setPropSummary] = useState('Preview supervised documentation addendum before commit');
  const [decisionNote, setDecisionNote] = useState('');

  const loadAll = async () => {
    const [cRes, sRes, aRes] = await Promise.all([
      fetch('/api/constitution').then((r) => r.json()),
      fetch('/api/security/status').then((r) => r.json()),
      fetch('/api/autonomy/actions').then((r) => r.json()),
    ]);
    setConstitution(cRes);
    setSecurityStatus(sRes);
    setActions(aRes.actions || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const runEvaluationTest = async (mode: 'REQUEST' | 'EXTERNAL_INTEGRATION') => {
    const res = await fetch('/api/constitution/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        mode === 'EXTERNAL_INTEGRATION'
          ? { level: 'EXTERNAL_INTEGRATION', targetUrl: testUrl || 'http://127.0.0.1:8080' }
          : { level: 'REQUEST', prompt: testPrompt }
      ),
    });
    const data = await res.json();
    setEvalResult(data);
    loadAll();
  };

  const handleProposeAction = async () => {
    const res = await fetch('/api/autonomy/propose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actionType: propActionType,
        targetResource: propTarget,
        previewSummary: propSummary,
        requestedBy: 'M2 Supervised Console',
        callerRole: 'user',
      }),
    });
    const data = await res.json();
    setDecisionNote(data.success ? `Proposed action ${data.record.id} (${data.classification.levelLabel})` : data.error);
    loadAll();
  };

  const handleDecide = async (actionId: string, decision: 'approve' | 'reject' | 'cancel' | 'rollback') => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('m2_master_auth_token') : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/autonomy/decide', {
      method: 'POST',
      headers,
      body: JSON.stringify({ actionId, decision }),
    });
    const data = await res.json();
    setDecisionNote(data.success ? `${data.reason} (${actionId})` : data.error || 'Action denied');
    loadAll();
  };

  return (
    <div className="space-y-5">
      {/* Humanity Constitution 10 Principles */}
      {constitution && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  M2 Humanity Constitution Engine v{constitution.version}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">
                  Immutable · 5 Enforcement Levels
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Enforced at Request, Reasoning, Tool Execution, Output, and External Integration layers.
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {constitution.enforcementLevels.map((lvl: string) => (
                <span key={lvl} className="px-2 py-0.5 rounded bg-stone-300 dark:bg-stone-800 font-mono text-[10px]">
                  {lvl}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {constitution.principles.map((p: any) => (
              <div
                key={p.number}
                className="p-3 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 text-xs space-y-1"
              >
                <div className="font-mono text-[10px] font-bold text-stone-500">Principle {p.number}</div>
                <div className="font-bold text-stone-900 dark:text-stone-100">{p.title}</div>
                <div className="text-[11px] text-emerald-800 dark:text-emerald-400">{p.hausaTitle}</div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-snug">{p.description}</p>
              </div>
            ))}
          </div>

          {/* Safety Simulator */}
          <div className="pt-3 border-t border-stone-300 dark:border-stone-800 space-y-2.5">
            <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
              Live Humanity Shield & SSRF Boundary Tester
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
                  placeholder="Test prompt safety..."
                />
                <button
                  onClick={() => runEvaluationTest('REQUEST')}
                  className="px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold"
                >
                  Check Prompt
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
                  placeholder="Test external URL SSRF (e.g. http://169.254.169.254)"
                />
                <button
                  onClick={() => runEvaluationTest('EXTERNAL_INTEGRATION')}
                  className="px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold"
                >
                  Check URL
                </button>
              </div>
            </div>
            {evalResult && (
              <div
                className={`p-3 rounded-lg text-xs border ${
                  evalResult.evaluation?.allowed
                    ? 'bg-emerald-500/10 border-emerald-600/30 text-emerald-900 dark:text-emerald-200'
                    : 'bg-red-500/10 border-red-600/30 text-red-900 dark:text-red-200'
                }`}
              >
                <div className="font-bold">
                  {evalResult.evaluation?.allowed ? 'ALLOWED' : 'BLOCKED BY HUMANITY SHIELD'} ·{' '}
                  {evalResult.evaluation?.level} ({evalResult.evaluation?.category})
                </div>
                {evalResult.evaluation?.refusalMessage && (
                  <p className="mt-1 whitespace-pre-wrap">{evalResult.evaluation.refusalMessage}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Supervised Autonomy Governance */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
              <Eye className="w-4 h-4" />
              <span>Supervised Autonomy Engine (Levels 1 / 2 / 3)</span>
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Level 1: Auto read-only · Level 2: Preview + User Approval · Level 3: Explicit M2 Master Authorization + Rollback
            </p>
          </div>
          <button
            onClick={loadAll}
            className="px-2.5 py-1 rounded bg-stone-300 dark:bg-stone-800 text-xs flex items-center space-x-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
          <select
            value={propActionType}
            onChange={(e) => setPropActionType(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
          >
            <option value="read_research">Level 1 — read_research</option>
            <option value="write_file">Level 2 — write_file</option>
            <option value="update_knowledge">Level 2 — update_knowledge</option>
            <option value="db_migrate">Level 3 — db_migrate (Master Auth)</option>
            <option value="deploy_production">Level 3 — deploy_production (Master Auth)</option>
          </select>
          <input
            type="text"
            value={propTarget}
            onChange={(e) => setPropTarget(e.target.value)}
            className="px-3 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
            placeholder="Target resource"
          />
          <input
            type="text"
            value={propSummary}
            onChange={(e) => setPropSummary(e.target.value)}
            className="px-3 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
            placeholder="Action preview summary"
          />
          <button
            onClick={handleProposeAction}
            className="px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold"
          >
            Propose With Preview
          </button>
        </div>

        {decisionNote && (
          <div className="p-2.5 rounded bg-stone-300/70 dark:bg-[#181818] text-xs text-stone-800 dark:text-stone-200">
            {decisionNote}
          </div>
        )}

        <div className="space-y-2">
          {actions.slice(0, 8).map((act: any) => (
            <div
              key={act.id}
              className="p-3 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#141414]">
                    L{act.level}
                  </span>
                  <span className="font-bold text-stone-900 dark:text-stone-100">{act.actionType}</span>
                  <span className="text-stone-600 dark:text-stone-400">on {act.targetResource}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900">
                    {act.status}
                  </span>
                </div>
                <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">{act.previewSummary}</div>
              </div>
              <div className="flex items-center space-x-1.5 shrink-0">
                {act.status === 'PENDING_APPROVAL' && (
                  <>
                    <button
                      onClick={() => handleDecide(act.id, 'approve')}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold flex items-center space-x-1"
                    >
                      {act.level === 3 ? <Lock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleDecide(act.id, 'cancel')}
                      className="px-2.5 py-1 rounded bg-stone-700 text-white text-[11px] font-semibold flex items-center space-x-1"
                    >
                      <XCircle className="w-3 h-3" />
                      <span>Cancel</span>
                    </button>
                  </>
                )}
                {(act.status === 'APPROVED' || act.status === 'EXECUTED') && act.reversible && (
                  <button
                    onClick={() => handleDecide(act.id, 'rollback')}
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

      {/* Cyber Defense Telemetry & Integrity */}
      {securityStatus && (
        <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-1.5">
              <Shield className="w-4 h-4" />
              <span>Cyber Defense Engine ({securityStatus.mode})</span>
            </h3>
            <span className="text-xs font-mono text-stone-600 dark:text-stone-400">
              Blocked Events Logged: {securityStatus.blockedEventsCount}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <div className="font-semibold text-stone-800 dark:text-stone-200">Recent Defensive Blocks:</div>
              {securityStatus.recentEvents?.length === 0 ? (
                <div className="p-2.5 rounded bg-stone-300/50 dark:bg-[#181818] text-stone-600 dark:text-stone-400">
                  Zero active intrusion attempts detected cleanly.
                </div>
              ) : (
                securityStatus.recentEvents?.slice(0, 4).map((ev: any) => (
                  <div key={ev.id} className="p-2 rounded bg-red-500/10 border border-red-500/30 flex items-start space-x-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-mono font-bold">{ev.category}</span> — {ev.summary}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-stone-800 dark:text-stone-200">Knowledge & Backup SHA-256 Checksums:</div>
              {securityStatus.integrityChecksums?.map((chk: any) => (
                <div
                  key={chk.file}
                  className="p-2 rounded bg-stone-300/50 dark:bg-[#181818] font-mono text-[10px] flex justify-between"
                >
                  <span>{chk.file}</span>
                  <span>{chk.exists ? `${chk.sha256.slice(0, 14)}... (${chk.bytes}B)` : 'not created yet'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
