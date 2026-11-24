/**
 * Unified Header Component for M2 Intelligence
 * Clean, distraction-free ChatGPT-style top bar.
 */

import React, { useState, useEffect } from 'react';
import {
  Menu,
  ArrowLeft,
  RotateCcw,
  SquarePen,
  User,
  Cloud,
  Volume2,
  VolumeX,
  AudioLines,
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
  autoSpeak?: boolean;
  onToggleAutoSpeak?: () => void;
  onOpenVoiceMode?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenNav,
  onNewChat,
  onClearChat,
  onOpenAccount,
  autoSpeak,
  onToggleAutoSpeak,
  onOpenVoiceMode,
}) => {
  const accountManager = AccountManager.getInstance();
  const [userProfile, setUserProfile] = useState<UserProfile>(() => accountManager.getProfile());

  useEffect(() => {
    const unsub = accountManager.subscribe(setUserProfile);
    return () => unsub();
  }, [accountManager]);

  return (
    <header className="border-b border-stone-300 dark:border-stone-800 bg-stone-200/95 dark:bg-[#111111]/95 text-stone-900 dark:text-stone-100 backdrop-blur-md sticky top-0 z-30 transition-colors pointer-events-auto h-13 sm:h-14">
      <div className="w-full h-full px-2 sm:px-4 md:px-5 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Left Section: Back (when not in chat) + Menu + Brand */}
        <div className="flex items-center space-x-1 sm:space-x-2 shrink-0">
          {activeTab !== 'chat' && (
            <button
              onClick={() => onSelectTab('chat')}
              id="header-back-btn"
              aria-label="Back to Chat"
              className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 transition flex items-center space-x-1 sm:space-x-1.5 cursor-pointer shrink-0 text-xs font-medium min-h-[34px] sm:min-h-[36px]"
              title="Return to Chat"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline sm:inline">Back</span>
            </button>
          )}

          {onOpenNav && (
            <button
              id="header-navbar-shortcut-btn"
              onClick={onOpenNav}
              title="Open sidebar"
              aria-label="Open sidebar"
              className="p-1.5 sm:p-2 rounded-xl hover:bg-stone-300/75 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition flex items-center justify-center cursor-pointer shrink-0 min-w-[34px] sm:min-w-[40px] min-h-[34px] sm:min-h-[40px]"
            >
              <Menu className="w-5 h-5 shrink-0" />
            </button>
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => activeTab !== 'chat' && onSelectTab('chat')}
              className={`text-[14px] sm:text-base font-extrabold text-stone-950 dark:text-white tracking-tight whitespace-nowrap shrink-0 ${
                activeTab !== 'chat' ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'
              }`}
              title={activeTab !== 'chat' ? 'Return to Normal Chat' : undefined}
            >
              M2 Intelligence AI
            </button>
          </div>
        </div>

        {/* Right Section: Voice Mode, Auto-Speak, Clear, New Chat, Account */}
        <div className="flex items-center space-x-0.5 sm:space-x-1.5 shrink-0">
          {onOpenVoiceMode && activeTab === 'chat' && (
            <button
              type="button"
              onClick={onOpenVoiceMode}
              id="header-voice-mode-btn"
              className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-300/75 dark:hover:bg-stone-800 rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5 min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px]"
              title="Start Voice Conversation"
            >
              <AudioLines className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Voice</span>
            </button>
          )}

          {onToggleAutoSpeak && activeTab === 'chat' && (
            <button
              type="button"
              onClick={onToggleAutoSpeak}
              id="header-autospeak-btn"
              className={`p-1.5 sm:p-2 text-xs font-medium rounded-xl transition cursor-pointer flex items-center justify-center min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px] ${
                autoSpeak
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-300/75 dark:hover:bg-stone-800'
              }`}
              title={autoSpeak ? 'Auto-read replies: On' : 'Auto-read replies: Off'}
              aria-label={autoSpeak ? 'Turn off auto-read replies' : 'Turn on auto-read replies'}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          )}

          {onClearChat && activeTab === 'chat' && (
            <button
              onClick={onClearChat}
              id="header-refresh-clear-btn"
              className="p-1.5 sm:p-2 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-300/75 dark:hover:bg-stone-800 rounded-xl transition cursor-pointer flex items-center justify-center min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px]"
              title="Clear current chat"
              aria-label="Clear current chat"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
            </button>
          )}

          {onNewChat && activeTab === 'chat' && (
            <button
              onClick={onNewChat}
              id="header-new-chat-btn"
              className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-300/75 dark:hover:bg-stone-800 rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5 min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px]"
              title="New chat"
              aria-label="New chat"
            >
              <SquarePen className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          )}

          {onOpenAccount && (
            <button
              onClick={() => onOpenAccount('overview')}
              id="header-account-btn"
              className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-300/75 dark:hover:bg-stone-800 rounded-xl transition cursor-pointer flex items-center justify-center space-x-1 min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px]"
              title={userProfile.email ? `Synced: ${userProfile.email}` : 'Account & Cloud Sync'}
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="max-w-[96px] truncate hidden sm:inline">
                {userProfile.name}
              </span>
              {userProfile.email && (
                <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
