/**
 * M2 INTELLIGENCE AI — GLOBAL THEME SYSTEM
 *
 * Clean, distraction-free theme presets:
 * 1. DEFAULT ('default') — Current M2 Blue-Ash & Crisp Surface
 * 2. WHITE ('black_white') — Pure White & Black Monochrome
 * 3. BLACK ('black') — Pure Black & White Monochrome
 */

export type GlobalThemeId = 'default' | 'black_white' | 'black';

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
    id: 'default',
    name: 'M2 Current (Blue-Ash)',
    badge: 'Default',
    tagline: 'Current soft ash with subtle blue tint',
    description:
      'Preserves the standard M2 Intelligence AI appearance with cool blue-tinted ash header, composer, and sent message bubbles.',
    primaryColor: '#3b82f6',
    previewGradient: 'from-[#dfe4ec] via-[#93c5fd] to-[#d4e1f4]',
    textColor: 'text-stone-900',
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
    id: 'black_white',
    name: 'White & Black',
    badge: 'Black & White',
    tagline: 'Pure crisp white background with black contrast',
    description:
      'High-contrast monochrome White & Black mode with clean white surfaces, black borders, and zero color distractions.',
    primaryColor: '#000000',
    previewGradient: 'from-white via-neutral-200 to-black',
    textColor: 'text-black',
    tokens: {
      background: '#ffffff',
      backgroundSecondary: '#f5f5f5',
      surface: '#f5f5f5',
      surfaceGlass: 'rgba(255, 255, 255, 0.96)',
      panel: '#fafafa',
      card: '#f5f5f5',
      cardHover: '#ebebeb',
      text: '#000000',
      textSecondary: '#171717',
      textMuted: '#525252',
      border: '#000000',
      borderSubtle: '#d4d4d4',
      borderGlow: 'rgba(0, 0, 0, 0.35)',
      primaryAccent: '#000000',
      primaryAccentHover: '#262626',
      primaryAccentText: '#ffffff',
      secondaryAccent: '#404040',
      secondaryAccentHover: '#171717',
      buttonPrimaryBg: '#000000',
      buttonPrimaryText: '#ffffff',
      buttonSecondaryBg: '#f5f5f5',
      buttonSecondaryText: '#000000',
      inputBg: '#f5f5f5',
      inputBorder: '#000000',
      inputText: '#000000',
      inputPlaceholder: '#525252',
      success: '#171717',
      warning: '#404040',
      error: '#000000',
      focus: 'rgba(0, 0, 0, 0.45)',
      glow: 'none',
      chart: {
        primary: '#000000',
        secondary: '#404040',
        tertiary: '#737373',
        quaternary: '#a3a3a3',
        quinary: '#d4d4d4',
        grid: 'rgba(0, 0, 0, 0.12)',
        tooltipBg: '#ffffff',
        tooltipBorder: '#000000',
      },
    },
  },
  {
    id: 'black',
    name: 'Black & White (Dark)',
    badge: 'Black & White',
    tagline: 'Pure deep black background with white text',
    description:
      'High-contrast dark Black & White mode with deep black surfaces, crisp white typography, and clean monochrome contrast.',
    primaryColor: '#111111',
    previewGradient: 'from-black via-neutral-800 to-white',
    textColor: 'text-white',
    tokens: {
      background: '#000000',
      backgroundSecondary: '#0c0c0c',
      surface: '#111111',
      surfaceGlass: 'rgba(10, 10, 10, 0.96)',
      panel: '#0a0a0a',
      card: '#121212',
      cardHover: '#1c1c1c',
      text: '#ffffff',
      textSecondary: '#e5e5e5',
      textMuted: '#a3a3a3',
      border: '#333333',
      borderSubtle: '#222222',
      borderGlow: 'rgba(255, 255, 255, 0.3)',
      primaryAccent: '#ffffff',
      primaryAccentHover: '#e5e5e5',
      primaryAccentText: '#000000',
      secondaryAccent: '#d4d4d4',
      secondaryAccentHover: '#ffffff',
      buttonPrimaryBg: '#ffffff',
      buttonPrimaryText: '#000000',
      buttonSecondaryBg: '#1a1a1a',
      buttonSecondaryText: '#ffffff',
      inputBg: '#111111',
      inputBorder: '#333333',
      inputText: '#ffffff',
      inputPlaceholder: '#a3a3a3',
      success: '#ffffff',
      warning: '#d4d4d4',
      error: '#ffffff',
      focus: 'rgba(255, 255, 255, 0.4)',
      glow: 'none',
      chart: {
        primary: '#ffffff',
        secondary: '#d4d4d4',
        tertiary: '#a3a3a3',
        quaternary: '#737373',
        quinary: '#404040',
        grid: 'rgba(255, 255, 255, 0.14)',
        tooltipBg: '#111111',
        tooltipBorder: '#444444',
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
        if (saved === 'default' || saved === 'black_white' || saved === 'black') {
          return saved;
        }
        // Migrate removed Jarvis / skin themes cleanly back to default
        if (saved) {
          localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, 'default');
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

    if (this.readabilityConfig.autoTextAdjustment && this.readabilityConfig.mode === 'high_contrast') {
      if (target === 'black') {
        baseTokens.text = '#ffffff';
        baseTokens.textSecondary = '#f5f5f5';
        baseTokens.textMuted = '#d4d4d4';
      } else {
        baseTokens.text = '#000000';
        baseTokens.textSecondary = '#171717';
        baseTokens.textMuted = '#262626';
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

    root.classList.remove(
      'dark',
      'theme-jarvis',
      'theme-modern-orange',
      'theme-dark-blue',
      'theme-emerald-neural-glass',
      'theme-black-white',
      'theme-black'
    );

    if (themeId === 'black_white') {
      root.classList.add('theme-black-white');
    } else if (themeId === 'black') {
      root.classList.add('theme-black');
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
