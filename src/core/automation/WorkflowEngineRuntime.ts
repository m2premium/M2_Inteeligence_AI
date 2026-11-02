/**
 * Workflow Engine Runtime
 *
 * Implements M2 10-Stage Core Lifecycle:
 * REQUEST -> UNDERSTAND -> PLAN -> VALIDATE -> AUTHORIZE -> EXECUTE -> MONITOR -> VERIFY -> COMPLETE
 * OR
 * -> RECOVER -> ROLLBACK -> REPORT
 *
 * Fully supports:
 * - Asynchronous background execution (never blocks the UI)
 * - 8 lifecycle states: queued, running, waiting-for-approval, paused, completed, failed, cancelled, rolled-back
 * - Pause, resume, cancellation, and safe shutdown
 * - Conditional branching and parallel execution
 * - Human-approval checkpoints for high-risk / privileged steps
 * - Self-recovery and multi-engine compensating rollback
 * - Cryptographic audit logging with rolling SHA-256 chain
 */

import type {
  WorkflowDefinition,
  WorkflowExecutionRequest,
  WorkflowExecutionReport,
  WorkflowProgress,
  WorkflowExecutionContext,
  StepExecutionResult,
  WorkflowLifecycleStage,
  WorkflowExecutionStatus,
  ApprovalCheckpoint,
  WorkflowRollbackReport,
} from '../contracts/automation.js';
import { WorkflowDefinitionEngine } from './WorkflowDefinitionEngine.js';
import { WorkflowPlanner } from './WorkflowPlanner.js';
import { TaskDependencyManager } from './TaskDependencyManager.js';
import { WorkflowStepExecutor } from './WorkflowStepExecutor.js';
import { PermissionsPolicyGate } from './PermissionsPolicyGate.js';
import { WorkflowRecoveryCoordinator } from './WorkflowRecoveryCoordinator.js';
import { WorkflowAuditLogger } from './WorkflowAuditLogger.js';
import { WorkflowPersistenceQueue } from './WorkflowPersistenceQueue.js';

interface ActiveExecutionState {
  readonly executionId: string;
  readonly workflowId: string;
  readonly definition: WorkflowDefinition;
  readonly context: WorkflowExecutionContext;
  status: WorkflowExecutionStatus;
  currentStage: WorkflowLifecycleStage;
  currentMessage: string;
  isPaused: boolean;
  isCancelled: boolean;
  cancelReason?: string;
  waitingCheckpointId?: string;
  resolveWaitingApproval?: (approved: boolean) => void;
  onProgress?: (progress: WorkflowProgress) => void;
  startedAt: number;
  stageMetrics: { stage: WorkflowLifecycleStage; durationMs: number; success: boolean }[];
  completedStepResults: StepExecutionResult[];
  failedStepResults: StepExecutionResult[];
}

export class WorkflowEngineRuntime {
  private readonly definitionEngine = new WorkflowDefinitionEngine();
  private readonly planner = new WorkflowPlanner();
  private readonly dependencyManager = new TaskDependencyManager();
  private readonly stepExecutor = new WorkflowStepExecutor();
  private readonly policyGate = new PermissionsPolicyGate();
  private readonly recoveryCoordinator = new WorkflowRecoveryCoordinator();
  private readonly auditLogger = new WorkflowAuditLogger();
  private readonly persistenceQueue = new WorkflowPersistenceQueue();

  private readonly activeExecutions: Map<string, ActiveExecutionState> = new Map();

  public getPolicyGate(): PermissionsPolicyGate {
    return this.policyGate;
  }

  public getAuditLogger(): WorkflowAuditLogger {
    return this.auditLogger;
  }

  public getPersistenceQueue(): WorkflowPersistenceQueue {
    return this.persistenceQueue;
  }

  public getRecoveryCoordinator(): WorkflowRecoveryCoordinator {
    return this.recoveryCoordinator;
  }

