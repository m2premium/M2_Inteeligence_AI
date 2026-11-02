/**
 * M2 Intelligence AI - Layer 10: Automation & Workflow Engine Contracts
 * Phase 10 Architecture Specification
 *
 * CORE LIFECYCLE:
 * REQUEST
 *  -> UNDERSTAND
 *  -> PLAN
 *  -> VALIDATE
 *  -> AUTHORIZE
 *  -> EXECUTE
 *  -> MONITOR
 *  -> VERIFY
 *  -> COMPLETE
 * OR
 *  -> RECOVER -> ROLLBACK -> REPORT
 */

import type { IEngine } from './engine.js';
import type { AutomationWorkflow, AutomationExecutionLog } from './layers.js';

// ============================================================================
// 1. Core Lifecycle & Execution States
// ============================================================================

export type WorkflowLifecycleStage =
  | 'REQUEST'
  | 'UNDERSTAND'
  | 'PLAN'
  | 'VALIDATE'
  | 'AUTHORIZE'
  | 'EXECUTE'
  | 'MONITOR'
  | 'VERIFY'
  | 'COMPLETE'
  | 'RECOVER'
  | 'ROLLBACK'
  | 'REPORT';

export type WorkflowExecutionStatus =
  | 'queued'
  | 'running'
  | 'waiting-for-approval'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'rolled-back';

export type StepExecutionStatus =
  | 'pending'
  | 'evaluating_condition'
  | 'waiting_authorization'
  | 'running'
  | 'verifying'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'retrying'
  | 'rolled_back';

export type WorkflowRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type EngineTargetIdentifier =
  | 'ai_core'
  | 'neural_engine'
  | 'agent_engine'
  | 'knowledge_engine'
  | 'memory_engine'
  | 'tool_engine'
  | 'developer_engine'
  | 'build_package'
  | 'deployment_engine'
  | 'permissions_engine'
  | 'automation_engine'
  | 'custom';

// ============================================================================
// 2. Workflow Step & Definition Schemas
// ============================================================================

export interface StepRetryPolicy {
  readonly maxRetries: number;
  readonly backoffMs: number;
  readonly backoffMultiplier?: number;
  readonly retryableErrorCodes?: readonly string[];
}

export interface StepVerificationProbe {
  readonly probeName: string;
  readonly expectedOutputKeys?: readonly string[];
  readonly conditionExpression?: string;
  readonly timeoutMs?: number;
}

export interface StepCondition {
  readonly field: string;
  readonly operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_truthy' | 'is_falsy';
  readonly value?: unknown;
}

export interface WorkflowStepDefinition {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly engineTarget: EngineTargetIdentifier;
  readonly action: string;
  readonly dependsOn?: readonly string[];
  readonly condition?: StepCondition;
  readonly parameters?: Record<string, unknown>;
  readonly inputMappings?: Record<string, string>; // e.g. { "appPath": "$ctx.steps.intake.output.path" }
  readonly timeoutMs?: number;
  readonly retryPolicy?: StepRetryPolicy;
  readonly riskLevel: WorkflowRiskLevel;
  readonly requiresApproval?: boolean;
  readonly canRunInParallel?: boolean;
  readonly compensatingAction?: string; // Rollback action if later step fails
  readonly verificationProbe?: StepVerificationProbe;
}

export interface WorkflowDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly schemaVersion: string; // e.g. "1.0"
  readonly trigger: 'manual' | 'event' | 'cron' | 'natural_language' | 'queued';
  readonly tags?: readonly string[];
  readonly steps: readonly WorkflowStepDefinition[];
  readonly variables?: Record<string, unknown>;
  readonly rollbackStrategy?: 'atomic' | 'best_effort' | 'manual_only' | 'none';
  readonly createdAt: number;
  readonly updatedAt: number;
}

// ============================================================================
// 3. Workflow Planning & Analysis
// ============================================================================

export interface WorkflowPlan {
  readonly planId: string;
  readonly workflowId: string;
  readonly resolvedExecutionOrder: readonly (readonly string[])[]; // Batches of steps (can be parallelized within each batch)
  readonly estimatedDurationMs: number;
  readonly riskAssessment: {
    readonly highestRiskLevel: WorkflowRiskLevel;
    readonly approvalCheckpointsRequired: number;
    readonly privilegedActions: readonly string[];
  };
  readonly neuralOptimization?: {
    readonly reasoning: string;
    readonly recommendedParallelization: readonly string[];
    readonly suggestedFallbacks: readonly string[];
  };
  readonly isValid: boolean;
  readonly validationErrors: readonly string[];
}

