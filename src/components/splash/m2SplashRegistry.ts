/**
 * M2 Master Software and Digital Solutions
 * Universal Splash Screen Registry — per-app visual identity for the M2 Master Ecosystem.
 * Every app shares the exact same full-bleed luminous wave Welcome / Splash engine
 * (matching the M2 Wallet reference design) while keeping its own name, icon, colors,
 * description, and completely separate Login / Authentication system.
 */

export type M2AppSplashId =
  | 'intelligence'
  | 'wallet'
  | 'schools'
  | 'report'
  | 'hospital'
  | 'hotel'
  | 'ledgerbook'
  | 'ai_master';

export type M2SplashIconKey =
  | 'm2_ai'
  | 'wallet'
  | 'graduation'
  | 'chart'
  | 'hospital'
  | 'hotel'
  | 'book'
  | 'cpu';

export interface M2AppSplashConfig {
  readonly id: M2AppSplashId;
  readonly name: string;
  readonly iconKey: M2SplashIconKey;
  readonly subtitle: string;
  readonly ctaLabel: string;
  readonly company: string;
  readonly platform: string;
  readonly theme: {
    /** Full-bleed dark cinematic radial/linear background stops */
    readonly bgStyle: string;
    /** Center ambient radial glow behind the floating squircle icon */
    readonly centerGlowHex: string;
    /** Glowing squircle icon tile gradient (CSS linear-gradient) */
    readonly iconTileGradient: string;
    /** Soft outer glow shadow for the squircle icon */
    readonly iconGlowShadow: string;
    /** Accent color for the app name in "Welcome to [App Name]" */
    readonly titleAccentColor: string;
    /** Primary luminous wave stroke color */
    readonly wavePrimaryHex: string;
    /** Secondary softer wave color */
    readonly waveSecondaryHex: string;
    /** Subtle bottom wave fill gradient end color */
    readonly bottomWaveFillHex: string;
    /** Enter Portal button surface & border colors */
    readonly buttonBorderColor: string;
    readonly buttonBgColor: string;
    readonly buttonGlowColor: string;
  };
}

const SHARED_COMPANY = 'M2 Master Software and Digital Solutions';
const SHARED_PLATFORM = 'M2 Master Ecosystem';

