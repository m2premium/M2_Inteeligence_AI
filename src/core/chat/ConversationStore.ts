/**
 * M2 Intelligence AI - Phase 22: Conversation Store & Chat Management
 * Durable, multi-turn conversation persistence across browser sessions.
 * Supports:
 * - Local storage persistence without artificial limits
 * - Pinned, Recent, Archived chat classification
 * - Live search across titles, message content, and metadata
 * - Rename, Pin/Unpin, Archive/Unarchive, Delete
 * - Direct export & integration with Backup & Recovery Engine (Layer 16)
 */

import type { ChatMessage, IBackupRestoreRollbackEngine } from '../contracts/layers.js';

export const DEV_ENVIRONMENT_CONV_ID = 'm2_default_development_environment';
export const DEV_ENVIRONMENT_TITLE = 'Development Environment';

export interface SavedConversation {
  id: string;
  title: string;
  titleUpdatedAt?: number;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  pinned: boolean;
  pinnedUpdatedAt?: number;
  archived: boolean;
  archivedUpdatedAt?: number;
  isSystemDefault?: boolean;
  systemRole?: 'development_environment';
  tags?: string[];
  summary?: string;
}

const STORAGE_KEY = 'm2_conversations_v1';
const ACTIVE_CONV_KEY = 'm2_active_conversation_id_v1';
const DELETED_CONV_KEY = 'm2_deleted_conversations_v1';
const RETURN_CHAT_KEY = 'm2_dev_return_chat_id_v1';
const LEGACY_OWNER_KEY = 'm2_conversations_legacy_owner_v1';
const MAX_DELETED_TOMBSTONES = 1000;

function getSafeLocalStorage(): Storage | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls || null;
  } catch {
    return null;
  }
}

function normalizeAccountKey(raw?: string | null): string {
  const cleaned = (raw || '').trim().toLowerCase();
  if (!cleaned) return 'guest';
  return cleaned.replace(/[^a-z0-9@._-]/g, '_');
}

function detectInitialAccountKey(): string {
  const ls = getSafeLocalStorage();
  if (!ls) return 'guest';
  try {
    const raw = ls.getItem('m2_user_profile_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as { email?: string; id?: string; provider?: string };
      if (parsed && parsed.provider !== 'guest') {
        if (parsed.email && parsed.email.includes('@')) {
          return normalizeAccountKey(parsed.email);
        }
        if (parsed.id) {
          return normalizeAccountKey(parsed.id);
        }
      }
    }
  } catch {}
  return 'guest';
}

export class ConversationStore {
  private static instance: ConversationStore;
  private accountKey: string;
  private conversations: Map<string, SavedConversation> = new Map();
  private deletedIds: Map<string, number> = new Map();
  private activeId: string | null = null;
  private returnChatId: string | null = null;
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.accountKey = detectInitialAccountKey();
    this.loadFromStorage();
    this.ensureDevelopmentEnvironmentConversation(false);
    const nonDevCount = Array.from(this.conversations.values()).filter(
      (c) => c.id !== DEV_ENVIRONMENT_CONV_ID
    ).length;
    if (nonDevCount === 0) {
      this.createDefaultConversation();
    } else if (!this.activeId || !this.conversations.has(this.activeId)) {
      const firstNonDev = this.getAllConversations().find((c) => c.id !== DEV_ENVIRONMENT_CONV_ID);
      this.activeId = firstNonDev ? firstNonDev.id : DEV_ENVIRONMENT_CONV_ID;
      this.saveToStorage(false);
    }

