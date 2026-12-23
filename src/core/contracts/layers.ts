/**
 * M2 Intelligence AI - Layer Interfaces & Contracts (Layers 1-17)
 * Strictly defines the stable internal interfaces and boundary APIs
 * for all 17 foundation engines.
 */

import type { IEngine } from './engine.js';
export type {
  ActivationType,
  AgentToolStepTrace,
  AttentionAnalysis,
  AttentionConfig,
  AttentionMask,
  AttentionOutput,
  CompatibilityCheckResult,
  ConfidenceAssessment,
  ContextAllocationResult,
  ContextItem,
  ContextUtilization,
  EmbeddingConfig,
  EmbeddingVector,
  FeedForwardConfig,
  FineTuningConfig,
  FineTuningJobResult,
  GroundingSource,
  IConfidenceEstimator,
  IContextWindowManager,
  IEmbeddingEngine,
  IFeedForwardNetwork,
  IModelAdapter,
  IMultiHeadAttention,
  INeuralCompatibilityRegistry,
  INeuralInferencePipeline,
  INeuralLayerManager,
  INeuralTelemetryDiagnostics,
  IOfflineInferenceEngine,
  IPositionalEncoding,
  IReasoningExecutionAnalyzer,
  ITokenizationPipeline,
  ITrainingExtensibilityContract,
  ITransformerBlock,
  InferenceRequest,
  InferenceResult,
  LayerPassResult,
  LayerStackValidationResult,
  ModelAdapterMetadata,
  ModelAdapterResponse,
  NeuralDiagnosticsReport,
  NeuralLayerDescriptor,
  NeuralModelMetadata,
  OfflineCapabilityReport,
  PositionEncodingType,
  PositionalConfig,
  ReasoningEngineProfile,
  ReasoningTrace,
  SequenceConfidenceReport,
  SpecialTokensMap,
  StageLatencyStats,
  StageTiming,
  StreamChunkUpdate,
  Tensor2D,
  Tensor3D,
  Token,
  TokenConfidence,
  TokenSequence,
  TokenizationConfig,
  TransformerBlockConfig,
  TransformerBlockOutput,
  UncertaintyLevel,
} from './neural.js';
export type {
  ActionRiskLevel,
  ActionSelectionResult,
  AgentAuditRecord,
  AgentConfidenceReport,
  AgentExecutionOptions,
  AgentLifecycleStage,
  AgentSessionRecord,
  AgentTaskState,
  AssembledAgentContext,
  ContextSourceItem,
  DecomposedPlan,
  IAgentAuditLogger,
  IAgentConfidenceEvaluator,
  IAgentEngineV2,
  IAgentMemoryHandoff,
  IAgentSessionManager,
  IContextAssembler,
  IExecutionCoordinator,
  IFailureRecoveryEngine,
  IIntentionParser,
  IResultVerifier,
  ISpecializedAgent,
  ITaskControlHarness,
  ITaskPlanner,
  ITaskProgressTracker,
  IToolActionSelector,
  MemoryHandoffPayload,
  ParsedIntention,
  PlannedStep,
  RecoveryActionPlan,
  RecoveryStrategy,
  SpecializedAgentMetadata,
  StepExecutionInput,
  StepExecutionOutput,
  StepRuntimeState,
  StepStatus,
  StepVerificationResult,
  TaskProgressMetrics,
  TaskStatus,
  ToolActionDescriptor,
  VerificationVerdict,
} from './agent.js';
import type {
  ConfidenceAssessment,
  EmbeddingVector,
  IConfidenceEstimator,
  IContextWindowManager,
  IEmbeddingEngine,
  IFeedForwardNetwork,
  IModelAdapter,
  IMultiHeadAttention,
  INeuralCompatibilityRegistry,
  INeuralInferencePipeline,
  INeuralLayerManager,
  INeuralTelemetryDiagnostics,
  IOfflineInferenceEngine,
  IPositionalEncoding,
  IReasoningExecutionAnalyzer,
  ITokenizationPipeline,
  ITrainingExtensibilityContract,
  InferenceRequest,
  InferenceResult,
  ReasoningTrace,
  TokenSequence,
} from './neural.js';

