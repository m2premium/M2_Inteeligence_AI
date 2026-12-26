/**
 * M2 Intelligence AI — Glassmorphism Authentication Entry Gate
 * Minimalist frosted-glass Login, Signup, Forgot Password, and First-Login Password Update screen.
 * No technical clutter, no hardcoded credentials, smooth animations via motion/react.
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Lock,
  User,
  Mail,
  ArrowLeft,
  KeyRound,
  X,
} from 'lucide-react';
import {
  AuthClient,
  type AuthClientState,
  type SavedLoginProfile,
} from '../../core/auth/AuthClient.js';
import { BackNavigationManager } from '../../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../../core/navigation/useBackNavigation.js';

interface AuthGateScreenProps {
  onAuthenticated: () => void;
  onBackToWelcome?: () => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  onAuthenticated,
  onBackToWelcome,
}) => {
  const authClient = AuthClient.getInstance();
  const credentialGroupRef = useRef<HTMLDivElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const [authState, setAuthState] = useState<AuthClientState>(() => authClient.getState());
  const [mode, setMode] = useState<AuthMode>('login');

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [selectedVaultAccount, setSelectedVaultAccount] = useState<SavedLoginProfile | null>(null);
  const [showCredentialClipboard, setShowCredentialClipboard] = useState(false);

  // Signup form state
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);

  // Forgot password state
  const [forgotIdentifier, setForgotIdentifier] = useState('');

  // UI feedback & animation states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccessTransition, setIsSuccessTransition] = useState(false);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = authClient.subscribe((next) => {
      setAuthState(next);
    });
    void authClient.refreshSavedLogins();
    return unsub;
  }, [authClient]);

  useEffect(() => {
    if (!showCredentialClipboard) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        credentialGroupRef.current &&
        !credentialGroupRef.current.contains(event.target as Node)
      ) {
        setShowCredentialClipboard(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCredentialClipboard(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showCredentialClipboard]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setShowCredentialClipboard(false);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  useHistoryOverlay({
    id: 'auth_step:submode',
    isOpen: mode !== 'login' && !isSuccessTransition,
    tier: 'auth_step',
    label: mode === 'signup' ? 'Create Account' : 'Forgot Password',
    onClose: () => switchMode('login'),
    guardCheck: () => {
      if (isSubmitting) {
        return {
          blocked: true,
          kind: 'transaction',
          title: 'Request In Progress',
          message: 'Please wait for the authentication request to finish.',
          allowConfirmLeave: false,
        };
      }
      if (mode === 'signup' && (signupEmail.trim() || signupPassword || signupConfirm)) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Leave Sign Up?',
          message: 'You have unsaved account details entered. Return to Login?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Back to Login',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  const triggerSuccessAndEnter = () => {
    setShowCredentialClipboard(false);
    setIsSuccessTransition(true);
    setTimeout(() => {
      onAuthenticated();
    }, 550);
  };

  const handleOpenCredentialClipboard = () => {
    // Saved-login popover intentionally hidden on login screen
    setShowCredentialClipboard(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setShowCredentialClipboard(false);

    const cleanUser = username.trim();
    const matchesSelectedVault =
      selectedVaultAccount &&
      !password &&
      (cleanUser.toLowerCase() === (selectedVaultAccount.username || '').toLowerCase() ||
        (selectedVaultAccount.email &&
          cleanUser.toLowerCase() === selectedVaultAccount.email.toLowerCase()));

    if (matchesSelectedVault && selectedVaultAccount) {
      setIsSubmitting(true);
      try {
        const result = await authClient.loginWithSavedAccount(
          selectedVaultAccount.userId,
          rememberMe
        );
        if (!result.success) {
          setSelectedVaultAccount(null);
          setErrorMsg(
            result.error || 'Saved credential expired. Please enter your password.'
          );
          setTimeout(() => passwordInputRef.current?.focus(), 60);
          return;
        }
        triggerSuccessAndEnter();
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!cleanUser || !password) {
      setErrorMsg('Please enter both username and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const shouldSave = rememberMe;
      authClient.setLocalKeepSavingPreference(shouldSave);
      const result = await authClient.login(cleanUser, password, rememberMe, shouldSave);
      if (!result.success) {
        setErrorMsg(result.error || 'Invalid username or password.');
        return;
      }

      triggerSuccessAndEnter();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }
    if (signupPassword !== signupConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const shouldSave = rememberMe;
      authClient.setLocalKeepSavingPreference(shouldSave);
      const result = await authClient.signup(
        cleanEmail,
        signupPassword,
        signupConfirm,
        rememberMe,
        shouldSave
      );
      if (!result.success) {
        setErrorMsg(result.error || 'Could not create account.');
        return;
      }
      triggerSuccessAndEnter();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!forgotIdentifier.trim()) {
      setErrorMsg('Please enter your username or email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authClient.requestPasswordReset(forgotIdentifier);
      if (!res.success) {
        setErrorMsg(res.error || 'Unable to submit reset request.');
        return;
      }
      setInfoMsg(
        res.message ||
          'If a matching account exists, a password reset request has been submitted.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="m2-auth-gate"
      className="min-h-screen w-screen bg-[radial-gradient(circle_at_top,#fafbfc_0%,#eff2f6_52%,#e5e9f0_100%)] text-stone-900 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden select-none"
    >
      {/* Large Circular Frosted Glass Surface Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <motion.div
          animate={
            isSuccessTransition
              ? { scale: 1.07, opacity: 0.94 }
              : isSubmitting
              ? { scale: [1, 1.02, 1], opacity: 0.85 }
              : isCardHovered
              ? { scale: 1.045, opacity: 0.92 }
              : { scale: 1, opacity: 0.78 }
          }
          transition={{ duration: isSubmitting ? 1.4 : 0.35, repeat: isSubmitting ? Infinity : 0 }}
          className={`m2-auth-halo w-[410px] h-[410px] sm:w-[540px] sm:h-[540px] rounded-full bg-white/58 backdrop-blur-3xl border border-white/95 transition-shadow duration-300 ${
            isCardHovered
              ? 'shadow-[0_60px_150px_-6px_rgba(15,23,42,0.52),0_28px_70px_-8px_rgba(15,23,42,0.34)]'
              : 'shadow-[0_48px_130px_-8px_rgba(15,23,42,0.42),0_24px_56px_-10px_rgba(15,23,42,0.28)]'
          }`}
        />
        <div className="m2-auth-orb absolute -top-20 -left-16 w-72 h-72 rounded-full bg-slate-200/50 blur-3xl" />
        <div className="m2-auth-orb absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-slate-300/40 blur-3xl" />
      </div>

      {/* Centered Frosted Glass Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={
          isSuccessTransition
            ? { opacity: 0.98, scale: 1.01, y: -4 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        whileHover={{ y: -7, scale: 1.015 }}
        onHoverStart={() => setIsCardHovered(true)}
        onHoverEnd={() => setIsCardHovered(false)}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="m2-auth-card relative z-10 w-full max-w-[400px] sm:max-w-[420px] rounded-[28px] bg-white/70 hover:bg-white/84 backdrop-blur-2xl border-2 border-white/90 hover:border-white shadow-[0_40px_100px_-10px_rgba(15,23,42,0.48),0_22px_50px_-10px_rgba(15,23,42,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] hover:shadow-[0_58px_135px_-6px_rgba(15,23,42,0.62),0_30px_65px_-6px_rgba(15,23,42,0.42),inset_0_1px_0_rgba(255,255,255,1)] transition-[background-color,border-color,box-shadow] duration-300 p-6 sm:p-8"
      >
        {onBackToWelcome && !isSuccessTransition && (
          <button
            id="auth-back-to-welcome-btn"
            type="button"
            onClick={onBackToWelcome}
            aria-label="Back to Welcome screen"
            className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium text-stone-500 hover:text-stone-900 hover:bg-white/75 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Welcome</span>
          </button>
        )}

        {/* Brand Identity */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="m2-auth-badge w-11 h-11 rounded-2xl bg-[#1c1c1e] text-white flex items-center justify-center font-black text-sm tracking-tight shadow-[0_14px_30px_-6px_rgba(15,23,42,0.58)] transition-all duration-300 hover:scale-110 hover:shadow-[0_18px_34px_-4px_rgba(15,23,42,0.72)] mb-3">
            M2
          </div>
          <span className="m2-auth-subtitle text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500 mb-1.5">
            M2 Intelligence AI
          </span>
          <h1 className="m2-auth-title font-['Playfair_Display',Georgia,serif] text-2xl sm:text-[27px] font-semibold text-stone-900 tracking-tight leading-tight">
            Login &amp; Signup Form
          </h1>
        </div>

        {/* Success Transition Overlay View */}
        {isSuccessTransition ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-10 flex flex-col items-center text-center space-y-3"
          >
            <div className="w-14 h-14 rounded-full bg-[#1c1c1e] text-white flex items-center justify-center shadow-lg">
              <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            </div>
            <p className="font-['Playfair_Display',Georgia,serif] text-xl font-semibold text-stone-900">
              Access Granted
            </p>
            <p className="text-xs text-stone-500">Entering M2 Intelligence AI...</p>
          </motion.div>
        ) : (
          <>
            {/* Segmented Login / Signup Switcher */}
            {mode !== 'forgot' && (
              <div className="m2-auth-tabs grid grid-cols-2 p-1 rounded-2xl bg-stone-200/70 border border-white/85 shadow-inner mb-5">
                <button
                  id="auth-tab-login"
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                    mode === 'login'
                      ? 'm2-auth-tab-active bg-[#1c1c1e] text-white shadow-[0_8px_18px_-4px_rgba(17,17,19,0.45)]'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                  }`}
                >
                  Login
                </button>
                <button
                  id="auth-tab-signup"
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                    mode === 'signup'
                      ? 'm2-auth-tab-active bg-[#1c1c1e] text-white shadow-[0_8px_18px_-4px_rgba(17,17,19,0.45)]'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                  }`}
                >
                  Signup
                </button>
              </div>
            )}

            {/* Status / Error Feedback */}
            <AnimatePresence mode="wait">
              {errorMsg && (
                <motion.div
                  key="auth-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50/90 border border-rose-200 px-3 py-2.5 text-xs text-rose-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}
              {infoMsg && (
                <motion.div
                  key="auth-info"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50/90 border border-emerald-200 px-3 py-2.5 text-xs text-emerald-800"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{infoMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {mode === 'login' && (
                <motion.div
                  key="form-login-wrapper"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                >
                  <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
                    <div ref={credentialGroupRef} className="relative space-y-3">
                      <div className="relative">
                        <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-login-username"
                          name="username"
                          type="text"
                          autoComplete="off"
                          value={username}
                          onFocus={handleOpenCredentialClipboard}
                          onClick={handleOpenCredentialClipboard}
                          onChange={(e) => {
                            const nextUser = e.target.value;
                            setUsername(nextUser);
                            if (
                              selectedVaultAccount &&
                              nextUser.trim().toLowerCase() !==
                                (selectedVaultAccount.username || '').toLowerCase() &&
                              nextUser.trim().toLowerCase() !==
                                (selectedVaultAccount.email || '').toLowerCase()
                            ) {
                              setSelectedVaultAccount(null);
                            }
                          }}
                          placeholder="Username"
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/88 hover:bg-white border border-stone-200/95 hover:border-stone-500/80 text-sm text-stone-900 placeholder:text-stone-400 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_24px_-4px_rgba(15,23,42,0.24)] hover:-translate-y-0.5 focus:outline-hidden focus:border-stone-900 focus:bg-white focus:shadow-[0_12px_28px_-4px_rgba(15,23,42,0.28)] transition-all duration-200"
                        />
                      </div>

                      <div className="relative">
                        <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={passwordInputRef}
                          id="auth-login-password"
                          name="password"
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={password}
                          onFocus={handleOpenCredentialClipboard}
                          onClick={handleOpenCredentialClipboard}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (selectedVaultAccount) {
                              setSelectedVaultAccount(null);
                            }
                          }}
                          placeholder={
                            selectedVaultAccount
                              ? '•••••••• (from clipboard)'
                              : 'Password'
                          }
                          className={`w-full pl-10 py-3 rounded-xl bg-white/88 hover:bg-white border border-stone-200/95 hover:border-stone-500/80 text-sm text-stone-900 placeholder:text-stone-400 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_24px_-4px_rgba(15,23,42,0.24)] hover:-translate-y-0.5 focus:outline-hidden focus:border-stone-900 focus:bg-white focus:shadow-[0_12px_28px_-4px_rgba(15,23,42,0.28)] transition-all duration-200 ${
                            selectedVaultAccount && !password ? 'pr-24' : 'pr-10'
                          }`}
                        />
                        {selectedVaultAccount && !password ? (
                          <button
                            type="button"
                            onClick={() => setSelectedVaultAccount(null)}
                            title="Clear inserted credential"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-2 py-1 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-500/25 transition cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Ready</span>
                            <X className="w-3 h-3" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((v) => !v)}
                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                          >
                            {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        )}
                      </div>

                    </div>

                    {/* Remember Me & Forgot Password */}
                    <div className="flex items-center justify-between pt-0.5 text-xs">
                      <label
                        htmlFor="auth-remember-me"
                        title="Check to save your login on this device"
                        className="inline-flex items-center gap-2 text-stone-700 font-medium cursor-pointer select-none"
                      >
                        <input
                          id="auth-remember-me"
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded accent-[#1c1c1e] cursor-pointer"
                        />
                        <span>Remember Me</span>
                      </label>
                      <button
                        type="button"
                        id="auth-forgot-password-btn"
                        onClick={() => switchMode('forgot')}
                        className="text-stone-600 hover:text-stone-900 font-medium transition cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>

                    <button
                      id="auth-sign-in-btn"
                      type="submit"
                      disabled={isSubmitting}
                      className="m2-auth-primary-btn w-full py-3.5 rounded-xl bg-[#1c1c1e] hover:bg-[#0c0c0e] hover:-translate-y-1 hover:scale-[1.01] active:scale-[0.985] text-white text-xs font-semibold uppercase tracking-[0.18em] shadow-[0_18px_38px_-6px_rgba(17,17,19,0.62)] hover:shadow-[0_26px_52px_-4px_rgba(17,17,19,0.82)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing In...</span>
                        </>
                      ) : (
                        <span>SIGN IN</span>
                      )}
                    </button>
                  </form>
                </motion.div>
              )}

              {mode === 'signup' && (
                <motion.form
                  key="form-signup"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleSignupSubmit}
                  autoComplete="off"
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    <div className="relative">
                      <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-signup-email"
                        name="email"
                        type="email"
                        autoFocus
                        autoComplete="email"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="Email"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/88 hover:bg-white border border-stone-200/95 hover:border-stone-500/80 text-sm text-stone-900 placeholder:text-stone-400 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_24px_-4px_rgba(15,23,42,0.24)] hover:-translate-y-0.5 focus:outline-hidden focus:border-stone-900 focus:bg-white focus:shadow-[0_12px_28px_-4px_rgba(15,23,42,0.28)] transition-all duration-200"
                      />
                    </div>

                    <div className="relative">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-signup-password"
                        name="password"
                        type={showSignupPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Password (min 4 characters)"
                        className="w-full pl-10 pr-10 py-3 rounded-xl bg-white/88 hover:bg-white border border-stone-200/95 hover:border-stone-500/80 text-sm text-stone-900 placeholder:text-stone-400 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_24px_-4px_rgba(15,23,42,0.24)] hover:-translate-y-0.5 focus:outline-hidden focus:border-stone-900 focus:bg-white focus:shadow-[0_12px_28px_-4px_rgba(15,23,42,0.28)] transition-all duration-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((v) => !v)}
                        aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                      >
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="relative">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-signup-confirm-password"
                        name="confirm-password"
                        type={showSignupConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={signupConfirm}
                        onChange={(e) => setSignupConfirm(e.target.value)}
                        placeholder="Confirm Password"
                        className="w-full pl-10 pr-10 py-3 rounded-xl bg-white/88 hover:bg-white border border-stone-200/95 hover:border-stone-500/80 text-sm text-stone-900 placeholder:text-stone-400 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_24px_-4px_rgba(15,23,42,0.24)] hover:-translate-y-0.5 focus:outline-hidden focus:border-stone-900 focus:bg-white focus:shadow-[0_12px_28px_-4px_rgba(15,23,42,0.28)] transition-all duration-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupConfirm((v) => !v)}
                        aria-label={showSignupConfirm ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                      >
                        {showSignupConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me (save login only when checked) */}
                  <div className="flex items-center justify-between pt-0.5 text-xs">
                    <label
                      htmlFor="auth-signup-remember-me"
                      title="Check to save your login on this device"
                      className="inline-flex items-center gap-2 text-stone-700 font-medium cursor-pointer select-none"
                    >
                      <input
                        id="auth-signup-remember-me"
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#1c1c1e] cursor-pointer"
                      />
                      <span>Remember Me</span>
                    </label>
                  </div>

                  <button
                    id="auth-sign-up-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="m2-auth-primary-btn w-full py-3.5 rounded-xl bg-[#1c1c1e] hover:bg-[#0c0c0e] hover:-translate-y-1 hover:scale-[1.01] active:scale-[0.985] text-white text-xs font-semibold uppercase tracking-[0.18em] shadow-[0_18px_38px_-6px_rgba(17,17,19,0.62)] hover:shadow-[0_26px_52px_-4px_rgba(17,17,19,0.82)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Account...</span>
                      </>
                    ) : (
                      <span>SIGN UP</span>
                    )}
                  </button>
                </motion.form>
              )}

              {mode === 'forgot' && (
                <motion.form
                  key="form-forgot"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleForgotSubmit}
                  className="space-y-4"
                >
                  <p className="text-xs text-stone-600 text-center">
                    Enter your username or email to request password recovery.
                  </p>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-forgot-identifier"
                      type="text"
                      autoFocus
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      placeholder="Username or Email"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/88 hover:bg-white border border-stone-200/95 hover:border-stone-500/80 text-sm text-stone-900 placeholder:text-stone-400 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_24px_-4px_rgba(15,23,42,0.24)] hover:-translate-y-0.5 focus:outline-hidden focus:border-stone-900 focus:bg-white focus:shadow-[0_12px_28px_-4px_rgba(15,23,42,0.28)] transition-all duration-200"
                    />
                  </div>

                  <button
                    id="auth-forgot-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="m2-auth-primary-btn w-full py-3.5 rounded-xl bg-[#1c1c1e] hover:bg-[#0c0c0e] hover:-translate-y-1 hover:scale-[1.01] active:scale-[0.985] text-white text-xs font-semibold uppercase tracking-[0.14em] shadow-[0_18px_38px_-6px_rgba(17,17,19,0.62)] hover:shadow-[0_26px_52px_-4px_rgba(17,17,19,0.82)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Request Reset</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => BackNavigationManager.getInstance().requestBack('auth_step:submode')}
                    className="w-full py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </>
        )}
      </motion.div>
    </div>
  );
};
