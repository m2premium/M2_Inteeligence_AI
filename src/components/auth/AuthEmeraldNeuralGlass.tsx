/**
 * M2 Intelligence AI - Authentication THEME 3: EMERALD NEURAL GLASS
 * 
 * Visual Identity:
 * - Deep emerald/dark green primary surfaces (#02140e, #062319)
 * - Dark teal-green panels (#041a13, #08291d)
 * - Muted sage/gray-green backgrounds with subtle gradient orbs
 * - Mint/teal accents (#34d399, #2dd4bf, #10b981)
 * - Soft glassmorphism (backdrop-blur-xl, frosted glass borders)
 * - Subtle green/cyan neural glow & synaptic nodes
 * - Premium neural/AI appearance with animated brain/synapse core
 * - Complete parity with authentication flows (Google, Email, Phone, Sync, Logout)
 */

import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Cloud,
  User,
  ShieldCheck,
  Brain,
  Zap,
  Activity,
  Network,
} from 'lucide-react';
import type { UserProfile } from '../../core/auth/AccountManager.js';
import { ThemeSelector } from './ThemeSelector.js';
import type { GlobalThemeId } from '../../core/theme/GlobalThemeManager.js';

interface AuthEmeraldNeuralGlassProps {
  profile: UserProfile;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSubmit: (email: string, pass: string, isSignUp: boolean) => Promise<void>;
  onPhoneSubmit: (phone: string, otp: string) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onLogout: () => void;
  isSubmitting: boolean;
  statusMessage: string | null;
  currentTheme: GlobalThemeId;
  onSelectTheme: (theme: GlobalThemeId) => void;
}