// ============================================================================
// Layer 01: AI Core
// ============================================================================
export interface ModelRequest {
  readonly prompt: string;
  readonly systemInstruction?: string;
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly modelId?: string;
  readonly stream?: boolean;
  readonly history?: readonly { readonly role: string; readonly content: string }[];
  readonly sharedChatMemory?: string;
  readonly attachments?: readonly import('./multimodal.js').MultimodalAttachment[];
  readonly voiceMode?: boolean;
  readonly modelTier?: 'standard' | 'deep_reasoning' | 'fast_flash';
  readonly reasoningDepth?: 'concise' | 'balanced' | 'comprehensive';
  readonly enableWebGrounding?: boolean;
  readonly enableAdaptiveLearning?: boolean;
  readonly enableAgenticTools?: boolean;
  readonly thinkHarder?: boolean;
  readonly activePlugins?: readonly string[];
  readonly userEmail?: string;
  readonly onToken?: (fullTextSoFar: string) => void;
  readonly onStreamChunk?: (update: import('./neural.js').StreamChunkUpdate) => void;
  readonly abortSignal?: AbortSignal;
}

export interface ModelResponse {
  readonly text: string;
  readonly thinkingContent?: string;
  readonly sources?: readonly import('./neural.js').GroundingSource[];
  readonly toolSteps?: readonly import('./neural.js').AgentToolStepTrace[];
  readonly reasoningProfile?: import('./neural.js').ReasoningEngineProfile;
  readonly modelId: string;
  readonly tokenUsage: {
    readonly promptTokens: number;
    readonly completionTokens: number;
    readonly totalTokens: number;
  };
  readonly finishReason: 'stop' | 'length' | 'tool_call' | 'error';
  readonly latencyMs: number;
}

export interface IModelProvider {
  readonly id: string;
  readonly name: string;
  generate(request: ModelRequest): Promise<ModelResponse>;
}

export interface IAICoreEngine extends IEngine {
  // Phase 2: Model-Agnostic Adapter Orchestration
  registerAdapter(adapter: IModelAdapter): void;
  getAdapters(): readonly IModelAdapter[];
  getActiveAdapter(): IModelAdapter;
  setActiveAdapter(adapterId: string): void;

  // Phase 2: Standardized Intelligence Requests for future engines (Agents, Tools, Knowledge)
  requestNeuralInference(request: InferenceRequest): Promise<InferenceResult>;
  requestEmbeddings(text: string | readonly string[]): Promise<readonly EmbeddingVector[]>;
  analyzeReasoningTrace(trace: ReasoningTrace): {
    readonly explanation: string;
    readonly highlights: readonly string[];
    readonly recommendations: readonly string[];
  };

  // Phase 1 Backward Compatibility
  registerProvider(provider: IModelProvider): void;
  getProviders(): readonly IModelProvider[];
  processPrompt(request: ModelRequest): Promise<ModelResponse>;
  getActiveModelId(): string;
  setActiveModelId(modelId: string): void;
}

// ============================================================================
// Layer 02: Deep Neural Intelligence
// ============================================================================
export interface TensorDimension {
  readonly shape: readonly number[];
  readonly dtype: 'float32' | 'float16' | 'int32';
}

export interface IDeepNeuralIntelligenceEngine extends IEngine {
  // Direct Neural Execution
  tokenize(text: string): TokenSequence;
  embedText(text: string): Promise<EmbeddingVector>;
  computeCosineSimilarity(a: readonly number[], b: readonly number[]): number;
  runInference(request: InferenceRequest): Promise<InferenceResult>;
  assessConfidence(logits: readonly number[]): ConfidenceAssessment;

  // Subsystem Accessors (Shared Neural Intelligence Service)
  getTokenizationPipeline(): ITokenizationPipeline;
  getEmbeddingEngine(): IEmbeddingEngine;
  getPositionalEncoding(): IPositionalEncoding;
  getMultiHeadAttention(): IMultiHeadAttention;
  getFeedForwardNetwork(): IFeedForwardNetwork;
  getLayerManager(): INeuralLayerManager;
  getInferencePipeline(): INeuralInferencePipeline;
  getContextWindowManager(): IContextWindowManager;
  getConfidenceEstimator(): IConfidenceEstimator;
  getReasoningAnalyzer(): IReasoningExecutionAnalyzer;
  getOfflineEngine(): IOfflineInferenceEngine;
  getTelemetryDiagnostics(): INeuralTelemetryDiagnostics;
  getCompatibilityRegistry(): INeuralCompatibilityRegistry;
  getTrainingContract(): ITrainingExtensibilityContract;

  // Architecture Introspection (Phase 1 Baseline)
  inspectNeuralArchitecture(): Promise<{
    readonly architectureType: string;
    readonly parameterCount: string;
    readonly contextWindow: number;
    readonly quantizationsSupported: readonly string[];
  }>;
}

// ============================================================================
// Layer 03: Agent Engine
// ============================================================================
export interface AgentGoal {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly maxSteps: number;
}

