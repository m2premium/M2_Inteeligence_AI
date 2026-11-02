/**
 * M2 Intelligence AI - Layer 06: Tool & Execution Engine Contracts (Phase 6)
 *
 * Defines the complete secure, modular execution architecture:
 * - Universal Tool Registry with rich capability metadata
 * - Standard Tool Adapter interface with independent post-execution verification
 * - Domain adapters: device, filesystem, web/search, database, code/dev, build, deployment, communication, automation
 * - Execution state manager, background queue, timeout, retry, cancellation
 * - Permissions & policy enforcement with user approval for high/critical actions
 * - Error classification, recovery hooks, audit logging, and offline detection
 * - Intelligent Core Flow: Request -> Understanding -> Neural Analysis -> Plan -> Selection -> Permission -> Execution -> Verification -> Result
 */

import type { IEngine } from './engine.js';

// ============================================================================
// 1. Tool Categories, Risk Levels & Platform Metadata
// ============================================================================

export type ToolCategory =
  | 'device'
  | 'filesystem'
  | 'web_search'
  | 'database'
  | 'code_dev'
  | 'build_package'
  | 'deployment'
  | 'communication'
  | 'automation'
  | 'utility';

export type ToolRiskLevel =
  | 'read_only'
  | 'low'
  | 'moderate'
  | 'high'
  | 'critical';

export type SupportedPlatform =
  | 'browser'
  | 'node'
  | 'container'
  | 'all';

export type OnlineRequirement =
  | 'online_only'
  | 'offline_capable'
  | 'local_only';

// ============================================================================
// 2. Parameter Schema & Validation
// ============================================================================

export interface ToolParameterSchema {
  readonly name: string;
  readonly type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  readonly description: string;
  readonly required: boolean;
  readonly default?: unknown;
  readonly enum?: readonly (string | number)[];
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
}

export interface ParameterValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly sanitizedParams: Record<string, unknown>;
}

// ============================================================================
// 3. Tool Discovery & Capability Metadata
// ============================================================================

export interface ToolMetadata {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly category: ToolCategory;
  readonly description: string;
  readonly capabilities: readonly string[];
  readonly riskLevel: ToolRiskLevel;
  readonly requiredPermissions: readonly string[];
  readonly parameters: readonly ToolParameterSchema[];
  readonly supportedPlatforms: readonly SupportedPlatform[];
  readonly onlineRequirement: OnlineRequirement;
  readonly timeoutMs?: number;
  readonly maxRetries?: number;
  readonly deprecated?: boolean;
  readonly deprecationReason?: string;
  readonly authorOrProvider?: string;
}

// ============================================================================
// 4. Execution Context & Output
// ============================================================================

export interface ToolExecutionContext {
  readonly executionId: string;
  readonly callerId: string;
  readonly isOnline: boolean;
  readonly signal?: AbortSignal;
  readonly emitProgress?: (pct: number, message: string) => void;
  readonly metadata?: Record<string, unknown>;
}

export interface ToolAdapterOutput {
  readonly success: boolean;
  readonly data: unknown;
  readonly message?: string;
  readonly metadata?: Record<string, unknown>;
}

// ============================================================================
// 5. Verification Invariant & Result
// ============================================================================

export type ToolVerificationStatus =
  | 'VERIFIED'
  | 'FAILED_VERIFICATION'
  | 'SKIPPED';

export interface ToolVerificationResult {
  readonly verified: boolean;
  readonly status: ToolVerificationStatus;
  readonly confidence: number;
  readonly checkDetails: readonly string[];
  readonly verifiedAt: number;
}

// ============================================================================
// 6. Standard Tool Adapter Interface
// ============================================================================

export interface IToolAdapter {
  readonly metadata: ToolMetadata;
  validate(args: Record<string, unknown>): ParameterValidationResult;
  execute(args: Record<string, unknown>, context: ToolExecutionContext): Promise<ToolAdapterOutput>;
  verify(output: ToolAdapterOutput, args: Record<string, unknown>): Promise<ToolVerificationResult>;
  abort?(executionId: string): Promise<boolean>;
}

// ============================================================================
// 7. Tool Error Classification & Recovery Hooks
// ============================================================================

