/**
 * M2 Intelligence AI — Custom Surface Theme Context
 * Manages customizable colors for Header, Chat/Chart Background, and Navigation Bar
 * via the Settings -> Themes section, with automatic WCAG contrast adaptation & persistence.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { GlobalThemeManager, type GlobalThemeId } from './GlobalThemeManager.js';

export interface ThemeColors {
  headerColor: string;
  chartBgColor: string;
  navBarColor: string;
}

export const defaultTheme: ThemeColors = {
  headerColor: '#1a365d',
  chartBgColor: '#ffffff',
  navBarColor: '#2d3748',
};

export const M2_BLUE_ASH_THEME_COLORS: ThemeColors = {
  headerColor: '#dfe4ec',
  chartBgColor: '#ffffff',
  navBarColor: '#dfe4ec',
};

export interface SurfaceColorPreset {
  id: string;
  name: string;
  linkedThemeId?: GlobalThemeId;
  colors: ThemeColors;
}

export const THEME_COLOR_PRESETS: readonly SurfaceColorPreset[] = [
  {
    id: 'solar_amber',
    name: 'Solar Amber Glow',
    linkedThemeId: 'solar_amber',
    colors: {
      headerColor: '#180c04',
      chartBgColor: '#07090f',
      navBarColor: '#120903',
    },
  },
  {
    id: 'electric_cobalt',
    name: 'Electric Cobalt Wave',
    linkedThemeId: 'electric_cobalt',
    colors: {
      headerColor: '#071636',
      chartBgColor: '#030816',
      navBarColor: '#051029',
    },
  },
  {
    id: 'neon_violet',
    name: 'Neon Violet Aura',
    linkedThemeId: 'neon_violet',
    colors: {
      headerColor: '#1a0738',
      chartBgColor: '#090215',
      navBarColor: '#120529',
    },
  },
  {
    id: 'navy_slate',
    name: 'Navy & Slate',
    colors: {
      headerColor: '#1a365d',
      chartBgColor: '#ffffff',
      navBarColor: '#2d3748',
    },
  },
  {
    id: 'm2_blue_ash',
    name: 'M2 Blue-Ash',
    linkedThemeId: 'default',
    colors: {
      headerColor: '#dfe4ec',
      chartBgColor: '#ffffff',
      navBarColor: '#dfe4ec',
    },
  },
  {
    id: 'midnight_dark',
    name: 'Midnight Slate',
    colors: {
      headerColor: '#0f172a',
      chartBgColor: '#111827',
      navBarColor: '#1e293b',
    },
  },
  {
    id: 'emerald_calm',
    name: 'Emerald & Mint',
    colors: {
      headerColor: '#064e3b',
      chartBgColor: '#f8fafc',
      navBarColor: '#134e4a',
    },
  },
];

const CUSTOM_SURFACE_STORAGE_KEY = 'm2_custom_surface_colors_v1';

interface PersistedSurfaceState {
  enabled: boolean;
  colors: ThemeColors;
}

export interface ThemeContextValue {
  theme: ThemeColors;
  setTheme: (t: ThemeColors) => void;
  updateColor: (key: keyof ThemeColors, color: string) => void;
  customEnabled: boolean;
  setCustomEnabled: (enabled: boolean) => void;
  resetThemeColors: () => void;
}

function normalizeHex(hex: string | undefined, fallback: string): string {
  if (!hex || typeof hex !== 'string') return fallback;
  const cleaned = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function getRelativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex, '#ffffff');
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastTokens(bgHex: string) {
  const lum = getRelativeLuminance(bgHex);
  const isDark = lum < 0.36;
  return {
    tone: isDark ? ('dark' as const) : ('light' as const),
    fg: isDark ? '#f8fafc' : '#0f172a',
    fgMuted: isDark ? '#cbd5e1' : '#475569',
    border: isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.16)',
    card: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.68)',
    cardHover: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.88)',
    inputBg: isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 255, 255, 0.82)',
  };
}

function getColorsForPreset(id: GlobalThemeId): ThemeColors {
  if (id === 'solar_amber') {
    return {
      headerColor: '#180c04',
      chartBgColor: '#07090f',
      navBarColor: '#120903',
    };
  }
  if (id === 'electric_cobalt') {
    return {
      headerColor: '#071636',
      chartBgColor: '#030816',
      navBarColor: '#051029',
    };
  }
  if (id === 'neon_violet') {
    return {
      headerColor: '#1a0738',
      chartBgColor: '#090215',
      navBarColor: '#120529',
    };
  }
  return { ...M2_BLUE_ASH_THEME_COLORS };
}

function loadInitialSurfaceState(): PersistedSurfaceState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(CUSTOM_SURFACE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedSurfaceState>;
        if (parsed && parsed.colors) {
          return {
            enabled: Boolean(parsed.enabled),
            colors: {
              headerColor: normalizeHex(parsed.colors.headerColor, defaultTheme.headerColor),
              chartBgColor: normalizeHex(parsed.colors.chartBgColor, defaultTheme.chartBgColor),
              navBarColor: normalizeHex(parsed.colors.navBarColor, defaultTheme.navBarColor),
            },
          };
        }
      }
    }
  } catch {
    // Fallback cleanly to active global theme state
  }

  return {
    enabled: false,
    colors: getColorsForPreset(GlobalThemeManager.getInstance().getTheme()),
  };
}

function applySurfaceColorsToDOM(enabled: boolean, colors: ThemeColors): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const headerHex = normalizeHex(colors.headerColor, defaultTheme.headerColor);
  const chartHex = normalizeHex(colors.chartBgColor, defaultTheme.chartBgColor);
  const navHex = normalizeHex(colors.navBarColor, defaultTheme.navBarColor);

  root.style.setProperty('--m2-preview-header', headerHex);
  root.style.setProperty('--m2-preview-chart', chartHex);
  root.style.setProperty('--m2-preview-navbar', navHex);

  if (!enabled) {
    root.removeAttribute('data-custom-surface');
    root.removeAttribute('data-header-tone');
    root.removeAttribute('data-chart-tone');
    root.removeAttribute('data-navbar-tone');
    const gm = GlobalThemeManager.getInstance();
    gm.applyToDOM(gm.getTheme());
    return;
  }

  const headerContrast = getContrastTokens(headerHex);
  const chartContrast = getContrastTokens(chartHex);
  const navContrast = getContrastTokens(navHex);

  root.setAttribute('data-custom-surface', 'true');
  root.setAttribute('data-skin-active', 'true');
  root.setAttribute('data-header-tone', headerContrast.tone);
  root.setAttribute('data-chart-tone', chartContrast.tone);
  root.setAttribute('data-navbar-tone', navContrast.tone);

  root.style.setProperty('--m2-header-bg', headerHex);
  root.style.setProperty('--m2-header-fg', headerContrast.fg);
  root.style.setProperty('--m2-header-border', headerContrast.border);

  root.style.setProperty('--m2-chart-bg', chartHex);
  root.style.setProperty('--m2-chart-fg', chartContrast.fg);
  root.style.setProperty('--m2-chart-fg-muted', chartContrast.fgMuted);
  root.style.setProperty('--m2-chart-border', chartContrast.border);
  root.style.setProperty('--m2-chart-card', chartContrast.card);
  root.style.setProperty('--m2-chart-card-hover', chartContrast.cardHover);

  root.style.setProperty('--m2-navbar-bg', navHex);
  root.style.setProperty('--m2-navbar-fg', navContrast.fg);
  root.style.setProperty('--m2-navbar-fg-muted', navContrast.fgMuted);
  root.style.setProperty('--m2-navbar-border', navContrast.border);
  root.style.setProperty('--m2-navbar-card', navContrast.card);
  root.style.setProperty('--m2-navbar-card-hover', navContrast.cardHover);
  root.style.setProperty('--m2-navbar-input-bg', navContrast.inputBg);

  // Sync unified app-wide skin variables for custom surfaces everywhere
  root.style.setProperty('--m2-skin-bg', chartHex);
  root.style.setProperty('--m2-skin-bg-secondary', navHex);
  root.style.setProperty('--m2-skin-wave-bg', 'none');
  root.style.setProperty('--m2-skin-header-bg', headerHex);
  root.style.setProperty('--m2-skin-header-fg', headerContrast.fg);
  root.style.setProperty('--m2-skin-header-border', headerContrast.border);
  root.style.setProperty('--m2-skin-nav-bg', navHex);
  root.style.setProperty('--m2-skin-nav-fg', navContrast.fg);
  root.style.setProperty('--m2-skin-nav-border', navContrast.border);
  root.style.setProperty('--m2-skin-surface', chartContrast.card);
  root.style.setProperty('--m2-skin-panel', navHex);
  root.style.setProperty('--m2-skin-card', chartContrast.card);
  root.style.setProperty('--m2-skin-card-hover', chartContrast.cardHover);
  root.style.setProperty('--m2-skin-bubble-bg', headerHex);
  root.style.setProperty('--m2-skin-fg', chartContrast.fg);
  root.style.setProperty('--m2-skin-fg-secondary', chartContrast.fgMuted);
  root.style.setProperty('--m2-skin-fg-muted', chartContrast.fgMuted);
  root.style.setProperty('--m2-skin-border', chartContrast.border);
  root.style.setProperty('--m2-skin-border-subtle', chartContrast.border);
  root.style.setProperty('--m2-skin-accent', headerHex);
  root.style.setProperty('--m2-skin-accent-2', headerContrast.fg);
  root.style.setProperty('--m2-skin-btn-bg', headerHex);
  root.style.setProperty('--m2-skin-btn-text', headerContrast.fg);
  root.style.setProperty('--m2-skin-input-bg', chartContrast.inputBg);
  root.style.setProperty('--m2-skin-input-border', chartContrast.border);
  root.style.setProperty('--m2-skin-input-text', chartContrast.fg);
  root.style.setProperty('--m2-skin-glow', 'none');
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: defaultTheme,
  setTheme: () => {},
  updateColor: () => {},
  customEnabled: false,
  setCustomEnabled: () => {},
  resetThemeColors: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [surfaceState, setSurfaceState] = useState<PersistedSurfaceState>(() => {
    const initial = loadInitialSurfaceState();
    applySurfaceColorsToDOM(initial.enabled, initial.colors);
    return initial;
  });

  const persistAndApply = useCallback((next: PersistedSurfaceState) => {
    setSurfaceState(next);
    applySurfaceColorsToDOM(next.enabled, next.colors);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CUSTOM_SURFACE_STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // Ignore storage quota warnings cleanly
    }
  }, []);

  useEffect(() => {
    applySurfaceColorsToDOM(surfaceState.enabled, surfaceState.colors);
  }, [surfaceState]);

  // Keep synced when a global preset changes in GlobalThemeManager
  useEffect(() => {
    const manager = GlobalThemeManager.getInstance();
    return manager.subscribe((presetId) => {
      const presetColors = getColorsForPreset(presetId);
      persistAndApply({ enabled: false, colors: presetColors });
    });
  }, [persistAndApply]);

  const setTheme = useCallback(
    (t: ThemeColors) => {
      const normalized: ThemeColors = {
        headerColor: normalizeHex(t.headerColor, defaultTheme.headerColor),
        chartBgColor: normalizeHex(t.chartBgColor, defaultTheme.chartBgColor),
        navBarColor: normalizeHex(t.navBarColor, defaultTheme.navBarColor),
      };
      persistAndApply({ enabled: true, colors: normalized });
    },
    [persistAndApply]
  );

  const updateColor = useCallback(
    (key: keyof ThemeColors, color: string) => {
      setSurfaceState((prev) => {
        const next: PersistedSurfaceState = {
          enabled: true,
          colors: {
            ...prev.colors,
            [key]: normalizeHex(color, prev.colors[key]),
          },
        };
        applySurfaceColorsToDOM(next.enabled, next.colors);
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(CUSTOM_SURFACE_STORAGE_KEY, JSON.stringify(next));
          }
        } catch {
          // Ignore storage warnings
        }
        return next;
      });
    },
    []
  );

  const setCustomEnabled = useCallback(
    (enabled: boolean) => {
      persistAndApply({
        enabled,
        colors: surfaceState.colors,
      });
    },
    [persistAndApply, surfaceState.colors]
  );

  const resetThemeColors = useCallback(() => {
    GlobalThemeManager.getInstance().setTheme('default');
    persistAndApply({
      enabled: false,
      colors: { ...M2_BLUE_ASH_THEME_COLORS },
    });
  }, [persistAndApply]);

  return (
    <ThemeContext.Provider
      value={{
        theme: surfaceState.colors,
        setTheme,
        updateColor,
        customEnabled: surfaceState.enabled,
        setCustomEnabled,
        resetThemeColors,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export { ThemeContext };
