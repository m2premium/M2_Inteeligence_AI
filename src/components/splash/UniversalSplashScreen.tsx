/**
 * M2 Master Software and Digital Solutions
 * Universal Splash Screen Engine — Full-bleed dark luminous wave Welcome / Splash Page
 * inspired by the M2 Wallet reference design. Shown before each app's own Login Page.
 * Reuses a single engine across every M2 Ecosystem app while preserving distinct branding
 * and completely independent Login / Authentication systems.
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  Building2,
  Cpu,
  GraduationCap,
  HeartPulse,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  ACTIVE_M2_SPLASH_ID,
  getM2AppSplashConfig,
  type M2AppSplashConfig,
  type M2AppSplashId,
  type M2SplashIconKey,
} from './m2SplashRegistry.js';

export interface UniversalSplashScreenProps {
  /** Select a preset M2 app identity from the registry. Defaults to ACTIVE_M2_SPLASH_ID. */
  appId?: M2AppSplashId;
  /** Optional custom config override for future M2 apps. */
  configOverride?: M2AppSplashConfig;
  /** Triggered when the user presses Enter Portal to open this app's own Login Page. */
  onEnterPortal: () => void;
}

function SplashGlyph({ iconKey }: { iconKey: M2SplashIconKey }) {
  const iconClass = 'w-11 h-11 text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.28)]';
  switch (iconKey) {
    case 'wallet':
      return <Wallet className={iconClass} strokeWidth={2.1} />;
    case 'graduation':
      return <GraduationCap className={iconClass} strokeWidth={2.1} />;
    case 'chart':
      return <BarChart3 className={iconClass} strokeWidth={2.1} />;
    case 'hospital':
      return <HeartPulse className={iconClass} strokeWidth={2.1} />;
    case 'hotel':
      return <Building2 className={iconClass} strokeWidth={2.1} />;
    case 'book':
      return <BookOpen className={iconClass} strokeWidth={2.1} />;
    case 'cpu':
      return <Cpu className={iconClass} strokeWidth={2.1} />;
    case 'm2_ai':
    default:
      return (
        <div className="relative flex items-center justify-center">
          <span className="text-[30px] font-black tracking-tight text-white leading-none drop-shadow-[0_2px_12px_rgba(255,255,255,0.35)]">
            M2
          </span>
          <Sparkles
            className="w-4 h-4 text-white/95 absolute -top-2.5 -right-3 drop-shadow-[0_0_8px_rgba(255,255,255,0.75)]"
            strokeWidth={2.2}
          />
        </div>
      );
  }
}

