/**
 * M2 Intelligence AI - Phase 2: Neural Intelligence Contracts & Specifications
 * Defines standardized, model-agnostic interfaces for all deep neural subsystems.
 */

// ============================================================================
// Tensor & Mathematical Foundations
// ============================================================================

export type DataType = 'float32' | 'float16' | 'int32';

export interface TensorShape {
  readonly dimensions: readonly number[];
  readonly rank: number;
}

export type Tensor1D = readonly number[];
export type Tensor2D = readonly (readonly number[])[];
export type Tensor3D = readonly (readonly (readonly number[])[])[];

export interface TensorDescriptor {
  readonly shape: readonly number[];
  readonly dtype: DataType;
  readonly size: number;
  readonly memoryBytes: number;
}

// ============================================================================
// 3. Tokenization Pipeline Interface
// ============================================================================

export interface Token {
  readonly id: number;
  readonly text: string;
  readonly startOffset: number;
  readonly endOffset: number;
  readonly isSpecial: boolean;
}

export interface TokenSequence {
  readonly tokens: readonly Token[];
  readonly tokenIds: readonly number[];
  readonly originalText: string;
  readonly totalTokens: number;
}

export interface SpecialTokensMap {
  readonly padToken: number;
  readonly unkToken: number;
  readonly bosToken: number;
  readonly eosToken: number;
  readonly sepToken: number;
  readonly maskToken: number;
}

export interface TokenizationConfig {
  readonly vocabSize: number;
  readonly maxSequenceLength: number;
  readonly lowercase: boolean;
  readonly specialTokens: SpecialTokensMap;
}

export interface ITokenizationPipeline {
  encode(text: string): TokenSequence;
  decode(tokenIds: readonly number[]): string;
  truncate(sequence: TokenSequence, maxTokens: number): TokenSequence;
  countTokens(text: string): number;
  getVocabSize(): number;
  getSpecialTokens(): SpecialTokensMap;
  getConfig(): TokenizationConfig;
}

// ============================================================================
// 4. Embedding Interface
// ============================================================================

export interface EmbeddingVector {
  readonly values: readonly number[];
  readonly dimensions: number;
}

export interface EmbeddingConfig {
  readonly dimensions: number;
  readonly normalize: boolean;
  readonly precision: DataType;
  readonly maxVocabSize: number;
}

export interface IEmbeddingEngine {
  embedTokens(tokenIds: readonly number[]): Promise<Tensor2D>;
  embedText(text: string): Promise<EmbeddingVector>;
  embedBatch(texts: readonly string[]): Promise<readonly EmbeddingVector[]>;
  computeCosineSimilarity(a: readonly number[], b: readonly number[]): number;
  getDimensions(): number;
  getConfig(): EmbeddingConfig;
}

// ============================================================================
// 5. Positional Information Interface
// ============================================================================

export type PositionEncodingType = 'sinusoidal' | 'rotary' | 'learned';

export interface PositionalConfig {
  readonly type: PositionEncodingType;
  readonly maxPositions: number;
  readonly dimension: number;
  readonly baseFrequency?: number;
}

export interface IPositionalEncoding {
  applyPosition(embeddings: Tensor2D, offset?: number): Tensor2D;
  getPositionVector(pos: number, dimension: number): readonly number[];
  getType(): PositionEncodingType;
  getMaxPositions(): number;
  getConfig(): PositionalConfig;
}

// ============================================================================
// 7. Multi-Head Attention Interface
// ============================================================================

export interface AttentionMask {
  readonly isCausal?: boolean;
  readonly padMask?: readonly boolean[];
  readonly customMask?: Tensor2D;
}

export interface AttentionOutput {
  readonly output: Tensor2D;
  readonly attentionWeights: Tensor3D; // Shape: [numHeads, seqLen, seqLen]
  readonly averageAttentionMatrix: Tensor2D; // Shape: [seqLen, seqLen]
}

export interface AttentionConfig {
  readonly numHeads: number;
  readonly headDimension: number;
  readonly modelDimension: number;
  readonly isCausal: boolean;
  readonly dropoutRate?: number;
}

export interface IMultiHeadAttention {
  computeAttention(
    query: Tensor2D,
    key: Tensor2D,
    value: Tensor2D,
    mask?: AttentionMask
  ): AttentionOutput;
  getNumHeads(): number;
  getHeadDimension(): number;
  getModelDimension(): number;
  getConfig(): AttentionConfig;
}

// ============================================================================
// 8. Feed-Forward Neural Processing Interface
// ============================================================================

export type ActivationType = 'GELU' | 'ReLU' | 'SwiGLU';

export interface FeedForwardConfig {
  readonly inputDimension: number;
  readonly hiddenDimension: number;
  readonly outputDimension: number;
  readonly activation: ActivationType;
}

