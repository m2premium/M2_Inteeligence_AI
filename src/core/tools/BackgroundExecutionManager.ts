/**
 * M2 Intelligence AI - Layer 06: Background Execution Manager & State Machine
 * Handles asynchronous execution queue, event subscriptions, cancellation signals,
 * live progress reporting, and user authorization gates.
 */

import type {
  BackgroundTaskEvent,
  BackgroundTaskListener,
  IBackgroundExecutionManager,
  IToolAdapter,
  ToolExecutionRecord,
} from '../contracts/tools.js';
import { ToolParameterValidator } from './ToolParameterValidator.js';
import { ToolVerificationEngine } from './ToolVerificationEngine.js';
import { ToolErrorRecoveryManager } from './ToolErrorRecoveryManager.js';
import { ToolAuditLogger } from './ToolAuditLogger.js';
import type { IPermissionsPolicyEngine } from '../contracts/layers.js';

export class BackgroundExecutionManager implements IBackgroundExecutionManager {
  private readonly tasks: Map<string, ToolExecutionRecord> = new Map();
  private readonly abortControllers: Map<string, AbortController> = new Map();
  private readonly pendingApprovals: Map<
    string,
    { adapter: IToolAdapter; params: Record<string, unknown>; callerId: string }
  > = new Map();
  private readonly listeners: Set<BackgroundTaskListener> = new Set();

  private isOnlineStatus: boolean = true;
  private readonly verifier: ToolVerificationEngine;
  private readonly recoveryManager: ToolErrorRecoveryManager;
  private readonly auditLogger: ToolAuditLogger;
  private permissionsEngine?: IPermissionsPolicyEngine;

  constructor(auditLogger: ToolAuditLogger) {
    this.auditLogger = auditLogger;
    this.verifier = new ToolVerificationEngine();
    this.recoveryManager = new ToolErrorRecoveryManager();
  }

  public setPermissionsEngine(permissionsEngine: IPermissionsPolicyEngine): void {
    this.permissionsEngine = permissionsEngine;
  }

  public setOnline(isOnline: boolean): void {
    this.isOnlineStatus = isOnline;
  }

  public isOnline(): boolean {
    return this.isOnlineStatus;
  }