export const M2_APP_SPLASH_REGISTRY: Record<M2AppSplashId, M2AppSplashConfig> = {
  intelligence: {
    id: 'intelligence',
    name: 'M2 Intelligence AI',
    iconKey: 'm2_ai',
    subtitle:
      'A unified AI platform for multilingual chat, voice, deep research, and full-stack software engineering.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #0a3566 0%, #062143 38%, #031226 74%, #020b17 100%)',
      centerGlowHex: 'rgba(56, 189, 248, 0.42)',
      iconTileGradient: 'linear-gradient(145deg, #56ccff 0%, #1d9bf0 55%, #0284c7 100%)',
      iconGlowShadow:
        '0 0 42px rgba(56, 189, 248, 0.48), 0 18px 38px rgba(2, 12, 27, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
      titleAccentColor: '#38bdf8',
      wavePrimaryHex: '#38bdf8',
      waveSecondaryHex: '#0ea5e9',
      bottomWaveFillHex: '#075985',
      buttonBorderColor: 'rgba(56, 189, 248, 0.42)',
      buttonBgColor: 'rgba(10, 32, 60, 0.88)',
      buttonGlowColor: 'rgba(56, 189, 248, 0.24)',
    },
  },
  wallet: {
    id: 'wallet',
    name: 'M2 Wallet',
    iconKey: 'wallet',
    subtitle:
      'A unified platform for VTU telecom, utility bills, validation and agency banking.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #093a6b 0%, #052242 40%, #021224 76%, #020a15 100%)',
      centerGlowHex: 'rgba(56, 189, 248, 0.45)',
      iconTileGradient: 'linear-gradient(145deg, #57d2ff 0%, #1ea2f2 55%, #0284c7 100%)',
      iconGlowShadow:
        '0 0 44px rgba(56, 189, 248, 0.5), 0 18px 38px rgba(2, 12, 27, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
      titleAccentColor: '#38bdf8',
      wavePrimaryHex: '#38bdf8',
      waveSecondaryHex: '#0ea5e9',
      bottomWaveFillHex: '#075985',
      buttonBorderColor: 'rgba(56, 189, 248, 0.42)',
      buttonBgColor: 'rgba(10, 32, 60, 0.88)',
      buttonGlowColor: 'rgba(56, 189, 248, 0.25)',
    },
  },
  schools: {
    id: 'schools',
    name: 'M2 Schools',
    iconKey: 'graduation',
    subtitle:
      'A smart campus platform for student records, attendance, results, fees and school administration.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #1d2c7a 0%, #10194b 42%, #080e2c 76%, #050819 100%)',
      centerGlowHex: 'rgba(129, 140, 248, 0.42)',
      iconTileGradient: 'linear-gradient(145deg, #818cf8 0%, #4f46e5 60%, #3730a3 100%)',
      iconGlowShadow:
        '0 0 42px rgba(99, 102, 241, 0.48), 0 18px 38px rgba(5, 8, 25, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
      titleAccentColor: '#818cf8',
      wavePrimaryHex: '#818cf8',
      waveSecondaryHex: '#6366f1',
      bottomWaveFillHex: '#312e81',
      buttonBorderColor: 'rgba(129, 140, 248, 0.42)',
      buttonBgColor: 'rgba(20, 26, 70, 0.88)',
      buttonGlowColor: 'rgba(99, 102, 241, 0.25)',
    },
  },
  report: {
    id: 'report',
    name: 'M2 Report',
    iconKey: 'chart',
    subtitle:
      'A structured reporting hub for live analytics, KPI summaries, PDF/Excel exports and audit clarity.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #4a2a0a 0%, #2a1706 42%, #160c04 76%, #0c0702 100%)',
      centerGlowHex: 'rgba(251, 191, 36, 0.36)',
      iconTileGradient: 'linear-gradient(145deg, #fbbf24 0%, #d97706 60%, #b45309 100%)',
      iconGlowShadow:
        '0 0 42px rgba(245, 158, 11, 0.45), 0 18px 38px rgba(12, 7, 2, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
      titleAccentColor: '#fbbf24',
      wavePrimaryHex: '#fbbf24',
      waveSecondaryHex: '#f59e0b',
      bottomWaveFillHex: '#78350f',
      buttonBorderColor: 'rgba(251, 191, 36, 0.42)',
      buttonBgColor: 'rgba(46, 26, 8, 0.88)',
      buttonGlowColor: 'rgba(245, 158, 11, 0.24)',
    },
  },
  hospital: {
    id: 'hospital',
    name: 'M2 Hospital',
    iconKey: 'hospital',
    subtitle:
      'An integrated healthcare platform for patient records, appointments, pharmacy, lab and billing.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #0b4a4b 0%, #072c2e 42%, #031719 76%, #020d0e 100%)',
      centerGlowHex: 'rgba(45, 212, 191, 0.4)',
      iconTileGradient: 'linear-gradient(145deg, #2dd4bf 0%, #0d9488 60%, #0f766e 100%)',
      iconGlowShadow:
        '0 0 42px rgba(20, 184, 166, 0.46), 0 18px 38px rgba(2, 13, 14, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
      titleAccentColor: '#2dd4bf',
      wavePrimaryHex: '#2dd4bf',
      waveSecondaryHex: '#14b8a6',
      bottomWaveFillHex: '#115e59',
      buttonBorderColor: 'rgba(45, 212, 191, 0.42)',
      buttonBgColor: 'rgba(9, 44, 46, 0.88)',
      buttonGlowColor: 'rgba(20, 184, 166, 0.25)',
    },
  },
  hotel: {
    id: 'hotel',
    name: 'M2 Hotel',
    iconKey: 'hotel',
    subtitle:
      'A modern hospitality platform for room bookings, guest check-ins, dining orders and billing.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #3f2b1f 0%, #241912 42%, #130d09 76%, #0a0705 100%)',
      centerGlowHex: 'rgba(214, 180, 130, 0.36)',
      iconTileGradient: 'linear-gradient(145deg, #e7c89a 0%, #b4854d 60%, #8a5f30 100%)',
      iconGlowShadow:
        '0 0 42px rgba(180, 133, 77, 0.44), 0 18px 38px rgba(10, 7, 5, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
      titleAccentColor: '#e7c89a',
      wavePrimaryHex: '#d6b482',
      waveSecondaryHex: '#b4854d',
      bottomWaveFillHex: '#5c4022',
      buttonBorderColor: 'rgba(214, 180, 130, 0.42)',
      buttonBgColor: 'rgba(40, 28, 19, 0.88)',
      buttonGlowColor: 'rgba(214, 180, 130, 0.22)',
    },
  },
  ledgerbook: {
    id: 'ledgerbook',
    name: 'M2 LedgerBook',
    iconKey: 'book',
    subtitle:
      'A dependable business bookkeeping platform for daily sales, expenses, debts and profit clarity.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #0b4a34 0%, #062b1f 42%, #031610 76%, #020c09 100%)',
      centerGlowHex: 'rgba(52, 211, 153, 0.4)',
      iconTileGradient: 'linear-gradient(145deg, #34d399 0%, #10b981 60%, #047857 100%)',
      iconGlowShadow:
        '0 0 42px rgba(16, 185, 129, 0.46), 0 18px 38px rgba(2, 12, 9, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
      titleAccentColor: '#34d399',
      wavePrimaryHex: '#34d399',
      waveSecondaryHex: '#10b981',
      bottomWaveFillHex: '#065f46',
      buttonBorderColor: 'rgba(52, 211, 153, 0.42)',
      buttonBgColor: 'rgba(9, 44, 32, 0.88)',
      buttonGlowColor: 'rgba(16, 185, 129, 0.24)',
    },
  },
  ai_master: {
    id: 'ai_master',
    name: 'M2 AI Master',
    iconKey: 'cpu',
    subtitle:
      'The central supervising hub connecting, monitoring and orchestrating the M2 Master Ecosystem.',
    ctaLabel: 'Enter Portal',
    company: SHARED_COMPANY,
    platform: SHARED_PLATFORM,
    theme: {
      bgStyle:
        'radial-gradient(circle at 50% 42%, #113066 0%, #091b3b 42%, #040d1e 76%, #020711 100%)',
      centerGlowHex: 'rgba(96, 165, 250, 0.44)',
      iconTileGradient: 'linear-gradient(145deg, #60a5fa 0%, #2563eb 60%, #1d4ed8 100%)',
      iconGlowShadow:
        '0 0 44px rgba(59, 130, 246, 0.48), 0 18px 38px rgba(2, 7, 17, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
      titleAccentColor: '#60a5fa',
      wavePrimaryHex: '#60a5fa',
      waveSecondaryHex: '#3b82f6',
      bottomWaveFillHex: '#1e3a8a',
      buttonBorderColor: 'rgba(96, 165, 250, 0.42)',
      buttonBgColor: 'rgba(14, 30, 62, 0.88)',
      buttonGlowColor: 'rgba(59, 130, 246, 0.25)',
    },
  },
};

export const ACTIVE_M2_SPLASH_ID: M2AppSplashId = 'intelligence';

export function getM2AppSplashConfig(
  appId: M2AppSplashId = ACTIVE_M2_SPLASH_ID
): M2AppSplashConfig {
  return M2_APP_SPLASH_REGISTRY[appId] || M2_APP_SPLASH_REGISTRY.intelligence;
}
