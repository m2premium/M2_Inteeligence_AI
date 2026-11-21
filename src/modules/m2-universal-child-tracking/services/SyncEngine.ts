/**
 * Synchronization Engine for M2 Universal Child Tracking Module
 * Coordinates real-time location sync, persistent offline queuing,
 * automatic recovery on reconnect, authorized history retrieval,
 * and retention deletion.
 */

import type {
  ApiStructuredResponse,
  LocationFix,
  ModuleStorageAdapter,
  SyncStatusSnapshot,
} from '../contracts.js';
import type { ApiConnector } from './ApiConnector.js';
import type { LoggingDiagnosticsService } from './LoggingDiagnosticsService.js';

export class SyncEngine {
  private readonly api: ApiConnector;
  private readonly storage: ModuleStorageAdapter;
  private readonly logger: LoggingDiagnosticsService;

  private readonly QUEUE_KEY = 'offline_location_queue_v1';
  private readonly META_KEY = 'sync_meta_v1';

  private queue: LocationFix[] = [];
  private status: SyncStatusSnapshot = {
    state: 'idle',
    connectivity: 'online',
    pendingQueueCount: 0,
  };
  private maxQueueSize = 250;

  constructor(options: {
    api: ApiConnector;
    storage: ModuleStorageAdapter;
    logger: LoggingDiagnosticsService;
    maxQueueSize?: number;
  }) {
    this.api = options.api;
    this.storage = options.storage;
    this.logger = options.logger;
    if (options.maxQueueSize) this.maxQueueSize = options.maxQueueSize;
    this.loadQueue();
  }

  private loadQueue(): void {
    try {
      const rawQ = this.storage.getItem(this.QUEUE_KEY);
      if (rawQ) {
        const parsed = JSON.parse(rawQ);
        if (Array.isArray(parsed)) this.queue = parsed;
      }
      const rawMeta = this.storage.getItem(this.META_KEY);
      if (rawMeta) {
        const meta = JSON.parse(rawMeta);
        this.status = {
          ...this.status,
          lastSyncAttemptAt: meta.lastSyncAttemptAt,
          lastSuccessfulSyncAt: meta.lastSuccessfulSyncAt,
          pendingQueueCount: this.queue.length,
        };
      }
    } catch {
      this.queue = [];
    }
    this.status = { ...this.status, pendingQueueCount: this.queue.length };
  }

  private persistQueue(): void {
    this.storage.setItem(this.QUEUE_KEY, JSON.stringify(this.queue));
    this.storage.setItem(
      this.META_KEY,
      JSON.stringify({
        lastSyncAttemptAt: this.status.lastSyncAttemptAt,
        lastSuccessfulSyncAt: this.status.lastSuccessfulSyncAt,
      })
    );
  }

  public getStatus(): SyncStatusSnapshot {
    return {
      ...this.status,
      connectivity: this.api.getConnectivity(),
      pendingQueueCount: this.queue.length,
    };
  }

  public getQueuedLocations(): readonly LocationFix[] {
    return [...this.queue];
  }

