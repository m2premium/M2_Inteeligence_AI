/**
 * Multi-Step Task State Manager (Phase 3 Subsystem 04)
 * Manages full lifecycle state transitions, step pointer progression,
 * and immutable state snapshots across execution.
 */

import type {
  AgentLifecycleStage,
  AgentTaskState,
  StepRuntimeState,
  StepStatus,
  TaskStatus,
} from '../contracts/agent.js';

export class TaskStateManager {
  private readonly tasks: Map<string, AgentTaskState> = new Map();

  public registerTask(task: AgentTaskState): void {
    this.tasks.set(task.taskId, task);
  }

  public getTask(taskId: string): AgentTaskState | undefined {
    return this.tasks.get(taskId);
  }

  public listTasks(): readonly AgentTaskState[] {
    return Array.from(this.tasks.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  public transitionStage(task: AgentTaskState, nextStage: AgentLifecycleStage): void {
    task.currentStage = nextStage;
    task.lastUpdatedAt = Date.now();
  }

  public updateTaskStatus(
    task: AgentTaskState,
    status: TaskStatus,
    reason?: string
  ): void {
    task.status = status;
    task.lastUpdatedAt = Date.now();

    if (status === 'COMPLETED') {
      task.completedAt = Date.now();
    } else if (status === 'FAILED') {
      task.failureReason = reason;
      task.completedAt = Date.now();
    } else if (status === 'CANCELLED') {
      task.cancellationReason = reason;
      task.completedAt = Date.now();
    } else if (status === 'PAUSED') {
      task.pausedAt = Date.now();
    }
  }

  public updateStepStatus(
    stepState: StepRuntimeState,
    status: StepStatus,
    error?: string
  ): void {
    stepState.status = status;
    if (status === 'IN_PROGRESS') {
      stepState.startedAt = Date.now();
    } else if (status === 'COMPLETED' || status === 'FAILED') {
      stepState.completedAt = Date.now();
      if (error) stepState.error = error;
    }
  }
}
