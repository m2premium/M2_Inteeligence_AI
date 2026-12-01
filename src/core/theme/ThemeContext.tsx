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
  colors: ThemeColors;
}

export const THEME_COLOR_PRESETS: readonly SurfaceColorPreset[] = [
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
    border: isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(15, 23, 42, 0.16)',
    card: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.62)',
    cardHover: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.85)',
    inputBg: isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.75)',
  };
}

function getColorsForPreset(id: GlobalThemeId): ThemeColors {
  if (id === 'black_white') {
    return {
      headerColor: '#f4f4f4',
      chartBgColor: '#ffffff',
      navBarColor: '#f4f4f4',
    };
  }
  if (id === 'black') {
    return {
      headerColor: '#0d0d0d',
      chartBgColor: '#000000',
      navBarColor: '#141414',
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
    // Fallback cleanly to default M2 theme state
  }

  return {
    enabled: false,
    colors: { ...defaultTheme },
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
    return;
  }

  const headerContrast = getContrastTokens(headerHex);
  const chartContrast = getContrastTokens(chartHex);
  const navContrast = getContrastTokens(navHex);

  root.setAttribute('data-custom-surface', 'true');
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