export interface IFeedForwardNetwork {
  forward(input: Tensor2D): Tensor2D;
  getActivationType(): ActivationType;
  getDimensions(): { inputDimension: number; hiddenDimension: number; outputDimension: number };
  getConfig(): FeedForwardConfig;
}

// ============================================================================
// 6. Transformer-Compatible Processing Interface
// ============================================================================

export interface TransformerBlockConfig {
  readonly layerIndex: number;
  readonly modelDimension: number;
  readonly numHeads: number;
  readonly feedForwardDimension: number;
  readonly activation: ActivationType;
  readonly normEpsilon: number;
}

export interface TransformerBlockOutput {
  readonly output: Tensor2D;
  readonly attentionOutput: AttentionOutput;
  readonly intermediateActivationNorm: number;
  readonly layerIndex: number;
}

export interface ITransformerBlock {
  forward(input: Tensor2D, mask?: AttentionMask): Promise<TransformerBlockOutput>;
  getLayerIndex(): number;
  getConfig(): TransformerBlockConfig;
}

// ============================================================================
// 9. Configurable Neural Layer / Deep-Layer Manager
// ============================================================================

export interface NeuralLayerDescriptor {
  readonly id: string;
  readonly layerIndex: number;
  readonly type: 'transformer_block' | 'attention_sublayer' | 'feed_forward_sublayer' | 'norm_sublayer';
  readonly modelDimension: number;
  readonly active: boolean;
}

export interface LayerStackValidationResult {
  readonly valid: boolean;
  readonly totalLayers: number;
  readonly issues: readonly string[];
  readonly totalParametersEst: number;
}

export interface LayerPassResult {
  readonly output: Tensor2D;
  readonly layerOutputs: readonly TransformerBlockOutput[];
  readonly totalStages: number;
  readonly passLatencyMs: number;
}

export interface INeuralLayerManager {
  addBlock(config: Omit<TransformerBlockConfig, 'layerIndex'>): string;
  removeBlock(layerIndex: number): boolean;
  getBlocks(): readonly ITransformerBlock[];
  getDescriptors(): readonly NeuralLayerDescriptor[];
  forwardPass(input: Tensor2D, mask?: AttentionMask): Promise<LayerPassResult>;
  validateLayerStack(): LayerStackValidationResult;
  getLayerCount(): number;
  getModelDimension(): number;
}

// ============================================================================
// 11. Context Processing & Context-Window Management
// ============================================================================

export type ContextRole = 'system' | 'user' | 'assistant' | 'tool_result' | 'retrieval_chunk';

export interface ContextItem {
  readonly id: string;
  readonly role: ContextRole;
  readonly content: string;
  readonly tokenCount: number;
  readonly priority: number; // 1 = lowest (evictable first), 10 = critical (pinned)
  readonly timestamp: number;
}

export interface ContextUtilization {
  readonly currentTokens: number;
  readonly maxTokens: number;
  readonly utilizationPercentage: number;
  readonly remainingTokens: number;
  readonly isWarningThreshold: boolean; // > 80%
  readonly isCriticalThreshold: boolean; // > 95%
}

export interface ContextAllocationResult {
  readonly allocatedItems: readonly ContextItem[];
  readonly evictedItems: readonly ContextItem[];
  readonly totalTokens: number;
  readonly maxBudget: number;
  readonly budgetBreakdown: {
    readonly systemTokens: number;
    readonly conversationTokens: number;
    readonly retrievalTokens: number;
    readonly generationReserve: number;
  };
}

export interface IContextWindowManager {
  allocateContext(items: readonly ContextItem[], maxBudget?: number): ContextAllocationResult;
  calculateUtilization(tokenCount: number): ContextUtilization;
  compactContext(items: readonly ContextItem[], targetBudget: number): readonly ContextItem[];
  getMaxContextTokens(): number;
  setMaxContextTokens(tokens: number): void;
}

// ============================================================================
// 12. Confidence & Uncertainty Representation
// ============================================================================

export type UncertaintyLevel = 'HIGH_CONFIDENCE' | 'MODERATE_CONFIDENCE' | 'HIGH_UNCERTAINTY' | 'EXTREME_UNCERTAINTY';

export interface ConfidenceAssessment {
  readonly calibratedConfidence: number; // 0.0 to 1.0
  readonly entropy: number; // Shannon entropy in nats
  readonly top1Probability: number;
  readonly top2Margin: number;
  readonly uncertaintyLevel: UncertaintyLevel;
  readonly explanation: string;
}

export interface TokenConfidence {
  readonly token: string;
  readonly tokenId: number;
  readonly probability: number;
  readonly entropy: number;
}

