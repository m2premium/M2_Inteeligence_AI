/**
 * M2 Intelligence AI - Phase 18: Core Integration & Orchestration Contracts
 * Defines the unified 12-stage execution pipeline, task lifecycle states,
 * cross-engine provenance, circular dependency detection, and end-to-end test matrix.
 */

import type { IEngine, EngineMetadata, EngineHealthReport } from './engine.js';
import type { MultimodalAttachment } from './multimodal.js';

export type PipelineStage =
  | 'INPUT_INTAKE'
  | 'AI_CORE_ROUTING'
  | 'INTENT_CONTEXT_ASSEMBLY'
  | 'NEURAL_REASONING'
  | 'AGENT_PLANNING'
  | 'POLICY_ENFORCEMENT'
  | 'ENGINE_SELECTION'
  | 'MULTI_ENGINE_EXECUTION'
  | 'INDEPENDENT_VERIFICATION'
  | 'ERROR_RECOVERY_FALLBACK'
  | 'KNOWLEDGE_MEMORY_COMMIT'
  | 'FINAL_RESULT_SYNTHESIS';

export type OrchestrationTaskStatus =
  | 'pending'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'recovered'
  | 'cancelled';

export interface StageExecutionRecord {
  readonly stage: PipelineStage;
  readonly engineId: string;
  readonly status: 'success' | 'warning' | 'failed' | 'skipped';
  readonly durationMs: number;
  readonly summary: string;
  readonly details?: Record<string, unknown>;
  readonly provenanceHash: string;
}

export interface OrchestrationRequest {
  readonly id?: string;
  readonly prompt: string;
  readonly attachments?: readonly MultimodalAttachment[];
  readonly sessionId?: string;
  readonly callerRole?: string;
  readonly userId?: string;
  readonly priority?: 'low' | 'normal' | 'high' | 'critical';
  readonly offlinePermitted?: boolean;
  readonly skipMemoryCommit?: boolean;
  readonly history?: readonly { readonly role: string; readonly content: string }[];
  readonly sharedChatMemory?: string;
  readonly voiceMode?: boolean;
  readonly thinkHarder?: boolean;
  readonly enableAgenticTools?: boolean;
  readonly activePlugins?: readonly string[];
  readonly onToken?: (fullTextSoFar: string) => void;
  readonly onStreamChunk?: (update: import('./neural.js').StreamChunkUpdate) => void;
  readonly abortSignal?: AbortSignal;
}

export interface OrchestrationResult {
  readonly taskId: string;
  readonly prompt: string;
  readonly status: OrchestrationTaskStatus;
  readonly finalOutput: string;
  readonly thinkingContent?: string;
  readonly sources?: readonly import('./neural.js').GroundingSource[];
  readonly toolSteps?: readonly import('./neural.js').AgentToolStepTrace[];
  readonly reasoningProfile?: import('./neural.js').ReasoningEngineProfile;
  readonly primaryEngine: string;
  readonly participatingEngines: readonly string[];
  readonly stagesExecuted: readonly StageExecutionRecord[];
  readonly totalDurationMs: number;
  readonly verified: boolean;
  readonly verificationVerdict: 'VERIFIED' | 'FAILED' | 'CONDITIONAL' | 'UNVERIFIED';
  readonly recoveryTriggered: boolean;
  readonly recoverySummary?: string;
  readonly memoryCommitted: boolean;
  readonly knowledgeIndexed: boolean;
  readonly provenanceChain: readonly string[];
  readonly tokenUsage?: {
    readonly promptTokens: number;
    readonly completionTokens: number;
    readonly totalTokens: number;
  };
  readonly artifacts?: readonly {
    readonly type: 'code' | 'chart' | 'package' | 'table' | 'diagram' | 'deployment';
    readonly data: unknown;
  }[];
}

export interface OrchestrationTask {
  readonly id: string;
  readonly request: OrchestrationRequest;
  status: OrchestrationTaskStatus;
  currentStage: PipelineStage;
  readonly stagesExecuted: StageExecutionRecord[];
  readonly startTime: number;
  endTime?: number;
  error?: string;
  result?: OrchestrationResult;
}

export interface EngineConnectivityNode {
  readonly id: string;
  readonly name: string;
  readonly layer: number;
  readonly status: string;
  readonly healthy: boolean;
  readonly directDependencies: readonly string[];
  readonly activeConnections: readonly string[];
  readonly circularRisk: boolean;
}

export interface OrchestrationDiagnostics {
  readonly timestamp: number;
  readonly totalRegisteredEngines: number;
  readonly allEnginesHealthy: boolean;
  readonly connectivityGraph: readonly EngineConnectivityNode[];
  readonly circularDependenciesDetected: readonly string[][];
  readonly activeTasksCount: number;
  readonly offlineQueueSize: number;
  readonly circuitBreakersTripped: readonly string[];
}

export interface EndToEndTestCase {
  readonly id: string;
  readonly name: string;
  readonly category:
    | 'normal_chat'
    | 'deep_reasoning'
    | 'web_api_research'
    | 'file_doc_analysis'
    | 'image_voice'
    | 'code_generation_repair'
    | 'app_inspection'
    | 'build_package'
    | 'deployment_install'
    | 'automation_workflow'
    | 'memory_knowledge_update'
    | 'backup_restore'
    | 'update_upgrade'
    | 'error_recovery'
    | 'offline_sync';
  readonly description: string;
  readonly enginesTested: readonly string[];
  status: 'passed' | 'failed' | 'running' | 'pending';
  durationMs?: number;
  stagesPassed?: number;
  totalStages?: number;
  details?: string;
  error?: string;
}

export interface EndToEndTestMatrixReport {
  readonly timestamp: number;
  readonly totalTests: number;
  readonly passedTests: number;
  readonly failedTests: number;
  readonly overallSuccess: boolean;
  readonly testCases: readonly EndToEndTestCase[];
  readonly summary: string;
}

export interface ICoreOrchestrationEngine extends IEngine {
  orchestrate(request: OrchestrationRequest): Promise<OrchestrationResult>;
  pauseTask(taskId: string): Promise<boolean>;
  resumeTask(taskId: string): Promise<boolean>;
  cancelTask(taskId: string, reason?: string): Promise<boolean>;
  retryTask(taskId: string): Promise<OrchestrationResult>;
  getTask(taskId: string): OrchestrationTask | undefined;
  listTasks(): readonly OrchestrationTask[];
  runDiagnostics(): Promise<OrchestrationDiagnostics>;
  runEndToEndTestMatrix(): Promise<EndToEndTestMatrixReport>;
  flushOfflineQueue(): Promise<{ readonly succeeded: number; readonly failed: number }>;
}
