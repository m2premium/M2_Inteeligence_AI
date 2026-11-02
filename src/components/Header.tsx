/**
 * Unified Header Component for M2 Intelligence AI
 * Consolidates Back, Navbar, Title, Refresh/Clear, New Chat, and Account into
 * a single high-efficiency top navigation bar to maximize conversational screen space.
 */

import React, { useState, useEffect } from 'react';
import {
  Menu,
  ArrowLeft,
  RotateCcw,
  Plus,
  User,
  Sparkles,
} from 'lucide-react';
import { AccountManager, type UserProfile } from '../core/auth/AccountManager.js';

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
  onNewChat?: () => void;
  onClearChat?: () => void;
  onOpenAccount?: (mode?: 'overview' | 'email' | 'guest') => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenNav,
  onNewChat,
  onClearChat,
  onOpenAccount,
}) => {
  const accountManager = AccountManager.getInstance();
  const [userProfile, setUserProfile] = useState<UserProfile>(() => accountManager.getProfile());

  useEffect(() => {
    const unsub = accountManager.subscribe(setUserProfile);
    return () => unsub();
  }, [accountManager]);

  return (
    <header className="border-b border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md sticky top-0 z-30 transition-colors shadow-xs pointer-events-auto h-12 sm:h-14">
      <div className="w-full h-full px-2.5 sm:px-4 md:px-6 flex items-center justify-between gap-2">
        {/* Left Section: Back (when not in chat) + Navbar + Brand */}
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 min-w-0">
          {/* Back Button moved right to the very top ("acan sama sosai") */}
          {activeTab !== 'chat' && (
            <button
              onClick={() => onSelectTab('chat')}
              id="header-back-btn"
              aria-label="Back to M2 Intelligence AI Chat"
              className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 transition flex items-center space-x-1.5 cursor-pointer shadow-xs group shrink-0 text-xs font-semibold min-h-[34px]"
              title="Return to M2 Intelligence AI Chat"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 shrink-0" />
              <span>Back</span>
            </button>
          )}

          {/* Navbar Button Shortcut */}
          {onOpenNav && (
            <button
              id="header-navbar-shortcut-btn"
              onClick={onOpenNav}
              title="Open Navigation Bar / Drawer"
              aria-label="Open Navigation Bar"
              className="px-2.5 py-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white transition flex items-center space-x-1.5 cursor-pointer shadow-xs group shrink-0 min-h-[34px]"
            >
              <Menu className="w-4 h-4 transition-transform group-hover:scale-110 shrink-0" />
              <span className="text-xs font-semibold tracking-tight">Navbar</span>
            </button>
          )}

          {/* Brand Identification */}
          <div className="flex items-center space-x-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-stone-900 dark:bg-stone-100 flex items-center justify-center text-white dark:text-stone-900 shadow-sm font-bold tracking-tight text-xs shrink-0">
              M2
            </div>
            <h1 className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 tracking-tight truncate hidden xs:inline">
              M2 Intelligence AI
            </h1>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded shrink-0 hidden sm:inline">
              Free Access
            </span>
          </div>
        </div>

        {/* Right Section: Unified Quick Actions (Refresh/Clear, New Chat, Account, Status) */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
          {/* Refresh / Clear Conversation Button */}
          {onClearChat && activeTab === 'chat' && (
            <button
              onClick={onClearChat}
              id="header-refresh-clear-btn"
              className="px-2 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/70 dark:hover:bg-stone-750 border border-stone-200 dark:border-stone-700 rounded-lg transition cursor-pointer flex items-center space-x-1 shadow-2xs min-h-[34px]"
              title="Refresh / Clear conversation"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs hidden md:inline">Refresh</span>
            </button>
          )}

          {/* New Chat Button */}
          {onNewChat && activeTab === 'chat' && (
            <button
              onClick={onNewChat}
              id="header-new-chat-btn"
              className="px-2.5 py-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-750 rounded-lg transition cursor-pointer flex items-center space-x-1 shadow-2xs min-h-[34px]"
              title="Start a new chat session"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs hidden sm:inline">New Chat</span>
            </button>
          )}

          {/* Account & Profile Access Button */}
          {onOpenAccount && (
            <button
              onClick={() => onOpenAccount('overview')}
              id="header-account-btn"
              className="px-2 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/70 dark:hover:bg-stone-750 border border-stone-200 dark:border-stone-700 rounded-lg transition cursor-pointer flex items-center space-x-1.5 shadow-2xs min-h-[34px]"
              title="Account, Identity & Free Public Access"
            >
              <User className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span className="text-xs max-w-[100px] truncate hidden sm:inline">
                {userProfile.name}
              </span>
            </button>
          )}

          {/* Online Indicator Dot */}
          <div
            className="flex items-center space-x-1 px-2 py-1 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium shrink-0"
            title="M2 Intelligence AI Online"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="hidden lg:inline text-[10px] font-mono">Online</span>
          </div>
        </div>
      </div>
    </header>
  );
};
