/**
 * M2 Intelligence AI - useGlobalTheme Hook
 * React hook for real-time reactivity to GlobalThemeManager changes.
 */

import { useState, useEffect } from 'react';
import {
  GlobalThemeManager,
  GLOBAL_THEMES,
  type GlobalThemeId,
  type ThemeTokens,
  type GlobalThemeMeta,
  type ThemeReadabilityConfig,
} from './GlobalThemeManager.js';

export function useGlobalTheme() {
  const manager = GlobalThemeManager.getInstance();
  const [themeId, setThemeId] = useState<GlobalThemeId>(manager.getTheme());
  const [readabilityConfig, setReadabilityConfigState] = useState<ThemeReadabilityConfig>(
    manager.getReadabilityConfig()
  );

  useEffect(() => {
    const unsubTheme = manager.subscribe((newTheme) => {
      setThemeId(newTheme);
    });
    const unsubReadability = manager.subscribeReadability((newConfig) => {
      setReadabilityConfigState(newConfig);
    });
    return () => {
      unsubTheme();
      unsubReadability();
    };
  }, [manager]);

  const meta: GlobalThemeMeta = manager.getThemeMeta(themeId);
  const tokens: ThemeTokens = manager.getTokens(themeId);

  const setTheme = (id: GlobalThemeId) => {
    manager.setTheme(id);
  };

  const setReadabilityConfig = (patch: Partial<ThemeReadabilityConfig>) => {
    manager.setReadabilityConfig(patch);
  };

  return {
    themeId,
    meta,
    tokens,
    themes: GLOBAL_THEMES,
    readabilityConfig,
    setTheme,
    setReadabilityConfig,
  };
}
