/**
 * M2 Intelligence AI - Phase 22: Navigation Drawer
 * Left-side drawer/sheet that covers most of the screen while leaving part of the chat visible.
 * Preserves active conversation state seamlessly.
 * Includes:
 * - New Chat
 * - Search Chats
 * - Recent Chats
 * - Pinned Chats
 * - Archived Chats
 * - Profile/Account card (opens AccountModal)
 * - Settings (opens SettingsDrawerPanel within the drawer)
 * - Secondary Foundation Studio Switcher (keeps all Phase 1-21 studios accessible)
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Pin,
  Archive,
  Trash2,
  Edit2,
  Settings,
  User,
  X,
  MessageSquare,
  ChevronRight,
  Shield,
  Layers,
  Database,
  Check,
  RotateCcw,
  CheckCircle2,
  Cloud,
  Lock,
  StickyNote,
} from 'lucide-react';
import {
  ConversationStore,
  type SavedConversation,
} from '../core/chat/ConversationStore.js';
import { AccountManager, type UserProfile } from '../core/auth/AccountManager.js';
import { CloudSyncManager, type SyncStateInfo } from '../core/sync/CloudSyncManager.js';
import { SettingsDrawerPanel } from './SettingsDrawerPanel.js';
import { AccountModal } from './AccountModal.js';
import { MasterAuthClient, type SettingsAuthState } from '../core/security/MasterAuthClient.js';
import {
  GlobalThemeManager,
  type GlobalThemeId,
} from '../core/theme/GlobalThemeManager.js';
import {
  reloadAndOptimizeSystem,
  clearAllSystemCaches,
} from '../core/bootstrap.js';
import type { ActiveTab } from './Header.js';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onOpenNotes?: () => void;
  currentConversationId: string;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  onSelectConversation,
  onNewChat,
  onOpenNotes,
  currentConversationId,
  activeTab,
  onTabChange,
}) => {
  const convStore = ConversationStore.getInstance();
  const accountManager = AccountManager.getInstance();
  const themeManager = GlobalThemeManager.getInstance();

  const [conversations, setConversations] = useState<SavedConversation[]>(
    convStore.getAllConversations()
  );
  const [userProfile, setUserProfile] = useState<UserProfile>(accountManager.getProfile());
  const [currentTheme, setCurrentTheme] = useState<GlobalThemeId>(themeManager.getTheme());
  const [syncState, setSyncState] = useState<SyncStateInfo>(() => CloudSyncManager.getInstance().getSyncState());
  const [searchQuery, setSearchQuery] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [settingsAuth, setSettingsAuth] = useState<SettingsAuthState>(() =>
    MasterAuthClient.getInstance().getSettingsState()
  );

  useEffect(() => {
    const unsubSync = CloudSyncManager.getInstance().subscribe(setSyncState);
    const client = MasterAuthClient.getInstance();
    client.refreshSettingsStatus();
    const unsubSettings = client.subscribeSettings(setSettingsAuth);
    return () => {
      unsubSync();
      unsubSettings();
    };
  }, []);

  // Reload & optimization, cache management state
  const [isReloading, setIsReloading] = useState(false);
  const [isClearingCaches, setIsClearingCaches] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const handleReloadAndOptimize = async () => {
    try {
      setIsReloading(true);
      setActionFeedback('Optimizing & reloading app from initial stage...');
      const result = await reloadAndOptimizeSystem();
      if (result.success) {
        setActionFeedback('Optimized & re-bootstrapped! Refreshing...');
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        setActionFeedback('Reload error: ' + (result.error || 'Failed'));
      }
    } catch (err) {
      setActionFeedback('Reload error: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsReloading(false);
      setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  const handleClearCaches = async () => {
    try {
      setIsClearingCaches(true);
      const res = await clearAllSystemCaches();
      setActionFeedback(res.message);
    } catch (err) {
      setActionFeedback('Failed to clear caches: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsClearingCaches(false);
      setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  useEffect(() => {
    const unsubConv = convStore.subscribe(() => {
      setConversations(convStore.getAllConversations());
    });
    const unsubAcc = accountManager.subscribe(setUserProfile);
    const unsubTheme = themeManager.subscribe(setCurrentTheme);
    return () => {
      unsubConv();
      unsubAcc();
      unsubTheme();
    };
  }, [convStore, accountManager, themeManager]);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSettingsOpen, onClose]);

  const filtered = convStore.searchConversations(searchQuery);
  const pinnedList = filtered.filter((c) => c.pinned && !c.archived);
  const recentList = filtered.filter((c) => !c.pinned && !c.archived);
  const archivedList = filtered.filter((c) => c.archived);

  const handleStartRename = (conv: SavedConversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingConvId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleSaveRename = (id: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (editingTitle.trim()) {
      convStore.renameConversation(id, editingTitle.trim());
      void CloudSyncManager.getInstance().flushPendingPush();
      setActionFeedback('Conversation renamed');
      setTimeout(() => setActionFeedback(null), 2000);
    }
    setEditingConvId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingConvId(null);
  };

  const handleTogglePin = (id: string, current: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    convStore.setPinned(id, !current);
    void CloudSyncManager.getInstance().flushPendingPush();
  };

  const handleToggleArchive = (id: string, current: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    convStore.setArchived(id, !current);
    void CloudSyncManager.getInstance().flushPendingPush();
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(id);
  };

  const handleConfirmDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    convStore.deleteConversation(id);
    void CloudSyncManager.getInstance().flushPendingPush();
    setConfirmDeleteId(null);
    setActionFeedback('Conversation deleted');
    setTimeout(() => setActionFeedback(null), 2500);
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop: translucent so chat remains visible underneath */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-stone-950/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Left Sheet: responsive width adjusting automatically base on screen */}
      <aside
        role="dialog"
        aria-label="Navigation Drawer"
        className="fixed inset-y-0 left-0 z-50 w-[88vw] xs:w-[84vw] sm:w-80 md:w-84 max-w-sm bg-stone-200 dark:bg-[#141414] text-stone-900 dark:text-stone-100 border-r border-stone-300 dark:border-stone-800 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-left duration-250 ease-out"
      >
        {/* Drawer Inner Settings Subview (if active) */}
        {isSettingsOpen && (
          <SettingsDrawerPanel
            isOpen={isSettingsOpen}
            onBack={() => setIsSettingsOpen(false)}
            onSelectTab={(tab) => {
              onTabChange(tab as ActiveTab);
              setIsSettingsOpen(false);
              onClose();
            }}
          />
        )}

        {/* Top Header - matches main chat header tone */}
        <div className="p-3.5 sm:p-4 border-b border-stone-300 dark:border-stone-800 bg-stone-300/70 dark:bg-[#111111] text-stone-900 dark:text-stone-100 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-black text-xs shadow-sm">
              M2
            </div>
            <span className="font-semibold text-xs tracking-tight text-stone-900 dark:text-stone-100">
              M2 Intelligence AI
            </span>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Navigation Drawer"
            className="p-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white rounded-lg hover:bg-stone-400/40 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action: New Chat & Notes */}
        <div className="p-3 border-b border-stone-300/80 dark:border-stone-800 space-y-2">
          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full py-2.5 px-3 bg-stone-900 hover:bg-stone-800 active:bg-stone-950 dark:bg-[#1f1f1f] dark:hover:bg-[#2a2a2a] text-white border border-stone-800 dark:border-stone-700 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              New Chat
            </span>
            <span className="text-[10px] opacity-80 font-mono bg-stone-800 dark:bg-stone-700 px-1.5 py-0.5 rounded">⌘N</span>
          </button>

          {onOpenNotes && (
            <button
              type="button"
              id="navbar-notes-search-btn"
              onClick={() => {
                onClose();
                onOpenNotes();
              }}
              className="w-full py-2 px-3 bg-stone-200/80 hover:bg-stone-300/80 dark:bg-[#191919] dark:hover:bg-[#242424] text-stone-900 dark:text-stone-100 border border-stone-400/50 dark:border-stone-700/80 rounded-xl text-xs font-medium flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <StickyNote className="w-3.5 h-3.5 text-stone-700 dark:text-stone-300" />
                Notes &amp; Universal Search
              </span>
              <Search className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
            </button>
          )}
        </div>

        {/* Search Chats Input */}
        <div className="px-3 pt-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-500 dark:text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-8 pr-3 py-1.5 bg-stone-300/75 dark:bg-[#1c1c1c] border border-stone-400/60 dark:border-stone-700/80 rounded-lg text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-600 dark:placeholder:text-stone-400 focus:outline-hidden focus:ring-1 focus:ring-stone-500 dark:focus:ring-stone-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-2 text-stone-400 hover:text-stone-600 text-xs"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Conversations Scroll Area */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 text-xs">
          {/* Pinned Section */}
          {pinnedList.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider px-2 flex items-center gap-1.5">
                <Pin className="w-3 h-3" />
                Pinned
              </div>
              <div className="space-y-0.5">
                {pinnedList.map((conv) => (
                  <ConversationRow
                    key={conv.id}
                    conv={conv}
                    isActive={conv.id === currentConversationId}
                    isEditing={editingConvId === conv.id}
                    isConfirmingDelete={confirmDeleteId === conv.id}
                    editingTitle={editingTitle}
                    setEditingTitle={setEditingTitle}
                    onSelect={() => {
                      onSelectConversation(conv.id);
                      onClose();
                    }}
                    onStartRename={(e) => handleStartRename(conv, e)}
                    onSaveRename={(e) => handleSaveRename(conv.id, e)}
                    onCancelRename={handleCancelRename}
                    onTogglePin={(e) => handleTogglePin(conv.id, true, e)}
                    onToggleArchive={(e) => handleToggleArchive(conv.id, false, e)}
                    onDeleteClick={(e) => handleDeleteClick(conv.id, e)}
                    onConfirmDelete={(e) => handleConfirmDelete(conv.id, e)}
                    onCancelDelete={handleCancelDelete}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Recent Chats Section */}
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider px-2">
              Recent Chats
            </div>
            {recentList.length === 0 ? (
              <div className="p-3 text-[11px] text-stone-600 dark:text-stone-400 italic">No recent chats found</div>
            ) : (
              <div className="space-y-0.5">
                {recentList.map((conv) => (
                  <ConversationRow
                    key={conv.id}
                    conv={conv}
                    isActive={conv.id === currentConversationId}
                    isEditing={editingConvId === conv.id}
                    isConfirmingDelete={confirmDeleteId === conv.id}
                    editingTitle={editingTitle}
                    setEditingTitle={setEditingTitle}
                    onSelect={() => {
                      onSelectConversation(conv.id);
                      onClose();
                    }}
                    onStartRename={(e) => handleStartRename(conv, e)}
                    onSaveRename={(e) => handleSaveRename(conv.id, e)}
                    onCancelRename={handleCancelRename}
                    onTogglePin={(e) => handleTogglePin(conv.id, false, e)}
                    onToggleArchive={(e) => handleToggleArchive(conv.id, false, e)}
                    onDeleteClick={(e) => handleDeleteClick(conv.id, e)}
                    onConfirmDelete={(e) => handleConfirmDelete(conv.id, e)}
                    onCancelDelete={handleCancelDelete}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Archived Section Toggle */}
          <div className="pt-2 border-t border-stone-300/80 dark:border-stone-800">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="w-full px-2 py-1.5 text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white text-xs font-medium flex items-center justify-between rounded-lg hover:bg-stone-300/70 dark:hover:bg-[#1e1e1e] transition"
            >
              <span className="flex items-center gap-1.5">
                <Archive className="w-3.5 h-3.5" />
                Archived ({archivedList.length})
              </span>
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform ${showArchived ? 'rotate-90' : ''}`}
              />
            </button>

            {showArchived && (
              <div className="mt-1 space-y-0.5">
                {archivedList.length === 0 ? (
                  <div className="p-2 text-[11px] text-stone-600 dark:text-stone-400 italic">No archived conversations</div>
                ) : (
                  archivedList.map((conv) => (
                    <ConversationRow
                      key={conv.id}
                      conv={conv}
                      isActive={conv.id === currentConversationId}
                      isEditing={editingConvId === conv.id}
                      isConfirmingDelete={confirmDeleteId === conv.id}
                      editingTitle={editingTitle}
                      setEditingTitle={setEditingTitle}
                      onSelect={() => {
                        onSelectConversation(conv.id);
                        onClose();
                      }}
                      onStartRename={(e) => handleStartRename(conv, e)}
                      onSaveRename={(e) => handleSaveRename(conv.id, e)}
                      onCancelRename={handleCancelRename}
                      onTogglePin={(e) => handleTogglePin(conv.id, conv.pinned, e)}
                      onToggleArchive={(e) => handleToggleArchive(conv.id, true, e)}
                      onDeleteClick={(e) => handleDeleteClick(conv.id, e)}
                      onConfirmDelete={(e) => handleConfirmDelete(conv.id, e)}
                      onCancelDelete={handleCancelDelete}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer: Profile & Responsive Shortcuts */}
        <div className="p-2.5 border-t border-stone-300 dark:border-stone-800 bg-stone-300/70 dark:bg-[#111111] space-y-2">
          {/* Compact Profile Row */}
          <button
            onClick={() => setIsAccountModalOpen(true)}
            id="navbar-profile-card-btn"
            className="w-full px-2.5 py-2 bg-stone-200/80 dark:bg-[#181818] hover:bg-stone-200 dark:hover:bg-[#1f1f1f] border border-stone-400/50 dark:border-stone-800 rounded-xl flex items-center justify-between transition cursor-pointer text-left"
            title="Account Profile & Real-Time Sync"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-bold text-[11px] shrink-0">
                {userProfile.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1 truncate">
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {userProfile.name}
                </div>
                <div className="text-[10px] text-stone-600 dark:text-stone-400 font-mono truncate flex items-center gap-1">
                  <span>{userProfile.email || (userProfile.provider === 'guest' ? 'Public Guest' : 'Verified')}</span>
                </div>
                {userProfile.email && (
                  <div className="text-[9px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <Cloud className={`w-2.5 h-2.5 ${syncState.status === 'syncing' ? 'animate-bounce' : ''}`} />
                    <span>{syncState.status === 'syncing' ? 'Syncing...' : 'Multi-device sync active'}</span>
                  </div>
                )}
              </div>
            </div>
            <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-400 bg-emerald-500/15 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded shrink-0">
              {userProfile.tier || 'Free'}
            </span>
          </button>

          {/* Responsive Action Grid: Settings, Reload & Optimize, Clear Caches */}
          <div className="grid grid-cols-3 gap-1 sm:gap-1.5">
            {/* 1. Settings Shortcut (PIN-protected Settings only; Profile remains open) */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              id="navbar-settings-btn"
              className="px-1.5 sm:px-2 py-2 text-stone-900 dark:text-stone-200 hover:text-stone-950 dark:hover:text-white bg-stone-200/85 dark:bg-[#181818] hover:bg-stone-200 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700/80 rounded-lg flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium transition cursor-pointer shadow-xs min-h-[40px]"
              title="Open Settings (PIN protected)"
            >
              <Settings className="w-3.5 h-3.5 text-stone-700 dark:text-stone-400 shrink-0" />
              <span className="truncate">Settings</span>
              {!settingsAuth.authorized && (
                <Lock className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
            </button>

            {/* 2. Reload & Optimize Shortcut */}
            <button
              id="navbar-reload-app-btn"
              onClick={handleReloadAndOptimize}
              disabled={isReloading}
              className="px-1.5 sm:px-2 py-2 text-stone-900 dark:text-stone-200 hover:text-emerald-800 dark:hover:text-emerald-300 bg-stone-200/85 dark:bg-[#181818] hover:bg-stone-200 dark:hover:bg-[#222222] border border-stone-400/60 dark:border-stone-700/80 rounded-lg flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium transition cursor-pointer shadow-xs disabled:opacity-60 min-h-[40px]"
              title="Refresh and reload the app from initial stage with full system performance optimization"
            >
              <RotateCcw className={`w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 ${isReloading ? 'animate-spin' : ''}`} />
              <span className="truncate">{isReloading ? 'Reloading...' : 'Reload & Opt'}</span>
            </button>

            {/* 3. Clear Caches Shortcut */}
            <button
              id="navbar-clear-caches-btn"
              onClick={handleClearCaches}
              disabled={isClearingCaches}
              className="px-1.5 sm:px-2 py-2 text-stone-900 dark:text-stone-200 hover:text-rose-700 dark:hover:text-rose-400 bg-stone-200/85 dark:bg-[#181818] hover:bg-rose-500/15 dark:hover:bg-rose-950/30 border border-stone-400/60 dark:border-stone-700/80 rounded-lg flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium transition cursor-pointer shadow-xs disabled:opacity-60 min-h-[40px]"
              title="Clear temporary subsystem caches, LRU caches, and vector buffers"
            >
              <Trash2 className={`w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 ${isClearingCaches ? 'animate-pulse' : ''}`} />
              <span className="truncate">{isClearingCaches ? 'Clearing...' : 'Clear Cache'}</span>
            </button>
          </div>

          {/* Operation Feedback Toast / Notification */}
          {actionFeedback && (
            <div
              id="navbar-action-feedback"
              className="px-2 py-1 rounded-lg bg-stone-200 dark:bg-emerald-950/50 border border-emerald-600/40 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[10px] flex items-center gap-1.5 animate-in fade-in"
            >
              <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span className="truncate">{actionFeedback}</span>
            </div>
          )}
        </div>
      </aside>

      {/* Account & Synchronization Modal */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
      />
    </>
  );
};

interface ConversationRowProps {
  conv: SavedConversation;
  isActive: boolean;
  isEditing: boolean;
  isConfirmingDelete: boolean;
  editingTitle: string;
  setEditingTitle: (t: string) => void;
  onSelect: () => void;
  onStartRename: (e: React.MouseEvent) => void;
  onSaveRename: (e?: React.FormEvent) => void;
  onCancelRename: (e: React.MouseEvent) => void;
  onTogglePin: (e: React.MouseEvent) => void;
  onToggleArchive: (e: React.MouseEvent) => void;
  onDeleteClick: (e: React.MouseEvent) => void;
  onConfirmDelete: (e: React.MouseEvent) => void;
  onCancelDelete: (e: React.MouseEvent) => void;
}

const ConversationRow: React.FC<ConversationRowProps> = ({
  conv,
  isActive,
  isEditing,
  isConfirmingDelete,
  editingTitle,
  setEditingTitle,
  onSelect,
  onStartRename,
  onSaveRename,
  onCancelRename,
  onTogglePin,
  onToggleArchive,
  onDeleteClick,
  onConfirmDelete,
  onCancelDelete,
}) => {
  if (isEditing) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveRename(e);
        }}
        className="px-2 py-1 flex items-center gap-1 bg-stone-300/80 dark:bg-[#1c1c1c] rounded-lg"
      >
        <input
          type="text"
          autoFocus
          value={editingTitle}
          onChange={(e) => setEditingTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onCancelRename(e as unknown as React.MouseEvent);
            }
          }}
          className="w-full px-2 py-1 bg-stone-200 dark:bg-[#141414] border border-stone-400/70 dark:border-stone-700 rounded text-xs text-stone-900 dark:text-stone-100 outline-none focus:ring-1 focus:ring-emerald-500"
          placeholder="Conversation title"
        />
        <button
          type="submit"
          title="Save title"
          className="p-1 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 rounded hover:bg-stone-200 dark:hover:bg-stone-700"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancelRename}
          title="Cancel"
          className="p-1 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 rounded hover:bg-stone-200 dark:hover:bg-stone-700"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </form>
    );
  }

  if (isConfirmingDelete) {
    return (
      <div className="px-2 py-1.5 flex items-center justify-between bg-rose-500/15 dark:bg-rose-950/40 border border-rose-500/40 dark:border-rose-900/60 rounded-lg text-xs animate-in fade-in">
        <span className="text-rose-800 dark:text-rose-300 font-medium text-[11px] truncate mr-2">
          Delete this chat?
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onConfirmDelete}
            className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold transition"
          >
            Delete
          </button>
          <button
            onClick={onCancelDelete}
            className="px-2 py-0.5 bg-stone-300 dark:bg-stone-700 hover:bg-stone-400/60 dark:hover:bg-stone-600 text-stone-800 dark:text-stone-200 rounded text-[11px] transition"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onSelect}
      className={`group px-2.5 py-1.5 rounded-xl cursor-pointer flex items-center justify-between transition ${
        isActive
          ? 'bg-stone-300/95 dark:bg-[#1f1f1f] text-stone-950 dark:text-white border border-stone-400/80 dark:border-stone-700 font-semibold shadow-xs'
          : 'text-stone-800 dark:text-stone-300 hover:bg-stone-300/65 dark:hover:bg-[#1b1b1b] hover:text-stone-950 dark:hover:text-white'
      }`}
    >
      <div className="flex items-center gap-2 truncate pr-2">
        <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-stone-900 dark:text-stone-100' : 'text-stone-600 dark:text-stone-400'}`} />
        <span className="truncate text-xs">{conv.title}</span>
      </div>

      {/* Row Quick Action Buttons (visible on touch and on desktop hover) */}
      <div className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 flex items-center gap-0.5 transition-opacity">
        <button
          onClick={onTogglePin}
          title={conv.pinned ? 'Unpin' : 'Pin to top'}
          className="p-1 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white rounded hover:bg-stone-400/40 dark:hover:bg-stone-700"
        >
          <Pin className={`w-3 h-3 ${conv.pinned ? 'text-emerald-600 fill-emerald-600' : ''}`} />
        </button>
        <button
          onClick={onStartRename}
          title="Rename conversation"
          className="p-1 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white rounded hover:bg-stone-400/40 dark:hover:bg-stone-700"
        >
          <Edit2 className="w-3 h-3" />
        </button>
        <button
          onClick={onToggleArchive}
          title={conv.archived ? 'Unarchive' : 'Archive'}
          className="p-1 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white rounded hover:bg-stone-400/40 dark:hover:bg-stone-700"
        >
          <Archive className="w-3 h-3" />
        </button>
        <button
          onClick={onDeleteClick}
          title="Delete conversation"
          className="p-1 text-stone-500 dark:text-stone-400 hover:text-rose-600 rounded hover:bg-rose-500/15 dark:hover:bg-rose-950/40"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
