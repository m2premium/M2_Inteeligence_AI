/**
 * Layer 07: Background Developer Execution Manager
 *
 * Dispatches long-running analysis, builds, and test orchestration asynchronously
 * to background tasks while keeping the user interface smooth and responsive.
 */

export interface BackgroundDeveloperTask<T = unknown> {
  readonly taskId: string;
  readonly title: string;
  readonly status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  readonly progressPercent: number;
  readonly startTime: number;
  readonly completionTime?: number;
  readonly result?: T;
  readonly error?: string;
}

export type DeveloperTaskListener = (task: BackgroundDeveloperTask) => void;

export class BackgroundDeveloperManager {
  private readonly tasks: Map<string, BackgroundDeveloperTask> = new Map();
  private readonly listeners: Set<DeveloperTaskListener> = new Set();

  public subscribe(listener: DeveloperTaskListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public async runBackgroundTask<T>(
    title: string,
    operation: (updateProgress: (pct: number) => void) => Promise<T>
  ): Promise<T> {
    const taskId = `devtask-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const initialTask: BackgroundDeveloperTask<T> = {
      taskId,
      title,
      status: 'running',
      progressPercent: 0,
      startTime: Date.now(),
    };

    this.tasks.set(taskId, initialTask);
    this.notify(initialTask);

    try {
      const updateProgress = (pct: number) => {
        const current = this.tasks.get(taskId);
        if (current && current.status === 'running') {
          const updated: BackgroundDeveloperTask = {
            ...current,
            progressPercent: Math.min(100, Math.max(0, pct)),
          };
          this.tasks.set(taskId, updated);
          this.notify(updated);
        }
      };

      const result = await operation(updateProgress);

      const completedTask: BackgroundDeveloperTask<T> = {
        taskId,
        title,
        status: 'completed',
        progressPercent: 100,
        startTime: initialTask.startTime,
        completionTime: Date.now(),
        result,
      };

      this.tasks.set(taskId, completedTask);
      this.notify(completedTask);
      return result;
    } catch (err) {
      const failedTask: BackgroundDeveloperTask<T> = {
        taskId,
        title,
        status: 'failed',
        progressPercent: 100,
        startTime: initialTask.startTime,
        completionTime: Date.now(),
        error: err instanceof Error ? err.message : String(err),
      };

      this.tasks.set(taskId, failedTask);
      this.notify(failedTask);
      throw err;
    }
  }

  public getTask(taskId: string): BackgroundDeveloperTask | undefined {
    return this.tasks.get(taskId);
  }

  public listTasks(): readonly BackgroundDeveloperTask[] {
    return Array.from(this.tasks.values());
  }

  private notify(task: BackgroundDeveloperTask): void {
    for (const listener of this.listeners) {
      try {
        listener(task);
      } catch {
        // Suppress listener error
      }
    }
  }
}