    // Mandatory forever auto-save: flush on tab hide/close/refresh
    if (typeof window !== 'undefined') {
      const flush = () => this.flushSave();
      window.addEventListener('pagehide', flush);
      window.addEventListener('beforeunload', flush);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) flush();
        });
      }
    }
  }

  public static getInstance(): ConversationStore {
    if (!ConversationStore.instance) {
      ConversationStore.instance = new ConversationStore();
    }
    return ConversationStore.instance;
  }

  private pruneDeletedIds(): void {
    if (this.deletedIds.size <= MAX_DELETED_TOMBSTONES) return;
    const sorted = Array.from(this.deletedIds.entries()).sort((a, b) => b[1] - a[1]);
    this.deletedIds = new Map(sorted.slice(0, MAX_DELETED_TOMBSTONES));
  }

  private storageKey(base: string): string {
    return `${base}::${this.accountKey}`;
  }

  public getAccountKey(): string {
    return this.accountKey;
  }

  public flushSave(): void {
    this.saveToStorage(false);
  }

  /**
   * Switches active conversation storage namespace strictly to the specified account.
   * Flushes current account's data permanently before switching, then clears in-memory
   * state so Account A's private chats can NEVER leak into Account B.
   */
  public switchAccount(rawAccountKey?: string | null): boolean {
    const nextKey = normalizeAccountKey(rawAccountKey);
    if (nextKey === this.accountKey) {
      return false;
    }

    // Persist outgoing account forever under its own isolated key before clearing memory
    this.saveToStorage(false);

    this.accountKey = nextKey;
    this.conversations.clear();
    this.deletedIds.clear();
    this.activeId = null;
    this.returnChatId = null;

    this.loadFromStorage();
    this.ensureDevelopmentEnvironmentConversation(false);

    const nonDevCount = Array.from(this.conversations.values()).filter(
      (c) => c.id !== DEV_ENVIRONMENT_CONV_ID
    ).length;
    if (nonDevCount === 0) {
      const defaultConv: SavedConversation = {
        id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: 'New Chat',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
        pinned: false,
        archived: false,
      };
      this.conversations.set(defaultConv.id, defaultConv);
      this.activeId = defaultConv.id;
    } else if (!this.activeId || !this.conversations.has(this.activeId)) {
      const firstNonDev = this.getAllConversations().find((c) => c.id !== DEV_ENVIRONMENT_CONV_ID);
      this.activeId = firstNonDev ? firstNonDev.id : DEV_ENVIRONMENT_CONV_ID;
    }

    this.saveToStorage(true);
    return true;
  }

  private loadFromStorage(): void {
    try {
      const ls = getSafeLocalStorage();
      if (!ls) return;

      const scopedStorageKey = this.storageKey(STORAGE_KEY);
      const scopedActiveKey = this.storageKey(ACTIVE_CONV_KEY);
      const scopedDeletedKey = this.storageKey(DELETED_CONV_KEY);
      const scopedReturnKey = this.storageKey(RETURN_CHAT_KEY);

      let rawDeleted = ls.getItem(scopedDeletedKey);
      let raw = ls.getItem(scopedStorageKey);
      let savedActive = ls.getItem(scopedActiveKey);
      let savedReturn = ls.getItem(scopedReturnKey);

      // One-time safe migration for legacy unscoped storage: ONLY the original owner claims it,
      // never a different signed-in account.
      if (!raw && this.accountKey !== 'guest') {
        const legacyRaw = ls.getItem(STORAGE_KEY);
        const claimedBy = ls.getItem(LEGACY_OWNER_KEY);
        if (legacyRaw && (!claimedBy || claimedBy === this.accountKey)) {
          ls.setItem(LEGACY_OWNER_KEY, this.accountKey);
          raw = legacyRaw;
          rawDeleted = rawDeleted || ls.getItem(DELETED_CONV_KEY);
          savedActive = savedActive || ls.getItem(ACTIVE_CONV_KEY);
          savedReturn = savedReturn || ls.getItem(RETURN_CHAT_KEY);
          ls.setItem(scopedStorageKey, legacyRaw);
          if (rawDeleted) ls.setItem(scopedDeletedKey, rawDeleted);
          if (savedActive) ls.setItem(scopedActiveKey, savedActive);
          if (savedReturn) ls.setItem(scopedReturnKey, savedReturn);
        }
      }

      if (rawDeleted) {
        const parsedDeleted = JSON.parse(rawDeleted) as Record<string, unknown>;
        if (parsedDeleted && typeof parsedDeleted === 'object') {
          for (const [id, ts] of Object.entries(parsedDeleted)) {
            const numTs = Number(ts);
            if (typeof id === 'string' && id.trim() && Number.isFinite(numTs) && numTs > 0) {
              this.deletedIds.set(id, numTs);
            }
          }
        }
      }

      if (raw) {
        const parsed = JSON.parse(raw) as SavedConversation[];
        for (const c of parsed) {
          if (!c || !c.id || this.deletedIds.has(c.id)) continue;
          // Normalize and deduplicate messages by unique ID
          const seen = new Set<string>();
          const deduped: ChatMessage[] = [];
          for (const m of c.messages || []) {
            if (m && m.id && !seen.has(m.id)) {
              seen.add(m.id);
              deduped.push(m);
            }
          }
          c.messages = deduped;
          this.conversations.set(c.id, c);
        }
      }

      if (savedActive && this.conversations.has(savedActive)) {
        this.activeId = savedActive;
      } else if (this.conversations.size > 0) {
        const firstNonDev = this.getAllConversations().find((c) => c.id !== DEV_ENVIRONMENT_CONV_ID);
        this.activeId = firstNonDev ? firstNonDev.id : this.getAllConversations()[0].id;
      }

      if (savedReturn && savedReturn !== DEV_ENVIRONMENT_CONV_ID && this.conversations.has(savedReturn)) {
        this.returnChatId = savedReturn;
      }
    } catch (err) {
      console.warn('[ConversationStore] Failed to load conversations from storage:', err);
    }
  }

  private saveToStorage(notify = true): void {
    try {
      const ls = getSafeLocalStorage();
      if (!ls) return;
      this.pruneDeletedIds();
      const list = Array.from(this.conversations.values());
      ls.setItem(this.storageKey(STORAGE_KEY), JSON.stringify(list));
      ls.setItem(
        this.storageKey(DELETED_CONV_KEY),
        JSON.stringify(Object.fromEntries(this.deletedIds))
      );
      if (this.activeId && this.conversations.has(this.activeId)) {
        ls.setItem(this.storageKey(ACTIVE_CONV_KEY), this.activeId);
      } else {
        ls.removeItem(this.storageKey(ACTIVE_CONV_KEY));
      }
      if (this.returnChatId && this.returnChatId !== DEV_ENVIRONMENT_CONV_ID) {
        ls.setItem(this.storageKey(RETURN_CHAT_KEY), this.returnChatId);
      }
      if (notify) {
        this.notifyListeners();
      }
    } catch (err) {
      console.warn('[ConversationStore] Failed to save conversations to storage:', err);
    }
  }

  public ensureDevelopmentEnvironmentConversation(save = true): SavedConversation {
    this.deletedIds.delete(DEV_ENVIRONMENT_CONV_ID);
    const existing = this.conversations.get(DEV_ENVIRONMENT_CONV_ID);
    const now = Date.now();
    const enforced: SavedConversation = {
      id: DEV_ENVIRONMENT_CONV_ID,
      title: DEV_ENVIRONMENT_TITLE,
      createdAt: existing?.createdAt || now,
      updatedAt: existing?.updatedAt || now,
      messages: [],
      pinned: true,
      pinnedUpdatedAt: existing?.pinnedUpdatedAt || now,
      archived: false,
      isSystemDefault: true,
      systemRole: 'development_environment',
      summary: 'Permanent development & execution workspace for pushed chats, CMD, JSON, code & preview.',
    };
    this.conversations.set(DEV_ENVIRONMENT_CONV_ID, enforced);
    if (save) {
      this.saveToStorage(false);
    }
    return enforced;
  }

  public isDevelopmentEnvironment(id?: string | null): boolean {
    return (id ?? this.activeId) === DEV_ENVIRONMENT_CONV_ID;
  }

  public setReturnChatId(id: string): void {
    if (!id || id === DEV_ENVIRONMENT_CONV_ID || !this.conversations.has(id)) return;
    this.returnChatId = id;
    const ls = getSafeLocalStorage();
    if (ls) {
      try {
        ls.setItem(this.storageKey(RETURN_CHAT_KEY), id);
      } catch {}
    }
    this.notifyListeners();
  }

  public getReturnChatId(): string {
    if (
      this.returnChatId &&
      this.returnChatId !== DEV_ENVIRONMENT_CONV_ID &&
      this.conversations.has(this.returnChatId)
    ) {
      return this.returnChatId;
    }
    const candidate = this.getAllConversations().find(
      (c) => c.id !== DEV_ENVIRONMENT_CONV_ID && !c.archived
    );
    if (candidate) {
      this.returnChatId = candidate.id;
      return candidate.id;
    }
    const created = this.createConversation('New Chat');
    this.returnChatId = created.id;
    return created.id;
  }

  public getReturnChatTitle(): string {
    const id = this.returnChatId;
    if (id && id !== DEV_ENVIRONMENT_CONV_ID) {
      const conv = this.conversations.get(id);
      if (conv) return conv.title;
    }
    const candidate = this.getAllConversations().find(
      (c) => c.id !== DEV_ENVIRONMENT_CONV_ID && !c.archived
    );
    return candidate ? candidate.title : 'New Chat';
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const l of this.listeners) {
      try {
        l();
      } catch (err) {
        console.error('[ConversationStore] Listener notification error:', err);
      }
    }
  }

  public createDefaultConversation(): SavedConversation {
    const defaultConv: SavedConversation = {
      id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: 'New Chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      pinned: false,
      archived: false,
    };

    this.conversations.set(defaultConv.id, defaultConv);
    this.activeId = defaultConv.id;
    this.saveToStorage();
    return defaultConv;
  }

  public getAllConversations(): SavedConversation[] {
    return Array.from(this.conversations.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public getRecentConversations(): SavedConversation[] {
    return this.getAllConversations().filter(
      (c) => !c.archived && !c.pinned && c.id !== DEV_ENVIRONMENT_CONV_ID
    );
  }

  public getPinnedConversations(): SavedConversation[] {
    return this.getAllConversations()
      .filter((c) => (c.pinned && !c.archived) || c.id === DEV_ENVIRONMENT_CONV_ID)
      .sort((a, b) => {
        if (a.id === DEV_ENVIRONMENT_CONV_ID) return -1;
        if (b.id === DEV_ENVIRONMENT_CONV_ID) return 1;
        return b.updatedAt - a.updatedAt;
      });
  }

  public getArchivedConversations(): SavedConversation[] {
    return this.getAllConversations().filter((c) => c.archived && c.id !== DEV_ENVIRONMENT_CONV_ID);
  }

  public getDeletedIds(): Record<string, number> {
    this.pruneDeletedIds();
    return Object.fromEntries(this.deletedIds);
  }

  public mergeDeletedIds(remoteDeletedIds?: Record<string, number>, silent = true): number {
    if (!remoteDeletedIds || typeof remoteDeletedIds !== 'object') return 0;
    let removed = 0;
    let changed = false;

    for (const [id, rawTs] of Object.entries(remoteDeletedIds)) {
      if (typeof id !== 'string' || !id.trim()) continue;
      if (id === DEV_ENVIRONMENT_CONV_ID) continue;
      const ts = Number(rawTs);
      if (!Number.isFinite(ts) || ts <= 0) continue;

      const prevTs = this.deletedIds.get(id) || 0;
      if (ts > prevTs) {
        this.deletedIds.set(id, ts);
        changed = true;
      }
      if (this.conversations.delete(id)) {
        removed++;
        changed = true;
      }
    }

    this.ensureDevelopmentEnvironmentConversation(false);

    if (this.activeId && !this.conversations.has(this.activeId)) {
      const sorted = this.getAllConversations();
      this.activeId = sorted.length > 0 ? sorted[0].id : null;
      changed = true;
    }

    if (changed) {
      this.saveToStorage(!silent);
    }
    return removed;
  }

  public getActiveConversation(): SavedConversation {
    if (this.activeId && this.conversations.has(this.activeId)) {
      return this.conversations.get(this.activeId)!;
    }
    const created = this.createConversation('New Conversation');
    return created;
  }

  public createConversation(title?: string): SavedConversation {
    const id = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newConv: SavedConversation = {
      id,
      title: title || 'New Chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      pinned: false,
      archived: false,
    };
    this.conversations.set(id, newConv);
    this.activeId = id;
    this.saveToStorage();
    return newConv;
  }

  public selectConversation(id: string): SavedConversation | null {
    if (this.conversations.has(id)) {
      if (id === DEV_ENVIRONMENT_CONV_ID && this.activeId && this.activeId !== DEV_ENVIRONMENT_CONV_ID) {
        if (this.conversations.has(this.activeId)) {
          this.returnChatId = this.activeId;
        }
      } else if (id !== DEV_ENVIRONMENT_CONV_ID) {
        this.returnChatId = id;
      }
      this.activeId = id;
      this.saveToStorage();
      return this.conversations.get(id)!;
    }
    return null;
  }

  public updateConversationMessages(targetId: string, messages: ChatMessage[]): void {
    if (!targetId || targetId === DEV_ENVIRONMENT_CONV_ID) return;
    const target = this.conversations.get(targetId);
    if (!target) return;

    const seen = new Set<string>();
    const deduped: ChatMessage[] = [];
    for (const m of messages) {
      if (m && m.id && !seen.has(m.id)) {
        seen.add(m.id);
        deduped.push(m);
      }
    }

    // Check if the messages are effectively unchanged to prevent redundant notification cycles
    const current = target.messages;
    if (
      current.length === deduped.length &&
      current.every(
        (m, idx) =>
          m.id === deduped[idx].id &&
          m.content === deduped[idx].content &&
          m.role === deduped[idx].role &&
          Boolean(m.metadata?.streaming) === Boolean(deduped[idx].metadata?.streaming)
      )
    ) {
      return;
    }

    const updatedConv: SavedConversation = {
      ...target,
      messages: deduped,
      updatedAt: Date.now(),
    };

    // Auto-derive title from first user message if still default title
    if (
      (updatedConv.title === 'New Chat' ||
        updatedConv.title === 'New Conversation' ||
        updatedConv.title === 'Welcome to M2 Intelligence AI') &&
      deduped.length > 0
    ) {
      const firstUserMsg = deduped.find((m) => m.role === 'user');
      if (firstUserMsg && firstUserMsg.content.trim()) {
        const text = firstUserMsg.content.trim();
        updatedConv.title = text.length > 40 ? text.slice(0, 40) + '...' : text;
      }
    }

    this.conversations.set(updatedConv.id, updatedConv);
    this.saveToStorage();
  }

  public updateActiveMessages(messages: ChatMessage[]): void {
    const active = this.getActiveConversation();
    if (active.id === DEV_ENVIRONMENT_CONV_ID) {
      const returnId = this.getReturnChatId();
      if (!returnId || returnId === DEV_ENVIRONMENT_CONV_ID) return;
      const returnConv = this.conversations.get(returnId);
      // Safety guard: never wipe an existing return chat with an empty dev snapshot
      if (returnConv && returnConv.messages.length > 0 && messages.length === 0) return;
      this.updateConversationMessages(returnId, messages);
      return;
    }
    this.updateConversationMessages(active.id, messages);
  }

  public renameConversation(id: string, newTitle: string): void {
    if (id === DEV_ENVIRONMENT_CONV_ID) return;
    const conv = this.conversations.get(id);
    const cleanedTitle = newTitle.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (conv && !conv.isSystemDefault && cleanedTitle) {
      const now = Date.now();
      this.conversations.set(id, {
        ...conv,
        title: cleanedTitle,
        titleUpdatedAt: now,
        updatedAt: Math.max(conv.updatedAt || 0, now),
      });
      this.saveToStorage();
    }
  }

  public setPinned(id: string, pinned: boolean): void {
    if (id === DEV_ENVIRONMENT_CONV_ID) {
      this.ensureDevelopmentEnvironmentConversation(true);
      return;
    }
    const conv = this.conversations.get(id);
    if (conv) {
      const now = Date.now();
      this.conversations.set(id, {
        ...conv,
        pinned: Boolean(pinned),
        pinnedUpdatedAt: now,
        updatedAt: Math.max(conv.updatedAt || 0, now),
      });
      this.saveToStorage();
    }
  }

  public setArchived(id: string, archived: boolean): void {
    if (id === DEV_ENVIRONMENT_CONV_ID) return;
    const conv = this.conversations.get(id);
    if (conv) {
      const now = Date.now();
      this.conversations.set(id, {
        ...conv,
        archived: Boolean(archived),
        archivedUpdatedAt: now,
        updatedAt: Math.max(conv.updatedAt || 0, now),
      });
      this.saveToStorage();
    }
  }

  public deleteConversation(id: string): void {
    if (!id || id === DEV_ENVIRONMENT_CONV_ID) return;
    const existed = this.conversations.delete(id);
    const alreadyTombstoned = this.deletedIds.has(id);
    this.deletedIds.set(id, Date.now());

    if (this.activeId === id) {
      const remaining = this.getAllConversations()
        .filter((c) => c.id !== DEV_ENVIRONMENT_CONV_ID)
        .map((c) => c.id);
      this.activeId = remaining.length > 0 ? remaining[0] : DEV_ENVIRONMENT_CONV_ID;
    }

    if (existed || !alreadyTombstoned) {
      this.saveToStorage();
    }
  }

  public searchConversations(query: string): SavedConversation[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.getAllConversations();

    return this.getAllConversations().filter((c) => {
      if (c.title.toLowerCase().includes(q)) return true;
      return c.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }

  /**
   * Integrates with Layer 16: Backup & Recovery Engine
   */
  public async backupToBackupEngine(
    backupEngine: IBackupRestoreRollbackEngine
  ): Promise<{ snapshotId: string; totalConversations: number }> {
    const list = Array.from(this.conversations.values());
    const json = JSON.stringify(list, null, 2);

    const snapshot = await backupEngine.createSnapshot(
      `ChatHistory_${new Date().toISOString().slice(0, 10)}`
    );

    // Save payload in stateData if writable, or local export
    if (snapshot && snapshot.stateData) {
      (snapshot.stateData as Record<string, unknown>).exportedPayloadJson = json;
      (snapshot.stateData as Record<string, unknown>).totalConversations = list.length;
    }

    return {
      snapshotId: snapshot.id,
      totalConversations: list.length,
    };
  }

  /**
   * Restores chat history from a Layer 16 backup snapshot
   */
  public async restoreFromBackupEngine(
    backupEngine: IBackupRestoreRollbackEngine,
    snapshotId: string
  ): Promise<{ restoredCount: number; success: boolean }> {
    const snaps = backupEngine.listSnapshots();
    const target = snaps.find((s) => s.id === snapshotId);
    if (!target || !target.stateData || !(target.stateData as Record<string, unknown>).exportedPayloadJson) {
      return { restoredCount: 0, success: false };
    }

    try {
      const payloadStr = (target.stateData as Record<string, unknown>).exportedPayloadJson as string;
      const parsed = JSON.parse(payloadStr) as SavedConversation[];
      for (const conv of parsed) {
        if (!conv || !conv.id) continue;
        this.deletedIds.delete(conv.id);
        this.conversations.set(conv.id, conv);
      }
      this.saveToStorage();
      return { restoredCount: parsed.length, success: true };
    } catch (err) {
      console.error('[ConversationStore] Failed to parse restored backup:', err);
      return { restoredCount: 0, success: false };
    }
  }

  private resolveBooleanField(
    localVal: boolean | undefined,
    localFieldTs: number | undefined,
    localFallbackTs: number | undefined,
    cloudVal: boolean | undefined,
    cloudFieldTs: number | undefined,
    cloudFallbackTs: number | undefined
  ): { value: boolean; fieldUpdatedAt?: number } {
    const lBool = Boolean(localVal);
    const cBool = Boolean(cloudVal);
    // An implicit default `false` without an explicit field timestamp (0) must never overwrite an explicit/legacy `true`
    const lTs = Number(localFieldTs ?? (lBool ? (localFallbackTs || 1) : 0));
    const cTs = Number(cloudFieldTs ?? (cBool ? (cloudFallbackTs || 1) : 0));
    const maxTs = Math.max(lTs, cTs);

    let value: boolean;
    if (lTs > cTs) {
      value = lBool;
    } else if (cTs > lTs) {
      value = cBool;
    } else {
      value = Boolean(lBool || cBool);
    }

    return {
      value,
      fieldUpdatedAt: maxTs > 0 ? maxTs : undefined,
    };
  }

  /**
   * Merges incoming cloud conversations into the local store cleanly.
   * Handles multi-device synchronization without clobbering, resurrecting deleted chats, or unpinning pinned chats.
   */
  public mergeCloudConversations(
    cloudList: SavedConversation[],
    silent = false,
    cloudDeletedIds?: Record<string, number>
  ): {
    added: number;
    updated: number;
    total: number;
  } {
    let added = 0;
    let updated = 0;

    if (cloudDeletedIds && typeof cloudDeletedIds === 'object') {
      for (const [id, rawTs] of Object.entries(cloudDeletedIds)) {
        if (typeof id !== 'string' || !id.trim()) continue;
        const ts = Number(rawTs);
        if (!Number.isFinite(ts) || ts <= 0) continue;
        const existingTs = this.deletedIds.get(id) || 0;
        if (ts > existingTs) {
          this.deletedIds.set(id, ts);
        }
        this.conversations.delete(id);
      }
    }

    for (const cloudConv of cloudList) {
      if (!cloudConv || !cloudConv.id) continue;
      // Never resurrect a conversation that was deleted
      if (this.deletedIds.has(cloudConv.id)) continue;

      const local = this.conversations.get(cloudConv.id);
      if (!local) {
        // Conversation doesn't exist on this device yet - add it!
        this.conversations.set(cloudConv.id, { ...cloudConv });
        added++;
      } else {
        // Conversation exists locally - merge messages deduplicating by ID without losing local replies
        const msgMap = new Map<string, ChatMessage>();
        for (const m of local.messages || []) {
          if (m && m.id) msgMap.set(m.id, m);
        }
        for (const m of cloudConv.messages || []) {
          if (m && m.id) {
            const existing = msgMap.get(m.id);
            if (!existing) {
              msgMap.set(m.id, m);
            } else {
              const localTs = existing.timestamp || 0;
              const cloudTs = m.timestamp || 0;
              const localLen = (existing.content || '').trim().length;
              const cloudLen = (m.content || '').trim().length;
              const localIncomplete = Boolean(existing.metadata?.streaming);
              const cloudComplete = !m.metadata?.streaming;
              const shouldReplace =
                (localIncomplete && cloudComplete && cloudLen > 0) ||
                (cloudTs > localTs && cloudLen > 0 && !existing.metadata?.isError) ||
                (cloudTs === localTs && cloudLen > localLen);
              if (shouldReplace) {
                msgMap.set(m.id, m);
              }
            }
          }
        }

        const mergedMessages = Array.from(msgMap.values()).sort(
          (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
        );

        const resolvedPin = this.resolveBooleanField(
          local.pinned,
          local.pinnedUpdatedAt,
          local.updatedAt,
          cloudConv.pinned,
          cloudConv.pinnedUpdatedAt,
          cloudConv.updatedAt
        );
        const resolvedArchive = this.resolveBooleanField(
          local.archived,
          local.archivedUpdatedAt,
          local.updatedAt,
          cloudConv.archived,
          cloudConv.archivedUpdatedAt,
          cloudConv.updatedAt
        );

        const localTitleTs = local.titleUpdatedAt ?? (local.updatedAt || 0);
        const cloudTitleTs = cloudConv.titleUpdatedAt ?? (cloudConv.updatedAt || 0);
        const useLocalTitle =
          localTitleTs >= cloudTitleTs && Boolean(local.title && local.title !== 'New Chat');
        const resolvedTitleUpdatedAt =
          Math.max(local.titleUpdatedAt || 0, cloudConv.titleUpdatedAt || 0) || undefined;

        const mergedConv: SavedConversation = {
          ...cloudConv,
          ...local,
          title: useLocalTitle ? local.title : cloudConv.title || local.title,
          titleUpdatedAt: resolvedTitleUpdatedAt,
          messages: mergedMessages,
          updatedAt: Math.max(local.updatedAt || 0, cloudConv.updatedAt || 0),
          pinned: resolvedPin.value,
          pinnedUpdatedAt: resolvedPin.fieldUpdatedAt,
          archived: resolvedArchive.value,
          archivedUpdatedAt: resolvedArchive.fieldUpdatedAt,
        };

        this.conversations.set(cloudConv.id, mergedConv);
        updated++;
      }
    }

    // Always keep permanent pinned Development Environment chat intact
    this.ensureDevelopmentEnvironmentConversation(false);

    // Ensure activeId is valid
    if (!this.activeId || !this.conversations.has(this.activeId)) {
      const sorted = this.getAllConversations();
      this.activeId = sorted.length > 0 ? sorted[0].id : null;
    }

    this.saveToStorage(!silent);

    return { added, updated, total: this.conversations.size };
  }
}

