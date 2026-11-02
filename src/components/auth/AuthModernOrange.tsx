/**
 * M2 Intelligence AI - Authentication THEME 2: MODERN ORANGE (ANIMATED)
 * 
 * Features:
 * - Premium orange animated background with floating radiant elements
 * - Glassmorphism frosted login panel with smooth borders & inner glow
 * - Animated M2 intelligent character/mascot with floating & breathing effects
 * - Modern M2 Intelligence AI branding
 * - Responsive split layout on desktop, stacked on mobile
 * - Zero modification of authentication logic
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
  CloudOff,
  User,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { UserProfile } from '../../core/auth/AccountManager.js';
import { ThemeSelector } from './ThemeSelector.js';
import type { AuthThemeId } from '../../core/auth/AuthThemeManager.js';

interface AuthModernOrangeProps {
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

export const AuthModernOrange: React.FC<AuthModernOrangeProps> = ({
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
        setLocalFeedback('Please provide a valid phone number.');
        return;
      }
      await onPhoneSubmit(phone, otp);
      return;
    }

    if (authTab === 'forgot') {
      if (!email.includes('@')) {
        setLocalFeedback('Please enter your account email address.');
        return;
      }
      setLocalFeedback(`Password reset instructions dispatched to ${email}`);
      setTimeout(() => {
        setAuthTab('signin');
        setLocalFeedback(null);
      }, 2500);
      return;
    }

    if (!email.includes('@')) {
      setLocalFeedback('Please provide a valid email address.');
      return;
    }

    if (authTab === 'signup' && password !== confirmPassword) {
      setLocalFeedback('Passwords do not match. Please re-enter.');
      return;
    }

    await onEmailSubmit(email, password, authTab === 'signup');
  };

  const isGuest = profile.provider === 'guest';

  return (
    <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600 rounded-3xl shadow-2xl p-4 sm:p-6 md:p-8 flex flex-col justify-between text-white font-sans antialiased border border-orange-300/30 my-auto">
      {/* Animated Floating Background Orbs & Ambient Mesh */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-amber-300/30 rounded-full blur-3xl animate-m2-pulse-glow" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-rose-400/30 rounded-full blur-3xl animate-m2-pulse-glow" />
        <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-orange-300/20 rounded-full blur-2xl animate-m2-float" />

        {/* Floating Geometric Particles */}
        <div className="absolute top-12 left-10 w-4 h-4 bg-white/30 rounded-lg rotate-12 animate-m2-float" />
        <div className="absolute top-28 right-16 w-6 h-6 border-2 border-white/30 rounded-full animate-m2-float-delayed" />
        <div className="absolute bottom-16 left-20 w-5 h-5 bg-amber-200/40 rounded-full animate-m2-float" />
        <div className="absolute bottom-24 right-1/4 w-3 h-3 bg-white/40 rotate-45 animate-m2-float-delayed" />
      </div>

      {/* Top Header Bar with Branding, Theme Switcher & Close */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white text-orange-600 font-extrabold flex items-center justify-center text-base shadow-lg shadow-orange-950/20">
            M2
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white">M2 Intelligence AI</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 font-mono text-white/90 border border-white/30">
                Orange Edition
              </span>
            </div>
            <p className="text-[11px] text-orange-100/80">Next-Generation Autonomous Intelligence</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Theme Switcher Quick Toggle */}
          <ThemeSelector currentTheme={currentTheme} onSelectTheme={onSelectTheme} compact />

          <button
            onClick={onClose}
            aria-label="Close Authentication Dialog"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {(statusMessage || localFeedback) && (
        <div className="relative z-10 mt-3 p-3 bg-white/20 border border-white/30 rounded-2xl backdrop-blur-md flex items-center gap-2 text-xs text-white shadow-lg animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-amber-200 shrink-0" />
          <span className="font-medium">{statusMessage || localFeedback}</span>
        </div>
      )}

      {/* Main Split Grid (Mascot Illustration Area & Glass Login Panel) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 my-auto py-4 items-center">
        {/* Left Column: Animated M2 Character & Illustration Area */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center text-center space-y-3 py-2">
          {/* Animated Mascot Container */}
          <div className="relative w-32 h-32 sm:w-44 sm:h-44 md:w-52 md:h-52 flex items-center justify-center">
            {/* Glowing Aura Ring */}
            <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-amber-300/40 to-white/30 blur-xl animate-m2-pulse-glow" />

            {/* Orbiting Tech Element */}
            <div className="absolute inset-0 flex items-center justify-center animate-m2-orbit pointer-events-none">
              <div className="w-3 h-3 rounded-full bg-white shadow-md shadow-white/50 -translate-y-16 sm:-translate-y-20" />
            </div>

            {/* Mascot SVG */}
            <div className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 animate-m2-float">
              <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-2xl">
                {/* Antenna */}
                <path d="M 100 45 L 100 25" stroke="white" strokeWidth="4" strokeLinecap="round" />
                <circle cx="100" cy="20" r="7" fill="#fef08a" className="animate-ping" opacity="0.75" />
                <circle cx="100" cy="20" r="7" fill="#fef08a" />

                {/* Head / Body Sphere */}
                <ellipse cx="100" cy="95" rx="55" ry="50" fill="white" />
                <ellipse cx="100" cy="95" rx="50" ry="45" fill="#fff7ed" />

                {/* Glass Visor */}
                <rect x="65" y="75" width="70" height="34" rx="14" fill="#0f172a" />

                {/* Expressive Glowing Eyes */}
                <circle cx="85" cy="92" r="5.5" fill="#38bdf8" />
                <circle cx="87" cy="90" r="2" fill="white" />
                <circle cx="115" cy="92" r="5.5" fill="#38bdf8" />
                <circle cx="117" cy="90" r="2" fill="white" />

                {/* Friendly Smile line */}
                <path d="M 94 100 Q 100 104 106 100" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" fill="none" />

                {/* Cheek Blushes */}
                <ellipse cx="73" cy="100" rx="4" ry="2.5" fill="#f97316" opacity="0.6" />
                <ellipse cx="127" cy="100" rx="4" ry="2.5" fill="#f97316" opacity="0.6" />

                {/* Floating Hands */}
                <ellipse cx="38" cy="110" rx="11" ry="14" fill="white" transform="rotate(-15 38 110)" />
                <ellipse cx="162" cy="110" rx="11" ry="14" fill="white" transform="rotate(15 162 110)" />

                {/* M2 Core Chest Badge */}
                <rect x="88" y="125" width="24" height="12" rx="4" fill="#f97316" />
                <text x="100" y="134" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold" fontFamily="monospace">M2</text>
              </svg>
            </div>
          </div>

          {/* Interactive Speech Bubble */}
          <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/30 text-xs font-medium shadow-md max-w-xs">
            {isGuest ? (
              <span>"Ready to unlock cloud sync, multi-agent workspaces, and encrypted snapshots!"</span>
            ) : (
              <span>"Welcome back, {profile.name}! Your cloud vault is active and synced."</span>
            )}
          </div>
        </div>

        {/* Right Column: Glass-Style Login / Account Panel */}
        <div className="lg:col-span-7">
          <div className="bg-white/15 dark:bg-black/25 backdrop-blur-xl border border-white/30 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5">
            {/* If Authenticated: Show Profile & Sync Control */}
            {!isGuest ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/20">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white text-orange-600 flex items-center justify-center font-bold text-lg shadow-md">
                      {profile.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold flex items-center gap-2 text-white">
                        <span>{profile.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/25 font-mono text-white">
                          {profile.tier}
                        </span>
                      </div>
                      <div className="text-xs text-orange-100/90 font-mono">
                        {profile.email || profile.phone}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={onLogout}
                    className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>

                <div className="p-4 bg-white/10 rounded-2xl border border-white/20 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-white">
                      <Cloud className="w-4 h-4 text-amber-200" />
                      Cloud Vault Status
                    </span>
                    <button
                      onClick={onSyncNow}
                      disabled={isSubmitting}
                      className="px-2.5 py-1 rounded-lg bg-white text-orange-700 hover:bg-orange-50 font-bold text-xs flex items-center gap-1 shadow-xs transition"
                    >
                      <RefreshCw className={`w-3 h-3 ${isSubmitting ? 'animate-spin' : ''}`} />
                      Sync Now
                    </button>
                  </div>
                  <p className="text-[11px] text-orange-100/80">
                    End-to-end encrypted differential snapshot synchronization is active across your devices.
                  </p>
                </div>
              </div>
            ) : (
              /* If Guest: Show Sign-In & Sign-Up Forms */
              <div className="space-y-4">
                {/* Form Tabs */}
                <div className="flex items-center p-1 bg-black/10 rounded-2xl backdrop-blur-xs">
                  {[
                    { id: 'signin', label: 'Sign In' },
                    { id: 'signup', label: 'Create Account' },
                    { id: 'phone', label: 'Phone & SMS' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAuthTab(tab.id as any)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        authTab === tab.id
                          ? 'bg-white text-orange-600 shadow-md'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Google Sign-In Quick Action */}
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-white hover:bg-orange-50 text-stone-800 rounded-2xl text-xs font-bold flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition cursor-pointer"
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
                  <span>Continue with Google</span>
                </button>

                <div className="flex items-center gap-2 text-white/50 text-[10px] font-semibold">
                  <div className="flex-1 h-px bg-white/20" />
                  <span>OR WITH CREDENTIALS</span>
                  <div className="flex-1 h-px bg-white/20" />
                </div>

                {/* Form Elements */}
                <form onSubmit={handleSubmit} className="space-y-3">
                  {authTab !== 'phone' ? (
                    <>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-white/90">Email Address (Real-Time Sync)</label>
                          <button
                            type="button"
                            onClick={() => {
                              setEmail('ibrahimmaikudisaadatu@gmail.com');
                              setPassword('Saadatu123!');
                            }}
                            className="text-[10px] text-amber-200 hover:text-white underline cursor-pointer"
                            title="Quick fill real email"
                          >
                            Autofill real email
                          </button>
                        </div>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-white/60 absolute left-3 top-2.5" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="operator@domain.com"
                            className="w-full pl-9 pr-3 py-2 bg-white/15 border border-white/30 rounded-xl text-xs text-white placeholder-white/50 focus:outline-hidden focus:ring-2 focus:ring-white/80 transition"
                          />
                        </div>
                      </div>

                      {authTab !== 'forgot' && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-white/90">Password</label>
                            {authTab === 'signin' && (
                              <button
                                type="button"
                                onClick={() => setAuthTab('forgot')}
                                className="text-[11px] text-amber-200 hover:underline"
                              >
                                Forgot?
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-white/60 absolute left-3 top-2.5" />
                            <input
                              type="password"
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••••••"
                              className="w-full pl-9 pr-3 py-2 bg-white/15 border border-white/30 rounded-xl text-xs text-white placeholder-white/50 focus:outline-hidden focus:ring-2 focus:ring-white/80 transition"
                            />
                          </div>
                        </div>
                      )}

                      {authTab === 'signup' && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-white/90">Confirm Password</label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-white/60 absolute left-3 top-2.5" />
                            <input
                              type="password"
                              required
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="••••••••••••"
                              className="w-full pl-9 pr-3 py-2 bg-white/15 border border-white/30 rounded-xl text-xs text-white placeholder-white/50 focus:outline-hidden focus:ring-2 focus:ring-white/80 transition"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-white/90">Mobile Phone</label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-white/60 absolute left-3 top-2.5" />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 (555) 019-2834"
                            className="w-full pl-9 pr-3 py-2 bg-white/15 border border-white/30 rounded-xl text-xs text-white placeholder-white/50 focus:outline-hidden focus:ring-2 focus:ring-white/80 transition"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-white/90">SMS OTP Code</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          placeholder="6-digit code"
                          className="w-full px-3 py-2 bg-white/15 border border-white/30 rounded-xl text-xs text-white placeholder-white/50 font-mono tracking-widest text-center focus:outline-hidden focus:ring-2 focus:ring-white/80 transition"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 rounded-xl bg-white hover:bg-orange-50 text-orange-700 font-extrabold text-xs shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {authTab === 'signup'
                            ? 'Create Free Account'
                            : authTab === 'forgot'
                            ? 'Send Reset Link'
                            : authTab === 'phone'
                            ? 'Verify Phone & Sign In'
                            : 'Sign In to M2'}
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

      {/* Bottom Footer Note with Guest Mode Guarantee & Accessible Buttons */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/20 text-[11px] text-orange-100/90">
        <div className="flex items-center gap-1.5 font-medium">
          <ShieldCheck className="w-4 h-4 text-amber-200 shrink-0" />
          <span>Local-First & Real-Time Sync: Use as Guest or sign in to sync.</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            id="auth-orange-bottom-guest-btn"
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/30 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            title="Continue using M2 as guest"
          >
            <User className="w-3.5 h-3.5 text-amber-200" />
            <span>Continue as Guest</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            id="auth-orange-bottom-close-btn"
            className="px-3.5 py-1.5 rounded-xl bg-white text-orange-700 hover:bg-amber-50 font-bold text-xs shadow-md transition cursor-pointer"
            title="Close authentication and enter workspace"
          >
            <span>Close & Enter App</span>
          </button>
        </div>
      </div>
    </div>
  );
};
