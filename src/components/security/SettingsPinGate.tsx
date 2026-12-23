/**
 * M2 Intelligence AI - Settings Access PIN Gate
 * Locks entry into Settings exclusively (leaving user Profile unlocked)
 * behind a permanently locked, unchangeable server-verified PIN.
 */

import React, { useEffect, useState } from 'react';
import {
  Lock,
  Unlock,
  KeyRound,
  Eye,
  EyeOff,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Delete,
} from 'lucide-react';
import { MasterAuthClient, type SettingsAuthState } from '../../core/security/MasterAuthClient.js';

interface SettingsPinGateProps {
  compact?: boolean;
  onBack?: () => void;
  onUnlocked?: () => void;
}

export const SettingsPinGate: React.FC<SettingsPinGateProps> = ({
  compact = false,
  onBack,
  onUnlocked,
}) => {
  const client = MasterAuthClient.getInstance();
  const [authState, setAuthState] = useState<SettingsAuthState>(() => client.getSettingsState());
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const unsub = client.subscribeSettings(setAuthState);
    client.refreshSettingsStatus();
    return () => unsub();
  }, [client]);

  const handleDigitPress = (digit: string) => {
    setError(null);
    setPin((prev) => (prev.length < 12 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setPin('');
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (pin.trim().length < 4) {
      setError('Shigar da lambobin shiga Settings (lambobi 4).');
      return;
    }

    setBusy(true);
    const res = await client.unlockSettings(pin.trim());
    setBusy(false);

    if (!res.success) {
      setPin('');
      setError(res.error || 'Lambobin shiga ba daidai ba ne.');
      return;
    }

    setPin('');
    setFeedback('An buɗe Settings.');
    onUnlocked?.();
  };

  if (!authState.loaded) {
    return (
      <div className="flex items-center justify-center p-8 text-xs text-stone-600 dark:text-stone-400 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Checking Settings Access Lock...</span>
      </div>
    );
  }

  // Unlocked status card (rendered inside Settings -> Security — PIN is permanently locked & unchangeable)
  if (compact && authState.authorized) {
    return (
      <div className="rounded-xl border border-stone-400/70 dark:border-stone-700/80 bg-stone-300/60 dark:bg-[#181818] p-3 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                Settings Access PIN · Permanently Locked
              </div>
              <div className="text-[11px] text-stone-600 dark:text-stone-400">
                An rufe lambobin shiga Settings har abada (Unchangeable).
              </div>
            </div>
          </div>
          <button
            type="button"
            id="btn-lock-settings-panel"
            onClick={() => client.lockSettings()}
            className="px-2.5 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-[11px] font-semibold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer shrink-0"
          >
            <Lock className="w-3 h-3" />
            <span>Lock Settings</span>
          </button>
        </div>

        <div className="px-2.5 py-2 rounded-lg bg-stone-200/80 dark:bg-[#121212] border border-stone-400/50 dark:border-stone-800 text-[11px] text-stone-700 dark:text-stone-300 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Ba za a iya sauya wannan PIN ɗin ba (Locked &amp; Unchangeable).</span>
        </div>
      </div>
    );
  }

  const isLockedOut = Boolean(authState.remainingLockSeconds > 0);
  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center">
      <div className="m2-skin-modal rounded-2xl border border-stone-400/70 dark:border-stone-700/80 bg-stone-300/65 dark:bg-[#181818] p-4 space-y-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-white dark:bg-[#222222] border border-stone-800 dark:border-stone-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-950 dark:text-white">
              Settings Access PIN
            </h3>
            <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-0.5 leading-relaxed">
              Shigar da lambobin shiga don buɗe Settings na M2 Intelligence AI. (Locked &amp; Unchangeable — Profile yana buɗe ba tare da PIN ba.)
            </p>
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

        <form onSubmit={handleUnlock} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold block text-stone-800 dark:text-stone-200">
              Lambobin Shiga Settings (PIN)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-2.5 text-stone-500" />
              <input
                id="input-settings-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                disabled={isLockedOut || busy}
                placeholder={
                  isLockedOut
                    ? `Locked for ${authState.remainingLockSeconds}s...`
                    : 'Enter Settings PIN...'
                }
                className="m2-skin-input w-full pl-9 pr-9 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#121212] text-sm tracking-widest font-mono text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-600 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPin((s) => !s)}
                className="absolute right-2.5 top-2 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                aria-label="Toggle PIN visibility"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Touch-friendly Numeric PIN Keypad */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {keypadDigits.map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={isLockedOut || busy}
                onClick={() => handleDigitPress(digit)}
                className="py-2 rounded-xl bg-stone-200/90 dark:bg-[#121212] hover:bg-stone-200 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700/80 text-sm font-semibold text-stone-900 dark:text-stone-100 transition cursor-pointer disabled:opacity-50"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              disabled={isLockedOut || busy}
              onClick={handleClear}
              className="py-2 rounded-xl bg-stone-200/80 dark:bg-[#141414] hover:bg-stone-300 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700/80 text-[11px] font-semibold text-stone-700 dark:text-stone-300 transition cursor-pointer disabled:opacity-50"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={isLockedOut || busy}
              onClick={() => handleDigitPress('0')}
              className="py-2 rounded-xl bg-stone-200/90 dark:bg-[#121212] hover:bg-stone-200 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700/80 text-sm font-semibold text-stone-900 dark:text-stone-100 transition cursor-pointer disabled:opacity-50"
            >
              0
            </button>
            <button
              type="button"
              disabled={isLockedOut || busy}
              onClick={handleBackspace}
              aria-label="Backspace"
              className="py-2 rounded-xl bg-stone-200/80 dark:bg-[#141414] hover:bg-stone-300 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700/80 text-stone-700 dark:text-stone-300 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-[#1f1f1f] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              id="btn-submit-settings-pin"
              disabled={busy || isLockedOut}
              className="m2-skin-primary-btn flex-1 px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Unlock className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>Unlock Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
