/**
 * Task Progress & State Tracker (Phase 3 Subsystem 07)
 * Computes live progress metrics, completion percentages, step indicators,
 * and estimated time remaining.
 */

import type {
  AgentTaskState,
  ITaskProgressTracker,
  TaskProgressMetrics,
} from '../contracts/agent.js';

export class TaskProgressTracker implements ITaskProgressTracker {
  public getProgressMetrics(task: AgentTaskState): TaskProgressMetrics {
    const totalSteps = task.plan.steps.length;
    let completedSteps = 0;
    let failedSteps = 0;
    let pendingSteps = 0;

    for (const stepState of task.stepStates) {
      if (stepState.status === 'COMPLETED') completedSteps++;
      else if (stepState.status === 'FAILED') failedSteps++;
      else pendingSteps++;
    }

    let percentComplete = 0;
    if (task.status === 'COMPLETED') {
      percentComplete = 100;
    } else if (totalSteps > 0) {
      percentComplete = Math.round((completedSteps / totalSteps) * 100);
    }

    const currentStep = task.plan.steps[task.currentStepIndex];
    const elapsedDurationMs = (task.completedAt || Date.now()) - task.createdAt;

    // Remaining duration estimation
    let estimatedRemainingDurationMs = 0;
    if (task.status !== 'COMPLETED' && task.status !== 'FAILED') {
      const remainingSteps = task.plan.steps.slice(task.currentStepIndex);
      estimatedRemainingDurationMs = remainingSteps.reduce((sum, s) => sum + s.timeoutMs * 0.4, 0);
    }

    return {
      taskId: task.taskId,
      currentStage: task.currentStage,
      status: task.status,
      totalSteps,
      completedSteps,
      failedSteps,
      pendingSteps,
      percentComplete,
      activeStepTitle: currentStep ? `Step ${currentStep.stepNumber}: ${currentStep.title}` : undefined,
      elapsedDurationMs,
      estimatedRemainingDurationMs,
    };
  }
}
