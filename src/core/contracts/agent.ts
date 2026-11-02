/**
 * M2 Intelligence AI - Layer 03: Agent Engine Contracts & Types (Phase 3)
 * Defines the complete controlled agent lifecycle:
 * UNDERSTAND -> CONTEXT -> PLAN -> PERMISSION -> EXECUTE -> VERIFY -> RESULT -> AUDIT
 */

import type { IEngine } from './engine.js';
import type { ConfidenceAssessment } from './neural.js';

// ============================================================================
// 1. Agent Lifecycle State Machine
// ============================================================================

export type AgentLifecycleStage =
  | 'UNDERSTAND'
  | 'CONTEXT'
  | 'PLAN'
  | 'PERMISSION'
  | 'EXECUTE'
  | 'VERIFY'
  | 'RESULT'
  | 'AUDIT';

export type TaskStatus =
  | 'DRAFT'
  | 'UNDERSTANDING'
  | 'CONTEXT_ASSEMBLY'
  | 'PLANNING'
  | 'AWAITING_PERMISSION'
  | 'EXECUTING'
  | 'VERIFYING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMED_OUT';

export type StepStatus =
  | 'PENDING'
  | 'AWAITING_AUTHORIZATION'
  | 'IN_PROGRESS'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'SKIPPED'
  | 'ROLLED_BACK';

export type ActionRiskLevel =
  | 'read_only'
  | 'low'
  | 'moderate'
  | 'high'
  | 'critical';

// ============================================================================
// 2. Request & Intention Parsing
// ============================================================================

export interface ParsedIntention {
  readonly intentionId: string;
  readonly rawPrompt: string;
  readonly primaryGoal: string;
  readonly domainCategory: 'general' | 'research' | 'code' | 'automation' | 'governance';
  readonly constraints: readonly string[];
  readonly requiredCapabilities: readonly string[];
  readonly targetEntities: readonly string[];
  readonly estimatedComplexity: 'trivial' | 'moderate' | 'complex' | 'critical';
  readonly confidenceScore: number;
  readonly parsedAt: number;
}

export interface IIntentionParser {
  parseIntention(rawPrompt: string): Promise<ParsedIntention>;
}

// ============================================================================
// 3. Context Assembly & Working Context
// ============================================================================

export interface ContextSourceItem {
  readonly sourceId: string;
  readonly sourceType: 'user_directive' | 'session_history' | 'memory_reference' | 'system_policy';
  readonly content: string;
  readonly tokenCount: number;
  readonly priority: number;
}

export interface AssembledAgentContext {
  readonly contextId: string;
  readonly items: readonly ContextSourceItem[];
  readonly totalTokens: number;
  readonly tokenBudgetLimit: number;
  readonly budgetUtilizationPct: number;
  readonly isWithinBudget: boolean;
  readonly assembledAt: number;
}

export interface IContextAssembler {
  assembleContext(
    intention: ParsedIntention,
    sessionHistory?: readonly string[]
  ): Promise<AssembledAgentContext>;
}

// ============================================================================
// 4. Task Decomposition & Planning
// ============================================================================

export interface PlannedStep {
  readonly stepNumber: number;
  readonly stepId: string;
  readonly title: string;
  readonly description: string;
  readonly toolName: string;
  readonly actionParameters: Record<string, unknown>;
  readonly preconditions: readonly string[];
  readonly expectedOutcome: string;
  readonly riskLevel: ActionRiskLevel;
  readonly requiresAuthorization: boolean;
  readonly maxRetries: number;
  readonly timeoutMs: number;
  readonly fallbackStepId?: string;
}

export interface DecomposedPlan {
  readonly planId: string;
  readonly intentionId: string;
  readonly goalTitle: string;
  readonly steps: readonly PlannedStep[];
  readonly estimatedTotalDurationMs: number;
  readonly planConfidence: number;
  readonly createdAt: number;
}

export interface ITaskPlanner {
  createPlan(
    intention: ParsedIntention,
    context: AssembledAgentContext
  ): Promise<DecomposedPlan>;
}

// ============================================================================
// 5. Tool & Action Selection
// ============================================================================

export interface ToolActionDescriptor {
  readonly toolName: string;
  readonly category: string;
  readonly description: string;
  readonly parameterSchema: Record<string, string>;
  readonly riskLevel: ActionRiskLevel;
  readonly requiresAuthorization: boolean;
  readonly requiredPermissions: readonly string[];
}

export interface ActionSelectionResult {
  readonly selectedTool: ToolActionDescriptor;
  readonly boundParameters: Record<string, unknown>;
  readonly validationPassed: boolean;
  readonly validationErrors: readonly string[];
  readonly requiresHumanApproval: boolean;
  readonly riskAssessment: ActionRiskLevel;
}

export interface IToolActionSelector {
  registerToolDescriptor(tool: ToolActionDescriptor): void;
  getRegisteredTools(): readonly ToolActionDescriptor[];
  selectToolAction(step: PlannedStep): ActionSelectionResult;
}

// ============================================================================
// 6. Step Execution & Verification
// ============================================================================

