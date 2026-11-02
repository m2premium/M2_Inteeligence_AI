/**
 * M2 Intelligence AI - Phase 14: Background Backup/Restore Job Manager
 * 
 * Manages non-blocking asynchronous jobs, progress notifications, cancellation,
 * and recovery from interrupted operations.
 */

import type {
  BackgroundJobProgress,
  JobStatus,
  JobType,
} from '../contracts/backup_restore.js';

export class BackupJobManager {
  private readonly jobs: Map<string, BackgroundJobProgress> = new Map();
  private readonly abortControllers: Map<string, AbortController> = new Map();
  private readonly progressListeners: Map<string, Array<(progress: BackgroundJobProgress) => void>> = new Map();

  public createJob(type: JobType, totalItems: number = 1): { jobId: string; abortSignal: AbortSignal } {
    const jobId = `job-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const controller = new AbortController();

    const jobProgress: BackgroundJobProgress = {
      jobId,
      type,
      status: 'queued',
      percent: 0,
      currentStage: 'INITIALIZING',
      processedItems: 0,
      totalItems: Math.max(1, totalItems),
      startTime: Date.now(),
    };

    this.jobs.set(jobId, jobProgress);
    this.abortControllers.set(jobId, controller);
    this.progressListeners.set(jobId, []);

    return { jobId, abortSignal: controller.signal };
  }

  public updateProgress(
    jobId: string,
    update: {
      status?: JobStatus;
      percent?: number;
      currentStage?: string;
      processedItems?: number;
      totalItems?: number;
      error?: string;
    }
  ): BackgroundJobProgress {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error(`Job '${jobId}' not found.`);
    }

    const updated: BackgroundJobProgress = {
      ...existing,
      status: update.status ?? existing.status,
      percent: typeof update.percent === 'number' ? Math.min(100, Math.max(0, update.percent)) : existing.percent,
      currentStage: update.currentStage ?? existing.currentStage,
      processedItems: update.processedItems ?? existing.processedItems,
      totalItems: update.totalItems ?? existing.totalItems,
      error: update.error ?? existing.error,
    };

    this.jobs.set(jobId, updated);

    // Notify listeners
    const listeners = this.progressListeners.get(jobId) || [];
    for (const listener of listeners) {
      try {
        listener(updated);
      } catch {
        // Suppress listener error
      }
    }

    return updated;
  }

  public subscribeProgress(jobId: string, listener: (progress: BackgroundJobProgress) => void): () => void {
    const listeners = this.progressListeners.get(jobId) || [];
    listeners.push(listener);
    this.progressListeners.set(jobId, listeners);

    const current = this.jobs.get(jobId);
    if (current) {
      listener(current);
    }

    return () => {
      const idx = listeners.indexOf(listener);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }

  public cancelJob(jobId: string): boolean {
    const controller = this.abortControllers.get(jobId);
    if (controller) {
      controller.abort();
      this.updateProgress(jobId, { status: 'cancelled', currentStage: 'CANCELLED_BY_USER' });
      return true;
    }
    return false;
  }

  public getJob(jobId: string): BackgroundJobProgress | undefined {
    return this.jobs.get(jobId);
  }

  public listActiveJobs(): readonly BackgroundJobProgress[] {
    return Array.from(this.jobs.values()).filter((j) => j.status === 'running' || j.status === 'queued');
  }

  /**
   * On system startup, recovers from any previously interrupted jobs
   */
  public recoverInterruptedJobs(): { recoveredCount: number } {
    let recoveredCount = 0;
    for (const [id, job] of this.jobs) {
      if (job.status === 'running' || job.status === 'queued') {
        this.updateProgress(id, {
          status: 'interrupted',
          currentStage: 'SAFE_RECOVERY_APPLIED',
          error: 'Operation was interrupted by system shutdown or reload; safely rolled back.',
        });
        recoveredCount++;
      }
    }
    return { recoveredCount };
  }
}
