/**
 * M2 INTELLIGENCE AI — CLEAN THEME SELECTOR
 *
 * Allows switching between:
 * 1. M2 Current (Blue-Ash)
 * 2. Solar Amber Glow
 * 3. Electric Cobalt Wave
 * 4. Neon Violet Aura
 */

import React from 'react';
import { Check, Palette } from 'lucide-react';
import {
  GlobalThemeManager,
  GLOBAL_THEMES,
  type GlobalThemeId,
} from '../../core/theme/GlobalThemeManager.js';

interface ThemeSelectorProps {
  currentTheme: GlobalThemeId;
  onSelectTheme: (theme: GlobalThemeId) => void;
  compact?: boolean;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  currentTheme,
  onSelectTheme,
  compact = false,
}) => {
  const themeManager = GlobalThemeManager.getInstance();

  const handleSelect = (id: GlobalThemeId) => {
    themeManager.setTheme(id);
    onSelectTheme(id);
  };

  if (compact) {
    return (
      <div
        className="flex items-center gap-1 p-1 bg-stone-200 dark:bg-[#181818] rounded-xl border border-stone-300 dark:border-stone-700"
        id="m2-compact-theme-selector"
      >
        {GLOBAL_THEMES.map((t) => {
          const isActive = currentTheme === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSelect(t.id)}
              className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-stone-900 text-white shadow-xs dark:bg-white dark:text-black'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-stone-300/70 dark:hover:bg-white/10'
              }`}
              title={`${t.name}: ${t.tagline}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                style={{ backgroundColor: t.primaryColor }}
              />
              <span className="truncate max-w-[110px]">{t.name}</span>
              {isActive && <Check className="w-3 h-3 shrink-0" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3" id="m2-global-theme-selector">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-stone-800 dark:text-stone-300 flex items-center gap-2">
          <Palette className="w-4 h-4 text-stone-700 dark:text-stone-300" />
          <span>Color Mode</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {GLOBAL_THEMES.map((theme) => {
          const isActive = currentTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => handleSelect(theme.id)}
              className={`relative p-3 rounded-2xl border text-left transition-all cursor-pointer group flex flex-col justify-between ${
                isActive
                  ? 'border-stone-900 dark:border-white bg-stone-300/80 dark:bg-[#181818] ring-1 ring-stone-900/30 dark:ring-white/30'
                  : 'border-stone-400/60 dark:border-stone-800 bg-stone-200 dark:bg-[#141414] hover:border-stone-600 dark:hover:border-stone-600'
              }`}
            >
              <div>
                <div
                  className={`h-4 w-full rounded-xl bg-gradient-to-r ${theme.previewGradient} mb-2.5 border border-black/15 dark:border-white/15`}
                />

                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full border border-black/20"
                      style={{ backgroundColor: theme.primaryColor }}
                    />
                    {theme.name}
                  </span>
                  {isActive && (
                    <span className="w-4 h-4 rounded-full bg-stone-900 dark:bg-white text-white dark:text-black flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>

                <p className="text-[10px] text-stone-600 dark:text-stone-400 mt-1.5 leading-relaxed">
                  {theme.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