export interface AgentStep {
  readonly stepNumber: number;
  readonly thought: string;
  readonly action?: string;
  readonly observation?: string;
  readonly status: 'pending' | 'completed' | 'failed';
}

export interface AgentPlan {
  readonly goalId: string;
  readonly steps: readonly AgentStep[];
  readonly status: 'planning' | 'executing' | 'completed' | 'failed';
  readonly result?: string;
}

import type {
  AgentExecutionOptions,
  AgentTaskState,
  IAgentAuditLogger,
  IAgentConfidenceEvaluator,
  IAgentMemoryHandoff,
  IAgentSessionManager,
  IContextAssembler,
  IFailureRecoveryEngine,
  IIntentionParser,
  IResultVerifier,
  ISpecializedAgent,
  ITaskPlanner,
  ITaskProgressTracker,
  IToolActionSelector,
} from './agent.js';

export interface IAgentEngine extends IEngine {
  // Phase 1 Backward Compatibility
  createGoal(title: string, description: string, maxSteps?: number): AgentGoal;
  executePlan(goal: AgentGoal): Promise<AgentPlan>;
  getActivePlans(): readonly AgentPlan[];
  abortPlan(goalId: string): Promise<boolean>;

  // Phase 3 Controlled Lifecycle Task Execution
  submitTask(prompt: string, options?: AgentExecutionOptions): Promise<AgentTaskState>;
  getTask(taskId: string): AgentTaskState | undefined;
  listTasks(): readonly AgentTaskState[];

  // Phase 3 Interactive Controls
  pauseTask(taskId: string): Promise<boolean>;
  resumeTask(taskId: string): Promise<boolean>;
  cancelTask(taskId: string, reason: string): Promise<boolean>;
  retryStep(taskId: string, stepNumber: number): Promise<boolean>;
  authorizeStep(taskId: string, stepNumber: number, authorizationToken?: string): Promise<boolean>;

  // Phase 3 Subsystem Accessors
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

  // Phase 3 Specialized Agent Extensions
  registerSpecializedAgent(agent: ISpecializedAgent): void;
  listSpecializedAgents(): readonly ISpecializedAgent[];
}

export type {
  CitationRecord,
  ClaimVerificationResult,
  ContradictionDetail,
  DocumentChunk,
  ExtractedFactClaim,
  FactCorroborationGroup,
  HybridSearchResult,
  IAutomationEngineBridge,
  IContradictionDetector,
  ICrossSourceFactComparator,
  IDeploymentEngineBridge,
  IDeveloperEngineBridge,
  IDocumentParser,
  IKnowledgeCache,
  IKnowledgeGraph,
  IKnowledgeIndex,
  IKnowledgeResearchEngine,
  IKnowledgeSyncManager,
  IKnowledgeVersioning,
  ILocalDocumentIngestion,
  IMemoryBridge,
  IPermissionsEngineBridge,
  IResearchSessionManager,
  IResearchSynthesizer,
  IResearchVerifier,
  ISearchProvider,
  ISearchProviderRegistry,
  ISourceConnector,
  ISourceProvenanceTracker,
  IToolEngineBridge,
  InformationVerificationStatus,
  KnowledgeGraphEdge,
  KnowledgeGraphNode,
  KnowledgeIndexRecord,
  KnowledgeVersionSnapshot,
  ParsedDocument,
  ResearchLifecycleStage,
  ResearchSessionState,
  ResearchSessionStatus,
  ResearchStepRecord,
  ResearchSynthesisResult,
  SearchProviderMetadata,
  SearchProviderResponse,
  SearchQuery,
  SearchResultItem,
  SourceCredibilityTier,
  SourceReliabilityScore,
} from './knowledge.js';

// ============================================================================
// Layer 05: Memory Engine & Controlled Self-Learning (Phase 5)
// ============================================================================
export type {
  MemoryTier,
  MemoryVerificationStatus,
  MemoryLifecycleStatus,
  MemorySourceType,
  MemoryProvenance,
  MemoryCorrectionRecord,
  MemoryRiskAssessment,
  MemoryItem,
  LearnedConceptRelation,
  LearnedConcept,
  EpisodicTaskMemory,
  SelfLearningStage,
  SelfLearningInput,
  SelfLearningStageResult,
  ControlledLearningReport,
  MemoryRetrievalQuery,
  MemoryRetrievalResult,
  MemoryConflictDispute,
  MemoryDeduplicationResult,
  MemoryVersionSnapshot,
  MemoryDiff,
  RetentionPolicy,
  ForgetFilter,
  ForgetReport,
  MemoryFeedback,
  FeedbackAdjustmentResult,
  MemoryBackupPayload,
  MemoryMigrationResult,
  IMemoryStorageSubsystem,
  ILearnedConceptManager,
  IMemoryRetrievalEngine,
  IMemoryConflictDetector,
  IControlledSelfLearningPipeline,
  IMemoryVersioningManager,
  IRetentionPolicyManager,
  IFeedbackAssimilationEngine,
  IMemoryBackupSyncManager,
  IAgentEngineMemoryBridge,
  IKnowledgeEngineMemoryBridge,
  IToolEngineMemoryBridge,
  IPermissionsEngineMemoryBridge,
  IMemoryEngine,
} from './memory.js';

