/**
 * Header component for M2 Intelligence AI
 */

import React from 'react';
import {
  MessageSquare,
  BarChart3,
  Menu,
} from 'lucide-react';

export type ActiveTab =
  | 'chat'
  | 'orchestrator'
  | 'optimization'
  | 'visualization'
  | 'api_engine'
  | 'agent'
  | 'knowledge'
  | 'memory'
  | 'tool'
  | 'developer'
  | 'build'
  | 'deployment'
  | 'error_recovery'
  | 'neural'
  | 'architecture'
  | 'verification'
  | 'upgrade'
  | 'backup'
  | 'docs';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  systemHealthy?: boolean;
  coreVersion?: string;
  activeEnginesCount?: number;
  isFooterVisible?: boolean;
  onToggleFooter?: () => void;
  onOpenNav?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenNav,
}) => {
  return (
    <header className="border-b border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md sticky top-0 z-30 transition-colors shadow-xs pointer-events-auto">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
          {/* Brand Identification & Navbar Shortcut ("nab var") */}
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            {/* Navbar Button Shortcut */}
            {onOpenNav && (
              <button
                id="header-navbar-shortcut-btn"
                onClick={onOpenNav}
                title="Open Navigation Bar / Drawer"
                aria-label="Open Navigation Bar"
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white transition flex items-center space-x-1.5 sm:space-x-2 cursor-pointer shadow-xs group shrink-0 min-h-[38px]"
              >
                <Menu className="w-4 h-4 transition-transform group-hover:scale-110 shrink-0" />
                <span className="text-xs font-semibold tracking-tight">Navbar</span>
              </button>
            )}

            <div className="flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-stone-100 flex items-center justify-center text-white dark:text-stone-900 shadow-sm font-bold tracking-tight text-xs shrink-0">
                M2
              </div>
              <h1 className="text-sm sm:text-base font-semibold text-stone-900 dark:text-stone-100 tracking-tight truncate">
                M2 Intelligence AI
              </h1>
            </div>
          </div>

          {/* Screen Selectors: Chat & Charts Screen */}
          <div className="flex items-center space-x-1 sm:space-x-1.5 shrink-0 bg-stone-100/90 dark:bg-stone-800/90 p-1 rounded-xl border border-stone-200/70 dark:border-stone-700/70">
            {/* Chat Screen Selector */}
            <button
              id="header-tab-chat"
              onClick={() => onSelectTab('chat')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs font-semibold'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
              title="Chat Screen"
              aria-label="Chat Screen"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Chat</span>
            </button>

            {/* Charts Screen Selector */}
            <button
              id="header-tab-visualization"
              onClick={() => onSelectTab('visualization')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'visualization'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs font-semibold'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
              title="Charts Screen (Visualization & Performance)"
              aria-label="Charts Screen"
            >
              <BarChart3 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span>Charts</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
