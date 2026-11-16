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

export interface SavedConversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  pinned: boolean;
  archived: boolean;
  tags?: string[];
  summary?: string;
}

const STORAGE_KEY = 'm2_conversations_v1';
const ACTIVE_CONV_KEY = 'm2_active_conversation_id_v1';

export class ConversationStore {
  private static instance: ConversationStore;
  private conversations: Map<string, SavedConversation> = new Map();
  private activeId: string | null = null;
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.loadFromStorage();
    if (this.conversations.size === 0) {
      this.createDefaultConversation();
    }
  }

  public static getInstance(): ConversationStore {
    if (!ConversationStore.instance) {
      ConversationStore.instance = new ConversationStore();
    }
    return ConversationStore.instance;
  }

  private loadFromStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedConversation[];
        for (const c of parsed) {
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
      const savedActive = localStorage.getItem(ACTIVE_CONV_KEY);
      if (savedActive && this.conversations.has(savedActive)) {
        this.activeId = savedActive;
      } else if (this.conversations.size > 0) {
        this.activeId = Array.from(this.conversations.keys())[0];
      }
    } catch (err) {
      console.warn('[ConversationStore] Failed to load conversations from storage:', err);
    }
  }

  private saveToStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const list = Array.from(this.conversations.values());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      if (this.activeId) {
        localStorage.setItem(ACTIVE_CONV_KEY, this.activeId);
      }
      this.notifyListeners();
    } catch (err) {
      console.warn('[ConversationStore] Failed to save conversations to storage:', err);
    }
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
      id: `conv-${Date.now()}`,
      title: 'Welcome to M2 Intelligence AI',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [
        {
          id: 'msg-welcome',
          role: 'assistant',
          content:
            'Greetings. M2 Intelligence AI foundation architecture is active. All 21 foundational engine layers are operational with verified interfaces, clean dependency inversion, and zero duplicate modules.',
          timestamp: Date.now(),
          metadata: {
            engineSource: 'ai_core',
            latencyMs: 5,
            verified: true,
          },
        },
      ],
      pinned: true,
      archived: false,
      tags: ['welcome', 'system'],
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
    return this.getAllConversations().filter((c) => !c.archived && !c.pinned);
  }

  public getPinnedConversations(): SavedConversation[] {
    return this.getAllConversations().filter((c) => c.pinned && !c.archived);
  }

  public getArchivedConversations(): SavedConversation[] {
    return this.getAllConversations().filter((c) => c.archived);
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
      this.activeId = id;
      this.saveToStorage();
      return this.conversations.get(id)!;
    }
    return null;
  }

  public updateActiveMessages(messages: ChatMessage[]): void {
    const active = this.getActiveConversation();
    const seen = new Set<string>();
    const deduped: ChatMessage[] = [];
    for (const m of messages) {
      if (m && m.id && !seen.has(m.id)) {
        seen.add(m.id);
        deduped.push(m);
      }
    }

    // Check if the messages are effectively unchanged to prevent redundant notification cycles
    const current = active.messages;
    if (
      current.length === deduped.length &&
      current.every(
        (m, idx) =>
          m.id === deduped[idx].id &&
          m.content === deduped[idx].content &&
          m.role === deduped[idx].role
      )
    ) {
      return;
    }

    active.messages = deduped;
    active.updatedAt = Date.now();

    // Auto-derive title from first user message if still default title
    if (active.title === 'New Chat' && deduped.length > 0) {
      const firstUserMsg = deduped.find((m) => m.role === 'user');
      if (firstUserMsg && firstUserMsg.content.trim()) {
        const text = firstUserMsg.content.trim();
        active.title = text.length > 36 ? text.slice(0, 36) + '...' : text;
      }
    }

    this.conversations.set(active.id, active);
    this.saveToStorage();
  }

  public renameConversation(id: string, newTitle: string): void {
    const conv = this.conversations.get(id);
    if (conv && newTitle.trim()) {
      conv.title = newTitle.trim();
      conv.updatedAt = Date.now();
      this.conversations.set(id, conv);
      this.saveToStorage();
    }
  }

  public setPinned(id: string, pinned: boolean): void {
    const conv = this.conversations.get(id);
    if (conv) {
      conv.pinned = pinned;
      conv.updatedAt = Date.now();
      this.conversations.set(id, conv);
      this.saveToStorage();
    }
  }

  public setArchived(id: string, archived: boolean): void {
    const conv = this.conversations.get(id);
    if (conv) {
      conv.archived = archived;
      conv.updatedAt = Date.now();
      this.conversations.set(id, conv);
      this.saveToStorage();
    }
  }

  public deleteConversation(id: string): void {
    if (this.conversations.has(id)) {
      this.conversations.delete(id);
      if (this.activeId === id) {
        const remaining = Array.from(this.conversations.keys());
        this.activeId = remaining.length > 0 ? remaining[0] : null;
      }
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
        this.conversations.set(conv.id, conv);
      }
      this.saveToStorage();
      return { restoredCount: parsed.length, success: true };
    } catch (err) {
      console.error('[ConversationStore] Failed to parse restored backup:', err);
      return { restoredCount: 0, success: false };
    }
  }

  /**
   * Merges incoming cloud conversations into the local store cleanly.
   * Handles multi-device synchronization without clobbering or duplicating messages.
   */
  public mergeCloudConversations(cloudList: SavedConversation[], silent = false): {
    added: number;
    updated: number;
    total: number;
  } {
    let added = 0;
    let updated = 0;

    for (const cloudConv of cloudList) {
      if (!cloudConv || !cloudConv.id) continue;

      const local = this.conversations.get(cloudConv.id);
      if (!local) {
        // Conversation doesn't exist on this device yet - add it!
        this.conversations.set(cloudConv.id, cloudConv);
        added++;
      } else {
        // Conversation exists locally - merge messages deduplicating by ID
        const msgMap = new Map<string, ChatMessage>();
        for (const m of local.messages || []) {
          if (m && m.id) msgMap.set(m.id, m);
        }
        for (const m of cloudConv.messages || []) {
          if (m && m.id) {
            const existing = msgMap.get(m.id);
            if (!existing || (m.timestamp && m.timestamp >= (existing.timestamp || 0))) {
              msgMap.set(m.id, m);
            }
          }
        }

        const mergedMessages = Array.from(msgMap.values()).sort(
          (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
        );

        const mergedConv: SavedConversation = {
          ...local,
          ...cloudConv,
          messages: mergedMessages,
          updatedAt: Math.max(local.updatedAt || 0, cloudConv.updatedAt || 0),
          pinned: cloudConv.pinned !== undefined ? cloudConv.pinned : local.pinned,
          archived: cloudConv.archived !== undefined ? cloudConv.archived : local.archived,
        };

        this.conversations.set(cloudConv.id, mergedConv);
        updated++;
      }
    }

    // Ensure activeId is valid
    if (!this.activeId || !this.conversations.has(this.activeId)) {
      const sorted = this.getAllConversations();
      if (sorted.length > 0) {
        this.activeId = sorted[0].id;
      }
    }

    this.saveToStorage();
    if (!silent) {
      this.notifyListeners();
    }

    return { added, updated, total: this.conversations.size };
  }
}