// ============================================================================
// Layer 06: Tool & Execution Engine (Phase 6)
// ============================================================================
export type {
  ToolCategory,
  ToolRiskLevel,
  SupportedPlatform,
  OnlineRequirement,
  ToolParameterSchema,
  ParameterValidationResult,
  ToolMetadata,
  ToolExecutionContext,
  ToolAdapterOutput,
  ToolVerificationStatus,
  ToolVerificationResult,
  IToolAdapter,
  ToolErrorCode,
  ToolExecutionError,
  IRecoveryStrategy,
  ToolExecutionStatus,
  ToolPermissionEvaluation,
  ToolExecutionRecord,
  IntelligentToolRequest,
  IntelligentExecutionPlan,
  IntelligentExecutionReport,
  BackgroundTaskEvent,
  BackgroundTaskListener,
  IBackgroundExecutionManager,
  IUniversalToolRegistry,
  IToolAuditLogger,
  IToolNeuralBridge,
  IToolAgentBridge,
  IToolMemoryBridge,
  IToolPermissionsBridge,
  IToolEngine,
} from './tools.js';

export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly parameters: readonly {
    readonly name: string;
    readonly type: 'string' | 'number' | 'boolean' | 'object' | 'array';
    readonly description: string;
    readonly required: boolean;
  }[];
  readonly requiresAuthorization: boolean;
  execute: (args: Record<string, unknown>) => Promise<unknown>;
}

export interface ToolExecutionResult {
  readonly toolName: string;
  readonly success: boolean;
  readonly output: unknown;
  readonly durationMs: number;
  readonly error?: string;
}

// ============================================================================
// Layer 07: Developer / App Engineering Engine (Phase 7)
// ============================================================================
export type {
  SupportedAppPlatform,
  PackageFormat,
  PlatformCapabilityRequirements,
  ProjectSourceFile,
  ProjectPackageInput,
  ManifestMetadata,
  ProjectValidationResult,
  DirectoryNode,
  DependencyAnalysisResult,
  ArchitectureAnalysisResult,
  StaticAnalysisIssue,
  SourceCodeAnalysisResult,
  RuntimeErrorDiagnostic,
  ProjectSandbox,
  ProjectBackupSnapshot,
  RollbackResult,
  FilePatch,
  ProposedChangeSet,
  RefactoringPlan,
  BuildExecutionConfig,
  BuildExecutionReport,
  TestExecutionResult,
  TestOrchestrationReport,
  InvariantVerificationResult,
  DeveloperLifecycleStage,
  DeveloperLifecycleReport,
  UpdateUpgradeRequest,
  UpdateUpgradeReport,
  DeveloperAuditRecord,
  IDeveloperAICoreBridge,
  IDeveloperNeuralBridge,
  IDeveloperAgentBridge,
  IDeveloperKnowledgeBridge,
  IDeveloperMemoryBridge,
  IDeveloperBuildPackageBridge,
  IDeveloperDeploymentBridge,
  IDeveloperAutomationBridge,
  IDeveloperPermissionsBridge,
  IDeveloperErrorRecoveryBridge,
  IDeveloperAppEngineeringEngine,
} from './developer.js';

export interface CodeScaffoldRequest {
  readonly templateName: string;
  readonly targetDirectory: string;
  readonly parameters: Record<string, string>;
}

export interface CodeAnalysisResult {
  readonly syntaxValid: boolean;
  readonly complexityScore: number;
  readonly potentialVulnerabilities: readonly string[];
  readonly suggestions: readonly string[];
}

