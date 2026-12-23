/**
 * M2 Intelligence AI - Multi-Device Cloud Sync Engine
 * Command: M2-CLOUD-SYNC-001
 * 
 * Provides automatic, seamless cross-device synchronization of chat history:
 * - When logging into any device with the same email, previous conversations are automatically pulled and merged.
 * - Local conversations are automatically backed up to the cloud server.
 * - Deduplicates messages and conversations by unique ID, preventing duplicate messages.
 * - Auto-detects updates made on other devices on window focus and periodic background checks.
 * - Resilient offline queuing and debounce protection.
 */

import { AccountManager, type UserProfile } from '../auth/AccountManager.js';
import { ConversationStore, DEV_ENVIRONMENT_CONV_ID } from '../chat/ConversationStore.js';
import { CmdActionStatusStore } from '../chat/CmdActionStatusStore.js';

export type SyncStatusState = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

export interface SyncStateInfo {
  status: SyncStatusState;
  lastSyncedAt: number | null;
  activeEmail: string | null;
  totalConversationsSynced: number;
  lastError: string | null;
}

export class CloudSyncManager {
  private static instance: CloudSyncManager;

  private syncState: SyncStatusState = 'idle';
  private lastSyncedAt: number | null = null;
  private lastPulledAt: number = 0;
  private activeEmail: string | null = null;
  private lastError: string | null = null;

  private pushDebounceTimer: any = null;
  private periodicInterval: any = null;
  private isSyncing = false;
  private hasPendingLocalChanges = false;
  private isApplyingCloudMerge = false;
  private initialized = false;

  private listeners: Set<(state: SyncStateInfo) => void> = new Set();

  private constructor() {}

  public static getInstance(): CloudSyncManager {
    if (!CloudSyncManager.instance) {
      CloudSyncManager.instance = new CloudSyncManager();
    }
    return CloudSyncManager.instance;
  }