// ============================================================================
// 4. Execution Context, Progress & Reporting
// ============================================================================

export interface WorkflowExecutionContext {
  readonly workflowId: string;
  readonly executionId: string;
  inputs: Record<string, unknown>;
  variables: Record<string, unknown>;
  stepOutputs: Record<string, unknown>;
  stepErrors: Record<string, { code: string; message: string; timestamp: number }>;
  stageMetrics: Record<string, { durationMs: number; startedAt: number; finishedAt?: number }>;
}

export interface StepExecutionResult {
  readonly stepId: string;
  readonly name: string;
  readonly engineTarget: EngineTargetIdentifier;
  readonly action: string;
  readonly status: StepExecutionStatus;
  readonly durationMs: number;
  readonly startedAt: number;
  readonly completedAt?: number;
  readonly output?: unknown;
  readonly error?: string;
  readonly retryCount: number;
  readonly verificationPassed: boolean;
  readonly compensated: boolean;
}

export interface WorkflowProgress {
  readonly executionId: string;
  readonly workflowId: string;
  readonly workflowName: string;
  readonly currentStage: WorkflowLifecycleStage;
  readonly status: WorkflowExecutionStatus;
  readonly percentComplete: number;
  readonly totalSteps: number;
  readonly completedSteps: number;
  readonly failedSteps: number;
  readonly runningStepIds: readonly string[];
  readonly waitingApprovalStepId?: string;
  readonly currentMessage: string;
  readonly startedAt: number;
  readonly updatedAt: number;
}

export interface WorkflowExecutionReport {
  readonly executionId: string;
  readonly workflowId: string;
  readonly workflowName: string;
  readonly status: WorkflowExecutionStatus;
  readonly finalLifecycleStage: WorkflowLifecycleStage;
  readonly startedAt: number;
  readonly completedAt: number;
  readonly totalDurationMs: number;
  readonly stagesExecuted: readonly { readonly stage: WorkflowLifecycleStage; readonly durationMs: number; readonly success: boolean }[];
  readonly stepResults: readonly StepExecutionResult[];
  readonly aggregatedResult: Record<string, unknown>;
  readonly recoveryHistory?: readonly WorkflowRecoveryLog[];
  readonly rollbackReport?: WorkflowRollbackReport;
  readonly auditHash: string;
}

// ============================================================================
// 5. Self-Recovery & Rollback
// ============================================================================

export type FailureClassification =
  | 'TRANSIENT_NETWORK'
  | 'RESOURCE_EXHAUSTED'
  | 'PERMISSION_DENIED'
  | 'ASSERTION_FAILED'
  | 'FATAL_LOGIC'
  | 'TIMEOUT'
  | 'EXTERNAL_DEPENDENCY';

export type RecoveryActionType =
  | 'RETRY_STEP'
  | 'FALLBACK_ALTERNATIVE'
  | 'REQUEST_OPERATOR'
  | 'TRIGGER_ROLLBACK'
  | 'FAIL_WORKFLOW';

export interface WorkflowRecoveryLog {
  readonly timestamp: number;
  readonly failedStepId: string;
  readonly classification: FailureClassification;
  readonly diagnosticMessage: string;
  readonly actionTaken: RecoveryActionType;
  readonly successful: boolean;
}

export interface WorkflowRollbackReport {
  readonly triggeredByStepId: string;
  readonly reason: string;
  readonly stepsRolledBack: readonly string[];
  readonly enginesCompensated: readonly string[];
  readonly success: boolean;
  readonly durationMs: number;
}

// ============================================================================
// 6. Approval Checkpoints & Policy Gate
// ============================================================================

export interface ApprovalCheckpoint {
  readonly checkpointId: string;
  readonly executionId: string;
  readonly workflowId: string;
  readonly stepId: string;
  readonly stepName: string;
  readonly riskLevel: WorkflowRiskLevel;
  readonly actionSummary: string;
  readonly privilegedResources: readonly string[];
  readonly requestedAt: number;
  status: 'pending' | 'approved' | 'rejected';
  operatorNote?: string;
  decidedBy?: string;
  decidedAt?: number;
}

// ============================================================================
// 7. Offline Queue, Sync & Background Interface
// ============================================================================

export interface QueuedWorkflowRequest {
  readonly id: string;
  readonly workflowDefinition: WorkflowDefinition;
  readonly inputs: Record<string, unknown>;
  readonly priority: 'low' | 'normal' | 'high' | 'urgent';
  readonly queuedAt: number;
  offlineSyncStatus: 'queued_offline' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  lastAttemptAt?: number;
  error?: string;
}