// ============================================================================
// Layer 08: Build & Package Engine (Phase 8)
// ============================================================================
export type {
  SupportedBuildPlatform,
  PackageOutputFormat,
  BuildProfileType,
  BuildJobStatus,
  BuildLifecycleStage,
  BuildTargetArchitecture,
  BuildProfileConfiguration,
  ToolchainCliTool,
  SigningIdentityInfo,
  PlatformToolchainInfo,
  BuildEnvironmentValidationReport,
  DependencyCheckItem,
  DependencyResolutionReport,
  PreBuildAnalysisReport,
  AdapterValidationResult,
  AdapterCompileResult,
  AdapterPackageResult,
  InstallabilityCheckResult,
  BuildExecutionContext,
  IPlatformBuildAdapter,
  SigningCredentials,
  SigningResult,
  ISigningProvisioningManager,
  ChecksumCollection,
  BuildReproducibilityMetadata,
  BuildArtifactDetail,
  ArtifactVerificationSummary,
  ReleaseRecord,
  BuildLogLevel,
  BuildLogLine,
  IBuildLogStream,
  BuildJobRequest,
  BuildJobProgress,
  BuildLifecycleReport,
  BuildJobEventListener,
  IBuildJobManager,
  BuildAuditRecord,
  IBuildAICoreBridge,
  IBuildNeuralBridge,
  IBuildAgentBridge,
  IBuildKnowledgeBridge,
  IBuildDeveloperBridge,
  IBuildDeploymentBridge,
  IBuildPackageEngine,
} from './build.js';

export interface BuildTargetConfig {
  readonly target: 'web' | 'node-container' | 'wasm' | 'binary';
  readonly optimizationLevel: 'none' | 'basic' | 'advanced';
  readonly generateSourceMaps: boolean;
}

export interface BuildArtifact {
  readonly id: string;
  readonly target: string;
  readonly hash: string;
  readonly sizeBytes: number;
  readonly timestamp: number;
  readonly status: 'success' | 'failed';
}

// ============================================================================
// Layer 09: Deployment Engine (Phase 9)
// ============================================================================
export type {
  DeploymentEnvironmentType,
  SupportedDeploymentPlatform,
  DeviceArchitecture,
  DeviceConnectionState,
  DeviceSecurityFeatures,
  DeviceCapabilityProfile,
  InstalledAppRecord,
  DeploymentTargetDevice,
  DeploymentOperationType,
  DeploymentLifecycleStage,
  DeploymentJobStatus,
  DeploymentArtifactInput,
  ArtifactCompatibilityCheck,
  DeploymentRiskLevel,
  DeploymentPlanRequest,
  DeploymentPlan,
  AuthorizationCredentials,
  DeploymentAuthorization,
  PreDeployBackupSnapshot,
  HealthVerdict,
  HealthCheckProbeResult,
  PostInstallVerificationResult,
  DeploymentRollbackResult,
  CleanupResult,
  DeploymentLogLevel,
  DeploymentLogLine,
  DeploymentAuditRecord,
  DeploymentAuditVerification,
  AdapterDeployResult,
  IPlatformDeploymentAdapter,
  DeploymentJobRequest,
  DeploymentJobProgress,
  DeploymentLifecycleReport,
  IDeploymentAICoreBridge,
  IDeploymentNeuralBridge,
  IDeploymentAgentBridge,
  IDeploymentKnowledgeBridge,
  IDeploymentDeveloperBridge,
  IDeploymentBuildBridge,
  NaturalDeploymentIntent,
  NaturalDeploymentWorkflowResult,
  DeploymentTarget,
  DeploymentResult,
  IDeploymentEngine,
} from './deployment.js';

// ============================================================================
// Layer 10: Automation Engine
// ============================================================================
export interface AutomationWorkflow {
  readonly id: string;
  readonly name: string;
  readonly trigger: 'cron' | 'event' | 'manual';
  readonly steps: readonly string[];
  readonly enabled: boolean;
}

export interface AutomationExecutionLog {
  readonly workflowId: string;
  readonly executedAt: number;
  readonly success: boolean;
  readonly durationMs: number;
}

export type {
  WorkflowLifecycleStage,
  WorkflowExecutionStatus,
  StepExecutionStatus,
  WorkflowRiskLevel,
  EngineTargetIdentifier,
  StepRetryPolicy,
  StepVerificationProbe,
  StepCondition,
  WorkflowStepDefinition,
  WorkflowDefinition,
  WorkflowPlan,
  WorkflowExecutionContext,
  StepExecutionResult,
  WorkflowProgress,
  WorkflowExecutionReport,
  FailureClassification,
  RecoveryActionType,
  WorkflowRecoveryLog,
  WorkflowRollbackReport,
  ApprovalCheckpoint,
  QueuedWorkflowRequest,
  OfflineSyncSummary,
  WorkflowAuditRecord,
  WorkflowAuditVerification,
  WorkflowTemplate,
  NaturalWorkflowIntent,
  WorkflowExecutionRequest,
  IAutomationEngine,
} from './automation.js';