export const UniversalSplashScreen: React.FC<UniversalSplashScreenProps> = ({
  appId = ACTIVE_M2_SPLASH_ID,
  configOverride,
  onEnterPortal,
}) => {
  const resolvedAppId: M2AppSplashId = appId;
  const config = configOverride ?? getM2AppSplashConfig(resolvedAppId);
  const { theme } = config;
  const gradId = `m2-wave-${config.id}`;

  return (
    <div
      id={`m2-splash-${config.id}`}
      style={{ background: theme.bgStyle }}
      className="min-h-screen w-screen relative overflow-hidden flex flex-col items-center justify-between px-6 py-10 sm:py-14 select-none text-white"
    >
      {/* Center ambient radial aura behind the icon */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${theme.centerGlowHex} 0%, transparent 48%)`,
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Mid-screen sweeping luminous ribbon waves behind the icon (matching M2 Wallet reference) */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        initial={{ opacity: 0.65, x: -16 }}
        animate={{ opacity: [0.68, 0.92, 0.68], x: [0, 12, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-0 right-0 top-[21%] w-[108%] -ml-[4%] h-[36vh] min-h-[220px]"
      >
        <defs>
          <linearGradient id={`${gradId}-mid-line`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={theme.waveSecondaryHex} stopOpacity="0.18" />
            <stop offset="30%" stopColor={theme.wavePrimaryHex} stopOpacity="0.88" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="72%" stopColor={theme.wavePrimaryHex} stopOpacity="0.92" />
            <stop offset="100%" stopColor={theme.waveSecondaryHex} stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={`${gradId}-mid-fill`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={theme.wavePrimaryHex} stopOpacity="0.22" />
            <stop offset="100%" stopColor={theme.wavePrimaryHex} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft luminous ribbon fill */}
        <path
          d="M0,120 C240,290 480,295 720,190 C980,75 1200,90 1440,210 L1440,360 C1180,240 960,215 720,255 C460,300 220,300 0,175 Z"
          fill={`url(#${gradId}-mid-fill)`}
        />
        {/* Crisp glowing silk ribbon strokes */}
        <path
          d="M0,122 C230,285 480,292 720,188 C980,76 1210,88 1440,206"
          fill="none"
          stroke={`url(#${gradId}-mid-line)`}
          strokeWidth="3.5"
        />
        <path
          d="M0,158 C260,265 495,260 720,208 C960,152 1200,150 1440,260"
          fill="none"
          stroke={theme.wavePrimaryHex}
          strokeOpacity="0.35"
          strokeWidth="1.8"
        />
        <path
          d="M0,98 C250,240 500,255 740,175 C980,95 1195,120 1440,178"
          fill="none"
          stroke={theme.waveSecondaryHex}
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
      </motion.svg>

      {/* Bottom sweeping aurora waves behind the Enter Portal button */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[34vh] min-h-[200px] overflow-hidden">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id={`${gradId}-bot-fill-1`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme.wavePrimaryHex} stopOpacity="0.3" />
              <stop offset="55%" stopColor={theme.bottomWaveFillHex} stopOpacity="0.45" />
              <stop offset="100%" stopColor={theme.bottomWaveFillHex} stopOpacity="0.68" />
            </linearGradient>
            <linearGradient id={`${gradId}-bot-fill-2`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme.waveSecondaryHex} stopOpacity="0.2" />
              <stop offset="100%" stopColor={theme.bottomWaveFillHex} stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id={`${gradId}-bot-stroke`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={theme.waveSecondaryHex} stopOpacity="0.25" />
              <stop offset="50%" stopColor={theme.wavePrimaryHex} stopOpacity="0.72" />
              <stop offset="100%" stopColor={theme.waveSecondaryHex} stopOpacity="0.2" />
            </linearGradient>
          </defs>

          <path
            d="M0,128 C260,35 540,210 860,150 C1120,100 1310,45 1440,86 L1440,320 L0,320 Z"
            fill={`url(#${gradId}-bot-fill-2)`}
          />
          <path
            d="M0,175 C290,72 560,248 910,172 C1150,120 1320,84 1440,118 L1440,320 L0,320 Z"
            fill={`url(#${gradId}-bot-fill-1)`}
          />
          <path
            d="M0,128 C260,35 540,210 860,150 C1120,100 1310,45 1440,86"
            fill="none"
            stroke={`url(#${gradId}-bot-stroke)`}
            strokeWidth="2.4"
          />
          <path
            d="M0,175 C290,72 560,248 910,172 C1150,120 1320,84 1440,118"
            fill="none"
            stroke={theme.wavePrimaryHex}
            strokeOpacity="0.4"
            strokeWidth="1.4"
          />
        </svg>
      </div>

      {/* Top breathing spacer */}
      <div className="relative z-10 h-6 shrink-0" />

      {/* Centered Hero Identity: Squircle Icon + Welcome Heading + Concise Subtitle */}
      <motion.main
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-md w-full my-auto"
      >
        <motion.div
          initial={{ scale: 0.82, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-8"
        >
          {/* Ambient pulsing glow halo behind squircle */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.14, 1], opacity: [0.42, 0.68, 0.42] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ backgroundColor: theme.centerGlowHex }}
            className="absolute -inset-3 rounded-[30px] blur-2xl pointer-events-none"
          />
          {/* Crisp floating squircle icon tile */}
          <div
            role="img"
            aria-label={config.name}
            style={{
              background: theme.iconTileGradient,
              boxShadow: theme.iconGlowShadow,
            }}
            className="relative w-[92px] h-[92px] sm:w-[100px] sm:h-[100px] rounded-[26px] flex items-center justify-center border border-white/25"
          >
            <SplashGlyph iconKey={config.iconKey} />
          </div>
        </motion.div>

        <h1 className="text-[31px] sm:text-[38px] font-bold tracking-tight leading-[1.15] text-white drop-shadow-[0_4px_20px_rgba(2,12,27,0.55)]">
          <span>Welcome to </span>
          <span style={{ color: theme.titleAccentColor }}>{config.name}</span>
        </h1>

        <p className="mt-4 text-[14px] sm:text-[15px] text-slate-200/80 leading-relaxed max-w-[330px] sm:max-w-[370px] font-normal">
          {config.subtitle}
        </p>
      </motion.main>

      {/* Bottom accent bar + Enter Portal Button */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full flex flex-col items-center gap-5 pt-6 pb-2 sm:pb-4"
      >
        {/* Sleek horizontal shimmer accent bar matching reference */}
        <div
          aria-hidden="true"
          className="w-[min(220px,62vw)] h-[3px] rounded-full bg-white/18 overflow-hidden"
        >
          <motion.div
            initial={{ x: '-40%', opacity: 0.65 }}
            animate={{ x: '40%', opacity: 1 }}
            transition={{ duration: 2.8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
            style={{ backgroundColor: theme.wavePrimaryHex }}
            className="w-full h-full rounded-full opacity-80"
          />
        </div>

        <motion.button
          id="m2-splash-enter-portal-btn"
          type="button"
          onClick={onEnterPortal}
          whileHover={{ scale: 1.035, y: -1 }}
          whileTap={{ scale: 0.975 }}
          style={{
            backgroundColor: theme.buttonBgColor,
            borderColor: theme.buttonBorderColor,
            boxShadow: `0 10px 28px rgba(2, 12, 27, 0.6), 0 0 22px ${theme.buttonGlowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.14)`,
          }}
          className="px-9 py-3 rounded-xl border text-white text-[13.5px] font-semibold tracking-wide backdrop-blur-md cursor-pointer transition-colors duration-200 hover:brightness-115"
        >
          {config.ctaLabel}
        </motion.button>
      </motion.div>
    </div>
  );
};