export interface OfflineSyncSummary {
  readonly totalQueued: number;
  readonly syncedCount: number;
  readonly failedCount: number;
  readonly errors: readonly string[];
}

// ============================================================================
// 8. Cryptographic Audit Trail & Version Migration
// ============================================================================

export interface WorkflowAuditRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly executionId: string;
  readonly workflowId: string;
  readonly stage: WorkflowLifecycleStage;
  readonly eventType: string;
  readonly actor: string;
  readonly status: 'SUCCESS' | 'WARNING' | 'FAILURE' | 'INFO';
  readonly details: Record<string, unknown>;
  readonly rollingHash: string;
}

export interface WorkflowAuditVerification {
  readonly valid: boolean;
  readonly recordCount: number;
  readonly headHash: string;
  readonly brokenIndex?: number;
}

// ============================================================================
// 9. Reusable Templates & Natural Language Translation
// ============================================================================

export interface WorkflowTemplate {
  readonly id: string;
  readonly name: string;
  readonly category: 'application_lifecycle' | 'maintenance' | 'research' | 'devops' | 'recovery';
  readonly description: string;
  readonly definition: WorkflowDefinition;
}

export interface NaturalWorkflowIntent {
  readonly rawQuery: string;
  readonly detectedGoal: string;
  readonly matchingTemplateId?: string;
  readonly suggestedSteps: readonly string[];
  readonly synthesizedDefinition: WorkflowDefinition;
  readonly confidence: number;
}

export interface WorkflowExecutionRequest {
  readonly definition: WorkflowDefinition;
  readonly inputs?: Record<string, unknown>;
  readonly priority?: 'low' | 'normal' | 'high' | 'urgent';
  readonly autoApproveLowRisk?: boolean;
  readonly onProgress?: (progress: WorkflowProgress) => void;
}

// ============================================================================
// 10. Main Layer 10 Automation Engine Contract
// ============================================================================

export interface IAutomationEngine extends IEngine {
  // Phase 1 Backward Compatibility
  registerWorkflow(workflow: AutomationWorkflow): void;
  triggerWorkflow(workflowId: string): Promise<AutomationExecutionLog>;
  getWorkflows(): readonly AutomationWorkflow[];

  // Phase 10 Core Orchestration
  createWorkflow(definition: WorkflowDefinition): Promise<WorkflowDefinition>;
  getWorkflow(workflowId: string): WorkflowDefinition | undefined;
  listWorkflowDefinitions(): readonly WorkflowDefinition[];

  planWorkflow(definition: WorkflowDefinition, inputs?: Record<string, unknown>): Promise<WorkflowPlan>;
  submitWorkflow(request: WorkflowExecutionRequest): Promise<WorkflowExecutionReport>;

  // Execution Control (Pause / Resume / Cancel)
  pauseWorkflow(executionId: string): Promise<boolean>;
  resumeWorkflow(executionId: string): Promise<boolean>;
  cancelWorkflow(executionId: string, reason?: string): Promise<boolean>;

  // Human Approval Gate
  getPendingApprovals(): readonly ApprovalCheckpoint[];
  decideApproval(checkpointId: string, decision: 'approved' | 'rejected', operatorNote?: string): Promise<boolean>;

  // Progress, Reports & History
  getWorkflowProgress(executionId: string): WorkflowProgress | null;
  listExecutionReports(): readonly WorkflowExecutionReport[];
  getExecutionReport(executionId: string): WorkflowExecutionReport | undefined;

  // Offline Queue & Sync
  queueOfflineWorkflow(request: QueuedWorkflowRequest): Promise<string>;
  getOfflineQueue(): readonly QueuedWorkflowRequest[];
  syncOfflineQueue(): Promise<OfflineSyncSummary>;

  // Audit Trail
  getAuditTrail(): readonly WorkflowAuditRecord[];
  verifyAuditTrailIntegrity(): WorkflowAuditVerification;

  // Templates
  getTemplates(): readonly WorkflowTemplate[];
  instantiateTemplate(templateId: string, overrides?: Partial<WorkflowDefinition>): WorkflowDefinition;

  // Natural Language Intent -> Background Workflow
  executeNaturalLanguageWorkflow(query: string, context?: Record<string, unknown>): Promise<WorkflowExecutionReport>;
  parseNaturalLanguageIntent(query: string): Promise<NaturalWorkflowIntent>;

  // UPDATE / UPGRADE & Migration
  migrateWorkflowDefinition(rawDefinition: Record<string, unknown>): WorkflowDefinition;
}