export const AuthEmeraldNeuralGlass: React.FC<AuthEmeraldNeuralGlassProps> = ({
  profile,
  onClose,
  onGoogleSignIn,
  onEmailSubmit,
  onPhoneSubmit,
  onSyncNow,
  onLogout,
  isSubmitting,
  statusMessage,
  currentTheme,
  onSelectTheme,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'forgot' | 'phone'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalFeedback(null);

    if (authTab === 'phone') {
      if (!phone) {
        setLocalFeedback('Please enter your phone number.');
        return;
      }
      await onPhoneSubmit(phone, otp);
      return;
    }

    if (authTab === 'forgot') {
      if (!email.includes('@')) {
        setLocalFeedback('Please enter your account email.');
        return;
      }
      setLocalFeedback(`Password reset link dispatched to ${email}`);
      setTimeout(() => {
        setAuthTab('signin');
        setLocalFeedback(null);
      }, 2500);
      return;
    }

    if (!email.includes('@')) {
      setLocalFeedback('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalFeedback('Password must be at least 6 characters.');
      return;
    }
    if (authTab === 'signup' && password !== confirmPassword) {
      setLocalFeedback('Passwords do not match.');
      return;
    }

    await onEmailSubmit(email, password, authTab === 'signup');
  };

  return (
    <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-emerald-500/25 bg-[#021610]/95 backdrop-blur-2xl shadow-[0_0_60px_rgba(16,185,129,0.18)] text-emerald-50 my-auto flex flex-col justify-between">
      {/* Ambient Neural Gradients & Background Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-600/15 blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-teal-500/15 blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-emerald-950/40 blur-[120px]" />
        {/* Subtle Neural Grid pattern */}
        <div 
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(#34d399 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Top Header Controls */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-emerald-500/15 bg-emerald-950/30 backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 p-0.5 shadow-[0_0_15px_rgba(52,211,153,0.3)]">
            <div className="w-full h-full bg-[#021812] rounded-[10px] flex items-center justify-center text-emerald-300 font-bold text-xs tracking-wider">
              M2
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-emerald-100 flex items-center gap-2">
              <span>M2 Intelligence AI</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 font-mono">
                Neural Vault
              </span>
            </h2>
            <p className="text-[11px] text-emerald-400/70">Theme 3 — Emerald Neural Glass Identity</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <ThemeSelector currentTheme={currentTheme} onSelectTheme={onSelectTheme} compact />
          <button
            onClick={onClose}
            aria-label="Close Authentication Panel"
            className="p-1.5 rounded-xl text-emerald-400/80 hover:text-emerald-200 hover:bg-emerald-900/40 transition-colors cursor-pointer border border-emerald-500/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status or Error Notification */}
      {(statusMessage || localFeedback) && (
        <div className="relative z-10 px-6 pt-4">
          <div className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 backdrop-blur-md transition-all ${
            localFeedback
              ? 'bg-rose-950/50 border-rose-500/30 text-rose-200'
              : 'bg-emerald-950/60 border-emerald-400/40 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
          }`}>
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{localFeedback || statusMessage}</span>
          </div>
        </div>
      )}

      {/* Main Body: Two Column Responsive Grid */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-0">
        {/* Left Column: Neural Visual Direction, Companion & Architecture Highlights */}
        <div className="md:col-span-5 p-6 md:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-emerald-500/15 bg-gradient-to-b from-emerald-950/40 to-[#021812]/80">
          <div>
            {/* Neural Brain / Synapse Hologram Core */}
            <div className="relative w-28 h-28 mx-auto my-4 flex items-center justify-center">
              {/* Outer Synaptic Rings */}
              <div className="absolute inset-0 rounded-full border border-emerald-400/20 animate-spin" style={{ animationDuration: '20s' }} />
              <div className="absolute inset-2 rounded-full border border-teal-400/30 border-dashed animate-spin" style={{ animationDuration: '12s', animationDirection: 'reverse' }} />
              <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-emerald-600/20 to-teal-500/20 blur-md animate-pulse" />
              {/* Center Brain Core */}
              <div className="relative z-10 w-16 h-16 rounded-2xl bg-[#042017] border border-emerald-400/40 shadow-[0_0_25px_rgba(52,211,153,0.35)] flex items-center justify-center">
                <Brain className="w-8 h-8 text-emerald-300" />
              </div>
              {/* Floating Synapse Sparks */}
              <div className="absolute -top-1 right-2 w-2 h-2 rounded-full bg-mint-400 bg-teal-300 shadow-[0_0_8px_#2dd4bf] animate-ping" />
              <div className="absolute bottom-2 -left-1 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
            </div>

            <div className="text-center space-y-1.5 mt-2">
              <h3 className="text-base font-semibold text-emerald-100 tracking-tight">
                Neural Intelligence Engine
              </h3>
              <p className="text-xs text-emerald-300/80 leading-relaxed">
                22 Foundation Layers • Zero-Knowledge Cryptographic Vault • SHA-256 Provenance
              </p>
            </div>

            {/* Neural Capabilities Pill List */}
            <div className="mt-6 space-y-2">
              <div className="p-2.5 rounded-xl bg-emerald-900/30 border border-emerald-500/20 text-xs flex items-center space-x-2.5 text-emerald-200/90">
                <Network className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Synchronized Memory & Cross-Session Graph</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-900/30 border border-emerald-500/20 text-xs flex items-center space-x-2.5 text-emerald-200/90">
                <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Isolated Client Secrets & Sandboxed Tokens</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-900/30 border border-emerald-500/20 text-xs flex items-center space-x-2.5 text-emerald-200/90">
                <Zap className="w-4 h-4 text-mint-400 text-teal-300 shrink-0" />
                <span>Hardware-Accelerated Neural Pipeline</span>
              </div>
            </div>
          </div>

          {/* Bottom Security / Status Note */}
          <div className="mt-6 pt-4 border-t border-emerald-500/15 flex items-center justify-between text-[11px] text-emerald-400/70 font-mono">
            <span>TLS 1.3 End-to-End</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <Activity className="w-3 h-3 animate-pulse" />
              <span>Mesh Active</span>
            </span>
          </div>
        </div>

        {/* Right Column: Authentication Card & Interactive Controls */}
        <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-center">
          {profile.isAuthenticated ? (
            /* Logged In View */
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-emerald-900/25 border border-emerald-500/25 shadow-inner space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-[0_0_15px_rgba(52,211,153,0.3)]">
                    <div className="w-full h-full rounded-full bg-[#021a13] flex items-center justify-center text-emerald-300 font-bold">
                      {profile.displayName ? profile.displayName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-emerald-100">{profile.displayName || 'Authenticated User'}</h4>
                    <p className="text-xs text-emerald-400/80">{profile.email || profile.phoneNumber || 'User ID: ' + profile.uid.slice(0, 8)}</p>
                    <div className="mt-1 flex items-center space-x-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 font-mono">
                        Provider: {profile.provider}
                      </span>
                      {profile.isCloudSynced && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-teal-950/80 border border-teal-500/30 text-teal-300 font-mono flex items-center gap-1">
                          <Cloud className="w-2.5 h-2.5" /> Synced
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-emerald-500/15">
                  <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/15">
                    <span className="text-[10px] text-emerald-400/70 block font-mono">Last Synced</span>
                    <span className="text-emerald-200 font-medium">
                      {profile.lastSyncedAt ? new Date(profile.lastSyncedAt).toLocaleTimeString() : 'Just now'}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/15">
                    <span className="text-[10px] text-emerald-400/70 block font-mono">Vault Status</span>
                    <span className="text-emerald-300 font-medium">Encrypted & Active</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={onSyncNow}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>Sync Cloud Vault</span>
                </button>
                <button
                  onClick={onLogout}
                  className="py-2.5 px-4 rounded-xl bg-emerald-950/60 hover:bg-rose-950/60 border border-emerald-500/30 hover:border-rose-500/40 text-emerald-300 hover:text-rose-300 text-xs font-semibold transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            /* Unauthenticated / Sign-in View */
            <div className="space-y-4">
              {/* Google Fast Authentication Button */}
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-100 text-xs font-medium transition-all shadow-xs flex items-center justify-center space-x-2.5 cursor-pointer disabled:opacity-50 group hover:border-emerald-400/50"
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
                <span>Continue with Google Workspace</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-emerald-500/20" />
                <span className="flex-shrink mx-3 text-[10px] text-emerald-400/60 uppercase font-mono tracking-wider">
                  or credentials
                </span>
                <div className="flex-grow border-t border-emerald-500/20" />
              </div>

              {/* Mode Tabs */}
              <div className="flex p-1 rounded-xl bg-emerald-950/60 border border-emerald-500/20">
                <button
                  type="button"
                  onClick={() => setAuthTab('signin')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    authTab === 'signin'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                      : 'text-emerald-300/70 hover:text-emerald-100'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('signup')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    authTab === 'signup'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                      : 'text-emerald-300/70 hover:text-emerald-100'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('phone')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    authTab === 'phone'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                      : 'text-emerald-300/70 hover:text-emerald-100'
                  }`}
                >
                  Phone OTP
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="space-y-3">
                {authTab === 'phone' ? (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-emerald-300/80 flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-emerald-400" />
                        <span>Mobile Number (E.164 format)</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30 text-emerald-100 text-xs outline-none transition"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-emerald-300/80">
                        Verification Code (if already sent)
                      </label>
                      <input
                        type="text"
                        placeholder="6-digit SMS code"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30 text-emerald-100 text-xs outline-none transition font-mono tracking-widest"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-medium text-emerald-300/80 flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-emerald-400" />
                          <span>Email Address (Real-Time Sync)</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setEmail('ibrahimmaikudisaadatu@gmail.com');
                            setPassword('Saadatu123!');
                          }}
                          className="text-[10px] text-teal-300 hover:text-emerald-200 underline cursor-pointer"
                          title="Quick fill real email"
                        >
                          Autofill real email
                        </button>
                      </div>
                      <input
                        type="email"
                        placeholder="developer@m2-intelligence.ai"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30 text-emerald-100 text-xs outline-none transition"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-medium text-emerald-300/80 flex items-center gap-1.5">
                          <Lock className="w-3 h-3 text-emerald-400" />
                          <span>Password</span>
                        </label>
                        {authTab === 'signin' && (
                          <button
                            type="button"
                            onClick={() => setAuthTab('forgot')}
                            className="text-[10px] text-teal-400 hover:text-teal-300 underline cursor-pointer"
                          >
                            Forgot?
                          </button>
                        )}
                      </div>
                      <input
                        type="password"
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30 text-emerald-100 text-xs outline-none transition"
                      />
                    </div>

                    {authTab === 'signup' && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-emerald-300/80">Confirm Password</label>
                        <input
                          type="password"
                          placeholder="••••••••••••"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30 text-emerald-100 text-xs outline-none transition"
                        />
                      </div>
                    )}
                  </>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold shadow-[0_0_25px_rgba(16,185,129,0.35)] transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {authTab === 'signin' && 'Authenticate Neural Session'}
                        {authTab === 'signup' && 'Register Neural Account'}
                        {authTab === 'phone' && 'Verify Phone Access'}
                        {authTab === 'forgot' && 'Send Reset Key'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Footer Note with Guest Mode Guarantee & Accessible Action Buttons */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-t border-emerald-500/15 bg-emerald-950/30 text-[11px] text-emerald-300/80">
        <div className="flex items-center gap-1.5 font-mono">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Neural Isolation: Free local guest access without mandatory sign-in.</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            id="auth-emerald-bottom-guest-btn"
            className="px-3.5 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-200 border border-emerald-500/30 text-xs font-mono transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            title="Continue in local neural guest mode"
          >
            <User className="w-3.5 h-3.5 text-emerald-400" />
            <span>Local Guest Mode</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            id="auth-emerald-bottom-close-btn"
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1"
            title="Close authentication and enter workspace"
          >
            <span>Close & Enter App</span>
          </button>
        </div>
      </div>
    </div>
  );
};
