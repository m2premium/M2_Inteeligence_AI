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
  Cloud,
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
    <header className="border-b border-red-700/80 dark:border-red-800 bg-red-600 dark:bg-red-700 text-white backdrop-blur-md sticky top-0 z-30 transition-colors shadow-md pointer-events-auto h-12 sm:h-14">
      <div className="w-full h-full px-2.5 sm:px-4 md:px-6 flex items-center justify-between gap-2">
        {/* Left Section: Back (when not in chat) + Navbar + Brand */}
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 min-w-0">
          {/* Back Button moved right to the very top ("acan sama sosai") */}
          {activeTab !== 'chat' && (
            <button
              onClick={() => onSelectTab('chat')}
              id="header-back-btn"
              aria-label="Back to M2 Intelligence AI Chat"
              className="px-2.5 py-1.5 rounded-xl bg-red-800/90 hover:bg-red-900 text-white border border-red-400/40 transition flex items-center space-x-1.5 cursor-pointer shadow-xs group shrink-0 text-xs font-semibold min-h-[34px]"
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
              className="px-2.5 py-1.5 rounded-xl bg-red-800 hover:bg-red-900 text-white border border-red-400/40 transition flex items-center space-x-1.5 cursor-pointer shadow-xs group shrink-0 min-h-[34px]"
            >
              <Menu className="w-4 h-4 transition-transform group-hover:scale-110 shrink-0" />
              <span className="text-xs font-semibold tracking-tight">Navbar</span>
            </button>
          )}

          {/* Brand Identification */}
          <div className="flex items-center space-x-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-white text-red-700 flex items-center justify-center shadow-sm font-black tracking-tight text-xs shrink-0">
              M2
            </div>
            <h1 className="text-xs sm:text-sm font-semibold text-white tracking-tight truncate hidden xs:inline">
              M2 Intelligence AI
            </h1>
            <span className="text-[10px] font-semibold text-red-100 bg-red-800/80 border border-red-400/40 px-1.5 py-0.5 rounded shrink-0 hidden sm:inline">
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
              className="px-2 py-1.5 text-xs font-medium text-white hover:text-red-100 bg-red-700 hover:bg-red-800 border border-red-500/50 rounded-lg transition cursor-pointer flex items-center space-x-1 shadow-2xs min-h-[34px]"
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
              className="px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-white hover:bg-red-50 border border-red-200 rounded-lg transition cursor-pointer flex items-center space-x-1 shadow-2xs min-h-[34px]"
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
              className="px-2 py-1.5 text-xs font-medium text-white bg-red-800/80 hover:bg-red-900 border border-red-400/40 rounded-lg transition cursor-pointer flex items-center space-x-1.5 shadow-2xs min-h-[34px]"
              title={userProfile.email ? `Cloud Synced: ${userProfile.email}` : "Account, Identity & Free Public Access"}
            >
              <User className="w-3.5 h-3.5 text-red-200 shrink-0" />
              <span className="text-xs max-w-[100px] truncate hidden sm:inline">
                {userProfile.name}
              </span>
              {userProfile.email && (
                <Cloud className="w-3 h-3 text-emerald-300 shrink-0" />
              )}
            </button>
          )}

          {/* Online Indicator Dot */}
          <div
            className="flex items-center space-x-1 px-2 py-1 rounded-lg bg-red-800/90 border border-red-400/30 text-emerald-300 text-[11px] font-medium shrink-0"
            title="M2 Intelligence AI Online"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="hidden lg:inline text-[10px] font-mono text-white/90">Online</span>
          </div>
        </div>
      </div>
    </header>
  );
};
