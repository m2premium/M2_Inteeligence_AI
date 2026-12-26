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

import React, { Suspense, lazy, useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Pin,
  Archive,
  Trash2,
  Settings,
  X,
  MessageSquare,
  ChevronRight,
  Check,
  CheckCircle2,
  Lock,
  StickyNote,
  Hammer,
} from 'lucide-react';
import {
  ConversationStore,
  DEV_ENVIRONMENT_CONV_ID,
  type SavedConversation,
} from '../core/chat/ConversationStore.js';
import { CloudSyncManager } from '../core/sync/CloudSyncManager.js';
import { PWAInstallButton } from './PWAInstallButton.js';
const SettingsDrawerPanel = lazy(() =>
  import('./SettingsDrawerPanel.js').then((m) => ({ default: m.SettingsDrawerPanel }))
);
const AccountModal = lazy(() =>
  import('./AccountModal.js').then((m) => ({ default: m.AccountModal }))
);
import { MasterAuthClient, type SettingsAuthState } from '../core/security/MasterAuthClient.js';
import type { ActiveTab } from './Header.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';
import { useUiLocale } from '../core/i18n/UiLocale.js';

interface NavigationDrawerProps {
  isOpen: boolean;
  isDesktopDocked?: boolean;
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
  isDesktopDocked = false,
  onClose,
  onSelectConversation,
  onNewChat,
  onOpenNotes,
  currentConversationId,
  activeTab,
  onTabChange,
}) => {
  const convStore = ConversationStore.getInstance();
  const { t } = useUiLocale();

  const [conversations, setConversations] = useState<SavedConversation[]>(
    convStore.getAllConversations()
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [settingsAuth, setSettingsAuth] = useState<SettingsAuthState>(() =>
    MasterAuthClient.getInstance().getSettingsState()
  );
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    const client = MasterAuthClient.getInstance();
    client.refreshSettingsStatus();
    const unsubSettings = client.subscribeSettings(setSettingsAuth);
    return () => {
      unsubSettings();
    };
  }, []);

  useEffect(() => {
    const unsubConv = convStore.subscribe(() => {
      setConversations(convStore.getAllConversations());
    });
    return () => {
      unsubConv();
    };
  }, [convStore]);

  // Reset transient inline states when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setEditingConvId(null);
      setConfirmDeleteId(null);
    }
  }, [isOpen]);

  // Priority-ordered overlays: mobile drawer sits in back stack; desktop docked sidebar stays open without trapping Back
  useHistoryOverlay({
    id: 'drawer:nav',
    isOpen: isOpen && !isDesktopDocked,
    tier: 'drawer',
    label: 'Navigation Drawer',
    onClose,
  });

  useHistoryOverlay({
    id: 'popover:nav_inline_rename',
    isOpen: isOpen && editingConvId !== null,
    tier: 'popover',
    label: 'Rename Conversation',
    onClose: () => setEditingConvId(null),
  });

  useHistoryOverlay({
    id: 'popover:nav_confirm_delete',
    isOpen: isOpen && confirmDeleteId !== null,
    tier: 'popover',
    label: 'Confirm Delete Conversation',
    onClose: () => setConfirmDeleteId(null),
  });

  const filtered = conversations;
  const pinnedList = filtered
    .filter((c) => (c.pinned && !c.archived) || c.id === DEV_ENVIRONMENT_CONV_ID)
    .sort((a, b) => {
      if (a.id === DEV_ENVIRONMENT_CONV_ID) return -1;
      if (b.id === DEV_ENVIRONMENT_CONV_ID) return 1;
      return b.updatedAt - a.updatedAt;
    });
  const recentList = filtered.filter((c) => !c.pinned && !c.archived && c.id !== DEV_ENVIRONMENT_CONV_ID);
  const archivedList = filtered.filter((c) => c.archived && c.id !== DEV_ENVIRONMENT_CONV_ID);

  const handleStartRename = (conv: SavedConversation, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (conv.id === DEV_ENVIRONMENT_CONV_ID || conv.isSystemDefault) return;
    setConfirmDeleteId(null);
    if (conv.archived) {
      setShowArchived(true);
    }
    setEditingConvId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleSaveRename = (id: string, e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const trimmed = editingTitle.trim();
    if (trimmed) {
      convStore.renameConversation(id, trimmed);
      void CloudSyncManager.getInstance().flushPendingPush();
      setActionFeedback('Chat renamed');
      setTimeout(() => setActionFeedback(null), 2000);
    }
    setEditingConvId(null);
  };

  const handleCancelRename = (e: React.MouseEvent | React.KeyboardEvent) => {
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

  const handleCollapseOrClose = () => {
    if (isDesktopDocked) {
      onClose();
    } else {
      BackNavigationManager.getInstance().requestBack('drawer:nav');
    }
  };

  const closeOnMobileOnly = () => {
    if (!isDesktopDocked) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop: mobile/tablet overlay mode only */}
      {!isDesktopDocked && (
        <div
          onClick={() => BackNavigationManager.getInstance().requestBack('drawer:nav')}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-stone-950/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        />
      )}

      {/* Left Sidebar (docked automatically on large screens, slide-over drawer on mobile) */}
      <aside
        id="m2-nav-drawer"
        role={isDesktopDocked ? 'navigation' : 'dialog'}
        aria-label="Navigation Drawer"
        className={`m2-nav-surface bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] text-stone-900 dark:text-stone-100 border-r border-[#bfd0e6] dark:border-[#2a384d] flex flex-col overflow-hidden ${
          isDesktopDocked
            ? 'relative z-20 w-72 xl:w-80 shrink-0 h-full shadow-sm'
            : 'fixed inset-y-0 left-0 z-50 w-[88vw] xs:w-[84vw] sm:w-80 md:w-84 max-w-sm shadow-2xl animate-in slide-in-from-left duration-250 ease-out'
        }`}
      >
        {/* Drawer Inner Settings Subview (if active) */}
        {isSettingsOpen && (
          <Suspense
            fallback={
              <div className="absolute inset-0 z-50 bg-white/95 dark:bg-[#141923]/95 flex items-center justify-center text-xs text-stone-600 dark:text-stone-400">
                Loading settings...
              </div>
            }
          >
            <SettingsDrawerPanel
              isOpen={isSettingsOpen}
              onBack={() => setIsSettingsOpen(false)}
              onOpenAccount={() => setIsAccountModalOpen(true)}
              onSelectTab={(tab) => {
                onTabChange(tab as ActiveTab);
                setIsSettingsOpen(false);
                closeOnMobileOnly();
              }}
            />
          </Suspense>
        )}

        {/* Top Header - compact to maximize chat list space */}
        <div className="m2-nav-header px-3 py-2.5 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/35 dark:bg-[#131b28]/60 text-stone-900 dark:text-stone-100 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <div className="m2-auth-badge w-6 h-6 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-black text-[11px] shadow-sm">
              M2
            </div>
            <span className="font-semibold text-xs tracking-tight text-stone-900 dark:text-stone-100">
              M2 Intelligence AI
            </span>
          </div>

          <button
            onClick={handleCollapseOrClose}
            aria-label={isDesktopDocked ? 'Collapse Navigation Sidebar' : 'Close Navigation Drawer'}
            title={isDesktopDocked ? 'Collapse sidebar' : 'Close navigation'}
            className="p-1 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white rounded-lg hover:bg-sky-500/12 dark:hover:bg-sky-400/12 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Search only (New Chat & Settings live in bottom footer for max chat list height) */}
        {onOpenNotes && (
          <div className="px-2.5 py-2 border-b border-[#bfd0e6]/80 dark:border-[#2a384d]">
            <button
              type="button"
              id="navbar-notes-search-btn"
              onClick={() => {
                closeOnMobileOnly();
                onOpenNotes();
              }}
              className="m2-skin-card w-full py-1.5 px-3 bg-white/50 hover:bg-white/75 dark:bg-[#1b2434]/80 dark:hover:bg-[#222e42] text-stone-900 dark:text-stone-100 border border-[#b8cae2] dark:border-[#2c3c54] rounded-xl text-xs font-medium flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <StickyNote className="w-3.5 h-3.5 text-stone-700 dark:text-stone-300" />
                Notes &amp; Universal Search
              </span>
              <Search className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
            </button>
          </div>
        )}

        {/* Conversations Scroll Area */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3 text-xs">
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
                      closeOnMobileOnly();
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
                      closeOnMobileOnly();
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
                {t.archived} ({archivedList.length})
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
                        closeOnMobileOnly();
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

        {/* Minimal Bottom Footer: Install App, New Chat & Settings (Profile, Support, Reload, Clear Cache & Sign Out live in Settings) */}
        <div className="m2-nav-footer p-2 border-t border-[#bfd0e6] dark:border-[#2a384d] bg-white/35 dark:bg-[#131b28]/60 space-y-1.5">
          <PWAInstallButton variant="nav" />

          <div className="flex items-center gap-1.5">
            <button
              id="navbar-new-chat-btn"
              onClick={() => {
                onNewChat();
                closeOnMobileOnly();
              }}
              className="m2-skin-primary-btn flex-1 py-2 px-3 bg-stone-900 hover:bg-stone-800 active:bg-stone-950 dark:bg-[#1e293b] dark:hover:bg-[#273549] text-white border border-stone-800 dark:border-[#364863] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              title="Start a new chat"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{t.newChat}</span>
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              id="navbar-settings-btn"
              className="m2-skin-card px-2.5 py-2 text-stone-900 dark:text-stone-100 hover:text-stone-950 dark:hover:text-white bg-white/55 dark:bg-[#1a2333]/85 hover:bg-white/80 dark:hover:bg-[#222f43] border border-[#b8cae2] dark:border-[#2c3c54] rounded-xl flex items-center justify-center gap-1 text-xs font-semibold transition cursor-pointer shadow-xs shrink-0"
              title="Open Settings (Account, Support, Themes & Controls)"
              aria-label="Open Settings"
            >
              <Settings className="w-3.5 h-3.5 text-stone-700 dark:text-stone-300 shrink-0" />
              <span>{t.settings}</span>
              {!settingsAuth.authorized && (
                <Lock className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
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
      {isAccountModalOpen && (
        <Suspense fallback={null}>
          <AccountModal
            isOpen={isAccountModalOpen}
            onClose={() => setIsAccountModalOpen(false)}
          />
        </Suspense>
      )}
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
  onCancelRename: (e: React.MouseEvent | React.KeyboardEvent) => void;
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
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSaveRename(e);
        }}
        className="px-2 py-1.5 flex items-center gap-1 bg-white/80 dark:bg-[#182233] border border-[#9cb7dc] dark:border-[#3d5374] rounded-xl shadow-xs"
      >
        <input
          type="text"
          autoFocus
          maxLength={80}
          value={editingTitle}
          onClick={(e) => e.stopPropagation()}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setEditingTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              onCancelRename(e);
            }
          }}
          aria-label="Rename chat title"
          className="w-full min-w-0 px-2 py-1 bg-white dark:bg-[#111824] border border-[#b8cae2] dark:border-[#2c3c54] rounded-lg text-xs text-stone-900 dark:text-stone-100 outline-none focus:ring-1 focus:ring-sky-500 dark:focus:ring-sky-400"
          placeholder="Chat name"
        />
        <button
          type="submit"
          title="Save title"
          aria-label="Save chat title"
          className="p-1.5 shrink-0 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 rounded-lg hover:bg-emerald-500/15 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancelRename}
          title="Cancel rename"
          aria-label="Cancel rename"
          className="p-1.5 shrink-0 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg hover:bg-stone-500/15 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </form>
    );
  }

  if (isConfirmingDelete) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-2 py-1.5 flex items-center justify-between bg-rose-500/15 dark:bg-rose-950/40 border border-rose-500/40 dark:border-rose-900/60 rounded-xl text-xs animate-in fade-in"
      >
        <span className="text-rose-800 dark:text-rose-300 font-medium text-[11px] truncate mr-2">
          Delete this chat?
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onConfirmDelete}
            className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold transition cursor-pointer"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={onCancelDelete}
            className="px-2 py-0.5 bg-stone-300 dark:bg-stone-700 hover:bg-stone-400/60 dark:hover:bg-stone-600 text-stone-800 dark:text-stone-200 rounded text-[11px] transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const isDevEnvironment = conv.id === DEV_ENVIRONMENT_CONV_ID || Boolean(conv.isSystemDefault);

  return (
    <div
      onClick={onSelect}
      className={`group px-2.5 py-1.5 rounded-xl cursor-pointer flex items-center justify-between gap-1.5 transition min-w-0 ${
        isActive
          ? 'm2-nav-row-active bg-white/75 dark:bg-[#223047] text-stone-950 dark:text-white border border-[#9cb7dc] dark:border-[#3d5374] font-semibold shadow-xs'
          : 'm2-nav-row text-stone-800 dark:text-stone-300 hover:bg-white/45 dark:hover:bg-[#1b2638] hover:text-stone-950 dark:hover:text-white'
      }`}
    >
      <div
        className="flex items-center gap-2 min-w-0 flex-1"
        title={conv.title}
      >
        {isDevEnvironment ? (
          <Hammer className="w-3.5 h-3.5 shrink-0 text-sky-700 dark:text-sky-400" />
        ) : (
          <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-stone-900 dark:text-stone-100' : 'text-stone-600 dark:text-stone-400'}`} />
        )}
        <span className="truncate text-xs font-semibold">{conv.title}</span>
      </div>

      {/* Permanent Default Pinned Lock for Development Environment (Never Unpinned or Deleted) */}
      {isDevEnvironment ? (
        <div className="flex items-center gap-1 shrink-0" title="Default workspace — always pinned at top">
          <Pin className="w-3 h-3 text-emerald-700 dark:text-emerald-400 fill-emerald-600 dark:fill-emerald-400" />
        </div>
      ) : (
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePin}
            title={conv.pinned ? 'Unpin' : 'Pin to top'}
            aria-label={conv.pinned ? `Unpin ${conv.title}` : `Pin ${conv.title}`}
            className={`p-1 rounded hover:bg-white/70 dark:hover:bg-[#2a3b56] transition cursor-pointer ${
              conv.pinned
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-stone-500 dark:text-stone-400 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Pin className={`w-3 h-3 ${conv.pinned ? 'fill-emerald-600 dark:fill-emerald-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onToggleArchive}
            title={conv.archived ? 'Unarchive' : 'Archive'}
            aria-label={conv.archived ? `Unarchive ${conv.title}` : `Archive ${conv.title}`}
            className="p-1 text-stone-500 dark:text-stone-400 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:text-stone-900 dark:hover:text-white rounded hover:bg-white/70 dark:hover:bg-[#2a3b56] transition cursor-pointer"
          >
            <Archive className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onDeleteClick}
            title="Delete chat"
            aria-label={`Delete ${conv.title}`}
            className="p-1 text-stone-500 dark:text-stone-400 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:text-rose-600 dark:hover:text-rose-400 rounded hover:bg-rose-500/15 dark:hover:bg-rose-950/40 transition cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
