/**
 * M2 INTELLIGENCE AI — GLOBAL THEME SYSTEM
 *
 * Clean, distraction-free & cosmic neon skin presets:
 * 1. DEFAULT ('default') — Current M2 Blue-Ash & Crisp Surface
 * 2. SOLAR AMBER ('solar_amber') — Cosmic Black & Molten Orange Neon Wave
 * 3. ELECTRIC COBALT ('electric_cobalt') — Midnight Sapphire & Electric Blue Neon Wave
 * 4. NEON VIOLET ('neon_violet') — Deep Cosmic Plum & Orchid Violet Neon Wave
 */

export type GlobalThemeId =
  | 'default'
  | 'solar_amber'
  | 'electric_cobalt'
  | 'neon_violet';

export type TextReadabilityMode = 'balanced' | 'high_contrast' | 'large_print';
export type TextScale = 'compact' | 'normal' | 'large';

export interface ThemeReadabilityConfig {
  autoTextAdjustment: boolean;
  mode: TextReadabilityMode;
  scale: TextScale;
}

export interface ThemeTokens {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceGlass: string;
  panel: string;
  card: string;
  cardHover: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderSubtle: string;
  borderGlow: string;
  primaryAccent: string;
  primaryAccentHover: string;
  primaryAccentText: string;
  secondaryAccent: string;
  secondaryAccentHover: string;
  buttonPrimaryBg: string;
  buttonPrimaryText: string;
  buttonSecondaryBg: string;
  buttonSecondaryText: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  inputPlaceholder: string;
  success: string;
  warning: string;
  error: string;
  focus: string;
  glow: string;
  waveGradient?: string;
  bubbleBg?: string;
  headerBg?: string;
  navBg?: string;
  chart: {
    primary: string;
    secondary: string;
    tertiary: string;
    quaternary: string;
    quinary: string;
    grid: string;
    tooltipBg: string;
    tooltipBorder: string;
  };
}

export interface GlobalThemeMeta {
  id: GlobalThemeId;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  primaryColor: string;
  previewGradient: string;
  textColor: string;
  tone: 'light' | 'dark';
  tokens: ThemeTokens;
}

const VALID_THEME_IDS: ReadonlySet<string> = new Set<GlobalThemeId>([
  'default',
  'solar_amber',
  'electric_cobalt',
  'neon_violet',
]);

export function isDarkGlobalTheme(id: GlobalThemeId): boolean {
  return (
    id === 'solar_amber' ||
    id === 'electric_cobalt' ||
    id === 'neon_violet'
  );
}