// ============================================================================
// Layer 11: Permissions & Policy Engine
// ============================================================================
export interface PolicyRule {
  readonly id: string;
  readonly action: string;
  readonly resource: string;
  readonly effect: 'permit' | 'deny';
  readonly condition?: string;
}

export interface AuthorizationEvaluation {
  readonly permitted: boolean;
  readonly reason: string;
  readonly matchedRuleId?: string;
}

export * from './security.js';

export interface IPermissionsPolicyEngine extends IEngine {
  registerPolicy(rule: PolicyRule): void;
  evaluate(action: string, resource: string, context?: Record<string, unknown>): AuthorizationEvaluation;
  listPolicies(): readonly PolicyRule[];
  getIdentityManager?(): unknown;
  getSecretsVault?(): unknown;
  getFileSecurityGuard?(): unknown;
  getAgentSecurityGuard?(): unknown;
  getDataPrivacyGuard?(): unknown;
  getNetworkSecurityGuard?(): unknown;
  getAuditLog?(): unknown;
  getSecurityRunner?(): unknown;
}

// ============================================================================
// Layer 12: Verification & Testing Engine
// ============================================================================
export interface TestCaseResult {
  readonly name: string;
  readonly passed: boolean;
  readonly durationMs: number;
  readonly error?: string;
}

export interface TestSuiteReport {
  readonly suiteName: string;
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly timestamp: number;
  readonly results: readonly TestCaseResult[];
}

export interface IVerificationTestingEngine extends IEngine {
  runEngineVerificationSuite(): Promise<TestSuiteReport>;
  runContractInvariants(engineId: string): Promise<boolean>;
  getLatestReport(): TestSuiteReport | undefined;
}

// ============================================================================
// Layer 13: Error & Recovery Engine
// ============================================================================
export interface ErrorIncident {
  readonly id: string;
  readonly engineId: string;
  readonly severity: 'critical' | 'transient' | 'warning';
  readonly errorName: string;
  readonly message: string;
  readonly recovered: boolean;
  readonly strategyUsed?: string;
  readonly timestamp: number;
}

export type {
  ErrorSeverity,
  FailureClassificationType,
  SelfHealingLifecycleStage,
  RecoveryExecutionStatus,
  RecoveryRiskLevel,
  GlobalErrorEvent,
  ErrorClassification,
  ErrorContextBundle,
  RootCauseAnalysisReport,
  RepairStepResult,
  RecoveryExecutionContext,
  RecoveryStrategy as ErrorRecoveryStrategy,
  RepairProposal,
  SandboxTestReport,
  PreFixBackupSnapshot,
  RecoveryExecutionResult,
  ModuleQuarantineRecord,
  ErrorRecoveryAuditRecord,
  ErrorRecoveryAuditVerification,
  VersionCompatibilityMetadata,
  ErrorRecoverySystemHealthOverview,
  IErrorRecoveryEngineV2,
} from './error_recovery.js';

import type { IErrorRecoveryEngineV2 } from './error_recovery.js';
export type IErrorRecoveryEngine = IErrorRecoveryEngineV2;

import type {
  IUpdateUpgradeEngineV2,
  UpdatePlanV2,
  UpdateExecutionResultV2,
} from './update_upgrade.js';

export type UpgradePlan = UpdatePlanV2;
export type UpgradeExecutionResult = UpdateExecutionResultV2;
export type IUpdateUpgradeEngine = IUpdateUpgradeEngineV2;

// ============================================================================
// Layer 15: Version & Migration Manager
// ============================================================================
export interface SchemaMigration {
  readonly version: string;
  readonly description: string;
  up: () => Promise<void>;
  down: () => Promise<void>;
}

export interface IVersionMigrationManager extends IEngine {
  getCurrentVersion(): string;
  registerMigration(migration: SchemaMigration): void;
  getAppliedMigrations(): readonly string[];
  migrateTo(targetVersion: string): Promise<{ readonly success: boolean; readonly appliedSteps: readonly string[] }>;
  rollbackTo(targetVersion: string): Promise<{ readonly success: boolean; readonly revertedSteps: readonly string[] }>;
}

// ============================================================================
// Layer 16: Backup, Restore & Rollback Engine (Phase 14 Enhanced)
// ============================================================================
export interface StateSnapshot {
  readonly id: string;
  readonly label: string;
  readonly version: string;
  readonly checksum: string;
  readonly stateData: Record<string, unknown>;
  readonly createdAt: number;
}

