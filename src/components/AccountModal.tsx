/**
 * M2 Intelligence AI - Phase 22: Profile & Account Modal
 * Supports:
 * - Google Sign-In
 * - Email & Password Sign-in / Registration
 * - Phone number & OTP Sign-in
 * - Local Guest usage without mandatory login
 * - Synchronization status & Cloud Vault controls
 * - Secure logout
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Sparkles,
  Cloud,
  CloudOff,
  Lock,
} from 'lucide-react';
import { AccountManager, type UserProfile } from '../core/auth/AccountManager.js';
import {
  GlobalThemeManager,
  type GlobalThemeId,
} from '../core/theme/GlobalThemeManager.js';
import { ThemeSelector } from './auth/ThemeSelector.js';
import { AuthModernOrange } from './auth/AuthModernOrange.js';
import { AuthDarkBlue } from './auth/AuthDarkBlue.js';
import { AuthEmeraldNeuralGlass } from './auth/AuthEmeraldNeuralGlass.js';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({ isOpen, onClose }) => {
  const accountManager = AccountManager.getInstance();
  const themeManager = GlobalThemeManager.getInstance();

  const [profile, setProfile] = useState<UserProfile>(accountManager.getProfile());
  const [currentTheme, setCurrentTheme] = useState<GlobalThemeId>(themeManager.getTheme());
  const [authMode, setAuthMode] = useState<'overview' | 'email' | 'phone'>('overview');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsub = accountManager.subscribe(setProfile);
    const unsubTheme = themeManager.subscribe(setCurrentTheme);
    return () => {
      unsub();
      unsubTheme();
    };
  }, [accountManager, themeManager]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      await accountManager.signInWithGoogle();
      setStatusMessage('Successfully authenticated with Google.');
      setTimeout(() => {
        setStatusMessage(null);
        setAuthMode('overview');
      }, 1200);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.includes('@')) {
      setStatusMessage('Please enter a valid email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      await accountManager.signInWithEmail(emailInput, passwordInput);
      setStatusMessage('Signed in with Email.');
      setTimeout(() => {
        setStatusMessage(null);
        setAuthMode('overview');
      }, 1000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectEmailSubmit = async (emailVal: string, passVal: string, _isSignUp: boolean) => {
    setIsSubmitting(true);
    try {
      await accountManager.signInWithEmail(emailVal, passVal);
      await accountManager.triggerSync();
      setStatusMessage(_isSignUp ? 'Account created! Real-time cloud sync active.' : `Signed in as ${emailVal}. Real-time sync verified.`);
      setTimeout(() => {
        setStatusMessage(null);
      }, 2200);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput) {
      setStatusMessage('Please enter a valid phone number.');
      return;
    }
    setIsSubmitting(true);
    try {
      await accountManager.signInWithPhone(phoneInput, otpInput);
      setStatusMessage('Signed in with Phone.');
      setTimeout(() => {
        setStatusMessage(null);
        setAuthMode('overview');
      }, 1000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectPhoneSubmit = async (phoneVal: string, otpVal: string) => {
    setIsSubmitting(true);
    try {
      await accountManager.signInWithPhone(phoneVal, otpVal);
      setStatusMessage('Signed in with Phone.');
      setTimeout(() => {
        setStatusMessage(null);
      }, 1200);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncNow = async () => {
    setIsSubmitting(true);
    try {
      await accountManager.triggerSync();
      setStatusMessage('Cloud Vault synchronization verified.');
      setTimeout(() => setStatusMessage(null), 2500);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    accountManager.logout();
    setStatusMessage('Logged out to Local Guest Mode.');
    setTimeout(() => setStatusMessage(null), 1500);
  };

  // Render Theme 1: Modern Orange
  if (currentTheme === 'modern_orange' || currentTheme === ('theme_2' as any)) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-stone-950/80 backdrop-blur-md overflow-y-auto"
      >
        <AuthModernOrange
          profile={profile}
          onClose={onClose}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSubmit={handleDirectEmailSubmit}
          onPhoneSubmit={handleDirectPhoneSubmit}
          onSyncNow={handleSyncNow}
          onLogout={handleLogout}
          isSubmitting={isSubmitting}
          statusMessage={statusMessage}
          currentTheme={currentTheme}
          onSelectTheme={setCurrentTheme}
        />
      </div>
    );
  }

  // Render Theme 2: Dark Blue
  if (currentTheme === 'dark_blue' || currentTheme === ('theme_3' as any)) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-stone-950/80 backdrop-blur-md overflow-y-auto"
      >
        <AuthDarkBlue
          profile={profile}
          onClose={onClose}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSubmit={handleDirectEmailSubmit}
          onPhoneSubmit={handleDirectPhoneSubmit}
          onSyncNow={handleSyncNow}
          onLogout={handleLogout}
          isSubmitting={isSubmitting}
          statusMessage={statusMessage}
          currentTheme={currentTheme}
          onSelectTheme={setCurrentTheme}
        />
      </div>
    );
  }

  // Render Theme 3: Emerald Neural Glass
  if (currentTheme === 'emerald_neural_glass') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-stone-950/85 backdrop-blur-md overflow-y-auto"
      >
        <AuthEmeraldNeuralGlass
          profile={profile}
          onClose={onClose}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSubmit={handleDirectEmailSubmit}
          onPhoneSubmit={handleDirectPhoneSubmit}
          onSyncNow={handleSyncNow}
          onLogout={handleLogout}
          isSubmitting={isSubmitting}
          statusMessage={statusMessage}
          currentTheme={currentTheme}
          onSelectTheme={setCurrentTheme}
        />
      </div>
    );
  }

  // THEME 1 — Existing Classic Screen (Preserved Exactly)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-bold text-xs">
              M2
            </div>
            <div>
              <h2 id="account-modal-title" className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Account & Synchronization
              </h2>
              <p className="text-[11px] text-stone-500">M2 Intelligence Identity & Cloud Vault</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeSelector currentTheme={currentTheme} onSelectTheme={setCurrentTheme} compact />
            <button
              onClick={onClose}
              aria-label="Close Account Dialog"
              className="p-1.5 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-5">
          {/* Theme Selector Full Showcase */}
          <div className="pb-3 border-b border-stone-100 dark:border-stone-800">
            <ThemeSelector currentTheme={currentTheme} onSelectTheme={setCurrentTheme} />
          </div>

          {statusMessage && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {authMode === 'overview' && (
            <div className="space-y-4">
              {/* Profile Card */}
              <div className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-200/80 dark:border-stone-700/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-stone-200 dark:bg-stone-700 flex items-center justify-center text-stone-700 dark:text-stone-300 font-semibold text-base">
                    {profile.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      {profile.name}
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300 font-medium">
                        {profile.tier}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 font-mono">
                      {profile.email || profile.phone || 'Local Guest Device'}
                    </div>
                  </div>
                </div>

                {profile.provider !== 'guest' ? (
                  <button
                    onClick={handleLogout}
                    title="Sign Out to Local Guest Mode"
                    className="p-2 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                ) : null}
              </div>

              {/* Sync Status Banner */}
              <div className="p-3.5 bg-stone-50 dark:bg-stone-800/40 rounded-xl border border-stone-200/60 dark:border-stone-700/60 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300 font-medium">
                    {profile.syncStatus === 'synced' ? (
                      <Cloud className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <CloudOff className="w-4 h-4 text-stone-400" />
                    )}
                    <span>
                      {profile.syncStatus === 'synced'
                        ? 'Cloud Vault Synchronized'
                        : profile.syncStatus === 'syncing'
                        ? 'Syncing in Progress...'
                        : 'Local-Only Storage (No Login Required)'}
                    </span>
                  </div>
                  {profile.provider !== 'guest' && (
                    <button
                      onClick={handleSyncNow}
                      disabled={isSubmitting}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${isSubmitting ? 'animate-spin' : ''}`} />
                      Sync
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-stone-500">
                  {profile.provider === 'guest'
                    ? 'Your chats, memories, and tools are preserved on this device. Sign in to enable cross-device cloud synchronization and automated snapshot recovery.'
                    : 'End-to-end encrypted differential snapshot synchronization active.'}
                </p>
              </div>

              {/* Sign In Options (if currently Guest) */}
              {profile.provider === 'guest' && (
                <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                  <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 block mb-2">
                    Sign In to Enable Cloud Sync:
                  </span>

                  {/* Google */}
                  <button
                    onClick={handleGoogleSignIn}
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-750 flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {/* Email */}
                    <button
                      onClick={() => setAuthMode('email')}
                      className="py-2 px-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email Login
                    </button>

                    {/* Phone */}
                    <button
                      onClick={() => setAuthMode('phone')}
                      className="py-2 px-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Phone Login
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Email Login Subform */}
          {authMode === 'email' && (
            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">Email Sign-In</span>
                <button
                  type="button"
                  onClick={() => setAuthMode('overview')}
                  className="text-xs text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  Back
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-stone-500 font-medium">Email Address</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="operator@domain.com"
                  className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-stone-500 font-medium">Password</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-400"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-xs font-semibold hover:bg-stone-800 dark:hover:bg-white transition cursor-pointer"
              >
                {isSubmitting ? 'Authenticating...' : 'Sign In with Email'}
              </button>
            </form>
          )}

          {/* Phone Login Subform */}
          {authMode === 'phone' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">Phone & OTP Sign-In</span>
                <button
                  type="button"
                  onClick={() => setAuthMode('overview')}
                  className="text-xs text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  Back
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-stone-500 font-medium">Mobile Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+1 (555) 019-2834"
                  className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-stone-500 font-medium">SMS Verification Code (OTP)</label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="6-digit code"
                  className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 tracking-widest font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-xs font-semibold hover:bg-stone-800 dark:hover:bg-white transition cursor-pointer"
              >
                {isSubmitting ? 'Verifying Code...' : 'Sign In with Phone'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

