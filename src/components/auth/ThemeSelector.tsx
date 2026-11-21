/**
 * M2 INTELLIGENCE AI — GLOBAL THEME SELECTOR
 * 
 * Provides global switching across the EXACT three themes:
 * 1. MODERN ORANGE
 * 2. DARK BLUE
 * 3. EMERALD NEURAL GLASS
 * 
 * Used across Header, Navigation Drawer, Settings Panel, and Authentication.
 */

import React from 'react';
import { Check, Palette, Sparkles } from 'lucide-react';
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
      <div className="flex items-center gap-1 p-1 bg-stone-300/75 dark:bg-[#181818] rounded-xl backdrop-blur-md border border-stone-400/60 dark:border-stone-700" id="m2-compact-theme-selector">
        {GLOBAL_THEMES.map((t) => {
          const isActive = currentTheme === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSelect(t.id)}
              className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-stone-900 text-stone-100 shadow-xs ring-1 ring-black/10 dark:bg-[#111111] dark:text-white'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/80 dark:hover:bg-white/10'
              }`}
              title={`${t.name}: ${t.tagline}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                style={{ backgroundColor: t.primaryColor }}
              />
              <span className="truncate max-w-[100px]">{t.name}</span>
              {isActive && <Check className="w-3 h-3 text-emerald-500 shrink-0" />}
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
          <Palette className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Global System Theme</span>
        </label>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-300/80 dark:bg-[#181818] border border-stone-400/60 dark:border-stone-700 text-stone-700 dark:text-stone-400 font-mono">
          3 Global Themes
        </span>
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
                  ? 'border-emerald-600/80 dark:border-emerald-400/80 bg-stone-300/80 dark:bg-[#181818] shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/50'
                  : 'border-stone-400/60 dark:border-stone-800 bg-stone-200 dark:bg-[#141414] hover:border-stone-500 dark:hover:border-stone-700 hover:bg-stone-300/60 dark:hover:bg-[#181818]'
              }`}
            >
              <div>
                {/* Visual Preview Gradient Banner */}
                <div
                  className={`h-4 w-full rounded-xl bg-gradient-to-r ${theme.previewGradient} mb-2.5 shadow-sm border border-white/10`}
                />

                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: theme.primaryColor }}
                    />
                    {theme.name}
                  </span>
                  {isActive ? (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-stone-500 dark:border-stone-700 group-hover:border-stone-700 dark:group-hover:border-stone-500 shrink-0" />
                  )}
                </div>

                <p className="text-[10px] text-stone-600 dark:text-stone-400 mt-1.5 leading-relaxed">
                  {theme.tagline}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-stone-300/80 dark:border-stone-800/80 flex items-center justify-between text-[9px] font-mono text-stone-600 dark:text-stone-500">
                <span>{theme.badge}</span>
                <span className="text-emerald-700 dark:text-emerald-400/80 group-hover:underline">Select</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