export const GLOBAL_THEMES: readonly GlobalThemeMeta[] = [
  {
    id: 'default',
    name: 'M2 Current (Blue-Ash)',
    badge: 'Default',
    tagline: 'Current soft ash with subtle blue tint',
    description:
      'Preserves the standard M2 Intelligence AI appearance with cool blue-tinted ash header, composer, and sent message bubbles.',
    primaryColor: '#3b82f6',
    previewGradient: 'from-[#dfe4ec] via-[#93c5fd] to-[#d4e1f4]',
    textColor: 'text-stone-900',
    tone: 'light',
    tokens: {
      background: '#ffffff',
      backgroundSecondary: '#dfe4ec',
      surface: '#dfe4ec',
      surfaceGlass: 'rgba(223, 228, 236, 0.92)',
      panel: '#f5f7fa',
      card: '#eef2f8',
      cardHover: '#e2e9f3',
      text: '#1c1917',
      textSecondary: '#44403c',
      textMuted: '#57534e',
      border: '#bfd0e6',
      borderSubtle: '#d6e0ee',
      borderGlow: 'rgba(59, 130, 246, 0.35)',
      primaryAccent: '#1c1917',
      primaryAccentHover: '#292524',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#3b82f6',
      secondaryAccentHover: '#2563eb',
      buttonPrimaryBg: '#1c1917',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: '#e8edf5',
      buttonSecondaryText: '#1c1917',
      inputBg: '#dfe4ec',
      inputBorder: '#bfd0e6',
      inputText: '#1c1917',
      inputPlaceholder: '#57534e',
      success: '#16a34a',
      warning: '#d97706',
      error: '#dc2626',
      focus: 'rgba(59, 130, 246, 0.4)',
      glow: 'none',
      chart: {
        primary: '#1c1917',
        secondary: '#3b82f6',
        tertiary: '#64748b',
        quaternary: '#94a3b8',
        quinary: '#cbd5e1',
        grid: 'rgba(100, 116, 139, 0.15)',
        tooltipBg: '#ffffff',
        tooltipBorder: '#bfd0e6',
      },
    },
  },
  {
    id: 'solar_amber',
    name: 'Solar Amber Glow',
    badge: 'Neon Skin',
    tagline: 'Deep obsidian night with radiant amber-orange waves',
    description:
      'Cosmic dark obsidian skin featuring glowing molten orange borders, luminous amber buttons, and subtle fiery wave highlights across the entire app.',
    primaryColor: '#ff7b00',
    previewGradient: 'from-[#090605] via-[#ff7b00] to-[#ffb703]',
    textColor: 'text-white',
    tone: 'dark',
    tokens: {
      background: '#06080f',
      backgroundSecondary: '#110904',
      surface: 'rgba(22, 12, 5, 0.90)',
      surfaceGlass: 'rgba(18, 10, 5, 0.92)',
      panel: '#100804',
      card: 'rgba(27, 14, 6, 0.88)',
      cardHover: 'rgba(42, 21, 8, 0.94)',
      text: '#ffffff',
      textSecondary: '#fde68a',
      textMuted: '#f5be7a',
      border: 'rgba(255, 138, 0, 0.62)',
      borderSubtle: 'rgba(255, 138, 0, 0.28)',
      borderGlow: 'rgba(255, 136, 0, 0.72)',
      primaryAccent: '#ff7b00',
      primaryAccentHover: '#ff9500',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#ffb703',
      secondaryAccentHover: '#fb923c',
      buttonPrimaryBg: 'linear-gradient(135deg, #ff9e00 0%, #f97316 58%, #c2410c 100%)',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: 'rgba(34, 18, 7, 0.92)',
      buttonSecondaryText: '#fff7ed',
      inputBg: 'rgba(12, 7, 4, 0.90)',
      inputBorder: 'rgba(255, 145, 0, 0.58)',
      inputText: '#ffffff',
      inputPlaceholder: '#fdba74',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      focus: 'rgba(255, 140, 0, 0.55)',
      glow: '0 0 26px rgba(255, 123, 0, 0.26), inset 0 1px 0 rgba(255, 196, 87, 0.22)',
      waveGradient:
        'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(255, 123, 0, 0.24) 0%, rgba(234, 88, 12, 0.08) 48%, transparent 76%), radial-gradient(ellipse 90% 38% at 50% 100%, rgba(255, 145, 0, 0.28) 0%, rgba(194, 65, 12, 0.1) 46%, transparent 76%)',
      bubbleBg: 'linear-gradient(135deg, rgba(46, 22, 6, 0.95) 0%, rgba(24, 12, 4, 0.96) 100%)',
      headerBg: 'linear-gradient(120deg, rgba(18, 10, 4, 0.96) 0%, rgba(36, 17, 5, 0.94) 55%, rgba(16, 9, 4, 0.96) 100%)',
      navBg: 'linear-gradient(180deg, #0b0603 0%, #150b04 52%, #090503 100%)',
      chart: {
        primary: '#ff8c00',
        secondary: '#ffb703',
        tertiary: '#fb923c',
        quaternary: '#fed7aa',
        quinary: '#7c2d12',
        grid: 'rgba(255, 140, 0, 0.16)',
        tooltipBg: '#140b05',
        tooltipBorder: '#ff8c00',
      },
    },
  },
  {
    id: 'electric_cobalt',
    name: 'Electric Cobalt Wave',
    badge: 'Neon Skin',
    tagline: 'Midnight sapphire canvas with cyber-blue neon outlines',
    description:
      'Sleek deep cobalt and cyan wave skin with glowing sapphire glass cards, bright cyan accents, and luminous action controls across all views.',
    primaryColor: '#0096ff',
    previewGradient: 'from-[#03091a] via-[#0096ff] to-[#38bdf8]',
    textColor: 'text-white',
    tone: 'dark',
    tokens: {
      background: '#030816',
      backgroundSecondary: '#051230',
      surface: 'rgba(7, 22, 54, 0.90)',
      surfaceGlass: 'rgba(6, 18, 46, 0.92)',
      panel: '#051029',
      card: 'rgba(8, 25, 62, 0.88)',
      cardHover: 'rgba(13, 37, 89, 0.94)',
      text: '#ffffff',
      textSecondary: '#dbeafe',
      textMuted: '#7dd3fc',
      border: 'rgba(0, 168, 255, 0.62)',
      borderSubtle: 'rgba(56, 189, 248, 0.28)',
      borderGlow: 'rgba(0, 174, 255, 0.72)',
      primaryAccent: '#0096ff',
      primaryAccentHover: '#38bdf8',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#38bdf8',
      secondaryAccentHover: '#0ea5e9',
      buttonPrimaryBg: 'linear-gradient(135deg, #00b4ff 0%, #0284c7 55%, #1d4ed8 100%)',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: 'rgba(10, 31, 74, 0.92)',
      buttonSecondaryText: '#f0f9ff',
      inputBg: 'rgba(4, 13, 34, 0.92)',
      inputBorder: 'rgba(0, 168, 255, 0.58)',
      inputText: '#ffffff',
      inputPlaceholder: '#7dd3fc',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      focus: 'rgba(0, 168, 255, 0.55)',
      glow: '0 0 26px rgba(0, 150, 255, 0.28), inset 0 1px 0 rgba(125, 211, 252, 0.22)',
      waveGradient:
        'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(0, 150, 255, 0.26) 0%, rgba(2, 132, 199, 0.1) 48%, transparent 76%), radial-gradient(ellipse 90% 38% at 50% 100%, rgba(14, 165, 233, 0.28) 0%, rgba(29, 78, 216, 0.12) 46%, transparent 76%)',
      bubbleBg: 'linear-gradient(135deg, rgba(10, 37, 88, 0.95) 0%, rgba(6, 20, 52, 0.96) 100%)',
      headerBg: 'linear-gradient(120deg, rgba(4, 12, 34, 0.96) 0%, rgba(8, 30, 76, 0.94) 55%, rgba(4, 14, 38, 0.96) 100%)',
      navBg: 'linear-gradient(180deg, #03091a 0%, #071940 52%, #030a1e 100%)',
      chart: {
        primary: '#00a8ff',
        secondary: '#38bdf8',
        tertiary: '#60a5fa',
        quaternary: '#bae6fd',
        quinary: '#1e3a8a',
        grid: 'rgba(0, 168, 255, 0.16)',
        tooltipBg: '#061434',
        tooltipBorder: '#00a8ff',
      },
    },
  },
  {
    id: 'neon_violet',
    name: 'Neon Violet Aura',
    badge: 'Neon Skin',
    tagline: 'Cosmic plum darkness with electric magenta-violet waves',
    description:
      'Rich cosmic purple skin with radiant violet-magenta outlines, glowing glass panels, and vivid ultraviolet primary buttons app-wide.',
    primaryColor: '#c026d3',
    previewGradient: 'from-[#0b0318] via-[#a855f7] to-[#e879f9]',
    textColor: 'text-white',
    tone: 'dark',
    tokens: {
      background: '#090215',
      backgroundSecondary: '#160630',
      surface: 'rgba(25, 7, 54, 0.90)',
      surfaceGlass: 'rgba(21, 6, 46, 0.92)',
      panel: '#120529',
      card: 'rgba(32, 9, 68, 0.88)',
      cardHover: 'rgba(46, 13, 94, 0.94)',
      text: '#ffffff',
      textSecondary: '#f3e8ff',
      textMuted: '#e879f9',
      border: 'rgba(192, 38, 211, 0.62)',
      borderSubtle: 'rgba(168, 85, 247, 0.28)',
      borderGlow: 'rgba(217, 70, 239, 0.72)',
      primaryAccent: '#a855f7',
      primaryAccentHover: '#c026d3',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#e879f9',
      secondaryAccentHover: '#d946ef',
      buttonPrimaryBg: 'linear-gradient(135deg, #d946ef 0%, #9333ea 58%, #6d28d9 100%)',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: 'rgba(40, 12, 82, 0.92)',
      buttonSecondaryText: '#faf5ff',
      inputBg: 'rgba(15, 4, 34, 0.92)',
      inputBorder: 'rgba(192, 38, 211, 0.58)',
      inputText: '#ffffff',
      inputPlaceholder: '#d8b4fe',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      focus: 'rgba(217, 70, 239, 0.55)',
      glow: '0 0 26px rgba(192, 38, 211, 0.30), inset 0 1px 0 rgba(232, 121, 249, 0.22)',
      waveGradient:
        'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(192, 38, 211, 0.26) 0%, rgba(147, 51, 234, 0.1) 48%, transparent 76%), radial-gradient(ellipse 90% 38% at 50% 100%, rgba(217, 70, 239, 0.28) 0%, rgba(109, 40, 217, 0.12) 46%, transparent 76%)',
      bubbleBg: 'linear-gradient(135deg, rgba(48, 12, 92, 0.95) 0%, rgba(24, 6, 48, 0.96) 100%)',
      headerBg: 'linear-gradient(120deg, rgba(16, 4, 36, 0.96) 0%, rgba(39, 10, 82, 0.94) 55%, rgba(18, 5, 42, 0.96) 100%)',
      navBg: 'linear-gradient(180deg, #0b0318 0%, #1c0742 52%, #0c031b 100%)',
      chart: {
        primary: '#c026d3',
        secondary: '#e879f9',
        tertiary: '#a855f7',
        quaternary: '#f3e8ff',
        quinary: '#4c1d95',
        grid: 'rgba(192, 38, 211, 0.16)',
        tooltipBg: '#170733',
        tooltipBorder: '#c026d3',
      },
    },
  },
];

