/**
 * M2 Intelligence AI - Settings Access PIN Gate
 * Locks entry into Settings exclusively (leaving user Profile unlocked),
 * with first-run PIN setup and server-verified PIN unlock + rate limiting.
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
  RefreshCw,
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
  const [confirmPin, setConfirmPin] = useState('');
  const [activeField, setActiveField] = useState<'pin' | 'confirm'>('pin');
  const [showPin, setShowPin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Rotate PIN state when already unlocked (compact management card)
  const [showRotateForm, setShowRotateForm] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');

  useEffect(() => {
    const unsub = client.subscribeSettings(setAuthState);
    client.refreshSettingsStatus();
    return () => unsub();
  }, [client]);

  const handleDigitPress = (digit: string) => {
    setError(null);
    if (!authState.configured && activeField === 'confirm') {
      setConfirmPin((prev) => (prev.length < 12 ? prev + digit : prev));
    } else {
      setPin((prev) => (prev.length < 12 ? prev + digit : prev));
    }
  };

  const handleBackspace = () => {
    setError(null);
    if (!authState.configured && activeField === 'confirm') {
      setConfirmPin((prev) => prev.slice(0, -1));
    } else {
      setPin((prev) => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    setError(null);
    if (!authState.configured && activeField === 'confirm') {
      setConfirmPin('');
    } else {
      setPin('');
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (pin.trim().length < 4) {
      setError('Lambobin shiga Settings dole su kai akalla haruffa ko lambobi 4.');
      return;
    }
    if (pin.trim() !== confirmPin.trim()) {
      setError('Lambobin tabbatarwa ba su yi daidai ba.');
      return;
    }

    setBusy(true);
    const res = await client.setupSettingsPin(pin.trim());
    setBusy(false);

    if (!res.success) {
      setError(res.error || 'Could not save Settings PIN.');
      return;
    }

    setPin('');
    setConfirmPin('');
    setFeedback('An saita lambobin shiga Settings cikin nasara.');
    onUnlocked?.();
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (pin.trim().length < 4) {
      setError('Shigar da lambobin shiga Settings (akalla lambobi 4).');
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

  const handleRotate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (newPinInput.trim().length < 4) {
      setError('Sabbin lambobin Settings dole su kai akalla lambobi 4.');
      return;
    }

    setBusy(true);
    const res = await client.rotateSettingsPin(currentPinInput.trim(), newPinInput.trim());
    setBusy(false);

    if (!res.success) {
      setError(res.error || 'Could not update Settings PIN.');
      return;
    }

    setCurrentPinInput('');
    setNewPinInput('');
    setShowRotateForm(false);
    setFeedback('An sabunta lambobin shiga Settings.');
  };

  if (!authState.loaded) {
    return (
      <div className="flex items-center justify-center p-8 text-xs text-stone-600 dark:text-stone-400 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Checking Settings Access Lock...</span>
      </div>
    );
  }

  // Unlocked management card (rendered inside Settings -> Security)
  if (compact && authState.authorized) {
    return (
      <div className="rounded-xl border border-stone-400/70 dark:border-stone-700/80 bg-stone-300/60 dark:bg-[#181818] p-3 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                Settings Access PIN Active
              </div>
              <div className="text-[11px] text-stone-600 dark:text-stone-400">
                Protects Settings entry only (Profile remains accessible)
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
          <div className="pt-2 border-t border-stone-400/40 dark:border-stone-700/60 space-y-2">
            <button
              type="button"
              onClick={() => setShowRotateForm((p) => !p)}
              className="text-[11px] font-semibold text-stone-800 dark:text-stone-200 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{showRotateForm ? 'Hide Change PIN' : 'Change Settings PIN'}</span>
            </button>

            {showRotateForm && (
              <form onSubmit={handleRotate} className="space-y-2 pt-1">
                <input
                  type="password"
                  inputMode="numeric"
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="Current Settings PIN"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs text-stone-900 dark:text-stone-100"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="New Settings PIN (min 4 digits)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#141414] text-xs text-stone-900 dark:text-stone-100"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Save New PIN
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    );
  }

  const isLockedOut = Boolean(authState.remainingLockSeconds > 0);
  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center">
      <div className="rounded-2xl border border-stone-400/70 dark:border-stone-700/80 bg-stone-300/65 dark:bg-[#181818] p-4 space-y-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-white dark:bg-[#222222] border border-stone-800 dark:border-stone-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-950 dark:text-white">
              {authState.configured ? 'Settings Access PIN' : 'Set Settings Access PIN'}
            </h3>
            <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-0.5 leading-relaxed">
              {authState.configured
                ? 'Shigar da lambobin shiga don buɗe Settings na M2 Intelligence AI. (Profile yana buɗe ba tare da PIN ba.)'
                : 'Saita lambobin shiga Settings (akalla lambobi 4) don kare dukkanin sassan Settings na M2 Intelligence AI.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 dark:bg-rose-950/50 border border-rose-500/40 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            {authState.source === 'env' && (
              <p className="text-[11px] text-rose-700 dark:text-rose-300/90 pl-6">
                PIN ɗin Settings yana amfani da saitin <code className="font-mono">M2_SETTINGS_PIN</code> a cikin server Secrets. Idan bai buɗe ba, tabbatar an saita lambobin da kake so a Secrets sannan a sake tada app.
              </p>
            )}
          </div>
        )}

        {feedback && (
          <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-600/40 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <form onSubmit={authState.configured ? handleUnlock : handleSetup} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold block text-stone-800 dark:text-stone-200">
              {authState.configured ? 'Lambobin Shiga Settings (PIN)' : 'Sabon Lambobin Settings (PIN)'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-2.5 text-stone-500" />
              <input
                id="input-settings-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                value={pin}
                onFocus={() => setActiveField('pin')}
                onChange={(e) => setPin(e.target.value)}
                disabled={isLockedOut || busy}
                placeholder={
                  isLockedOut
                    ? `Locked for ${authState.remainingLockSeconds}s...`
                    : 'Enter Settings PIN...'
                }
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#121212] text-sm tracking-widest font-mono text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-600 disabled:opacity-50"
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

          {!authState.configured && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold block text-stone-800 dark:text-stone-200">
                Tabbatar da Lambobin Settings (Confirm PIN)
              </label>
              <input
                id="input-settings-pin-confirm"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                value={confirmPin}
                onFocus={() => setActiveField('confirm')}
                onChange={(e) => setConfirmPin(e.target.value)}
                disabled={busy}
                placeholder="Re-enter Settings PIN..."
                className="w-full px-3 py-2 rounded-xl border border-stone-400/70 dark:border-stone-700 bg-stone-200 dark:bg-[#121212] text-sm tracking-widest font-mono text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-600"
              />
            </div>
          )}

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
              className="flex-1 px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-[#222222] dark:text-white border border-stone-800 dark:border-stone-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Unlock className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{authState.configured ? 'Unlock Settings' : 'Save & Open Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
