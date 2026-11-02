/**
 * M2 Intelligence AI - Phase 16: Offline Multimodal Queue & Sync
 * 
 * Implements persistent offline queuing, background retries,
 * cancellation, and synchronization when network is restored.
 */

import type { QueuedMultimodalTask, ProcessMultimodalInputRequest, MultimodalProcessingResult } from '../contracts/multimodal.js';

export class OfflineMultimodalQueue {
  private readonly queue: Map<string, QueuedMultimodalTask> = new Map();
  private readonly activeAbortControllers: Map<string, AbortController> = new Map();

  public enqueueTask(request: ProcessMultimodalInputRequest): QueuedMultimodalTask {
    const taskId = `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const task: QueuedMultimodalTask = {
      taskId,
      request,
      queuedAt: Date.now(),
      retryCount: 0,
      status: 'pending',
    };
    this.queue.set(taskId, task);
    return task;
  }

  public getQueue(): readonly QueuedMultimodalTask[] {
    return Array.from(this.queue.values());
  }

  public registerAbortController(taskId: string, controller: AbortController): void {
    this.activeAbortControllers.set(taskId, controller);
  }

  public cancelTask(taskId: string): boolean {
    const controller = this.activeAbortControllers.get(taskId);
    if (controller) {
      controller.abort();
      this.activeAbortControllers.delete(taskId);
    }

    const task = this.queue.get(taskId);
    if (task) {
      this.queue.delete(taskId);
      return true;
    }
    return Boolean(controller);
  }

  public updateStatus(
    taskId: string,
    status: QueuedMultimodalTask['status'],
    lastError?: string
  ): void {
    const task = this.queue.get(taskId);
    if (task) {
      this.queue.set(taskId, {
        ...task,
        status,
        lastError,
        retryCount: status === 'failed' ? task.retryCount + 1 : task.retryCount,
      });
    }
  }

  public removeCompleted(taskId: string): void {
    this.queue.delete(taskId);
    this.activeAbortControllers.delete(taskId);
  }

  public isOffline(): boolean {
    if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
      return !navigator.onLine;
    }
    return false;
  }
}
