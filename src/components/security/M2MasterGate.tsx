/**
 * M2 Intelligence AI - M2 Master Core Brain Authorization Gate
 * Protects M2 Intelligence AI's core brain, intelligence settings, adaptive memory,
 * background research, and engineering studios behind verified M2 Master permission.
 */

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  Eye,
  EyeOff,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  MasterAuthClient,
  type MasterAuthState,
  type MasterAuditEntryView,
} from '../../core/security/MasterAuthClient.js';

interface M2MasterGateProps {
  contextLabel?: string;
  compact?: boolean;
  onUnlocked?: () => void;
  onBackToChat?: () => void;
}

export const M2MasterGate: React.FC<M2MasterGateProps> = ({
  contextLabel = 'M2 Core Brain & Architecture',
  compact = false,
  onUnlocked,
  onBackToChat,
}) => {
  const client = MasterAuthClient.getInstance();
  const [authState, setAuthState] = useState<MasterAuthState>(() => client.getState());
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Key rotation & audit log state when unlocked
  const [currentKeyInput, setCurrentKeyInput] = useState('');
  const [newKeyInput, setNewKeyInput] = useState('');
  const [auditEntries, setAuditEntries] = useState<MasterAuditEntryView[]>([]);
  const [showRotateForm, setShowRotateForm] = useState(false);

  useEffect(() => {
    const unsub = client.subscribe(setAuthState);
    client.refreshStatus();
    return () => unsub();
  }, [client]);

  useEffect(() => {
    if (authState.authorized) {
      client.fetchAuditLog().then(setAuditEntries);
    } else {
      setAuditEntries([]);
    }
  }, [authState.authorized, client]);

  const handleSetupClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (passcode.trim().length < 8) {
      setError('M2 Master key must be at least 8 characters.');
      return;
    }
    if (passcode.trim() !== confirmPasscode.trim()) {
      setError('Confirmation key does not match.');
      return;
    }

    setBusy(true);
    const res = await client.setupMasterPasscode(passcode.trim());
    setBusy(false);

    if (!res.success) {
      setError(res.error || 'Setup failed.');
      return;
    }

    setPasscode('');
    setConfirmPasscode('');
    setFeedback('M2 Master Core Brain lock claimed and activated.');
    onUnlocked?.();
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!passcode.trim()) {
      setError('Enter the M2 Master authorization key.');
      return;
    }

    setBusy(true);
    const res = await client.unlock(passcode.trim());
    setBusy(false);

    if (!res.success) {
      setError(res.error || 'Authorization denied.');
      return;
    }

    setPasscode('');
    setFeedback('M2 Master verified. Core Brain unlocked for this session.');
    onUnlocked?.();
  };

  const handleRotate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (newKeyInput.trim().length < 8) {
      setError('New M2 Master key must be at least 8 characters.');
      return;
    }

    setBusy(true);
    const res = await client.rotatePasscode(currentKeyInput.trim(), newKeyInput.trim());
    setBusy(false);

    if (!res.success) {
      setError(res.error || 'Could not update key.');
      return;
    }

    setCurrentKeyInput('');
    setNewKeyInput('');
    setShowRotateForm(false);
    setFeedback('M2 Master authorization key updated.');
    client.fetchAuditLog().then(setAuditEntries);
  };

  if (!authState.loaded) {
    return (
      <div className="flex items-center justify-center p-8 text-xs text-stone-600 dark:text-stone-400 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Verifying M2 Master Brain Security Gate...</span>
      </div>
    );
  }

  // Unlocked control view (used when explicitly rendered inside Settings -> Security)
  if (authState.authorized) {
    return (
      <div className="rounded-xl border border-emerald-600/40 dark:border-emerald-800 bg-emerald-500/10 dark:bg-emerald-950/30 p-3.5 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                M2 Master Verified · Core Brain Unlocked
              </div>
              <div className="text-[11px] text-stone-600 dark:text-stone-400">
                {authState.expiresAt
                  ? `Session expires at ${new Date(authState.expiresAt).toLocaleTimeString()}`
                  : 'Authorized in memory'}
              </div>
            </div>
          </div>
          <button
            type="button"
            id="btn-lock-m2-brain"
            onClick={() => client.lock()}
            className="px-2.5 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-[11px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer shrink-0"
          >
            <Lock className="w-3 h-3" />
            <span>Lock Brain</span>
          </button>
        </div>

        {feedback && (
          <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-600/30 text-emerald-900 dark:text-emerald-200 text-[11px] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-800 dark:text-rose-300 text-[11px] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {authState.source === 'vault' && (
          <div className="pt-2 border-t border-emerald-600/20 space-y-2">
            <button
              type="button"
              onClick={() => setShowRotateForm((p) => !p)}
              className="text-[11px] font-semibold text-stone-800 dark:text-stone-200 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{showRotateForm ? 'Hide Key Rotation' : 'Change M2 Master Key'}</span>
            </button>

            {showRotateForm && (
              <form onSubmit={handleRotate} className="space-y-2 pt-1">
                <input
                  type="password"
                  value={currentKeyInput}
                  onChange={(e) => setCurrentKeyInput(e.target.value)}
                  placeholder="Current M2 Master key"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#181818] text-xs text-stone-900 dark:text-stone-100"
                />
                <input
                  type="password"
                  value={newKeyInput}
                  onChange={(e) => setNewKeyInput(e.target.value)}
                  placeholder="New M2 Master key (min 8 chars)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#181818] text-xs text-stone-900 dark:text-stone-100"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Update Key
                </button>
              </form>
            )}
          </div>
        )}

        {auditEntries.length > 0 && (
          <div className="pt-2 border-t border-emerald-600/20 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
              Recent Brain Access Audit ({auditEntries.length})
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {auditEntries.slice(0, 6).map((entry) => (
                <div
                  key={entry.id}
                  className="p-1.5 rounded-lg bg-stone-200/80 dark:bg-[#181818] border border-stone-300 dark:border-stone-800 flex items-center justify-between gap-2 text-[10px]"
                >
                  <span className="truncate text-stone-800 dark:text-stone-200">{entry.detail}</span>
                  <span
                    className={`font-mono uppercase shrink-0 ${
                      entry.outcome === 'success'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {entry.outcome}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const isLockedOut = Boolean(authState.remainingLockSeconds > 0);

  return (
    <div
      className={`${
        compact ? 'p-3.5' : 'max-w-lg mx-auto my-6 sm:my-10 p-5 sm:p-6'
      } rounded-2xl border border-stone-400/70 dark:border-stone-700/80 bg-stone-300/70 dark:bg-[#141414] text-stone-900 dark:text-stone-100 shadow-lg space-y-4`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-white dark:bg-[#222222] border border-stone-800 dark:border-stone-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-950 dark:text-white">
              M2 Master Core Brain Protection
            </h3>
            <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-0.5 leading-relaxed">
              <strong>Sai da izinin M2 Master</strong> za a iya shiga ko gyara <strong>{contextLabel}</strong>. Ba a barin kowa ya shiga ƙwaƙwalwar M2 Intelligence AI ba tare da sahalewar M2 Master ba.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-500/15 dark:bg-rose-950/50 border border-rose-500/40 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-600/40 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {!authState.configured ? (
        <form onSubmit={handleSetupClaim} className="space-y-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-[11px] text-stone-800 dark:text-amber-200 leading-relaxed">
            <strong>First-Run M2 Master Key Setup:</strong> Create the M2 Master Authorization Key (minimum 8 characters) to lock and protect M2 Intelligence AI&apos;s core brain.
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold block text-stone-800 dark:text-stone-200">
              Create M2 Master Key
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-2.5 text-stone-500" />
              <input
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Minimum 8 characters..."
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#1b1b1b] text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-600"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((s) => !s)}
                className="absolute right-2.5 top-2 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                aria-label="Toggle visibility"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold block text-stone-800 dark:text-stone-200">
              Confirm M2 Master Key
            </label>
            <input
              type={showPasscode ? 'text' : 'password'}
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="Re-enter M2 Master key..."
              className="w-full px-3 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#1b1b1b] text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-600"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {onBackToChat ? (
              <button
                type="button"
                onClick={onBackToChat}
                className="px-3 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-[#1f1f1f] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Chat</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={busy}
              id="btn-setup-m2-master-key"
              className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />}
              <span>Activate M2 Master Lock</span>
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleUnlock} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold block text-stone-800 dark:text-stone-200">
              M2 Master Authorization Key
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-2.5 text-stone-500" />
              <input
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                disabled={isLockedOut || busy}
                placeholder={
                  isLockedOut
                    ? `Locked for ${authState.remainingLockSeconds}s...`
                    : 'Enter M2 Master authorization key...'
                }
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#1b1b1b] text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-600 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((s) => !s)}
                className="absolute right-2.5 top-2 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                aria-label="Toggle visibility"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {onBackToChat ? (
              <button
                type="button"
                onClick={onBackToChat}
                className="px-3 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-[#1f1f1f] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Chat</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={busy || isLockedOut}
              id="btn-unlock-m2-master-brain"
              className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlock className="w-3.5 h-3.5 text-emerald-400" />}
              <span>Authorize &amp; Unlock</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
