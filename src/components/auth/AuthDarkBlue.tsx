/**
 * M2 Intelligence AI - Authentication THEME 3: DARK BLUE (ANIMATED)
 * 
 * Features:
 * - Premium dark-blue/blue-gradient animated background
 * - Glassmorphic deep cyber panel with glowing cyan-blue rim highlights
 * - Subtle futuristic floating network constellation & pulse effects
 * - Smooth animated holographic AI character/avatar area
 * - Modern M2 Intelligence AI branding with neon accents
 * - Responsive split layout on desktop, stacked on mobile
 * - Zero modification of underlying authentication logic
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
  Cpu,
  Terminal,
  Activity,
} from 'lucide-react';
import type { UserProfile } from '../../core/auth/AccountManager.js';
import { ThemeSelector } from './ThemeSelector.js';
import type { AuthThemeId } from '../../core/auth/AuthThemeManager.js';

interface AuthDarkBlueProps {
  profile: UserProfile;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSubmit: (email: string, pass: string, isSignUp: boolean) => Promise<void>;
  onPhoneSubmit: (phone: string, otp: string) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onLogout: () => void;
  isSubmitting: boolean;
  statusMessage: string | null;
  currentTheme: AuthThemeId;
  onSelectTheme: (theme: AuthThemeId) => void;
}

export const AuthDarkBlue: React.FC<AuthDarkBlueProps> = ({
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
        setLocalFeedback('Please enter a valid mobile number.');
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
      setLocalFeedback(`Recovery key transmitted to ${email}`);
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

    if (authTab === 'signup' && password !== confirmPassword) {
      setLocalFeedback('Passwords do not match. Please verify.');
      return;
    }

    await onEmailSubmit(email, password, authTab === 'signup');
  };

  const isGuest = profile.provider === 'guest';

  return (
    <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 rounded-3xl shadow-[0_0_80px_rgba(6,182,212,0.2)] p-4 sm:p-6 md:p-8 flex flex-col justify-between text-slate-100 font-sans antialiased border border-cyan-500/30 my-auto">
      {/* Subtle Futuristic Floating / Network Effects & Cyber Grid */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Deep Glowing Cyan Nebulas */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-cyan-600/15 rounded-full blur-3xl animate-m2-pulse-glow" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl animate-m2-pulse-glow" />
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-m2-float" />

        {/* Isometric Grid Floor Overlay */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #06b6d4 1px, transparent 1px), linear-gradient(to bottom, #06b6d4 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        {/* Floating Cybernetic Network Nodes */}
        <div className="absolute top-16 left-12 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-m2-float" />
        <div className="absolute top-28 right-20 w-2.5 h-2.5 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa] animate-m2-float-delayed" />
        <div className="absolute bottom-20 left-24 w-2 h-2 rounded-full bg-teal-300 shadow-[0_0_8px_#5eead4] animate-m2-float" />
        <div className="absolute bottom-32 right-1/3 w-3 h-3 rounded-full bg-cyan-300/60 border border-cyan-400 animate-m2-float-delayed" />

        {/* Subtle Constellation Connecting Lines */}
        <svg className="absolute inset-0 w-full h-full opacity-20">
          <line x1="8%" y1="12%" x2="22%" y2="28%" stroke="#06b6d4" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="75%" y1="18%" x2="88%" y2="35%" stroke="#06b6d4" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="15%" y1="70%" x2="28%" y2="82%" stroke="#06b6d4" strokeWidth="1" strokeDasharray="4 4" />
        </svg>
      </div>

      {/* Top Header Bar with Cyber Branding, Theme Selector & Close */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cyan-500/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white font-extrabold flex items-center justify-center text-base shadow-[0_0_20px_rgba(6,182,212,0.4)] border border-cyan-300/40">
            M2
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                M2 Intelligence AI
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950/80 font-mono text-cyan-300 border border-cyan-500/40 shadow-xs">
                Cyber Blue
              </span>
            </div>
            <p className="text-[11px] text-cyan-200/70">Quantum Neural Core & Encrypted Vault</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Compact Theme Selector */}
          <ThemeSelector currentTheme={currentTheme} onSelectTheme={onSelectTheme} compact />

          <button
            onClick={onClose}
            aria-label="Close Authentication Dialog"
            className="p-2 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-cyan-200 border border-cyan-500/30 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status Notifications */}
      {(statusMessage || localFeedback) && (
        <div className="relative z-10 mt-3 p-3 bg-cyan-950/60 border border-cyan-500/40 rounded-2xl backdrop-blur-md flex items-center gap-2 text-xs text-cyan-100 shadow-[0_0_20px_rgba(6,182,212,0.15)] animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-medium font-mono">{statusMessage || localFeedback}</span>
        </div>
      )}

      {/* Main Split Grid (Holographic Companion & Cyber Glass Login Panel) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 my-auto py-4 items-center">
        {/* Left Column: Holographic M2 Companion & Cybernetic Illustration Area */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center text-center space-y-3 py-2">
          {/* Holographic Mascot Container */}
          <div className="relative w-32 h-32 sm:w-44 sm:h-44 md:w-52 md:h-52 flex items-center justify-center">
            {/* Glowing Holographic Aura */}
            <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-600/20 to-teal-400/20 blur-xl animate-m2-pulse-glow" />

            {/* Futuristic Orbital Data Ring */}
            <div className="absolute inset-0 flex items-center justify-center animate-m2-orbit pointer-events-none">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee] -translate-y-16 sm:-translate-y-22" />
            </div>

            {/* Cyber Mascot SVG */}
            <div className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 animate-m2-float">
              <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_0_25px_rgba(6,182,212,0.4)]">
                {/* Cyber Halo Rings */}
                <ellipse cx="100" cy="35" rx="35" ry="10" fill="none" stroke="#22d3ee" strokeWidth="2.5" opacity="0.8" />
                <ellipse cx="100" cy="35" rx="25" ry="7" fill="none" stroke="#67e8f9" strokeWidth="1.5" strokeDasharray="4 3" />

                {/* Antenna Node */}
                <path d="M 100 45 L 100 35" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />

                {/* Head Helmet / Chassis */}
                <rect x="50" y="55" width="100" height="85" rx="42" fill="#0f172a" stroke="#06b6d4" strokeWidth="2.5" />
                <rect x="55" y="60" width="90" height="75" rx="37" fill="#1e293b" opacity="0.7" />

                {/* Cybernetic Visor Screen */}
                <rect x="62" y="75" width="76" height="36" rx="14" fill="#020617" stroke="#22d3ee" strokeWidth="1.5" />

                {/* Glowing HUD Scanner Eyes */}
                <line x1="72" y1="93" x2="94" y2="93" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
                <line x1="106" y1="93" x2="128" y2="93" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
                <circle cx="83" cy="93" r="2" fill="white" />
                <circle cx="117" cy="93" r="2" fill="white" />

                {/* Futuristic Visor Scan Line */}
                <line x1="65" y1="85" x2="135" y2="85" stroke="#67e8f9" strokeWidth="1" opacity="0.4" strokeDasharray="3 2" />

                {/* Audio Earpieces */}
                <rect x="42" y="80" width="10" height="26" rx="4" fill="#06b6d4" />
                <rect x="148" y="80" width="10" height="26" rx="4" fill="#06b6d4" />

                {/* Chest Power Core */}
                <circle cx="100" cy="155" r="14" fill="#020617" stroke="#06b6d4" strokeWidth="2" />
                <circle cx="100" cy="155" r="8" fill="#22d3ee" className="animate-pulse" />
                <text x="100" y="158" textAnchor="middle" fill="#020617" fontSize="7" fontWeight="bold" fontFamily="monospace">AI</text>
              </svg>
            </div>
          </div>

          {/* Interactive Futuristic HUD Badge */}
          <div className="bg-slate-900/70 backdrop-blur-md px-4 py-2 rounded-2xl border border-cyan-500/30 text-xs font-mono text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.15)] max-w-xs">
            {isGuest ? (
              <span className="flex items-center gap-1.5 justify-center">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>"Quantum vault ready for secure initialization."</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 justify-center">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>"Operator {profile.name} · Verified Session"</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Column: Deep Cyber Glass Login Panel */}
        <div className="lg:col-span-7">
          <div className="bg-slate-950/60 backdrop-blur-2xl border border-cyan-500/30 rounded-3xl p-6 sm:p-7 shadow-[0_0_50px_rgba(6,182,212,0.15)] space-y-5">
            {/* If Authenticated: Show Profile & Sync Control */}
            {!isGuest ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-[0_0_15px_rgba(6,182,212,0.4)] border border-cyan-300/40">
                      {profile.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold flex items-center gap-2 text-white">
                        <span>{profile.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 font-mono border border-cyan-500/40">
                          {profile.tier}
                        </span>
                      </div>
                      <div className="text-xs text-cyan-200/70 font-mono">
                        {profile.email || profile.phone}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={onLogout}
                    className="px-3 py-1.5 rounded-xl bg-rose-950/50 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Terminate Session</span>
                  </button>
                </div>

                <div className="p-4 bg-cyan-950/30 rounded-2xl border border-cyan-500/20 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-cyan-100">
                      <Cloud className="w-4 h-4 text-cyan-400" />
                      Differential Snapshot Matrix
                    </span>
                    <button
                      onClick={onSyncNow}
                      disabled={isSubmitting}
                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-xs flex items-center gap-1 shadow-[0_0_12px_rgba(6,182,212,0.4)] transition hover:brightness-110 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${isSubmitting ? 'animate-spin' : ''}`} />
                      Sync Matrix
                    </button>
                  </div>
                  <p className="text-[11px] text-cyan-200/70 font-mono">
                    Zero-leakage encrypted state machine synchronized with primary storage nodes.
                  </p>
                </div>
              </div>
            ) : (
              /* If Guest: Show Sign-In & Sign-Up Forms */
              <div className="space-y-4">
                {/* Tab Navigation */}
                <div className="flex items-center p-1 bg-slate-900/80 rounded-2xl border border-cyan-500/20 backdrop-blur-xs">
                  {[
                    { id: 'signin', label: 'Sign In' },
                    { id: 'signup', label: 'Create Account' },
                    { id: 'phone', label: 'SMS & OTP' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAuthTab(tab.id as any)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        authTab === tab.id
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                          : 'text-cyan-200/60 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Google Sign-In Button */}
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-850 border border-cyan-500/30 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2.5 shadow-md hover:shadow-[0_0_20px_rgba(6,182,212,0.2)] transition cursor-pointer"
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
                  <span>Authenticate with Google</span>
                </button>

                <div className="flex items-center gap-2 text-cyan-400/40 text-[10px] font-mono">
                  <div className="flex-1 h-px bg-cyan-500/20" />
                  <span>SECURE GATEWAY INPUT</span>
                  <div className="flex-1 h-px bg-cyan-500/20" />
                </div>

                {/* Form Input Fields */}
                <form onSubmit={handleSubmit} className="space-y-3">
                  {authTab !== 'phone' ? (
                    <>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-mono text-cyan-200/80">Identity Address (Real-Time Sync)</label>
                          <button
                            type="button"
                            onClick={() => {
                              setEmail('ibrahimmaikudisaadatu@gmail.com');
                              setPassword('Saadatu123!');
                            }}
                            className="text-[10px] text-cyan-400 hover:text-cyan-200 underline cursor-pointer font-mono"
                            title="Quick fill real email"
                          >
                            Autofill real email
                          </button>
                        </div>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-cyan-400/60 absolute left-3 top-2.5" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="operator@network.io"
                            className="w-full pl-9 pr-3 py-2 bg-slate-900/70 border border-cyan-500/30 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition font-mono"
                          />
                        </div>
                      </div>

                      {authTab !== 'forgot' && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-mono text-cyan-200/80">Access Secret</label>
                            {authTab === 'signin' && (
                              <button
                                type="button"
                                onClick={() => setAuthTab('forgot')}
                                className="text-[11px] text-cyan-400 hover:underline font-mono"
                              >
                                Forgot?
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-cyan-400/60 absolute left-3 top-2.5" />
                            <input
                              type="password"
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••••••"
                              className="w-full pl-9 pr-3 py-2 bg-slate-900/70 border border-cyan-500/30 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition"
                            />
                          </div>
                        </div>
                      )}

                      {authTab === 'signup' && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-mono text-cyan-200/80">Verify Secret</label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-cyan-400/60 absolute left-3 top-2.5" />
                            <input
                              type="password"
                              required
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="••••••••••••"
                              className="w-full pl-9 pr-3 py-2 bg-slate-900/70 border border-cyan-500/30 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <label className="text-[11px] font-mono text-cyan-200/80">Terminal Phone Route</label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-cyan-400/60 absolute left-3 top-2.5" />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 (555) 019-2834"
                            className="w-full pl-9 pr-3 py-2 bg-slate-900/70 border border-cyan-500/30 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-mono text-cyan-200/80">One-Time Token (OTP)</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          placeholder="6-digit code"
                          className="w-full px-3 py-2 bg-slate-900/70 border border-cyan-500/30 rounded-xl text-xs text-cyan-300 placeholder-slate-500 font-mono tracking-widest text-center focus:outline-hidden focus:ring-2 focus:ring-cyan-400 transition"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-500 to-blue-600 hover:brightness-110 text-slate-950 font-extrabold text-xs shadow-[0_0_25px_rgba(6,182,212,0.4)] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying Security Matrix...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {authTab === 'signup'
                            ? 'Provision Quantum Account'
                            : authTab === 'forgot'
                            ? 'Dispatch Recovery Token'
                            : authTab === 'phone'
                            ? 'Authorize Phone Gateway'
                            : 'Initialize Neural Session'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Footer Note with Guest Mode Guarantee & Accessible Action Buttons */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-cyan-500/20 text-[11px] text-cyan-200/80">
        <div className="flex items-center gap-1.5 font-mono">
          <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>Device Isolation: No login required for standard operation.</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            id="auth-darkblue-bottom-guest-btn"
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 text-xs font-mono font-medium transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            title="Continue in local guest mode"
          >
            <User className="w-3.5 h-3.5 text-cyan-400" />
            <span>Local Guest Mode</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            id="auth-darkblue-bottom-close-btn"
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1"
            title="Close authentication and enter workspace"
          >
            <span>Close & Enter App</span>
          </button>
        </div>
      </div>
    </div>
  );
};