export interface SequenceConfidenceReport {
  readonly averageConfidence: number;
  readonly minimumConfidence: number;
  readonly sequenceEntropy: number;
  readonly tokens: readonly TokenConfidence[];
  readonly overallUncertainty: UncertaintyLevel;
}

export interface IConfidenceEstimator {
  assessDistribution(logits: readonly number[]): ConfidenceAssessment;
  computeEntropy(probabilities: readonly number[]): number;
  assessSequence(tokenDistributions: readonly (readonly number[])[], tokens: readonly string[]): SequenceConfidenceReport;
}

// ============================================================================
// 13. Reasoning / Execution Analysis Interface
// ============================================================================

export interface CognitiveStep {
  readonly stepIndex: number;
  readonly name: string;
  readonly description: string;
  readonly confidence: number;
  readonly latencyMs: number;
}

export interface AttentionAnalysis {
  readonly concentrationScore: number; // 0 (diffuse) to 1 (highly focused)
  readonly focalTokens: readonly { readonly token: string; readonly weight: number }[];
  readonly selfAttentionSparsity: number;
}

export interface ReasoningTrace {
  readonly id: string;
  readonly promptText: string;
  readonly steps: readonly CognitiveStep[];
  readonly attentionAnalysis: AttentionAnalysis;
  readonly confidenceAssessment: ConfidenceAssessment;
  readonly safetyInvariantsPassed: boolean;
  readonly executionDurationMs: number;
  readonly timestamp: number;
}

export interface IReasoningExecutionAnalyzer {
  analyzeTrace(trace: ReasoningTrace): {
    readonly explanation: string;
    readonly highlights: readonly string[];
    readonly recommendations: readonly string[];
  };
  computeAttentionAnalysis(tokens: readonly string[], averageAttention: Tensor2D): AttentionAnalysis;
}

// ============================================================================
// 10. Inference Pipeline
// ============================================================================

export interface StageTiming {
  readonly stageName: string;
  readonly durationMs: number;
}

export interface GroundingSource {
  readonly title: string;
  readonly uri: string;
}

export interface AgentToolStepTrace {
  readonly id: string;
  readonly stepIndex: number;
  readonly toolName: string;
  readonly status: 'calling' | 'completed' | 'failed' | 'blocked' | 'approval_required';
  readonly riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly argsSummary: string;
  readonly resultSummary?: string;
  readonly error?: string;
  readonly durationMs?: number;
  readonly sourceUrls?: readonly string[];
  readonly requiresApproval?: boolean;
  readonly proposalId?: string;
  readonly startedAt: number;
  readonly completedAt?: number;
}

export interface ReasoningEngineProfile {
  readonly active: boolean;
  readonly mode: 'standard' | 'deep_reasoning';
  readonly modelId: string;
  readonly thinkingLevel: 'minimal' | 'low' | 'medium' | 'high';
  readonly verificationPasses: number;
  readonly toolsInvoked: number;
  readonly selfCritiqueApplied: boolean;
}

export interface StreamChunkUpdate {
  readonly thought?: string;
  readonly text?: string;
  readonly isThinking?: boolean;
  readonly modelId?: string;
  readonly sources?: readonly GroundingSource[];
  readonly toolSteps?: readonly AgentToolStepTrace[];
  readonly reasoningProfile?: ReasoningEngineProfile;
}

export interface InferenceRequest {
  readonly prompt: string;
  readonly systemInstruction?: string;
  readonly maxNewTokens?: number;
  readonly temperature?: number;
  readonly topP?: number;
  readonly requestTrace?: boolean;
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
  readonly onStreamChunk?: (update: StreamChunkUpdate) => void;
  readonly abortSignal?: AbortSignal;
}

export interface InferenceResult {
  readonly id: string;
  readonly outputText: string;
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
  readonly confidence: ConfidenceAssessment;
  readonly reasoningTrace?: ReasoningTrace;
  readonly stageTimings: readonly StageTiming[];
  readonly totalLatencyMs: number;
  readonly executedOffline: boolean;
  readonly modelUsed: string;
}

export interface INeuralInferencePipeline {
  runInference(request: InferenceRequest): Promise<InferenceResult>;
  getPipelineStages(): readonly string[];
}

// ============================================================================
// 14. Model Adapter Interface
// ============================================================================

export interface ModelAdapterMetadata {
  readonly id: string;
  readonly name: string;
  readonly provider: 'm2-local' | 'google-gemini' | 'openai-compatible' | 'anthropic-compatible' | 'custom';
  readonly version: string;
  readonly contextWindow: number;
  readonly isOfflineCapable: boolean;
  readonly supportedModalities: readonly ('text' | 'code' | 'embeddings')[];
  readonly requiresApiKey: boolean;
  readonly description: string;
}

export interface AdapterConfigValidation {
  readonly valid: boolean;
  readonly missingSecrets: readonly string[];
  readonly warnings: readonly string[];
  readonly isReadyForInference: boolean;
}