  /**
   * Initializes automatic multi-device synchronization
   */
  public initialize(): void {
    if (this.initialized) return;
    this.initialized = true;

    const accountManager = AccountManager.getInstance();
    const convStore = ConversationStore.getInstance();

    // 1. Listen for account login / email changes
    accountManager.subscribe((profile: UserProfile) => {
      this.handleProfileChange(profile);
    });

    // Check initial profile state
    const currentProfile = accountManager.getProfile();
    if (currentProfile && currentProfile.email) {
      this.handleProfileChange(currentProfile);
    }

    // 2. Listen for conversation updates (new messages, new chats, edits)
    convStore.subscribe(() => {
      if (this.activeEmail && !this.isApplyingCloudMerge) {
        this.hasPendingLocalChanges = true;
        if (!this.isSyncing) {
          this.schedulePush();
        }
      }
    });

    // 3. Sync on window focus (user switches back from another tab/device)
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', () => {
        if (this.activeEmail) {
          this.checkCloudStatusAndMerge();
        }
      });

      window.addEventListener('online', () => {
        this.setSyncState('idle');
        if (this.activeEmail) {
          this.forceSyncNow().catch((e) => console.warn('[CloudSync] Online resume sync warning:', e));
        }
      });

      window.addEventListener('offline', () => {
        this.setSyncState('offline');
      });

      // 4. Periodic heartbeat sync (every 30 seconds while window is active)
      this.periodicInterval = setInterval(() => {
        if (this.activeEmail && typeof document !== 'undefined' && !document.hidden) {
          this.checkCloudStatusAndMerge();
        }
      }, 30000);

      // 5. Ensure pending deletions / pins / messages flush if the tab closes or refreshes immediately
      const flushWithKeepalive = () => {
        if (!this.activeEmail || !this.hasPendingLocalChanges) return;
        try {
          const allConvs = convStore.getAllConversations();
          const deletedIds = convStore.getDeletedIds();
          fetch('/api/sync/push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: this.activeEmail,
              conversations: allConvs,
              deletedIds,
            }),
            keepalive: true,
          }).catch(() => {});
        } catch {
          // Ignore best-effort unload flush errors
        }
      };
      window.addEventListener('pagehide', flushWithKeepalive);
      window.addEventListener('beforeunload', flushWithKeepalive);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) flushWithKeepalive();
        });
      }
    }
  }

  /**
   * Handles user profile changes (e.g. logging in with email or switching accounts).
   * Strictly switches local storage namespaces BEFORE any pull/push so Account A's
   * private conversations NEVER leak into or overwrite Account B.
   */
  private async handleProfileChange(profile: UserProfile): Promise<void> {
    const rawEmail = (profile.email || '').trim().toLowerCase();
    const convStore = ConversationStore.getInstance();

    if (profile.provider === 'guest' || !rawEmail || !rawEmail.includes('@')) {
      if (this.pushDebounceTimer) {
        clearTimeout(this.pushDebounceTimer);
        this.pushDebounceTimer = null;
      }
      this.activeEmail = null;
      this.hasPendingLocalChanges = false;
      this.lastPulledAt = 0;
      this.lastSyncedAt = null;
      this.lastError = null;
      convStore.switchAccount('guest');
      CmdActionStatusStore.switchAccount('guest');
      this.setSyncState('idle');
      return;
    }

    if (rawEmail !== this.activeEmail) {
      if (this.pushDebounceTimer) {
        clearTimeout(this.pushDebounceTimer);
        this.pushDebounceTimer = null;
      }

      // Immediately switch local chat + CMD action namespaces to the new account
      this.activeEmail = rawEmail;
      this.hasPendingLocalChanges = false;
      this.lastPulledAt = 0;
      this.lastSyncedAt = null;
      this.lastError = null;

      this.isApplyingCloudMerge = true;
      try {
        convStore.switchAccount(rawEmail);
        CmdActionStatusStore.switchAccount(rawEmail);
      } finally {
        this.isApplyingCloudMerge = false;
      }

      console.log(`[CloudSync] Switched to isolated account store for ${rawEmail}. Pulling cloud history.`);
      // Pull strictly for this account
      await this.pullAndMerge(rawEmail);
      // Only push back if this account actually owns non-empty local chats
      const hasAccountOwnedChats = convStore
        .getAllConversations()
        .some((c) => c.id !== DEV_ENVIRONMENT_CONV_ID && (c.messages || []).length > 0);
      if (hasAccountOwnedChats || Object.keys(convStore.getDeletedIds()).length > 0) {
        await this.pushToCloud();
      }
    }
  }

  /**
   * Pulls conversation history from the server cloud storage for the given email
   * and merges it into the local store.
   */
  public async pullAndMerge(email?: string): Promise<{ success: boolean; count: number; error?: string }> {
    const targetEmail = (email || this.activeEmail || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      return { success: false, count: 0, error: 'No email specified for cloud sync.' };
    }

    if (typeof window !== 'undefined' && !navigator.onLine) {
      this.setSyncState('offline');
      return { success: false, count: 0, error: 'Network offline.' };
    }

    // Flush any pending local edits/replies BEFORE pulling so fresh local answers are never overwritten
    if (this.hasPendingLocalChanges && targetEmail === this.activeEmail) {
      await this.flushPendingPush();
    }

    this.isSyncing = true;
    this.setSyncState('syncing');

    try {
      const res = await fetch(`/api/sync/pull?email=${encodeURIComponent(targetEmail)}`);
      if (!res.ok) {
        throw new Error(`Sync pull HTTP error: ${res.status}`);
      }

      const data = await res.json();
      if (data.success && Array.isArray(data.conversations)) {
        const convStore = ConversationStore.getInstance();
        this.isApplyingCloudMerge = true;
        let mergeResult = { added: 0, updated: 0, total: 0 };
        try {
          mergeResult = convStore.mergeCloudConversations(data.conversations, false, data.deletedIds);
        } finally {
          this.isApplyingCloudMerge = false;
        }

        this.lastSyncedAt = data.lastSyncedAt || Date.now();
        this.lastPulledAt = Date.now();
        this.lastError = null;
        this.setSyncState('synced');

        console.log(
          `[CloudSync] Pulled ${data.conversations.length} conversations for ${targetEmail}. Added: ${mergeResult.added}, Updated: ${mergeResult.updated}.`
        );

        return { success: true, count: data.conversations.length };
      } else {
        throw new Error(data.error || 'Failed to pull cloud conversations.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      this.setSyncState('error');
      console.warn('[CloudSync] Pull error:', msg);
      return { success: false, count: 0, error: msg };
    } finally {
      this.isSyncing = false;
      if (this.hasPendingLocalChanges) {
        this.schedulePush();
      }
    }
  }

  /**
   * Schedules a debounced push of local conversations to the cloud server
   */
  private schedulePush(): void {
    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
    }

    this.pushDebounceTimer = setTimeout(() => {
      this.pushDebounceTimer = null;
      this.pushToCloud().catch((err) => {
        console.warn('[CloudSync] Debounced push warning:', err);
      });
    }, 350);
  }

  /**
   * Immediately flushes any pending debounced push to cloud
   */
  public async flushPendingPush(): Promise<boolean> {
    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
      this.pushDebounceTimer = null;
    }
    if (!this.activeEmail || this.isSyncing) return false;
    return this.pushToCloud();
  }

  /**
   * Pushes all local conversations to the server cloud storage
   */
  public async pushToCloud(): Promise<boolean> {
    if (!this.activeEmail) return false;
    if (typeof window !== 'undefined' && !navigator.onLine) {
      this.setSyncState('offline');
      return false;
    }

    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
      this.pushDebounceTimer = null;
    }

    this.isSyncing = true;
    this.hasPendingLocalChanges = false;
    this.setSyncState('syncing');

    try {
      const convStore = ConversationStore.getInstance();
      const allConvs = convStore.getAllConversations();
      const deletedIds = convStore.getDeletedIds();

      const res = await fetch('/api/sync/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: this.activeEmail,
          conversations: allConvs,
          deletedIds,
        }),
      });

      if (!res.ok) {
        throw new Error(`Sync push HTTP error: ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        if (data.deletedIds && typeof data.deletedIds === 'object') {
          this.isApplyingCloudMerge = true;
          try {
            const removedLocally = convStore.mergeDeletedIds(data.deletedIds, true);
            if (removedLocally > 0) {
              // Trigger a clean store listener update for UI when server tombstones removed a stale local chat
              convStore.mergeCloudConversations([], false, data.deletedIds);
            }
          } finally {
            this.isApplyingCloudMerge = false;
          }
        }
        this.lastSyncedAt = data.lastSyncedAt || Date.now();
        this.lastPulledAt = Math.max(this.lastPulledAt, this.lastSyncedAt || 0);
        this.lastError = null;
        this.setSyncState('synced');
        return true;
      } else {
        throw new Error(data.error || 'Failed to push conversations.');
      }
    } catch (err) {
      this.hasPendingLocalChanges = true;
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      this.setSyncState('error');
      console.warn('[CloudSync] Push error:', msg);
      return false;
    } finally {
      this.isSyncing = false;
      if (this.hasPendingLocalChanges && this.activeEmail) {
        this.schedulePush();
      }
    }
  }

  /**
   * Checks server sync status; if remote has newer edits, pushes pending local edits first then pulls & merges.
   */
  public async checkCloudStatusAndMerge(): Promise<void> {
    if (!this.activeEmail || this.isSyncing) return;
    if (typeof window !== 'undefined' && !navigator.onLine) return;

    if (this.hasPendingLocalChanges || this.pushDebounceTimer) {
      await this.flushPendingPush();
    }

    try {
      const res = await fetch(`/api/sync/status?email=${encodeURIComponent(this.activeEmail)}`);
      if (!res.ok) return;

      const data = await res.json();
      if (data.exists && data.lastSyncedAt) {
        // If remote has newer data than our last pull/push, pull and merge
        if (data.lastSyncedAt > this.lastPulledAt) {
          console.log('[CloudSync] Server has newer multi-device conversation updates. Syncing now...');
          await this.pullAndMerge(this.activeEmail);
        }
      }
    } catch {
      // Quiet background check error ignore
    }
  }

  /**
   * Force full bi-directional synchronization now
   */
  public async forceSyncNow(): Promise<{ success: boolean; message: string }> {
    if (!this.activeEmail) {
      return { success: false, message: 'Please sign in with your email first to enable cloud synchronization.' };
    }

    this.setSyncState('syncing');
    const pullResult = await this.pullAndMerge(this.activeEmail);
    const pushResult = await this.pushToCloud();

    if (pushResult || pullResult.success) {
      this.setSyncState('synced');
      return {
        success: true,
        message: `Successfully synchronized conversations with cloud for ${this.activeEmail}.`,
      };
    } else {
      this.setSyncState('error');
      return {
        success: false,
        message: this.lastError || 'Synchronization failed. Please check network connection.',
      };
    }
  }

  public getSyncState(): SyncStateInfo {
    const convStore = ConversationStore.getInstance();
    return {
      status: this.syncState,
      lastSyncedAt: this.lastSyncedAt,
      activeEmail: this.activeEmail,
      totalConversationsSynced: convStore.getAllConversations().length,
      lastError: this.lastError,
    };
  }

  private setSyncState(status: SyncStatusState): void {
    this.syncState = status;
    this.notifyListeners();
  }

  public subscribe(listener: (state: SyncStateInfo) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSyncState());
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    const state = this.getSyncState();
    for (const l of this.listeners) {
      try {
        l(state);
      } catch (e) {
        console.error('[CloudSync] Listener error:', e);
      }
    }
  }

  public destroy(): void {
    if (this.pushDebounceTimer) clearTimeout(this.pushDebounceTimer);
    if (this.periodicInterval) clearInterval(this.periodicInterval);
    this.listeners.clear();
    this.initialized = false;
  }
}