export interface StepExecutionInput {
  readonly taskId: string;
  readonly step: PlannedStep;
  readonly context: AssembledAgentContext;
  readonly authorizationToken?: string;
}

export interface StepExecutionOutput {
  readonly stepId: string;
  readonly stepNumber: number;
  readonly rawResult: unknown;
  readonly executionDurationMs: number;
  readonly error?: string;
  readonly stdoutLogs: readonly string[];
  readonly executedAt: number;
}

export type VerificationVerdict =
  | 'VERIFIED_SUCCESS'
  | 'VERIFIED_FAILURE'
  | 'UNCERTAIN'
  | 'REQUIRES_MANUAL_AUDIT';

export interface StepVerificationResult {
  readonly stepId: string;
  readonly verdict: VerificationVerdict;
  readonly verified: boolean;
  readonly confidenceScore: number;
  readonly criteriaChecked: readonly { readonly criterion: string; readonly met: boolean }[];
  readonly explanation: string;
  readonly verifiedAt: number;
}

export interface IResultVerifier {
  verifyStepOutcome(
    step: PlannedStep,
    output: StepExecutionOutput
  ): Promise<StepVerificationResult>;
}

// ============================================================================
// 7. Multi-Step Task State & Progress Tracking
// ============================================================================

export interface StepRuntimeState {
  readonly step: PlannedStep;
  status: StepStatus;
  authorizationGranted: boolean;
  authorizationToken?: string;
  output?: StepExecutionOutput;
  verification?: StepVerificationResult;
  retryCount: number;
  startedAt?: number;
  completedAt?: number;
  error?: string;
}

export interface AgentTaskState {
  readonly taskId: string;
  readonly sessionId: string;
  readonly intention: ParsedIntention;
  readonly plan: DecomposedPlan;
  readonly context: AssembledAgentContext;
  currentStage: AgentLifecycleStage;
  status: TaskStatus;
  currentStepIndex: number;
  stepStates: StepRuntimeState[];
  overallConfidence: number;
  pausedAt?: number;
  completedAt?: number;
  failureReason?: string;
  cancellationReason?: string;
  readonly createdAt: number;
  lastUpdatedAt: number;
}

export interface TaskProgressMetrics {
  readonly taskId: string;
  readonly currentStage: AgentLifecycleStage;
  readonly status: TaskStatus;
  readonly totalSteps: number;
  readonly completedSteps: number;
  readonly failedSteps: number;
  readonly pendingSteps: number;
  readonly percentComplete: number;
  readonly activeStepTitle?: string;
  readonly elapsedDurationMs: number;
  readonly estimatedRemainingDurationMs: number;
}

export interface ITaskProgressTracker {
  getProgressMetrics(task: AgentTaskState): TaskProgressMetrics;
}

// ============================================================================
// 8. Task Control Harness (Pause, Resume, Cancel, Retry, Timeout)
// ============================================================================

export interface ITaskControlHarness {
  pauseTask(taskId: string): Promise<boolean>;
  resumeTask(taskId: string): Promise<boolean>;
  cancelTask(taskId: string, reason: string): Promise<boolean>;
  retryStep(taskId: string, stepNumber: number): Promise<boolean>;
  grantStepAuthorization(
    taskId: string,
    stepNumber: number,
    authorizationToken: string
  ): Promise<boolean>;
}

export interface IExecutionCoordinator {
  startNewTask(
    prompt: string,
    sessionId: string,
    options?: AgentExecutionOptions,
    specializedAgent?: ISpecializedAgent
  ): Promise<AgentTaskState>;
  runExecutionLoop(
    task: AgentTaskState,
    options?: AgentExecutionOptions,
    specializedAgent?: ISpecializedAgent
  ): Promise<void>;
  resumeTask(task: AgentTaskState): Promise<boolean>;
  pauseTask(task: AgentTaskState): Promise<boolean>;
  cancelTask(task: AgentTaskState, reason: string): Promise<boolean>;
  retryStep(task: AgentTaskState, stepNumber: number): Promise<boolean>;
  grantStepAuthorization(
    task: AgentTaskState,
    stepNumber: number,
    authorizationToken: string
  ): Promise<boolean>;
}

// ============================================================================
// 9. Confidence & Uncertainty Evaluator
// ============================================================================

export interface AgentConfidenceReport {
  readonly overallCertaintyIndex: number; // 0.0 - 1.0
  readonly intentionConfidence: number;
  readonly planFeasibilityConfidence: number;
  readonly executionConfidence: number;
  readonly verificationConfidence: number;
  readonly isUncertaintyTriggered: boolean;
  readonly uncertaintyLevel: 'LOW_UNCERTAINTY' | 'MODERATE_UNCERTAINTY' | 'HIGH_UNCERTAINTY';
  readonly recommendations: readonly string[];
}

export interface IAgentConfidenceEvaluator {
  evaluateTaskConfidence(task: AgentTaskState): AgentConfidenceReport;
}

// ============================================================================
// 10. Agent Session & Memory Handoff
// ============================================================================

export interface AgentSessionRecord {
  readonly sessionId: string;
  readonly sessionName: string;
  readonly activeTaskId?: string;
  readonly historicalTaskIds: readonly string[];
  readonly createdAt: number;
  lastActiveAt: number;
}

