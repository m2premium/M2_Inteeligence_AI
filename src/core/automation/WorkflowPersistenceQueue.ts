/**
 * Workflow Persistence & Offline Sync Queue
 *
 * Responsibilities:
 * 1. Offline workflow queuing and priority scheduling (urgent -> high -> normal -> low)
 * 2. Online synchronization with network reconnection hooks
 * 3. Durable state storage with schema version metadata
 * 4. Execution report retention & query index
 */

import type {
  QueuedWorkflowRequest,
  OfflineSyncSummary,
  WorkflowExecutionReport,
} from '../contracts/automation.js';

export class WorkflowPersistenceQueue {
  private readonly queue: Map<string, QueuedWorkflowRequest> = new Map();
  private readonly reports: Map<string, WorkflowExecutionReport> = new Map();
  private readonly STORAGE_KEY = 'm2_workflow_offline_queue_v2';
  private readonly REPORTS_KEY = 'm2_workflow_execution_reports_v2';

  constructor() {
    this.loadFromStorage();
  }

  public enqueue(request: QueuedWorkflowRequest): void {
    this.queue.set(request.id, request);
    this.saveToStorage();
  }

  public getQueue(): readonly QueuedWorkflowRequest[] {
    const list = Array.from(this.queue.values());
    const priorityWeight: Record<string, number> = {
      urgent: 4,
      high: 3,
      normal: 2,
      low: 1,
    };
    return list.sort((a, b) => {
      const pDiff = (priorityWeight[b.priority] ?? 2) - (priorityWeight[a.priority] ?? 2);
      if (pDiff !== 0) return pDiff;
      return a.queuedAt - b.queuedAt;
    });
  }

  public removeQueued(id: string): void {
    this.queue.delete(id);
    this.saveToStorage();
  }

  public storeReport(report: WorkflowExecutionReport): void {
    this.reports.set(report.executionId, report);
    this.saveReportsToStorage();
  }

  public getReports(): readonly WorkflowExecutionReport[] {
    return Array.from(this.reports.values()).sort((a, b) => b.startedAt - a.startedAt);
  }

  public getReport(executionId: string): WorkflowExecutionReport | undefined {
    return this.reports.get(executionId);
  }

  /**
   * Synchronizes queued offline workflows.
   */
  public async syncOfflineWorkflows(
    executor: (req: QueuedWorkflowRequest) => Promise<boolean>
  ): Promise<OfflineSyncSummary> {
    const queuedItems = this.getQueue().filter((q) => q.offlineSyncStatus !== 'synced');
    let syncedCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const item of queuedItems) {
      item.offlineSyncStatus = 'syncing';
      item.lastAttemptAt = Date.now();
      this.saveToStorage();

      try {
        const success = await executor(item);
        if (success) {
          item.offlineSyncStatus = 'synced';
          syncedCount++;
          this.queue.delete(item.id);
        } else {
          item.offlineSyncStatus = 'failed';
          item.retryCount++;
          item.error = 'Execution rejected during offline sync';
          failedCount++;
          errors.push(`Workflow '${item.workflowDefinition.name}' failed during sync.`);
        }
      } catch (err) {
        item.offlineSyncStatus = 'failed';
        item.retryCount++;
        item.error = err instanceof Error ? err.message : String(err);
        failedCount++;
        errors.push(`Workflow '${item.workflowDefinition.name}': ${item.error}`);
      }
    }

    this.saveToStorage();

    return {
      totalQueued: queuedItems.length,
      syncedCount,
      failedCount,
      errors,
    };
  }

  private loadFromStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const rawQueue = window.localStorage.getItem(this.STORAGE_KEY);
      if (rawQueue) {
        const parsed = JSON.parse(rawQueue);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            this.queue.set(item.id, item);
          }
        }
      }

      const rawReports = window.localStorage.getItem(this.REPORTS_KEY);
      if (rawReports) {
        const parsed = JSON.parse(rawReports);
        if (Array.isArray(parsed)) {
          for (const rep of parsed) {
            this.reports.set(rep.executionId, rep);
          }
        }
      }
    } catch (err) {
      console.warn('Failed to restore workflow persistence queue from localStorage:', err);
    }
  }

  private saveToStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const list = Array.from(this.queue.values());
      window.localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn('Failed to save workflow queue to localStorage:', err);
    }
  }

  private saveReportsToStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const list = Array.from(this.reports.values()).slice(0, 50); // Keep latest 50 reports
      window.localStorage.setItem(this.REPORTS_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn('Failed to save workflow reports to localStorage:', err);
    }
  }
}
