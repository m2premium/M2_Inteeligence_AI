/**
 * M2 Intelligence AI - Offline Execution Sync Queue
 * Buffers network-bound tasks and API operations when offline,
 * and replays them safely in priority order upon network reconnection.
 */

export interface QueuedOfflineOperation {
  readonly id: string;
  readonly category: string;
  readonly priority: 'low' | 'normal' | 'high' | 'critical';
  readonly timestamp: number;
  readonly description: string;
  readonly payload: unknown;
  readonly execute: () => Promise<unknown>;
}

export class OfflineExecutionSyncQueue {
  private isOnlineStatus: boolean = true;
  private readonly queue: QueuedOfflineOperation[] = [];

  constructor() {
    if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
      this.isOnlineStatus = navigator.onLine;
      window.addEventListener('online', () => {
        this.isOnlineStatus = true;
      });
      window.addEventListener('offline', () => {
        this.isOnlineStatus = false;
      });
    }
  }

  public isOnline(): boolean {
    return this.isOnlineStatus;
  }

  public setOnline(status: boolean): void {
    this.isOnlineStatus = status;
  }

  public enqueue(
    category: string,
    description: string,
    priority: 'low' | 'normal' | 'high' | 'critical',
    payload: unknown,
    execute: () => Promise<unknown>
  ): QueuedOfflineOperation {
    const item: QueuedOfflineOperation = {
      id: `queued-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      priority,
      timestamp: Date.now(),
      description,
      payload,
      execute,
    };

    // Sorted insertion by priority (critical > high > normal > low)
    const priorityWeight = { critical: 4, high: 3, normal: 2, low: 1 };
    const idx = this.queue.findIndex((q) => priorityWeight[q.priority] < priorityWeight[item.priority]);
    if (idx === -1) {
      this.queue.push(item);
    } else {
      this.queue.splice(idx, 0, item);
    }

    return item;
  }

  public getQueueLength(): number {
    return this.queue.length;
  }

  public listQueued(): readonly QueuedOfflineOperation[] {
    return [...this.queue];
  }

  public async flush(): Promise<{ succeeded: number; failed: number }> {
    let succeeded = 0;
    let failed = 0;

    const items = [...this.queue];
    this.queue.length = 0;

    for (const item of items) {
      try {
        await item.execute();
        succeeded++;
      } catch (err) {
        console.error(`[OfflineExecutionSyncQueue] Failed to execute queued item ${item.id}:`, err);
        failed++;
        // Re-enqueue if transient
        this.queue.push(item);
      }
    }

    return { succeeded, failed };
  }
}