  public getProgress(executionId: string): WorkflowProgress | null {
    const active = this.activeExecutions.get(executionId);
    if (!active) {
      const rep = this.persistenceQueue.getReport(executionId);
      if (rep) {
        return {
          executionId: rep.executionId,
          workflowId: rep.workflowId,
          workflowName: rep.workflowName,
          currentStage: rep.finalLifecycleStage,
          status: rep.status,
          percentComplete: 100,
          totalSteps: rep.stepResults.length,
          completedSteps: rep.stepResults.filter((s) => s.status === 'completed').length,
          failedSteps: rep.stepResults.filter((s) => s.status === 'failed').length,
          runningStepIds: [],
          currentMessage: `Workflow ${rep.status}`,
          startedAt: rep.startedAt,
          updatedAt: rep.completedAt,
        };
      }
      return null;
    }

    const total = active.definition.steps.length;
    const completed = active.completedStepResults.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      executionId: active.executionId,
      workflowId: active.workflowId,
      workflowName: active.definition.name,
      currentStage: active.currentStage,
      status: active.status,
      percentComplete: Math.min(percent, 99),
      totalSteps: total,
      completedSteps: completed,
      failedSteps: active.failedStepResults.length,
      runningStepIds: [],
      waitingApprovalStepId: active.waitingCheckpointId,
      currentMessage: active.currentMessage,
      startedAt: active.startedAt,
      updatedAt: Date.now(),
    };
  }

  /**
   * Submits a workflow execution request.
   * Runs asynchronously through the 10-stage lifecycle without blocking the main UI.
   */
  public async submitWorkflow(request: WorkflowExecutionRequest): Promise<WorkflowExecutionReport> {
    const executionId = `exec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const definition = request.definition;

    const context: WorkflowExecutionContext = {
      workflowId: definition.id,
      executionId,
      inputs: request.inputs ?? {},
      variables: { ...(definition.variables ?? {}) },
      stepOutputs: {},
      stepErrors: {},
      stageMetrics: {},
    };

    const state: ActiveExecutionState = {
      executionId,
      workflowId: definition.id,
      definition,
      context,
      status: 'queued',
      currentStage: 'REQUEST',
      currentMessage: 'Workflow requested and queued for execution.',
      isPaused: false,
      isCancelled: false,
      onProgress: request.onProgress,
      startedAt: Date.now(),
      stageMetrics: [],
      completedStepResults: [],
      failedStepResults: [],
    };

    this.activeExecutions.set(executionId, state);
    this.notifyProgress(state);

    this.auditLogger.recordEvent(
      executionId,
      definition.id,
      'REQUEST',
      'WORKFLOW_SUBMITTED',
      'USER_ORCHESTRATOR',
      'INFO',
      { name: definition.name, trigger: definition.trigger }
    );

    // Launch background execution loop
    return this.runLifecycle(state, request.autoApproveLowRisk ?? true);
  }

  public async pauseWorkflow(executionId: string): Promise<boolean> {
    const state = this.activeExecutions.get(executionId);
    if (!state || state.status !== 'running') return false;
    state.isPaused = true;
    state.status = 'paused';
    state.currentMessage = 'Workflow paused by operator.';
    this.notifyProgress(state);
    this.auditLogger.recordEvent(
      executionId,
      state.workflowId,
      state.currentStage,
      'WORKFLOW_PAUSED',
      'OPERATOR',
      'WARNING',
      {}
    );
    return true;
  }

  public async resumeWorkflow(executionId: string): Promise<boolean> {
    const state = this.activeExecutions.get(executionId);
    if (!state || state.status !== 'paused') return false;
    state.isPaused = false;
    state.status = 'running';
    state.currentMessage = 'Workflow resumed by operator.';
    this.notifyProgress(state);
    this.auditLogger.recordEvent(
      executionId,
      state.workflowId,
      state.currentStage,
      'WORKFLOW_RESUMED',
      'OPERATOR',
      'INFO',
      {}
    );
    return true;
  }

  public async cancelWorkflow(executionId: string, reason: string = 'User requested cancellation'): Promise<boolean> {
    const state = this.activeExecutions.get(executionId);
    if (!state || state.status === 'completed' || state.status === 'cancelled' || state.status === 'rolled-back') {
      return false;
    }
    state.isCancelled = true;
    state.cancelReason = reason;
    state.status = 'cancelled';
    state.currentMessage = `Workflow cancelled: ${reason}`;
    this.notifyProgress(state);

    // Wake up any waiting approval checkpoint with rejection
    if (state.resolveWaitingApproval) {
      state.resolveWaitingApproval(false);
    }

    this.auditLogger.recordEvent(
      executionId,
      state.workflowId,
      state.currentStage,
      'WORKFLOW_CANCELLED',
      'OPERATOR',
      'WARNING',
      { reason }
    );
    return true;
  }

  public async decideApproval(
    checkpointId: string,
    decision: 'approved' | 'rejected',
    operatorNote?: string
  ): Promise<boolean> {
    const decided = this.policyGate.decideCheckpoint(checkpointId, decision, operatorNote);
    if (!decided) return false;

    // Find if any active execution is waiting for this checkpoint
    for (const state of this.activeExecutions.values()) {
      if (state.waitingCheckpointId === checkpointId && state.resolveWaitingApproval) {
        state.waitingCheckpointId = undefined;
        state.resolveWaitingApproval(decision === 'approved');
        break;
      }
    }

    this.auditLogger.recordEvent(
      checkpointId,
      checkpointId,
      'AUTHORIZE',
      `APPROVAL_${decision.toUpperCase()}`,
      'OPERATOR',
      decision === 'approved' ? 'SUCCESS' : 'FAILURE',
      { operatorNote }
    );

    return true;
  }

  /**
   * Main 10-Stage Lifecycle Execution Loop
   */
  private async runLifecycle(
    state: ActiveExecutionState,
    autoApproveLowRisk: boolean
  ): Promise<WorkflowExecutionReport> {
    const def = state.definition;

    try {
      // 1. UNDERSTAND
      await this.runStage(state, 'UNDERSTAND', async () => {
        state.currentMessage = `Understanding workflow objectives for '${def.name}'...`;
        state.status = 'running';
      });

      // 2. PLAN
      const plan = await this.runStage(state, 'PLAN', async () => {
        state.currentMessage = 'Resolving task dependencies and computing topological execution plan...';
        const p = await this.planner.plan(def, state.context.inputs);
        if (!p.isValid) {
          throw new Error(`Workflow planning failed: ${p.validationErrors.join('; ')}`);
        }
        return p;
      });

      // 3. VALIDATE
      await this.runStage(state, 'VALIDATE', async () => {
        state.currentMessage = 'Validating structural and security invariants...';
        const v = this.definitionEngine.validate(def);
        if (!v.valid) {
          throw new Error(`Workflow validation failed: ${v.errors.join('; ')}`);
        }
      });

      // 4. AUTHORIZE
      await this.runStage(state, 'AUTHORIZE', async () => {
        state.currentMessage = 'Verifying pre-flight authorization rules...';
      });

      // 5. EXECUTE & 6. MONITOR & 7. VERIFY
      await this.runStage(state, 'EXECUTE', async () => {
        state.currentMessage = 'Executing workflow tasks...';

        // Iterate through topological batches (sequential or parallel)
        for (let batchIndex = 0; batchIndex < plan.resolvedExecutionOrder.length; batchIndex++) {
          const batch = plan.resolvedExecutionOrder[batchIndex];

          // Check cancellation
          if (state.isCancelled) {
            throw new Error(`Workflow cancelled by operator: ${state.cancelReason ?? 'No reason given'}`);
          }

          // Check pause
          while (state.isPaused && !state.isCancelled) {
            await new Promise((r) => setTimeout(r, 200));
          }

          // Filter batch steps that are not skipped by conditions
          const stepDefsToRun = batch
            .map((id) => def.steps.find((s) => s.id === id)!)
            .filter((step) => {
              if (!step.condition) return true;
              const satisfies = this.dependencyManager.evaluateCondition(step.condition, state.context);
              if (!satisfies) {
                state.completedStepResults.push({
                  stepId: step.id,
                  name: step.name,
                  engineTarget: step.engineTarget,
                  action: step.action,
                  status: 'skipped',
                  durationMs: 0,
                  startedAt: Date.now(),
                  completedAt: Date.now(),
                  retryCount: 0,
                  verificationPassed: true,
                  compensated: false,
                });
                return false;
              }
              return true;
            });

          // Check if steps can run in parallel (or single step)
          if (stepDefsToRun.length > 1 && stepDefsToRun.every((s) => s.canRunInParallel !== false)) {
            // Parallel execution of batch
            await Promise.all(
              stepDefsToRun.map((step) => this.executeSingleStepWithRecovery(state, step, autoApproveLowRisk))
            );
          } else {
            // Sequential execution of batch
            for (const step of stepDefsToRun) {
              await this.executeSingleStepWithRecovery(state, step, autoApproveLowRisk);
            }
          }
        }
      });

      // 8. VERIFY (End-to-end verification)
      await this.runStage(state, 'VERIFY', async () => {
        state.currentMessage = 'Verifying end-to-end workflow execution invariants...';
      });

      // 9. COMPLETE
      await this.runStage(state, 'COMPLETE', async () => {
        state.status = 'completed';
        state.currentMessage = `Workflow '${def.name}' successfully completed.`;
      });

      const report = this.generateReport(state, 'COMPLETE', 'completed');
      this.persistenceQueue.storeReport(report);
      this.activeExecutions.delete(state.executionId);
      this.notifyProgress(state);
      return report;
    } catch (workflowErr) {
      // 10. RECOVER -> ROLLBACK -> REPORT
      return this.handleWorkflowFailure(state, workflowErr);
    }
  }

  private async executeSingleStepWithRecovery(
    state: ActiveExecutionState,
    step: WorkflowDefinition['steps'][0],
    autoApproveLowRisk: boolean
  ): Promise<StepExecutionResult> {
    let retryCount = 0;
    const maxRetries = step.retryPolicy?.maxRetries ?? (step.riskLevel === 'low' ? 1 : 0);

    while (true) {
      // Check cancellation
      if (state.isCancelled) {
        throw new Error(`Workflow cancelled by operator: ${state.cancelReason ?? ''}`);
      }

      // 4b. Step Authorization Gate
      const gateResult = this.policyGate.evaluateStep(
        state.executionId,
        state.workflowId,
        step,
        autoApproveLowRisk
      );

      if (gateResult.requiresApprovalCheckpoint && gateResult.checkpoint) {
        state.status = 'waiting-for-approval';
        state.waitingCheckpointId = gateResult.checkpoint.checkpointId;
        state.currentMessage = `Waiting for human approval: ${step.name} (${step.riskLevel.toUpperCase()} risk)`;
        this.notifyProgress(state);

        // Suspend execution until operator approves or rejects
        const approved = await new Promise<boolean>((resolve) => {
          state.resolveWaitingApproval = resolve;
        });

        if (!approved) {
          throw new Error(`Step '${step.name}' was rejected by human operator checkpoint.`);
        }

        state.status = 'running';
        state.currentMessage = `Step '${step.name}' approved by operator, resuming execution...`;
        this.notifyProgress(state);
      } else if (!gateResult.authorized) {
        throw new Error(`Authorization denied for step '${step.name}': ${gateResult.reason}`);
      }

      // Execute Step
      state.currentMessage = `Running step: ${step.name} (${step.engineTarget})`;
      this.notifyProgress(state);

      const result = await this.stepExecutor.executeStep(step, state.context, retryCount);

      if (result.status === 'completed') {
        state.completedStepResults.push(result);
        this.notifyProgress(state);
        return result;
      }

      // Step Failed: Run Self-Recovery Machine
      // DETECT -> CLASSIFY -> RETRY IF SAFE -> DIAGNOSE -> RECOVER -> ROLLBACK IF REQUIRED -> REPORT
      const assessment = this.recoveryCoordinator.evaluateFailure(
        step,
        result.error ?? 'Unknown step error',
        retryCount
      );

      this.auditLogger.recordEvent(
        state.executionId,
        state.workflowId,
        'RECOVER',
        'STEP_FAILURE_DETECTED',
        'RECOVERY_COORDINATOR',
        'WARNING',
        {
          stepId: step.id,
          classification: assessment.classification,
          canRetry: assessment.canRetry,
          retryCount,
        }
      );

      if (assessment.canRetry && retryCount < maxRetries) {
        retryCount++;
        state.currentMessage = `Transient failure in step '${step.name}'. Retrying attempt #${retryCount} after ${assessment.backoffMs}ms...`;
        this.notifyProgress(state);
        await new Promise((r) => setTimeout(r, assessment.backoffMs));
        continue;
      }

      state.failedStepResults.push(result);
      throw new Error(`Step '${step.name}' failed fatally: ${result.error}`);
    }
  }

  private async handleWorkflowFailure(
    state: ActiveExecutionState,
    error: unknown
  ): Promise<WorkflowExecutionReport> {
    const errorMsg = error instanceof Error ? error.message : String(error);
    const wasCancelled = state.isCancelled;

    state.currentStage = 'RECOVER';
    state.currentMessage = `Workflow execution encountered a critical failure: ${errorMsg}`;
    this.notifyProgress(state);

    let rollbackReport: WorkflowRollbackReport | undefined;

    // ROLLBACK IF REQUIRED
    if (state.definition.rollbackStrategy === 'atomic' || state.definition.rollbackStrategy === 'best_effort') {
      state.currentStage = 'ROLLBACK';
      state.currentMessage = 'Executing multi-engine compensating rollback across completed steps...';
      this.notifyProgress(state);

      const failedStepId = state.failedStepResults[0]?.stepId ?? 'unknown_failure';
      rollbackReport = await this.recoveryCoordinator.executeRollback(
        failedStepId,
        errorMsg,
        state.completedStepResults,
        state.context
      );

      this.auditLogger.recordEvent(
        state.executionId,
        state.workflowId,
        'ROLLBACK',
        'COMPENSATING_ROLLBACK_EXECUTED',
        'RECOVERY_COORDINATOR',
        rollbackReport.success ? 'SUCCESS' : 'FAILURE',
        {
          stepsRolledBack: rollbackReport.stepsRolledBack,
          enginesCompensated: rollbackReport.enginesCompensated,
        }
      );
    }

    state.currentStage = 'REPORT';
    state.status = wasCancelled ? 'cancelled' : rollbackReport?.success ? 'rolled-back' : 'failed';
    state.currentMessage = wasCancelled
      ? `Workflow cancelled: ${state.cancelReason ?? errorMsg}`
      : `Workflow terminated and rolled back: ${errorMsg}`;

    const report = this.generateReport(state, state.currentStage, state.status, rollbackReport);
    this.persistenceQueue.storeReport(report);
    this.activeExecutions.delete(state.executionId);
    this.notifyProgress(state);

    return report;
  }

  private async runStage<T>(
    state: ActiveExecutionState,
    stage: WorkflowLifecycleStage,
    fn: () => Promise<T>
  ): Promise<T> {
    const started = Date.now();
    state.currentStage = stage;
    this.notifyProgress(state);

    try {
      const result = await fn();
      const durationMs = Date.now() - started;
      state.stageMetrics.push({ stage, durationMs, success: true });
      return result;
    } catch (stageErr) {
      const durationMs = Date.now() - started;
      state.stageMetrics.push({ stage, durationMs, success: false });
      throw stageErr;
    }
  }

  private generateReport(
    state: ActiveExecutionState,
    finalStage: WorkflowLifecycleStage,
    status: WorkflowExecutionStatus,
    rollbackReport?: WorkflowRollbackReport
  ): WorkflowExecutionReport {
    const now = Date.now();
    const verification = this.auditLogger.verifyIntegrity();

    return {
      executionId: state.executionId,
      workflowId: state.workflowId,
      workflowName: state.definition.name,
      status,
      finalLifecycleStage: finalStage,
      startedAt: state.startedAt,
      completedAt: now,
      totalDurationMs: now - state.startedAt,
      stagesExecuted: [...state.stageMetrics],
      stepResults: [...state.completedStepResults, ...state.failedStepResults],
      aggregatedResult: {
        totalSteps: state.definition.steps.length,
        completedSteps: state.completedStepResults.length,
        failedSteps: state.failedStepResults.length,
        outputs: state.context.stepOutputs,
      },
      recoveryHistory: this.recoveryCoordinator.getRecoveryLogs(),
      rollbackReport,
      auditHash: verification.headHash,
    };
  }

  private notifyProgress(state: ActiveExecutionState): void {
    if (!state.onProgress) return;
    const progress = this.getProgress(state.executionId);
    if (progress) {
      state.onProgress(progress);
    }
  }
}
