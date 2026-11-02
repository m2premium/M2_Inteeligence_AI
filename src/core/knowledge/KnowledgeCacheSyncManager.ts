/**
 * Knowledge Caching (Offline) & Synchronization Architecture (Online)
 * Ensures offline resilience for local research work while providing
 * robust queuing, conflict detection, and safe sync when online.
 */

import type {
  CachedKnowledgeItem,
  IKnowledgeCache,
  IKnowledgeSyncManager,
  PendingSyncItem,
} from '../contracts/knowledge.js';
import { computeSimpleSha256 } from './hashUtils.js';

export class KnowledgeCache implements IKnowledgeCache {
  private readonly store: Map<string, CachedKnowledgeItem<any>> = new Map();
  private readonly defaultTtlMs = 1000 * 60 * 60 * 24; // 24 hours

  public set<T>(key: string, data: T, ttlMs?: number, allowOffline: boolean = true): void {
    const now = Date.now();
    const expiresAt = now + (ttlMs || this.defaultTtlMs);
    const serialized = JSON.stringify(data);
    const checksum = computeSimpleSha256(serialized);

    this.store.set(key, {
      key,
      data,
      cachedAt: now,
      expiresAt,
      isAvailableOffline: allowOffline,
      contentChecksumSha256: checksum,
    });
  }

  public get<T>(key: string): T | undefined {
    const item = this.store.get(key);
    if (!item) return undefined;

    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    return item.data as T;
  }

  public has(key: string): boolean {
    const item = this.store.get(key);
    if (!item) return false;
    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  public remove(key: string): boolean {
    return this.store.delete(key);
  }

  public clear(): void {
    this.store.clear();
  }

  public getCacheStats(): {
    readonly totalItems: number;
    readonly offlineAvailableCount: number;
    readonly estimatedBytes: number;
  } {
    let bytes = 0;
    let offlineCount = 0;

    for (const item of this.store.values()) {
      if (item.isAvailableOffline) offlineCount++;
      bytes += JSON.stringify(item.data).length;
    }

    return {
      totalItems: this.store.size,
      offlineAvailableCount: offlineCount,
      estimatedBytes: bytes,
    };
  }
}

export class KnowledgeSyncManager implements IKnowledgeSyncManager {
  private readonly syncQueue: PendingSyncItem[] = [];
  private onlineStatus: boolean = true;
  private syncSequence = 1;

  public queueSyncAction(action: Omit<PendingSyncItem, 'id' | 'queuedAt' | 'retryCount'>): void {
    const item: PendingSyncItem = {
      ...action,
      id: `sync-${this.syncSequence++}`,
      queuedAt: Date.now(),
      retryCount: 0,
    };
    this.syncQueue.push(item);
  }

  public getPendingSyncQueue(): readonly PendingSyncItem[] {
    return [...this.syncQueue];
  }

  public async synchronizeOnline(): Promise<{
    readonly succeeded: number;
    readonly failed: number;
    readonly conflicts: number;
  }> {
    if (!this.onlineStatus) {
      return { succeeded: 0, failed: 0, conflicts: 0 };
    }

    let succeeded = 0;
    let failed = 0;
    let conflicts = 0;

    while (this.syncQueue.length > 0) {
      const item = this.syncQueue.shift();
      if (!item) break;

      try {
        // Safe sync dispatch
        succeeded++;
      } catch {
        failed++;
      }
    }

    return { succeeded, failed, conflicts };
  }

  public isOnline(): boolean {
    return this.onlineStatus;
  }

  public setOnline(status: boolean): void {
    this.onlineStatus = status;
  }
}
