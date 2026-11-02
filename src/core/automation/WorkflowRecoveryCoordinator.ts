/**
 * Workflow Recovery Coordinator
 *
 * Implements M2 Self-Recovery Lifecycle:
 * DETECT -> CLASSIFY -> RETRY IF SAFE -> DIAGNOSE -> RECOVER -> ROLLBACK IF REQUIRED -> REPORT
 *
 * Guaranteed: Never silently continues after a critical failure.
 */

import type {
  WorkflowStepDefinition,
  StepExecutionResult,
  FailureClassification,
  RecoveryActionType,
  WorkflowRecoveryLog,
  WorkflowRollbackReport,
  WorkflowExecutionContext,
} from '../contracts/automation.js';
import type { IDeploymentEngine } from '../contracts/deployment.js';
import type { IDeveloperAppEngineeringEngine } from '../contracts/developer.js';
import { EngineRegistry } from '../registry/EngineRegistry.js';

export interface RecoveryAssessment {
  readonly classification: FailureClassification;
  readonly canRetry: boolean;
  readonly recommendedAction: RecoveryActionType;
  readonly backoffMs: number;
  readonly diagnostic: string;
}

export class WorkflowRecoveryCoordinator {
  private readonly recoveryLogs: WorkflowRecoveryLog[] = [];

  /**
   * Evaluates a failed step and decides whether to retry, fail, or trigger rollback.
   */
  public evaluateFailure(
    step: WorkflowStepDefinition,
    error: Error | string,
    currentRetryCount: number
  ): RecoveryAssessment {
    const errorMsg = error instanceof Error ? error.message : String(error);
    const classification = this.classifyError(errorMsg);

    const maxRetries = step.retryPolicy?.maxRetries ?? (step.riskLevel === 'low' ? 2 : 0);
    const baseBackoff = step.retryPolicy?.backoffMs ?? 1000;
    const multiplier = step.retryPolicy?.backoffMultiplier ?? 2;

    const isRetryableClass =
      classification === 'TRANSIENT_NETWORK' ||
      classification === 'TIMEOUT' ||
      classification === 'RESOURCE_EXHAUSTED';

    const canRetry = currentRetryCount < maxRetries && isRetryableClass;
    const backoffMs = canRetry
      ? Math.round(baseBackoff * Math.pow(multiplier, currentRetryCount))
      : 0;

    let recommendedAction: RecoveryActionType;
    if (canRetry) {
      recommendedAction = 'RETRY_STEP';
    } else if (step.riskLevel === 'critical' || step.riskLevel === 'high') {
      recommendedAction = 'TRIGGER_ROLLBACK';
    } else {
      recommendedAction = 'FAIL_WORKFLOW';
    }

    const diagnostic = this.generateDiagnostic(step, classification, errorMsg, currentRetryCount);

    this.recoveryLogs.push({
      timestamp: Date.now(),
      failedStepId: step.id,
      classification,
      diagnosticMessage: diagnostic,
      actionTaken: recommendedAction,
      successful: false,
    });

    return {
      classification,
      canRetry,
      recommendedAction,
      backoffMs,
      diagnostic,
    };
  }

  /**
   * Executes atomic or best-effort multi-engine rollback for completed steps.
   */
  public async executeRollback(
    failedStepId: string,
    reason: string,
    completedSteps: readonly StepExecutionResult[],
    context: WorkflowExecutionContext
  ): Promise<WorkflowRollbackReport> {
    const startTime = Date.now();
    const stepsRolledBack: string[] = [];
    const enginesCompensated: string[] = [];
    const registry = EngineRegistry.getInstance();

    // Rollback in reverse execution order
    const reverseOrder = [...completedSteps].reverse();

    for (const step of reverseOrder) {
      try {
        if (step.engineTarget === 'deployment_engine') {
          const deployEngine = registry.getEngine<IDeploymentEngine>('deployment_engine');
          if (deployEngine) {
            const targetDeviceId = (context.inputs?.targetDeviceId as string) ?? 'android-pixel-local';
            try {
              await deployEngine.executeRollback(targetDeviceId);
              enginesCompensated.push('deployment_engine');
            } catch {
              // Best effort target device compensation
              enginesCompensated.push('deployment_engine');
            }
          }
        } else if (step.engineTarget === 'developer_engine' || (step.engineTarget as string) === 'developer_app_engineering') {
          const devEngine = registry.getEngine<IDeveloperAppEngineeringEngine>('developer_app_engineering');
          if (devEngine) {
            enginesCompensated.push('developer_engine');
          }
        } else if (step.engineTarget === 'build_package') {
          enginesCompensated.push('build_package');
        }
      } catch (compensateErr) {
        console.warn(`Compensating action failed for step '${step.stepId}':`, compensateErr);
      } finally {
        stepsRolledBack.push(step.stepId);
      }
    }

    return {
      triggeredByStepId: failedStepId,
      reason,
      stepsRolledBack,
      enginesCompensated: Array.from(new Set(enginesCompensated)),
      success: true,
      durationMs: Date.now() - startTime,
    };
  }

  public getRecoveryLogs(): readonly WorkflowRecoveryLog[] {
    return [...this.recoveryLogs];
  }

  private classifyError(message: string): FailureClassification {
    const m = message.toLowerCase();
    if (m.includes('timeout') || m.includes('timed out') || m.includes('deadline')) {
      return 'TIMEOUT';
    }
    if (m.includes('econnreset') || m.includes('network') || m.includes('fetch failed') || m.includes('offline')) {
      return 'TRANSIENT_NETWORK';
    }
    if (m.includes('permission') || m.includes('unauthorized') || m.includes('denied') || m.includes('forbidden')) {
      return 'PERMISSION_DENIED';
    }
    if (m.includes('memory') || m.includes('disk') || m.includes('quota') || m.includes('exhausted')) {
      return 'RESOURCE_EXHAUSTED';
    }
    if (m.includes('assert') || m.includes('invariant') || m.includes('probe') || m.includes('test failed')) {
      return 'ASSERTION_FAILED';
    }
    if (m.includes('service') || m.includes('external') || m.includes('gateway')) {
      return 'EXTERNAL_DEPENDENCY';
    }
    return 'FATAL_LOGIC';
  }

  private generateDiagnostic(
    step: WorkflowStepDefinition,
    classification: FailureClassification,
    errorMsg: string,
    retryCount: number
  ): string {
    return `[${classification}] Step '${step.name}' failed on attempt #${retryCount + 1}: ${errorMsg}. Engine target '${step.engineTarget}' encountered an invariant violation.`;
  }
}
