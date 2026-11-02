/**
 * Failure Detection & Recovery Engine (Phase 3 Subsystem 13)
 * Analyzes step failures, detects execution anomalies, and formulates
 * deterministic recovery action plans to ensure graceful degradation or safe containment.
 */

import type {
  AgentTaskState,
  IFailureRecoveryEngine,
  RecoveryActionPlan,
  RecoveryStrategy,
  StepRuntimeState,
} from '../contracts/agent.js';

export class FailureRecoveryEngine implements IFailureRecoveryEngine {
  public determineRecoveryAction(
    task: AgentTaskState,
    failedStep: StepRuntimeState
  ): RecoveryActionPlan {
    const errorMsg = failedStep.error || 'Unknown execution or verification failure';
    const isCritical = failedStep.step.riskLevel === 'critical';
    const hasExceededRetries = failedStep.retryCount >= failedStep.step.maxRetries;

    let strategy: RecoveryStrategy = 'RETRY_WITH_BACKOFF';
    let retryDelayMs = 500 * Math.pow(2, failedStep.retryCount);
    let fallbackStepId = failedStep.step.fallbackStepId;
    let explanation = '';

    // Safety Invariant: NEVER auto-retry critical or privileged steps!
    if (isCritical) {
      strategy = 'HALT_FOR_HUMAN_INTERVENTION';
      retryDelayMs = 0;
      explanation = `Critical action "${failedStep.step.title}" failed. Autonomous retries are strictly prohibited for safety. Human review required.`;
    } else if (hasExceededRetries) {
      if (fallbackStepId) {
        strategy = 'EXECUTE_FALLBACK_STEP';
        explanation = `Step "${failedStep.step.title}" exceeded maximum retry limit (${failedStep.step.maxRetries}). Transitioning to fallback plan: ${fallbackStepId}.`;
      } else if (failedStep.step.riskLevel === 'read_only') {
        strategy = 'DEGRADE_GRACEFULLY';
        explanation = `Non-critical read action "${failedStep.step.title}" failed. Proceeding with degraded context.`;
      } else {
        strategy = 'HALT_FOR_HUMAN_INTERVENTION';
        explanation = `Step "${failedStep.step.title}" exhausted all ${failedStep.step.maxRetries} retries without successful verification. Halting for intervention.`;
      }
    } else {
      strategy = 'RETRY_WITH_BACKOFF';
      explanation = `Transient failure detected. Scheduling retry ${failedStep.retryCount + 1}/${failedStep.step.maxRetries} with ${retryDelayMs}ms exponential backoff.`;
    }

    return {
      stepId: failedStep.step.stepId,
      error: errorMsg,
      strategy,
      retryDelayMs,
      fallbackStepId,
      explanation,
    };
  }
}