export type ToolErrorCode =
  | 'PERMISSION_DENIED'
  | 'USER_APPROVAL_REJECTED'
  | 'PARAMETER_VALIDATION_FAILED'
  | 'EXECUTION_TIMEOUT'
  | 'NETWORK_OFFLINE'
  | 'RESOURCE_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'VERIFICATION_FAILED'
  | 'ADAPTER_CRASH'
  | 'CANCELLED'
  | 'UNKNOWN_ERROR';

export interface ToolExecutionError {
  readonly code: ToolErrorCode;
  readonly message: string;
  readonly details?: unknown;
  readonly retryable: boolean;
  readonly suggestedRecovery?: string;
}

export interface IRecoveryStrategy {
  canHandle(error: ToolExecutionError): boolean;
  handle(
    error: ToolExecutionError,
    adapter: IToolAdapter,
    params: Record<string, unknown>,
    context: ToolExecutionContext
  ): Promise<ToolAdapterOutput | null>;
}

// ============================================================================
// 8. Execution State & Audit Trail
// ============================================================================

export type ToolExecutionStatus =
  | 'queued'
  | 'analyzing'
  | 'awaiting_permission'
  | 'executing'
  | 'verifying'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed_out';

export interface ToolPermissionEvaluation {
  readonly permitted: boolean;
  readonly reason: string;
  readonly requiredUserApproval: boolean;
  readonly approvedByUser?: boolean;
  readonly approvedBy?: string;
  readonly policyRuleId?: string;
}

export interface ToolExecutionRecord {
  readonly executionId: string;
  readonly toolName: string;
  readonly category: ToolCategory;
  readonly status: ToolExecutionStatus;
  readonly parameters: Record<string, unknown>;
  readonly rawOutput?: unknown;
  readonly verifiedOutput?: unknown;
  readonly verification?: ToolVerificationResult;
  readonly riskLevel: ToolRiskLevel;
  readonly permissionCheck: ToolPermissionEvaluation;
  readonly startTime: number;
  readonly endTime?: number;
  readonly durationMs?: number;
  readonly retryCount: number;
  readonly error?: ToolExecutionError;
  readonly auditTrail: readonly string[];
  readonly progressPct: number;
  readonly progressMessage: string;
}

// ============================================================================
// 9. Intelligent Core Flow Pipeline
// ============================================================================

export interface IntelligentToolRequest {
  readonly userRequest: string;
  readonly callerId?: string;
  readonly preferredToolId?: string;
  readonly explicitParameters?: Record<string, unknown>;
  readonly requiresVerification?: boolean;
  readonly allowBackground?: boolean;
}

export interface IntelligentExecutionPlan {
  readonly intentionAnalysis: string;
  readonly selectedToolId: string;
  readonly toolCategory: ToolCategory;
  readonly riskAssessment: ToolRiskLevel;
  readonly parameters: Record<string, unknown>;
  readonly confidenceScore: number;
  readonly rationale: string;
}

export interface IntelligentExecutionReport {
  readonly requestId: string;
  readonly userRequest: string;
  readonly understanding: string;
  readonly neuralAnalysis: {
    readonly confidence: number;
    readonly recommendedTool: string;
    readonly alternativeTools: readonly string[];
  };
  readonly plan: IntelligentExecutionPlan;
  readonly permissionEvaluation: ToolPermissionEvaluation;
  readonly executionRecord?: ToolExecutionRecord;
  readonly finalStatus: 'completed' | 'failed' | 'awaiting_approval' | 'cancelled';
  readonly output: unknown;
  readonly verified: boolean;
  readonly verificationDetails: readonly string[];
  readonly totalDurationMs: number;
  readonly executionTimestamp: number;
}

// ============================================================================
// 10. Background Task Execution Architecture
// ============================================================================

export type BackgroundTaskEvent =
  | 'task_queued'
  | 'task_progress'
  | 'task_awaiting_approval'
  | 'task_completed'
  | 'task_failed'
  | 'task_cancelled';

export interface BackgroundTaskListener {
  (event: BackgroundTaskEvent, record: ToolExecutionRecord): void;
}