export type {
  BackupScopeType,
  BackupComponentCategory,
  BackupItemRecord,
  BackupOmissionWarning,
  BackupVersionMetadata,
  BackupPackageManifest,
  BackupPackage,
  BackupEncryptionOptions,
  IBackupEncryptionService,
  StorageProviderType,
  StorageCapabilityProfile,
  ExportResult,
  ImportResult,
  IDeviceStorageAdapter,
  ValidationSeverity,
  BackupIntegrityCheckResult,
  BackupCompatibilityCheckResult,
  RestoreRiskLevel,
  ComponentRestorePreview,
  RestorePlan,
  RestoreLifecycleStage,
  RollbackLifecycleStage,
  RestoreCheckpointRecord,
  RestoreExecutionResult,
  RollbackReport,
  JobType,
  JobStatus,
  BackgroundJobProgress,
  BackupHistoryEntry,
  CreateBackupRequest,
  ExportBackupRequest,
  ImportBackupRequest,
  RestoreRequest,
  ISettingsBackupRestoreService,
  IBackupRestoreDisasterRecoveryEngine,
} from './backup_restore.js';

import type { IBackupRestoreDisasterRecoveryEngine } from './backup_restore.js';

export interface IBackupRestoreRollbackEngine extends IBackupRestoreDisasterRecoveryEngine {
  createSnapshot(label: string): Promise<StateSnapshot>;
  restoreSnapshot(snapshotId: string): Promise<{ readonly restored: boolean; readonly snapshot: StateSnapshot }>;
  listSnapshots(): readonly StateSnapshot[];
  verifySnapshotIntegrity(snapshotId: string): Promise<boolean>;
  deleteSnapshot(snapshotId: string): Promise<boolean>;
}

// ============================================================================
// Phase 16: Voice & Multimodal Intelligence
// ============================================================================
export type {
  ModalityType,
  MultimodalPipelineStage,
  PackageWorkflowStage,
  ProvenanceSource,
  ProvenanceRecord,
  SecurityScanVerdict,
  SecurityScanReport,
  ImageMetadata,
  DocumentMetadata,
  PackageFileEntry,
  PackageInspectionResult,
  MultimodalAttachment,
  VoiceInputResult,
  SpeechSynthesisOptions,
  AudioSynthesisResult,
  ProcessMultimodalInputRequest,
  MultimodalProcessingProgress,
  MultimodalProcessingResult,
  QueuedMultimodalTask,
  MultimodalSessionContext,
  IMultimodalIntelligenceEngine,
} from './multimodal.js';

import type { MultimodalAttachment, AudioSynthesisResult, ProcessMultimodalInputRequest, MultimodalProcessingProgress } from './multimodal.js';

// ============================================================================
// Layer 17: Chat UI Interface
// ============================================================================
export interface ChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant' | 'system';
  readonly content: string;
  readonly timestamp: number;
  readonly attachments?: readonly MultimodalAttachment[];
  readonly voiceAudioUrl?: string;
  readonly metadata?: {
    readonly engineSource?: string;
    readonly latencyMs?: number;
    readonly tokenUsage?: {
      readonly promptTokens: number;
      readonly completionTokens: number;
      readonly totalTokens: number;
    };
    readonly provenanceChain?: readonly import('./multimodal.js').ProvenanceRecord[];
    readonly pipelineStages?: readonly string[];
    readonly packageInspection?: import('./multimodal.js').PackageInspectionResult;
    readonly neuralReasoning?: string;
    readonly agentPlan?: string;
    readonly orchestrationVerdict?: string;
    readonly verified?: boolean;
    readonly participatingEngines?: readonly string[];
    readonly diagnosticDetails?: string;
    readonly thinkingContent?: string;
    readonly sources?: readonly import('./neural.js').GroundingSource[];
    readonly toolSteps?: readonly import('./neural.js').AgentToolStepTrace[];
    readonly reasoningProfile?: import('./neural.js').ReasoningEngineProfile;
    readonly isThinking?: boolean;
    readonly streaming?: boolean;
    readonly isError?: boolean;
    readonly interrupted?: boolean;
    readonly partialPreserved?: boolean;
    readonly errorNotice?: string;
    readonly retryable?: boolean;
    readonly errorCode?: string;
  };
}

export interface ChatPostOptions {
  readonly voiceMode?: boolean;
  readonly thinkHarder?: boolean;
  readonly enableAgenticTools?: boolean;
  readonly activePlugins?: readonly string[];
}