  private withEventId(fix: LocationFix, connectivityOverride?: LocationFix['connectivityStatus']): LocationFix {
    return {
      ...fix,
      eventId:
        fix.eventId ||
        `evt_${(fix.timestamp || Date.now()).toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      connectivityStatus: connectivityOverride || fix.connectivityStatus,
    };
  }

  public enqueueOffline(fix: LocationFix): void {
    const normalized = this.withEventId(fix, 'offline');
    if (this.queue.some((q) => q.eventId && q.eventId === normalized.eventId)) {
      return;
    }
    this.queue.push(normalized);
    if (this.queue.length > this.maxQueueSize) {
      this.queue.shift();
    }
    this.status = {
      ...this.status,
      state: 'offline_queued',
      connectivity: 'offline',
      pendingQueueCount: this.queue.length,
    };
    this.persistQueue();
    this.logger.log('warn', 'SyncEngine', `Queued location fix offline (pending: ${this.queue.length}).`);
  }

  public async syncLocation(fix: LocationFix): Promise<{
    synced: boolean;
    queuedOffline: boolean;
    lastSyncedAt?: number;
    error?: string;
  }> {
    const normalizedFix = this.withEventId(fix);
    this.status = {
      ...this.status,
      state: 'syncing',
      lastSyncAttemptAt: Date.now(),
    };

    // Combine any previously queued fixes ahead of this fix
    const batch = [
      ...this.queue.map((q) => this.withEventId(q, 'reconnected_batch')),
      normalizedFix,
    ];

    const res = await this.api.request<{ success: boolean; acceptedCount: number; lastSyncedAt: number }>({
      method: 'POST',
      path: '/locations',
      requiresAuth: true,
      body: { locations: batch },
    });

    if (res.success && res.data) {
      this.queue = [];
      this.status = {
        state: 'idle',
        connectivity: 'online',
        pendingQueueCount: 0,
        lastSyncAttemptAt: this.status.lastSyncAttemptAt,
        lastSuccessfulSyncAt: res.data.lastSyncedAt || Date.now(),
      };
      this.persistQueue();
      this.logger.log('info', 'SyncEngine', `Synced ${res.data.acceptedCount} location record(s).`);
      return {
        synced: true,
        queuedOffline: false,
        lastSyncedAt: this.status.lastSuccessfulSyncAt,
      };
    }

    // Queue offline only on network unreachable / transient server fault (never bypass auth/ownership denials)
    if (res.error?.category === 'NETWORK') {
      this.enqueueOffline(normalizedFix);
      return {
        synced: false,
        queuedOffline: true,
        error: res.error.message,
      };
    }

    this.status = {
      ...this.status,
      state: 'error',
      lastError: res.error?.message || 'Sync rejected by server.',
    };
    this.persistQueue();
    return {
      synced: false,
      queuedOffline: false,
      error: res.error?.message,
    };
  }

  public purgeOfflineQueue(): number {
    const count = this.queue.length;
    this.queue = [];
    this.status = {
      ...this.status,
      state: 'idle',
      pendingQueueCount: 0,
    };
    this.persistQueue();
    if (count > 0) {
      this.logger.log('info', 'SyncEngine', `Purged ${count} queued location record(s) on deregistration.`);
    }
    return count;
  }

  public async flushOfflineQueue(): Promise<{
    flushedCount: number;
    remainingCount: number;
    success: boolean;
    error?: string;
  }> {
    if (this.queue.length === 0) {
      return { flushedCount: 0, remainingCount: 0, success: true };
    }

    const batch = this.queue.map((q) => this.withEventId(q, 'reconnected_batch'));
    const res = await this.api.request<{ success: boolean; acceptedCount: number; lastSyncedAt: number }>({
      method: 'POST',
      path: '/locations',
      requiresAuth: true,
      body: { locations: batch },
    });

    if (res.success && res.data) {
      const count = batch.length;
      this.queue = [];
      this.status = {
        state: 'idle',
        connectivity: 'online',
        pendingQueueCount: 0,
        lastSyncAttemptAt: Date.now(),
        lastSuccessfulSyncAt: res.data.lastSyncedAt || Date.now(),
      };
      this.persistQueue();
      this.logger.log('info', 'SyncEngine', `Recovered and flushed ${count} queued offline locations.`);
      return { flushedCount: count, remainingCount: 0, success: true };
    }

    this.status = {
      ...this.status,
      state: res.error?.category === 'NETWORK' ? 'offline_queued' : 'error',
      lastError: res.error?.message,
    };
    return {
      flushedCount: 0,
      remainingCount: this.queue.length,
      success: false,
      error: res.error?.message,
    };
  }

  public async fetchAuthorizedHistory(params: {
    childId: string;
    familyId: string;
    tenantId: string;
    limit?: number;
  }): Promise<
    ApiStructuredResponse<{
      childId: string;
      familyId: string;
      tenantId: string;
      latestLocation: LocationFix | null;
      history: LocationFix[];
      totalRecords: number;
    }>
  > {
    const query = `familyId=${encodeURIComponent(params.familyId)}&tenantId=${encodeURIComponent(params.tenantId)}&limit=${params.limit || 50}`;
    return this.api.request({
      method: 'GET',
      path: `/locations/${encodeURIComponent(params.childId)}?${query}`,
      requiresAuth: true,
    });
  }

  public async deleteAuthorizedHistory(childId: string): Promise<ApiStructuredResponse<{ deletedCount: number }>> {
    return this.api.request({
      method: 'DELETE',
      path: `/locations/${encodeURIComponent(childId)}`,
      requiresAuth: true,
    });
  }
}
