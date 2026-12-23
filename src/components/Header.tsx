/**
 * Unified Header Component for M2 Intelligence
 * Clean, distraction-free ChatGPT-style top bar.
 */

import React from 'react';
import {
  Menu,
  ArrowLeft,
  RotateCcw,
  Volume2,
  VolumeX,
  AudioLines,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton.js';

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
  | 'support'
  | 'docs';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onBackStep?: () => void;
  systemHealthy?: boolean;
  coreVersion?: string;
  activeEnginesCount?: number;
  isFooterVisible?: boolean;
  onToggleFooter?: () => void;
  onOpenNav?: () => void;
  isNavOpen?: boolean;
  onClearChat?: () => void;
  autoSpeak?: boolean;
  onToggleAutoSpeak?: () => void;
  onOpenVoiceMode?: () => void;
  titleOverride?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onBackStep,
  onOpenNav,
  isNavOpen,
  onClearChat,
  autoSpeak,
  onToggleAutoSpeak,
  onOpenVoiceMode,
  titleOverride,
}) => {
  const handleBackAction = () => {
    if (onBackStep) {
      onBackStep();
    } else {
      onSelectTab('chat');
    }
  };

  return (
    <header className="m2-header-surface border-b border-[#bfd0e6] dark:border-[#2a384d] bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] text-stone-900 dark:text-stone-100 backdrop-blur-md sticky top-0 z-30 transition-colors pointer-events-auto h-13 sm:h-14">
      <div className="w-full h-full px-2 sm:px-4 md:px-5 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Left Section: Back (when not in chat) + Menu + Brand / Active Chat Title */}
        <div className="flex items-center space-x-1 sm:space-x-2 min-w-0 flex-1">
          {activeTab !== 'chat' && (
            <button
              onClick={handleBackAction}
              id="header-back-btn"
              aria-label="Back"
              className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-white/60 hover:bg-white/85 dark:bg-[#222b3a] dark:hover:bg-[#2a3548] text-stone-800 dark:text-stone-100 transition flex items-center space-x-1 sm:space-x-1.5 cursor-pointer shrink-0 text-xs font-medium min-h-[34px] sm:min-h-[36px]"
              title="Back to previous screen"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline sm:inline">Back</span>
            </button>
          )}

          {onOpenNav && (
            <button
              id="header-navbar-shortcut-btn"
              onClick={onOpenNav}
              title={isNavOpen ? 'Hide sidebar' : 'Open sidebar'}
              aria-label={isNavOpen ? 'Hide sidebar' : 'Open sidebar'}
              aria-expanded={typeof isNavOpen === 'boolean' ? isNavOpen : undefined}
              className="p-1.5 sm:p-2 rounded-xl hover:bg-sky-500/12 dark:hover:bg-sky-400/12 text-stone-700 dark:text-stone-300 transition flex items-center justify-center cursor-pointer shrink-0 min-w-[34px] sm:min-w-[40px] min-h-[34px] sm:min-h-[40px]"
            >
              <Menu className="w-5 h-5 shrink-0" />
            </button>
          )}

          <div className="flex items-center min-w-0 flex-1">
            <button
              type="button"
              id="header-title-brand"
              onClick={() => activeTab !== 'chat' && handleBackAction()}
              className={`text-[14px] sm:text-base font-extrabold text-stone-950 dark:text-white tracking-tight truncate max-w-full ${
                activeTab !== 'chat' ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'
              }`}
              title={
                activeTab !== 'chat'
                  ? 'Go Back'
                  : titleOverride
                  ? titleOverride
                  : 'M2 Intelligence AI'
              }
            >
              {activeTab === 'chat' && titleOverride ? titleOverride : 'M2 Intelligence AI'}
            </button>
          </div>
        </div>

        {/* Right Section: Install App (when available), Voice Mode, Auto-Speak, Clear */}
        <div className="flex items-center space-x-0.5 sm:space-x-1.5 shrink-0">
          <PWAInstallButton variant="compact" />
          {onOpenVoiceMode && activeTab === 'chat' && (
            <button
              type="button"
              onClick={onOpenVoiceMode}
              id="header-voice-mode-btn"
              className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-sky-500/12 dark:hover:bg-sky-400/12 rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5 min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px]"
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
                  : 'text-stone-600 dark:text-stone-300 hover:bg-sky-500/12 dark:hover:bg-sky-400/12'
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
              className="p-1.5 sm:p-2 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-sky-500/12 dark:hover:bg-sky-400/12 rounded-xl transition cursor-pointer flex items-center justify-center min-w-[34px] sm:min-w-[38px] min-h-[34px] sm:min-h-[38px]"
              title="Clear current chat"
              aria-label="Clear current chat"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