  public subscribe(listener: BackgroundTaskListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(event: BackgroundTaskEvent, record: ToolExecutionRecord): void {
    for (const listener of this.listeners) {
      try {
        listener(event, record);
      } catch (err) {
        console.error('Error in background task listener:', err);
      }
    }
  }

  public getTask(executionId: string): ToolExecutionRecord | undefined {
    return this.tasks.get(executionId);
  }

  public listTasks(): readonly ToolExecutionRecord[] {
    return Array.from(this.tasks.values()).reverse();
  }

  public async cancelTask(executionId: string, reason = 'User requested cancellation'): Promise<boolean> {
    const task = this.tasks.get(executionId);
    if (!task) return false;

    if (task.status === 'completed' || task.status === 'failed' || task.status === 'cancelled') {
      return false;
    }

    const controller = this.abortControllers.get(executionId);
    if (controller) {
      controller.abort();
      this.abortControllers.delete(executionId);
    }

    this.pendingApprovals.delete(executionId);

    const updatedTask: ToolExecutionRecord = {
      ...task,
      status: 'cancelled',
      endTime: Date.now(),
      durationMs: Date.now() - task.startTime,
      progressMessage: `Task cancelled: ${reason}`,
      auditTrail: [...task.auditTrail, `CANCELLED: ${reason}`],
      error: {
        code: 'CANCELLED',
        message: reason,
        retryable: false,
      },
    };

    this.tasks.set(executionId, updatedTask);
    this.auditLogger.logExecution(updatedTask);
    this.notify('task_cancelled', updatedTask);
    return true;
  }

  public async enqueueTask(
    adapter: IToolAdapter,
    params: Record<string, unknown>,
    callerId = 'system'
  ): Promise<ToolExecutionRecord> {
    const executionId = `exec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const meta = adapter.metadata;
    const startTime = Date.now();

    // 1. Initial Queued State
    const initialRecord: ToolExecutionRecord = {
      executionId,
      toolName: meta.name,
      category: meta.category,
      status: 'queued',
      parameters: params,
      riskLevel: meta.riskLevel,
      permissionCheck: {
        permitted: false,
        reason: 'Pending permission check',
        requiredUserApproval: meta.riskLevel === 'critical' || meta.riskLevel === 'high',
      },
      startTime,
      retryCount: 0,
      auditTrail: [`QUEUED: Task ${executionId} enqueued for tool '${meta.name}' by '${callerId}'`],
      progressPct: 0,
      progressMessage: 'Enqueued in execution queue',
    };

    this.tasks.set(executionId, initialRecord);
    this.notify('task_queued', initialRecord);

    // 2. Offline Check
    if (meta.onlineRequirement === 'online_only' && !this.isOnlineStatus) {
      const offlineRecord: ToolExecutionRecord = {
        ...initialRecord,
        status: 'failed',
        endTime: Date.now(),
        durationMs: Date.now() - startTime,
        progressMessage: 'Failed: Network is offline and tool requires online connectivity',
        error: {
          code: 'NETWORK_OFFLINE',
          message: `Tool '${meta.name}' requires online connectivity, but the engine is currently offline.`,
          retryable: true,
          suggestedRecovery: 'Switch system to online mode or use an offline-capable tool.',
        },
        auditTrail: [...initialRecord.auditTrail, 'BLOCKED: Offline requirement unmet'],
      };
      this.tasks.set(executionId, offlineRecord);
      this.auditLogger.logExecution(offlineRecord);
      this.notify('task_failed', offlineRecord);
      return offlineRecord;
    }

    // 3. Parameter Validation
    const validation = ToolParameterValidator.validate(meta.parameters, params);
    if (!validation.valid) {
      const invalidRecord: ToolExecutionRecord = {
        ...initialRecord,
        status: 'failed',
        endTime: Date.now(),
        durationMs: Date.now() - startTime,
        progressMessage: `Validation failed: ${validation.errors.join('; ')}`,
        error: {
          code: 'PARAMETER_VALIDATION_FAILED',
          message: validation.errors.join('; '),
          retryable: false,
        },
        auditTrail: [...initialRecord.auditTrail, `VALIDATION_ERROR: ${validation.errors.join('; ')}`],
      };
      this.tasks.set(executionId, invalidRecord);
      this.auditLogger.logExecution(invalidRecord);
      this.notify('task_failed', invalidRecord);
      return invalidRecord;
    }

    const sanitizedParams = validation.sanitizedParams;

    // 4. Permissions & Policy Check
    let permissionPermitted = true;
    let permissionReason = 'Default permit for safe operation.';
    let policyRuleId: string | undefined;

    if (this.permissionsEngine) {
      const evalResult = this.permissionsEngine.evaluate('tool:execute', meta.id, {
        riskLevel: meta.riskLevel,
        callerId,
        params: sanitizedParams,
      });
      permissionPermitted = evalResult.permitted;
      permissionReason = evalResult.reason;
      policyRuleId = evalResult.matchedRuleId;
    }

    if (!permissionPermitted) {
      const deniedRecord: ToolExecutionRecord = {
        ...initialRecord,
        status: 'failed',
        endTime: Date.now(),
        durationMs: Date.now() - startTime,
        permissionCheck: {
          permitted: false,
          reason: permissionReason,
          requiredUserApproval: false,
          policyRuleId,
        },
        progressMessage: `Permission denied: ${permissionReason}`,
        error: {
          code: 'PERMISSION_DENIED',
          message: permissionReason,
          retryable: false,
        },
        auditTrail: [...initialRecord.auditTrail, `PERMISSION_DENIED: ${permissionReason}`],
      };
      this.tasks.set(executionId, deniedRecord);
      this.auditLogger.logExecution(deniedRecord);
      this.notify('task_failed', deniedRecord);
      return deniedRecord;
    }

    // 5. Critical / High Risk: Require User Approval Gate
    const requiresExplicitApproval = meta.riskLevel === 'critical' || (meta.riskLevel === 'high' && callerId !== 'operator_explicit');

    if (requiresExplicitApproval) {
      const awaitingRecord: ToolExecutionRecord = {
        ...initialRecord,
        status: 'awaiting_permission',
        permissionCheck: {
          permitted: false,
          reason: `Action carries ${meta.riskLevel.toUpperCase()} risk. Explicit operator authorization required.`,
          requiredUserApproval: true,
          policyRuleId,
        },
        progressPct: 15,
        progressMessage: `Awaiting explicit operator authorization (${meta.riskLevel.toUpperCase()} risk)`,
        auditTrail: [
          ...initialRecord.auditTrail,
          `APPROVAL_GATE: Gated pending user approval due to ${meta.riskLevel} risk`,
        ],
      };

      this.tasks.set(executionId, awaitingRecord);
      this.pendingApprovals.set(executionId, { adapter, params: sanitizedParams, callerId });
      this.notify('task_awaiting_approval', awaitingRecord);
      return awaitingRecord;
    }

    // 6. Spawn Background Execution Job
    return this.executeJob(executionId, adapter, sanitizedParams, callerId, {
      permitted: true,
      reason: permissionReason,
      requiredUserApproval: false,
      policyRuleId,
    });
  }

  public async approveGatedTask(executionId: string, approvedBy: string): Promise<ToolExecutionRecord> {
    const pending = this.pendingApprovals.get(executionId);
    const task = this.tasks.get(executionId);

    if (!pending || !task) {
      throw new Error(`No pending approval task found with id '${executionId}'.`);
    }

    this.pendingApprovals.delete(executionId);

    const permissionCheck = {
      permitted: true,
      reason: `Operator authorization granted by '${approvedBy}'.`,
      requiredUserApproval: true,
      approvedByUser: true,
      approvedBy,
    };

    return this.executeJob(
      executionId,
      pending.adapter,
      pending.params,
      pending.callerId,
      permissionCheck
    );
  }

  private async executeJob(
    executionId: string,
    adapter: IToolAdapter,
    params: Record<string, unknown>,
    callerId: string,
    permissionCheck: any
  ): Promise<ToolExecutionRecord> {
    const meta = adapter.metadata;
    const controller = new AbortController();
    this.abortControllers.set(executionId, controller);

    let currentRecord: ToolExecutionRecord = {
      ...this.tasks.get(executionId)!,
      status: 'executing',
      permissionCheck,
      progressPct: 20,
      progressMessage: `Executing adapter '${meta.name}'...`,
      auditTrail: [
        ...(this.tasks.get(executionId)?.auditTrail || []),
        `EXECUTING: Adapter invoked with verified permissions`,
      ],
    };

    this.tasks.set(executionId, currentRecord);
    this.notify('task_progress', currentRecord);

    const context = {
      executionId,
      callerId,
      isOnline: this.isOnlineStatus,
      signal: controller.signal,
      emitProgress: (pct: number, message: string) => {
        const existing = this.tasks.get(executionId);
        if (existing && existing.status === 'executing') {
          const updated: ToolExecutionRecord = {
            ...existing,
            progressPct: pct,
            progressMessage: message,
          };
          this.tasks.set(executionId, updated);
          this.notify('task_progress', updated);
        }
      },
    };

    // Execute through error recovery manager (with retry and timeout)
    const { output, retryCount, error } = await this.recoveryManager.executeWithResilience(
      adapter,
      params,
      context
    );

    this.abortControllers.delete(executionId);

    // If execution failed
    if (!output.success || error) {
      const failedRecord: ToolExecutionRecord = {
        ...currentRecord,
        status: 'failed',
        endTime: Date.now(),
        durationMs: Date.now() - currentRecord.startTime,
        rawOutput: output.data,
        retryCount,
        progressPct: 100,
        progressMessage: `Execution failed: ${error?.message || output.message}`,
        error: error || {
          code: 'ADAPTER_CRASH',
          message: output.message || 'Adapter execution failed',
          retryable: false,
        },
        auditTrail: [
          ...currentRecord.auditTrail,
          `FAILED: ${error?.message || output.message} (retries: ${retryCount})`,
        ],
      };

      this.tasks.set(executionId, failedRecord);
      this.auditLogger.logExecution(failedRecord);
      this.notify('task_failed', failedRecord);
      return failedRecord;
    }

    // Step: Post-Execution Verification
    currentRecord = {
      ...currentRecord,
      status: 'verifying',
      rawOutput: output.data,
      progressPct: 85,
      progressMessage: 'Verifying execution result invariants...',
      auditTrail: [...currentRecord.auditTrail, 'VERIFYING: Invariants and post-condition checks'],
    };
    this.tasks.set(executionId, currentRecord);
    this.notify('task_progress', currentRecord);

    const verification = await this.verifier.verifyResult(adapter, params, output);

    if (!verification.verified) {
      const verifFailedRecord: ToolExecutionRecord = {
        ...currentRecord,
        status: 'failed',
        endTime: Date.now(),
        durationMs: Date.now() - currentRecord.startTime,
        verification,
        progressPct: 100,
        progressMessage: `Verification failed: ${verification.checkDetails.join('; ')}`,
        error: {
          code: 'VERIFICATION_FAILED',
          message: 'Output failed invariant validation check.',
          details: verification.checkDetails,
          retryable: false,
        },
        auditTrail: [
          ...currentRecord.auditTrail,
          `VERIFICATION_FAILED: ${verification.checkDetails.join('; ')}`,
        ],
      };

      this.tasks.set(executionId, verifFailedRecord);
      this.auditLogger.logExecution(verifFailedRecord);
      this.notify('task_failed', verifFailedRecord);
      return verifFailedRecord;
    }

    // Successfully Completed and Verified!
    const completedRecord: ToolExecutionRecord = {
      ...currentRecord,
      status: 'completed',
      endTime: Date.now(),
      durationMs: Date.now() - currentRecord.startTime,
      rawOutput: output.data,
      verifiedOutput: output.data,
      verification,
      retryCount,
      progressPct: 100,
      progressMessage: 'Execution successfully completed and verified.',
      auditTrail: [
        ...currentRecord.auditTrail,
        `COMPLETED: Verified with ${Math.round(verification.confidence * 100)}% confidence`,
      ],
    };

    this.tasks.set(executionId, completedRecord);
    this.auditLogger.logExecution(completedRecord);
    this.notify('task_completed', completedRecord);
    return completedRecord;
  }
}
