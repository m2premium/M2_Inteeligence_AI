/**
 * M2 INTELLIGENCE AI — FINAL GLOBAL 3-THEME SYSTEM
 * Centralized theme-token/variable system.
 * 
 * EXACTLY THREE GLOBAL THEMES:
 * 1. MODERN ORANGE ('modern_orange')
 * 2. DARK BLUE ('dark_blue')
 * 3. EMERALD NEURAL GLASS ('emerald_neural_glass')
 * 
 * Centralized persistence across restarts/sessions.
 * Immediate runtime switching without reloading.
 * Unifies Authentication, Navigation, Studios, Dashboard, and App Shell.
 */

export type GlobalThemeId = 'jarvis' | 'modern_orange' | 'dark_blue' | 'emerald_neural_glass';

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
  tokens: ThemeTokens;
}

export const GLOBAL_THEMES: readonly GlobalThemeMeta[] = [
  {
    id: 'jarvis',
    name: 'J.A.R.V.I.S. Arc HUD',
    badge: 'Stark AI Core',
    tagline: 'Holographic Arc-Reactor HUD & Cybernetic Interface',
    description: 'Iconic Stark Industries J.A.R.V.I.S. holographic appearance with glowing electric cyan arc reactor rings, tactical HUD brackets, scanlines, and obsidian void surfaces.',
    primaryColor: '#00f0ff',
    previewGradient: 'from-cyan-950 via-sky-900 to-blue-950',
    textColor: 'text-cyan-400',
    tokens: {
      background: '#020713',
      backgroundSecondary: '#051329',
      surface: 'rgba(4, 18, 38, 0.92)',
      surfaceGlass: 'rgba(6, 24, 52, 0.78)',
      panel: '#030d1c',
      card: '#05162e',
      cardHover: '#0a2347',
      text: '#e0f7fa',
      textSecondary: '#7dd3fc',
      textMuted: '#38bdf8',
      border: 'rgba(0, 240, 255, 0.35)',
      borderSubtle: 'rgba(14, 165, 233, 0.2)',
      borderGlow: 'rgba(0, 240, 255, 0.75)',
      primaryAccent: '#00f0ff',
      primaryAccentHover: '#38bdf8',
      primaryAccentText: '#020713',
      secondaryAccent: '#fbbf24',
      secondaryAccentHover: '#f59e0b',
      buttonPrimaryBg: '#00e5ff',
      buttonPrimaryText: '#020713',
      buttonSecondaryBg: 'rgba(0, 240, 255, 0.15)',
      buttonSecondaryText: '#7dd3fc',
      inputBg: 'rgba(4, 18, 38, 0.95)',
      inputBorder: 'rgba(0, 240, 255, 0.4)',
      inputText: '#e0f7fa',
      inputPlaceholder: '#0284c7',
      success: '#00f0ff',
      warning: '#fbbf24',
      error: '#f43f5e',
      focus: 'rgba(0, 240, 255, 0.5)',
      glow: '0 0 35px rgba(0, 240, 255, 0.4)',
      chart: {
        primary: '#00f0ff',
        secondary: '#38bdf8',
        tertiary: '#fbbf24',
        quaternary: '#0284c7',
        quinary: '#67e8f9',
        grid: 'rgba(0, 240, 255, 0.12)',
        tooltipBg: '#05162e',
        tooltipBorder: 'rgba(0, 240, 255, 0.5)',
      },
    },
  },
  {
    id: 'modern_orange',
    name: 'Modern Orange',
    badge: 'Modern Orange',
    tagline: 'Energetic amber & modern warm glass',
    description: 'Premium orange/amber visual identity with modern frosted glass surfaces, soft glows, and energetic AI appearance.',
    primaryColor: '#ea580c',
    previewGradient: 'from-amber-500 via-orange-500 to-rose-500',
    textColor: 'text-orange-400',
    tokens: {
      background: '#0c0a09',
      backgroundSecondary: '#1c1917',
      surface: 'rgba(28, 25, 23, 0.92)',
      surfaceGlass: 'rgba(41, 37, 36, 0.8)',
      panel: '#171412',
      card: '#201a16',
      cardHover: '#29211c',
      text: '#fafaf9',
      textSecondary: '#fed7aa',
      textMuted: '#fdba74',
      border: 'rgba(249, 115, 22, 0.25)',
      borderSubtle: 'rgba(251, 146, 60, 0.15)',
      borderGlow: 'rgba(249, 115, 22, 0.5)',
      primaryAccent: '#f97316',
      primaryAccentHover: '#ea580c',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#fbbf24',
      secondaryAccentHover: '#f59e0b',
      buttonPrimaryBg: '#ea580c',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: 'rgba(249, 115, 22, 0.15)',
      buttonSecondaryText: '#fed7aa',
      inputBg: 'rgba(28, 25, 23, 0.95)',
      inputBorder: 'rgba(249, 115, 22, 0.35)',
      inputText: '#fafaf9',
      inputPlaceholder: '#a8a29e',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      focus: 'rgba(249, 115, 22, 0.45)',
      glow: '0 0 25px rgba(249, 115, 22, 0.3)',
      chart: {
        primary: '#f97316',
        secondary: '#fbbf24',
        tertiary: '#ea580c',
        quaternary: '#fb923c',
        quinary: '#fed7aa',
        grid: 'rgba(249, 115, 22, 0.12)',
        tooltipBg: '#1c1917',
        tooltipBorder: 'rgba(249, 115, 22, 0.4)',
      },
    },
  },
  {
    id: 'dark_blue',
    name: 'Dark Blue',
    badge: 'Dark Blue',
    tagline: 'Futuristic deep-blue & cybernetic glass',
    description: 'Premium dark-blue/blue-gradient identity with glass surfaces, subtle neural nodes, and calm professional appearance.',
    primaryColor: '#0ea5e9',
    previewGradient: 'from-slate-950 via-blue-950 to-cyan-900',
    textColor: 'text-cyan-400',
    tokens: {
      background: '#030712',
      backgroundSecondary: '#0b1120',
      surface: 'rgba(11, 17, 32, 0.92)',
      surfaceGlass: 'rgba(15, 23, 42, 0.8)',
      panel: '#080e1a',
      card: '#0f172a',
      cardHover: '#1e293b',
      text: '#f8fafc',
      textSecondary: '#e0f2fe',
      textMuted: '#94a3b8',
      border: 'rgba(14, 165, 233, 0.22)',
      borderSubtle: 'rgba(56, 189, 248, 0.15)',
      borderGlow: 'rgba(56, 189, 248, 0.45)',
      primaryAccent: '#0ea5e9',
      primaryAccentHover: '#0284c7',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#38bdf8',
      secondaryAccentHover: '#7dd3fc',
      buttonPrimaryBg: '#0284c7',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: 'rgba(14, 165, 233, 0.15)',
      buttonSecondaryText: '#e0f2fe',
      inputBg: 'rgba(15, 23, 42, 0.95)',
      inputBorder: 'rgba(14, 165, 233, 0.35)',
      inputText: '#f8fafc',
      inputPlaceholder: '#64748b',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      focus: 'rgba(14, 165, 233, 0.45)',
      glow: '0 0 25px rgba(14, 165, 233, 0.3)',
      chart: {
        primary: '#0ea5e9',
        secondary: '#38bdf8',
        tertiary: '#6366f1',
        quaternary: '#818cf8',
        quinary: '#3b82f6',
        grid: 'rgba(14, 165, 233, 0.12)',
        tooltipBg: '#0f172a',
        tooltipBorder: 'rgba(14, 165, 233, 0.4)',
      },
    },
  },
  {
    id: 'emerald_neural_glass',
    name: 'Emerald Neural Glass',
    badge: 'Emerald Neural Glass',
    tagline: 'Deep emerald, dark teal panels & mint glow',
    description: 'Deep emerald surfaces, dark teal-green panels, muted sage backgrounds, mint/teal accents with soft neural glassmorphism.',
    primaryColor: '#10b981',
    previewGradient: 'from-emerald-950 via-teal-900 to-emerald-800',
    textColor: 'text-emerald-400',
    tokens: {
      background: '#02140e',
      backgroundSecondary: '#062319',
      surface: 'rgba(6, 32, 23, 0.92)',
      surfaceGlass: 'rgba(6, 40, 29, 0.8)',
      panel: '#031c14',
      card: '#08291d',
      cardHover: '#0d3829',
      text: '#ecfdf5',
      textSecondary: '#a7f3d0',
      textMuted: '#6ee7b7',
      border: 'rgba(16, 185, 129, 0.25)',
      borderSubtle: 'rgba(52, 211, 153, 0.15)',
      borderGlow: 'rgba(52, 211, 153, 0.5)',
      primaryAccent: '#10b981',
      primaryAccentHover: '#059669',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#2dd4bf',
      secondaryAccentHover: '#14b8a6',
      buttonPrimaryBg: '#059669',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: 'rgba(16, 185, 129, 0.15)',
      buttonSecondaryText: '#a7f3d0',
      inputBg: 'rgba(6, 35, 25, 0.95)',
      inputBorder: 'rgba(16, 185, 129, 0.35)',
      inputText: '#ecfdf5',
      inputPlaceholder: '#047857',
      success: '#34d399',
      warning: '#fbbf24',
      error: '#f87171',
      focus: 'rgba(16, 185, 129, 0.45)',
      glow: '0 0 25px rgba(16, 185, 129, 0.3)',
      chart: {
        primary: '#10b981',
        secondary: '#2dd4bf',
        tertiary: '#34d399',
        quaternary: '#059669',
        quinary: '#6ee7b7',
        grid: 'rgba(16, 185, 129, 0.12)',
        tooltipBg: '#08291d',
        tooltipBorder: 'rgba(16, 185, 129, 0.4)',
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
        const saved = localStorage.getItem(GLOBAL_THEME_STORAGE_KEY);
        if (saved === 'jarvis' || saved === 'modern_orange' || saved === 'dark_blue' || saved === 'emerald_neural_glass') {
          return saved;
        }
        // Legacy compatibility normalization:
        if (saved === 'theme_2') return 'modern_orange';
        if (saved === 'theme_3') return 'dark_blue';
        if (saved === 'theme_1') return 'jarvis';
      }
    } catch (err) {
      console.warn('[GlobalThemeManager] Storage read warning:', err);
    }
    return 'jarvis';
  }

  private loadPersistedReadability(): ThemeReadabilityConfig {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = localStorage.getItem(READABILITY_STORAGE_KEY);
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
    const baseTokens = { ...this.getThemeMeta(id).tokens };
    const target = id || this.currentTheme;

    // Apply automatic high-contrast / readability adjustment if enabled
    if (this.readabilityConfig.autoTextAdjustment) {
      if (target === 'jarvis') {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#bae6fd';
        baseTokens.textMuted = '#7dd3fc';
      } else if (target === 'modern_orange') {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#f5f5f4';
        baseTokens.textMuted = '#d6d3d1';
      } else if (target === 'dark_blue') {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#e2e8f0';
        baseTokens.textMuted = '#cbd5e1';
      } else if (target === 'emerald_neural_glass') {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#dcfce7';
        baseTokens.textMuted = '#a7f3d0';
      }

      if (this.readabilityConfig.mode === 'high_contrast') {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#f8fafc';
        baseTokens.textMuted = '#e2e8f0';
      }
    }

    return baseTokens;
  }

  public setTheme(theme: GlobalThemeId): void {
    if (this.currentTheme === theme) {
      this.applyToDOM(theme);
      return;
    }
    this.currentTheme = theme;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, theme);
      }
    } catch (err) {
      console.warn('[GlobalThemeManager] Storage write warning:', err);
    }
    this.applyToDOM(theme);
    this.notifyListeners();
  }

  public setReadabilityConfig(patch: Partial<ThemeReadabilityConfig>): void {
    this.readabilityConfig = {
      ...this.readabilityConfig,
      ...patch,
    };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(READABILITY_STORAGE_KEY, JSON.stringify(this.readabilityConfig));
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
    root.setAttribute('data-theme', themeId);
    root.setAttribute('data-auto-text', this.readabilityConfig.autoTextAdjustment ? 'true' : 'false');
    root.setAttribute('data-readability-mode', this.readabilityConfig.mode);
    root.setAttribute('data-text-scale', this.readabilityConfig.scale);

    // Apply dark class for standard dark-mode utility compatibility
    root.classList.add('dark');
    root.classList.remove('theme-jarvis', 'theme-modern-orange', 'theme-dark-blue', 'theme-emerald-neural-glass');

    if (themeId === 'jarvis') {
      root.classList.add('theme-jarvis');
    } else if (themeId === 'modern_orange') {
      root.classList.add('theme-modern-orange');
    } else if (themeId === 'dark_blue') {
      root.classList.add('theme-dark-blue');
    } else if (themeId === 'emerald_neural_glass') {
      root.classList.add('theme-emerald-neural-glass');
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
    root.style.setProperty('--theme-chart-1', tokens.chart.primary);
    root.style.setProperty('--theme-chart-2', tokens.chart.secondary);
    root.style.setProperty('--theme-chart-3', tokens.chart.tertiary);
    root.style.setProperty('--theme-chart-4', tokens.chart.quaternary);
    root.style.setProperty('--theme-chart-5', tokens.chart.quinary);
    root.style.setProperty('--theme-chart-grid', tokens.chart.grid);
    root.style.setProperty('--theme-chart-tooltip-bg', tokens.chart.tooltipBg);
    root.style.setProperty('--theme-chart-tooltip-border', tokens.chart.tooltipBorder);

    // Font scaling & optical line-height adjustments
    const scaleFactor = this.readabilityConfig.scale === 'large' ? '1.14' : this.readabilityConfig.scale === 'compact' ? '0.96' : '1.04';
    const lineHeight = this.readabilityConfig.mode === 'large_print' ? '1.75' : '1.62';
    root.style.setProperty('--theme-font-scale', scaleFactor);
    root.style.setProperty('--theme-line-height-body', lineHeight);
  }
}