export interface MemoryHandoffPayload {
  readonly sessionId: string;
  readonly taskId: string;
  readonly intentionSummary: string;
  readonly finalizedFacts: readonly string[];
  readonly keyDecisions: readonly string[];
  readonly toolArtifacts: Record<string, unknown>;
  readonly exportedAt: number;
}

export interface IAgentMemoryHandoff {
  exportMemoryHandoff(task: AgentTaskState): MemoryHandoffPayload;
}

export interface IAgentSessionManager {
  createSession(name?: string): AgentSessionRecord;
  getSession(sessionId: string): AgentSessionRecord | undefined;
  listSessions(): readonly AgentSessionRecord[];
  attachTaskToSession(sessionId: string, taskId: string): void;
}

// ============================================================================
// 11. Failure Recovery Engine
// ============================================================================

export type RecoveryStrategy =
  | 'RETRY_WITH_BACKOFF'
  | 'EXECUTE_FALLBACK_STEP'
  | 'DEGRADE_GRACEFULLY'
  | 'HALT_FOR_HUMAN_INTERVENTION'
  | 'ABORT_WITH_CLEANUP';

export interface RecoveryActionPlan {
  readonly stepId: string;
  readonly error: string;
  readonly strategy: RecoveryStrategy;
  readonly retryDelayMs: number;
  readonly fallbackStepId?: string;
  readonly explanation: string;
}

export interface IFailureRecoveryEngine {
  determineRecoveryAction(
    task: AgentTaskState,
    failedStep: StepRuntimeState
  ): RecoveryActionPlan;
}

// ============================================================================
// 12. Audit Logging & Cryptographic Integrity
// ============================================================================

export interface AgentAuditRecord {
  readonly recordId: string;
  readonly sequenceNumber: number;
  readonly taskId: string;
  readonly stage: AgentLifecycleStage;
  readonly eventType: string;
  readonly actor: string;
  readonly payloadHash: string;
  readonly previousRecordHash: string;
  readonly recordHash: string;
  readonly timestamp: number;
  readonly details: Record<string, unknown>;
}

export interface IAgentAuditLogger {
  logEvent(
    taskId: string,
    stage: AgentLifecycleStage,
    eventType: string,
    details: Record<string, unknown>
  ): AgentAuditRecord;
  getAuditTrail(taskId: string): readonly AgentAuditRecord[];
  verifyAuditIntegrity(taskId: string): { readonly valid: boolean; readonly brokenIndex?: number };
}

// ============================================================================
// 13. Specialized Agent Extension Interface
// ============================================================================

export interface SpecializedAgentMetadata {
  readonly agentRole: string;
  readonly displayName: string;
  readonly description: string;
  readonly supportedDomains: readonly string[];
  readonly defaultRiskThreshold: ActionRiskLevel;
  readonly customTools: readonly string[];
}

export interface ISpecializedAgent {
  readonly metadata: SpecializedAgentMetadata;
  enrichIntention?(intention: ParsedIntention): Promise<ParsedIntention>;
  customizePlan?(plan: DecomposedPlan): Promise<DecomposedPlan>;
  preExecutionValidate?(step: PlannedStep): Promise<boolean>;
}

// ============================================================================
// 14. Primary Agent Engine Interface (Layer 03)
// ============================================================================

export interface AgentExecutionOptions {
  readonly maxSteps?: number;
  readonly autoApproveReadOnly?: boolean;
  readonly executionTimeoutMs?: number;
  readonly stepTimeoutMs?: number;
  readonly specializedAgentRole?: string;
}

export interface IAgentEngineV2 extends IEngine {
  // Controlled Lifecycle Execution
  submitTask(prompt: string, options?: AgentExecutionOptions): Promise<AgentTaskState>;
  getTask(taskId: string): AgentTaskState | undefined;
  listTasks(): readonly AgentTaskState[];

  // Interactive Lifecycle Controls
  pauseTask(taskId: string): Promise<boolean>;
  resumeTask(taskId: string): Promise<boolean>;
  cancelTask(taskId: string, reason: string): Promise<boolean>;
  retryStep(taskId: string, stepNumber: number): Promise<boolean>;
  authorizeStep(taskId: string, stepNumber: number, authorizationToken?: string): Promise<boolean>;

  // Subsystem Accessors
  getIntentionParser(): IIntentionParser;
  getContextAssembler(): IContextAssembler;
  getTaskPlanner(): ITaskPlanner;
  getToolActionSelector(): IToolActionSelector;
  getResultVerifier(): IResultVerifier;
  getConfidenceEvaluator(): IAgentConfidenceEvaluator;
  getSessionManager(): IAgentSessionManager;
  getMemoryHandoff(): IAgentMemoryHandoff;
  getFailureRecoveryEngine(): IFailureRecoveryEngine;
  getAuditLogger(): IAgentAuditLogger;
  getProgressTracker(): ITaskProgressTracker;

  // Specialized Agent Extension Registry
  registerSpecializedAgent(agent: ISpecializedAgent): void;
  listSpecializedAgents(): readonly ISpecializedAgent[];
}