export interface IBackgroundExecutionManager {
  enqueueTask(
    adapter: IToolAdapter,
    params: Record<string, unknown>,
    callerId?: string
  ): Promise<ToolExecutionRecord>;
  getTask(executionId: string): ToolExecutionRecord | undefined;
  listTasks(): readonly ToolExecutionRecord[];
  cancelTask(executionId: string, reason?: string): Promise<boolean>;
  approveGatedTask(executionId: string, approvedBy: string): Promise<ToolExecutionRecord>;
  subscribe(listener: BackgroundTaskListener): () => void;
}

// ============================================================================
// 11. Universal Tool Registry Interface
// ============================================================================

export interface IUniversalToolRegistry {
  registerAdapter(adapter: IToolAdapter): void;
  unregisterAdapter(toolId: string): boolean;
  getAdapter(toolIdOrName: string): IToolAdapter | undefined;
  listAdapters(): readonly IToolAdapter[];
  discover(filter?: {
    category?: ToolCategory;
    capability?: string;
    riskLevel?: ToolRiskLevel;
    platform?: SupportedPlatform;
    onlineRequirement?: OnlineRequirement;
  }): readonly IToolAdapter[];
  getToolsMetadata(): readonly ToolMetadata[];
}

// ============================================================================
// 12. Execution Audit Logger Interface
// ============================================================================

export interface IToolAuditLogger {
  logExecution(record: ToolExecutionRecord): void;
  getLog(executionId: string): ToolExecutionRecord | undefined;
  listLogs(filter?: {
    toolName?: string;
    status?: ToolExecutionStatus;
    category?: ToolCategory;
    limit?: number;
  }): readonly ToolExecutionRecord[];
  verifyIntegrity(): { readonly valid: boolean; readonly count: number; readonly checksum: string };
  clear(): void;
}

// ============================================================================
// 13. Engine Bridges
// ============================================================================

export interface IToolNeuralBridge {
  analyzeToolIntent(
    prompt: string,
    availableTools: readonly ToolMetadata[]
  ): Promise<{
    selectedToolName: string;
    confidence: number;
    extractedParameters: Record<string, unknown>;
    rationale: string;
  }>;
}

export interface IToolAgentBridge {
  dispatchAgentStep(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<{ success: boolean; result: unknown; verified: boolean }>;
}

export interface IToolMemoryBridge {
  recordExecutionOutcome(
    toolName: string,
    success: boolean,
    durationMs: number,
    verified: boolean
  ): void;
}

export interface IToolPermissionsBridge {
  checkToolPermission(
    tool: ToolMetadata,
    callerId: string,
    context?: Record<string, unknown>
  ): ToolPermissionEvaluation;
}

// ============================================================================
// 14. Phase 6 Unified Layer 06 Tool & Execution Engine
// ============================================================================

export interface IToolEngine extends IEngine {
  // --- Phase 1 Backward Compatibility ---
  registerTool(tool: {
    name: string;
    description: string;
    parameters: readonly { name: string; type: string; description: string; required: boolean }[];
    requiresAuthorization: boolean;
    execute: (args: Record<string, unknown>) => Promise<unknown>;
  }): void;
  getTools(): readonly {
    name: string;
    description: string;
    parameters: readonly { name: string; type: string; description: string; required: boolean }[];
    requiresAuthorization: boolean;
    execute: (args: Record<string, unknown>) => Promise<unknown>;
  }[];
  invokeTool(name: string, args: Record<string, unknown>): Promise<{
    toolName: string;
    success: boolean;
    output: unknown;
    durationMs: number;
    error?: string;
  }>;

  // --- Phase 6 Subsystems ---
  getRegistry(): IUniversalToolRegistry;
  getBackgroundManager(): IBackgroundExecutionManager;
  getAuditLogger(): IToolAuditLogger;

  // --- Phase 6 Intelligent Core Flow ---
  executeIntelligent(request: IntelligentToolRequest): Promise<IntelligentExecutionReport>;
  executeAdapter(
    toolId: string,
    params: Record<string, unknown>,
    callerId?: string
  ): Promise<ToolExecutionRecord>;

  // --- Online / Offline Control ---
  isOnline(): boolean;
  setOnline(online: boolean): void;

  // --- Bridges ---
  getNeuralBridge(): IToolNeuralBridge;
  getAgentBridge(): IToolAgentBridge;
  getMemoryBridge(): IToolMemoryBridge;
  getPermissionsBridge(): IToolPermissionsBridge;
}