const GLOBAL_THEME_STORAGE_KEY = 'm2_global_theme_v1';
const READABILITY_STORAGE_KEY = 'm2_theme_readability_v1';

export const DEFAULT_READABILITY_CONFIG: ThemeReadabilityConfig = {
  autoTextAdjustment: true,
  mode: 'balanced',
  scale: 'normal',
};

export class GlobalThemeManager {
  private static instance: GlobalThemeManager;
  private currentTheme: GlobalThemeId;
  private readabilityConfig: ThemeReadabilityConfig;
  private listeners: Set<(theme: GlobalThemeId) => void> = new Set();
  private readabilityListeners: Set<(config: ThemeReadabilityConfig) => void> = new Set();

  private constructor() {
    this.currentTheme = this.loadPersistedTheme();
    this.readabilityConfig = this.loadPersistedReadability();
    this.applyToDOM(this.currentTheme);
  }

  public static getInstance(): GlobalThemeManager {
    if (!GlobalThemeManager.instance) {
      GlobalThemeManager.instance = new GlobalThemeManager();
    }
    return GlobalThemeManager.instance;
  }

  private loadPersistedTheme(): GlobalThemeId {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem(GLOBAL_THEME_STORAGE_KEY);
        if (saved && VALID_THEME_IDS.has(saved)) {
          return saved as GlobalThemeId;
        }
        if (saved) {
          window.localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, 'default');
        }
      }
    } catch (err) {
      console.warn('[GlobalThemeManager] Storage read warning:', err);
    }
    return 'default';
  }

  private loadPersistedReadability(): ThemeReadabilityConfig {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem(READABILITY_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          return {
            autoTextAdjustment: parsed.autoTextAdjustment ?? true,
            mode: parsed.mode || 'balanced',
            scale: parsed.scale || 'normal',
          };
        }
      }
    } catch (err) {
      console.warn('[GlobalThemeManager] Readability storage read warning:', err);
    }
    return { ...DEFAULT_READABILITY_CONFIG };
  }

  public getTheme(): GlobalThemeId {
    return this.currentTheme;
  }

  public getReadabilityConfig(): ThemeReadabilityConfig {
    return { ...this.readabilityConfig };
  }

  public getThemeMeta(id?: GlobalThemeId): GlobalThemeMeta {
    const target = id || this.currentTheme;
    return GLOBAL_THEMES.find((t) => t.id === target) || GLOBAL_THEMES[0];
  }

  public getTokens(id?: GlobalThemeId): ThemeTokens {
    const target = id || this.currentTheme;
    const baseTokens = { ...this.getThemeMeta(target).tokens };

    if (this.readabilityConfig.autoTextAdjustment && this.readabilityConfig.mode === 'high_contrast') {
      if (isDarkGlobalTheme(target)) {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#f8fafc';
        baseTokens.textMuted = '#e2e8f0';
      } else {
        baseTokens.text = '#000000';
        baseTokens.textSecondary = '#171717';
        baseTokens.textMuted = '#262626';
      }
    }

    return baseTokens;
  }

  public setTheme(theme: GlobalThemeId): void {
    const normalized: GlobalThemeId = VALID_THEME_IDS.has(theme) ? theme : 'default';
    if (this.currentTheme === normalized) {
      this.applyToDOM(normalized);
      return;
    }
    this.currentTheme = normalized;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, normalized);
      }
    } catch (err) {
      console.warn('[GlobalThemeManager] Storage write warning:', err);
    }
    this.applyToDOM(normalized);
    this.notifyListeners();
  }

  public setReadabilityConfig(patch: Partial<ThemeReadabilityConfig>): void {
    this.readabilityConfig = {
      ...this.readabilityConfig,
      ...patch,
    };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(READABILITY_STORAGE_KEY, JSON.stringify(this.readabilityConfig));
      }
    } catch (err) {
      console.warn('[GlobalThemeManager] Readability storage write warning:', err);
    }
    this.applyToDOM(this.currentTheme);
    this.notifyReadabilityListeners();
  }

  public subscribe(listener: (theme: GlobalThemeId) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public subscribeReadability(listener: (config: ThemeReadabilityConfig) => void): () => void {
    this.readabilityListeners.add(listener);
    return () => this.readabilityListeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.currentTheme);
      } catch (err) {
        console.error('[GlobalThemeManager] Listener execution error:', err);
      }
    }
  }

  private notifyReadabilityListeners(): void {
    for (const listener of this.readabilityListeners) {
      try {
        listener({ ...this.readabilityConfig });
      } catch (err) {
        console.error('[GlobalThemeManager] Readability listener error:', err);
      }
    }
  }

  public applyToDOM(themeId: GlobalThemeId): void {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const isDark = isDarkGlobalTheme(themeId);
    root.setAttribute('data-theme', themeId);
    root.setAttribute('data-theme-tone', isDark ? 'dark' : 'light');
    root.setAttribute('data-skin-active', themeId !== 'default' ? 'true' : 'false');
    root.setAttribute('data-auto-text', this.readabilityConfig.autoTextAdjustment ? 'true' : 'false');
    root.setAttribute('data-readability-mode', this.readabilityConfig.mode);
    root.setAttribute('data-text-scale', this.readabilityConfig.scale);

    root.classList.remove(
      'dark',
      'theme-jarvis',
      'theme-modern-orange',
      'theme-dark-blue',
      'theme-emerald-neural-glass',
      'theme-black-white',
      'theme-black',
      'theme-solar-amber',
      'theme-electric-cobalt',
      'theme-neon-violet'
    );

    if (themeId === 'solar_amber') {
      root.classList.add('theme-solar-amber');
    } else if (themeId === 'electric_cobalt') {
      root.classList.add('theme-electric-cobalt');
    } else if (themeId === 'neon_violet') {
      root.classList.add('theme-neon-violet');
    }

    const tokens = this.getTokens(themeId);
    root.style.setProperty('--theme-bg', tokens.background);
    root.style.setProperty('--theme-bg-secondary', tokens.backgroundSecondary);
    root.style.setProperty('--theme-surface', tokens.surface);
    root.style.setProperty('--theme-surface-glass', tokens.surfaceGlass);
    root.style.setProperty('--theme-panel', tokens.panel);
    root.style.setProperty('--theme-card', tokens.card);
    root.style.setProperty('--theme-card-hover', tokens.cardHover);
    root.style.setProperty('--theme-text', tokens.text);
    root.style.setProperty('--theme-text-secondary', tokens.textSecondary);
    root.style.setProperty('--theme-text-muted', tokens.textMuted);
    root.style.setProperty('--theme-border', tokens.border);
    root.style.setProperty('--theme-border-subtle', tokens.borderSubtle);
    root.style.setProperty('--theme-border-glow', tokens.borderGlow);
    root.style.setProperty('--theme-primary', tokens.primaryAccent);
    root.style.setProperty('--theme-primary-hover', tokens.primaryAccentHover);
    root.style.setProperty('--theme-primary-text', tokens.primaryAccentText);
    root.style.setProperty('--theme-secondary', tokens.secondaryAccent);
    root.style.setProperty('--theme-btn-bg', tokens.buttonPrimaryBg);
    root.style.setProperty('--theme-btn-text', tokens.buttonPrimaryText);
    root.style.setProperty('--theme-btn-sec-bg', tokens.buttonSecondaryBg);
    root.style.setProperty('--theme-btn-sec-text', tokens.buttonSecondaryText);
    root.style.setProperty('--theme-input-bg', tokens.inputBg);
    root.style.setProperty('--theme-input-border', tokens.inputBorder);
    root.style.setProperty('--theme-input-text', tokens.inputText);
    root.style.setProperty('--theme-input-placeholder', tokens.inputPlaceholder);
    root.style.setProperty('--theme-success', tokens.success);
    root.style.setProperty('--theme-warning', tokens.warning);
    root.style.setProperty('--theme-error', tokens.error);
    root.style.setProperty('--theme-focus', tokens.focus);
    root.style.setProperty('--theme-glow', tokens.glow);

    // Unified app-wide skin variables used by src/index.css across every view
    root.style.setProperty('--m2-skin-bg', tokens.background);
    root.style.setProperty('--m2-skin-bg-secondary', tokens.backgroundSecondary);
    root.style.setProperty('--m2-skin-wave-bg', tokens.waveGradient || 'none');
    root.style.setProperty('--m2-skin-header-bg', tokens.headerBg || tokens.backgroundSecondary);
    root.style.setProperty('--m2-skin-header-fg', tokens.text);
    root.style.setProperty('--m2-skin-header-border', tokens.border);
    root.style.setProperty('--m2-skin-nav-bg', tokens.navBg || tokens.panel);
    root.style.setProperty('--m2-skin-nav-fg', tokens.text);
    root.style.setProperty('--m2-skin-nav-border', tokens.border);
    root.style.setProperty('--m2-skin-surface', tokens.surface);
    root.style.setProperty('--m2-skin-panel', tokens.panel);
    root.style.setProperty('--m2-skin-card', tokens.card);
    root.style.setProperty('--m2-skin-card-hover', tokens.cardHover);
    root.style.setProperty('--m2-skin-bubble-bg', tokens.bubbleBg || tokens.card);
    root.style.setProperty('--m2-skin-fg', tokens.text);
    root.style.setProperty('--m2-skin-fg-secondary', tokens.textSecondary);
    root.style.setProperty('--m2-skin-fg-muted', tokens.textMuted);
    root.style.setProperty('--m2-skin-border', tokens.border);
    root.style.setProperty('--m2-skin-border-subtle', tokens.borderSubtle);
    root.style.setProperty('--m2-skin-accent', tokens.primaryAccent);
    root.style.setProperty('--m2-skin-accent-2', tokens.secondaryAccent);
    root.style.setProperty('--m2-skin-btn-bg', tokens.buttonPrimaryBg);
    root.style.setProperty('--m2-skin-btn-text', tokens.buttonPrimaryText);
    root.style.setProperty('--m2-skin-input-bg', tokens.inputBg);
    root.style.setProperty('--m2-skin-input-border', tokens.inputBorder);
    root.style.setProperty('--m2-skin-input-text', tokens.inputText);
    root.style.setProperty('--m2-skin-glow', tokens.glow);

    const scaleFactor =
      this.readabilityConfig.scale === 'large'
        ? '1.14'
        : this.readabilityConfig.scale === 'compact'
          ? '0.96'
          : '1.04';
    const lineHeight = this.readabilityConfig.mode === 'large_print' ? '1.75' : '1.62';
    root.style.setProperty('--theme-font-scale', scaleFactor);
    root.style.setProperty('--theme-line-height-body', lineHeight);
  }
}