export interface IChatUIEngine extends IEngine {
  getConversationHistory(): readonly ChatMessage[];
  postUserMessage(
    content: string,
    attachments?: readonly MultimodalAttachment[],
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
  ): Promise<ChatMessage>;
  postAssistantMessage(content: string, metadata?: ChatMessage['metadata'], customId?: string): Promise<ChatMessage>;
  regenerateAssistantMessage?(
    assistantMsgId: string,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
  ): Promise<void>;
  editUserMessageAndResubmit?(
    userMsgId: string,
    newContent: string,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
  ): Promise<void>;
  clearConversation(): Promise<void>;
  subscribeToMessages(callback: (messages: readonly ChatMessage[]) => void): () => void;
  loadConversation?(messages: readonly ChatMessage[]): void;
  upsertMessage?(message: ChatMessage): ChatMessage;
  startAssistantMessage?(id?: string, initialContent?: string, metadata?: ChatMessage['metadata']): ChatMessage;
  updateAssistantMessage?(id: string, chunkOrContent: string, isFullContent?: boolean, metadata?: ChatMessage['metadata']): void;
  finalizeAssistantMessage?(id: string, finalContent?: string, metadata?: ChatMessage['metadata']): void;
}

// ============================================================================
// Phase 17: M2 Visualization & Chart Engine (Layer 19)
// ============================================================================
export type {
  ChartType,
  DataSourceType,
  ExportFormat,
  DataSeriesSpec,
  AxisConfig,
  DiagramNode,
  DiagramEdge,
  RawVisualizationData,
  ValidatedDataColumn,
  DataValidationReport,
  AutoChartRecommendation,
  VisualizationConfig,
  VisualizationSpec,
  DashboardMetricKPI,
  DashboardPanelSpec,
  DashboardSpec,
  GenerateVisualizationRequest,
  ExportVisualizationResult,
  DataSourceDescriptor,
  IVisualizationEngine,
} from './visualization.js';

// ============================================================================
// Phase 17: Universal API Integration Engine (Layer 20)
// ============================================================================
export type {
  ApiProtocol,
  ApiCategory,
  ApiAuthMethod,
  ApiHealthStatus,
  ApiRateLimit,
  ApiEndpointSpec,
  ApiProviderMetadata,
  SecureCredentialRef,
  ApiInvocationRequest,
  ApiInvocationResponse,
  ApiSelectionCriteria,
  ApiSelectionResult,
  ApiAuditRecord,
  QueuedOfflineApiRequest,
  IUniversalAPIEngine,
} from './api_integration.js';

// ============================================================================
// Phase 18: Core Integration & Orchestration (Layer 21)
// ============================================================================
export type {
  PipelineStage,
  OrchestrationTaskStatus,
  StageExecutionRecord,
  OrchestrationRequest,
  OrchestrationResult,
  OrchestrationTask,
  EngineConnectivityNode,
  OrchestrationDiagnostics,
  EndToEndTestCase,
  EndToEndTestMatrixReport,
  ICoreOrchestrationEngine,
} from './orchestration.js';

// ============================================================================
// Phase 21: Performance & Resource Optimization (Layer 22)
// ============================================================================
export type {
  CacheOptions,
  CacheStats,
  IIntelligentCache,
  ResourcePressureLevel,
  DeviceResourceSnapshot,
  IDeviceResourceManager,
  StreamChunkResult,
  IStreamChunker,
  CompressedContext,
  IContextOptimizer,
  IRequestCoalescer,
  OptimizationBenchmarkRecord,
  GlobalPerformanceReport,
  IOptimizationEngine,
} from './optimization.js';

// ============================================================================
// Phase 22: Universal API Discovery & Onboarding Layer (Layer 23)
// ============================================================================
export type {
  ApiDiscoverySourceType,
  ApiRiskClassification,
  ApiPermissionCapability,
  ApiCandidateStatus,
  DiscoveredApiCandidate,
  ApiVerificationReport,
  ApiSecurityEvaluation,
  ApiProviderComparisonItem,
  ApiProviderSelectionReport,
  ApiPermissionRequest,
  ApiPermissionDecision,
  ApiCredentialConfig,
  OnboardingTestStepName,
  OnboardingTestStepResult,
  ApiOnboardingTestReport,
  ApiReverificationResult,
  SharedM2Consumer,
  FullOnboardingRequest,
  FullOnboardingPipelineResult,
  ApiDiscoveryQuery,
  IUniversalApiDiscoveryEngine,
} from './api_discovery.js';



