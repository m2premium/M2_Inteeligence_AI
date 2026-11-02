/**
 * M2 Intelligence AI - Unified Auth & Global Theme Manager Adapter
 * 
 * In accordance with M2 Global 3-Theme System specification:
 * There is NO separate authentication-only theme system.
 * Authentication uses the exact same global theme as the entire application.
 * 
 * EXACTLY THREE GLOBAL THEMES:
 * 1. MODERN ORANGE ('modern_orange')
 * 2. DARK BLUE ('dark_blue')
 * 3. EMERALD NEURAL GLASS ('emerald_neural_glass')
 */

import {
  GlobalThemeManager,
  GLOBAL_THEMES,
  type GlobalThemeId,
  type GlobalThemeMeta,
  type ThemeTokens,
} from '../theme/GlobalThemeManager.js';

export type AuthThemeId = GlobalThemeId;
export type AuthThemeMeta = GlobalThemeMeta;

export const AUTH_THEMES: readonly AuthThemeMeta[] = GLOBAL_THEMES;

export class AuthThemeManager {
  public static getInstance(): GlobalThemeManager {
    return GlobalThemeManager.getInstance();
  }
}

export { GlobalThemeManager, GLOBAL_THEMES };
export type { GlobalThemeId, GlobalThemeMeta, ThemeTokens };