export interface ModelAdapterResponse {
  readonly text: string;
  readonly thinkingContent?: string;
  readonly sources?: readonly GroundingSource[];
  readonly toolSteps?: readonly AgentToolStepTrace[];
  readonly reasoningProfile?: ReasoningEngineProfile;
  readonly modelId: string;
  readonly tokenUsage: {
    readonly promptTokens: number;
    readonly completionTokens: number;
    readonly totalTokens: number;
  };
  readonly finishReason: 'stop' | 'length' | 'tool_call' | 'error';
  readonly latencyMs: number;
  readonly confidenceScore?: number;
  readonly rawMetadata?: Record<string, unknown>;
}

export interface IModelAdapter {
  readonly metadata: ModelAdapterMetadata;
  executeInference(request: InferenceRequest): Promise<ModelAdapterResponse>;
  isAvailable(): Promise<boolean>;
  validateConfiguration(): AdapterConfigValidation;
}

// ============================================================================
// 15. Offline-Capable Inference Abstraction
// ============================================================================

export interface OfflineCapabilityReport {
  readonly offlineReady: boolean;
  readonly localEmbeddingDimensions: number;
  readonly localVocabSize: number;
  readonly localContextLimit: number;
  readonly neuralEngineLayerCount: number;
  readonly zeroNetworkGuarantee: boolean;
}

export interface IOfflineInferenceEngine {
  isOfflineAvailable(): boolean;
  getOfflineCapabilities(): OfflineCapabilityReport;
  executeOfflineInference(request: InferenceRequest): Promise<InferenceResult>;
}

// ============================================================================
// 16. Neural Execution Telemetry & Diagnostics
// ============================================================================

export interface StageLatencyStats {
  readonly stageName: string;
  readonly callCount: number;
  readonly totalDurationMs: number;
  readonly meanDurationMs: number;
  readonly minDurationMs: number;
  readonly maxDurationMs: number;
}

export interface NeuralDiagnosticsReport {
  readonly totalInferences: number;
  readonly totalTokensProcessed: number;
  readonly offlineInferences: number;
  readonly remoteInferences: number;
  readonly averageLatencyMs: number;
  readonly averageConfidence: number;
  readonly stageLatencyBreakdown: readonly StageLatencyStats[];
  readonly activeLayerCount: number;
  readonly lastInferenceTimestamp: number | null;
  readonly systemHealth: 'healthy' | 'degraded' | 'error';
}

export interface INeuralTelemetryDiagnostics {
  recordStageTiming(stageName: string, durationMs: number): void;
  recordInference(result: InferenceResult): void;
  getDiagnostics(): NeuralDiagnosticsReport;
  resetDiagnostics(): void;
}

// ============================================================================
// 17. Neural Model / Version Metadata & Compatibility Checks
// ============================================================================

export interface NeuralModelMetadata {
  readonly modelId: string;
  readonly modelName: string;
  readonly architectureType: string;
  readonly modelVersion: string; // SemVer
  readonly minCompatibleCoreVersion: string;
  readonly maxCompatibleCoreVersion: string;
  readonly contextWindow: number;
  readonly embeddingDimension: number;
  readonly parameterCountDescriptor: string;
  readonly quantizations: readonly string[];
}

export interface CompatibilityCheckResult {
  readonly compatible: boolean;
  readonly modelId: string;
  readonly coreVersion: string;
  readonly issues: readonly string[];
  readonly warnings: readonly string[];
}

export interface INeuralCompatibilityRegistry {
  registerModelMetadata(meta: NeuralModelMetadata): void;
  getModelMetadata(modelId: string): NeuralModelMetadata | undefined;
  listRegisteredModels(): readonly NeuralModelMetadata[];
  verifyCompatibility(modelId: string, currentCoreVersion: string): CompatibilityCheckResult;
}

// ============================================================================
// Safe Training & Fine-Tuning Extensibility Contract
// (Explicitly prevents unsafe autonomous self-training per architecture rules)
// ============================================================================

export interface FineTuningConfig {
  readonly targetModelId: string;
  readonly datasetDescriptor: string;
  readonly epochs: number;
  readonly learningRate: number;
  readonly validationSplit: number;
  readonly requiresHumanApproval: true; // Hardcoded safety invariant
}

export interface FineTuningJobResult {
  readonly jobId: string;
  readonly approved: boolean;
  readonly status: 'pending_governance_approval' | 'rejected';
  readonly reason: string;
}

export interface ITrainingExtensibilityContract {
  proposeFineTuningJob(config: FineTuningConfig): Promise<FineTuningJobResult>;
  isAutonomousSelfTrainingAllowed(): false; // Hardcoded invariant: Never allowed
}
