/**
 * M2 Intelligence AI - Unified Auth & Global Theme Manager Adapter
 * Preserves unified theme reference across M2 Intelligence AI.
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
