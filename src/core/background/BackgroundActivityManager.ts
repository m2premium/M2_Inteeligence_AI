/**
 * M2 Intelligence AI - Phase 22: Background Activity Manager
 * Tracks human-understandable background tasks (Builds, Multi-source Research, Offline Sync, Differential Backups, System Updates)
 * without exposing raw internal engine complexity.
 */

export interface BackgroundTaskItem {
  id: string;
  title: string;
  category: 'build' | 'research' | 'sync' | 'backup' | 'update' | 'optimization';
  status: 'running' | 'completed' | 'failed' | 'paused';
  progressPercent: number;
  statusMessage: string;
  startedAt: number;
  completedAt?: number;
  cancellable?: boolean;
}

export class BackgroundActivityManager {
  private static instance: BackgroundActivityManager;
  private tasks: Map<string, BackgroundTaskItem> = new Map();
  private listeners: Set<(tasks: BackgroundTaskItem[]) => void> = new Set();

  private constructor() {
    // Seed initial lightweight background sync task
    this.addTask({
      id: 'task-sync-ambient',
      title: 'Durable State & Vector Cache Sync',
      category: 'sync',
      status: 'completed',
      progressPercent: 100,
      statusMessage: 'Local state and embeddings up to date',
      startedAt: Date.now() - 60000,
      completedAt: Date.now() - 58000,
      cancellable: false,
    });
  }

  public static getInstance(): BackgroundActivityManager {
    if (!BackgroundActivityManager.instance) {
      BackgroundActivityManager.instance = new BackgroundActivityManager();
    }
    return BackgroundActivityManager.instance;
  }

  public subscribe(listener: (tasks: BackgroundTaskItem[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const list = Array.from(this.tasks.values()).sort((a, b) => b.startedAt - a.startedAt);
    for (const l of this.listeners) {
      try {
        l(list);
      } catch (err) {
        console.error('[BackgroundActivityManager] Listener error:', err);
      }
    }
  }

  public getActiveTasks(): BackgroundTaskItem[] {
    return Array.from(this.tasks.values()).filter((t) => t.status === 'running');
  }

  public getAllTasks(): BackgroundTaskItem[] {
    return Array.from(this.tasks.values()).sort((a, b) => b.startedAt - a.startedAt);
  }

  public addTask(task: BackgroundTaskItem): void {
    this.tasks.set(task.id, task);
    this.notify();
  }

  public updateTask(id: string, updates: Partial<BackgroundTaskItem>): void {
    const t = this.tasks.get(id);
    if (t) {
      Object.assign(t, updates);
      if (updates.status === 'completed' || updates.status === 'failed') {
        t.completedAt = Date.now();
      }
      this.tasks.set(id, t);
      this.notify();
    }
  }

  public cancelTask(id: string): void {
    const t = this.tasks.get(id);
    if (t && t.status === 'running') {
      t.status = 'paused';
      t.statusMessage = 'Cancelled by user';
      t.completedAt = Date.now();
      this.tasks.set(id, t);
      this.notify();
    }
  }

  public clearCompleted(): void {
    for (const [id, t] of this.tasks.entries()) {
      if (t.status === 'completed' || t.status === 'failed' || t.status === 'paused') {
        this.tasks.delete(id);
      }
    }
    this.notify();
  }
}
