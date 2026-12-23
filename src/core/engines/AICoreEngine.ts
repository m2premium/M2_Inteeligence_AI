/**
 * Layer 01: AI Core Engine
 * Stable implementation of IAICoreEngine.
 * Central orchestrator connecting intelligence consumers (Agents, Tools, UI) to
 * the shared Deep Neural Intelligence service (Layer 02) and pluggable Model Adapters.
 */

import type {
  EngineContext,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
} from '../contracts/engine.js';
import type {
  EmbeddingVector,
  IAICoreEngine,
  IDeepNeuralIntelligenceEngine,
  IModelAdapter,
  IModelProvider,
  InferenceRequest,
  InferenceResult,
  ModelRequest,
  ModelResponse,
  ReasoningTrace,
} from '../contracts/layers.js';
import { ExternalProviderAdapterTemplate } from '../adapters/ExternalProviderAdapterTemplate.js';
import { GeminiModelAdapter } from '../adapters/GeminiModelAdapter.js';
import { M2OfflineDeterministicAdapter } from '../adapters/M2OfflineDeterministicAdapter.js';
import { OpenAICompatibleAdapter } from '../adapters/OpenAICompatibleAdapter.js';

export class AICoreEngine implements IAICoreEngine {
  public readonly metadata: EngineMetadata = {
    id: 'ai_core',
    name: 'AI Core Engine',
    layer: 1,
    tier: 'intelligence',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
    dependencies: ['deep_neural_intelligence', 'permissions_policy'],
    capabilities: [
      'prompt_dispatch',
      'model_routing',
      'token_accounting',
      'multi_provider',
      'model_adapters',
      'shared_neural_orchestration',
      'reasoning_trace_dispatch',
    ],
    description:
      'Central orchestrator for model-agnostic intelligence routing, adapter management, context budgeting, and neural service dispatch.',
  };

  private status: EngineStatus = 'registered';
  private readonly providers: Map<string, IModelProvider> = new Map();
  private readonly adapters: Map<string, IModelAdapter> = new Map();
  private activeAdapterId: string = 'gemini-4-hydrogen';
  private activeModelId: string = 'gemini-4-hydrogen';
  private context?: EngineContext;

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;
    this.status = 'initializing';

    // Retrieve shared Deep Neural Intelligence engine (Layer 02)
    const neuralEngine = context.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');

    if (neuralEngine) {
      // 1. Register M2 Offline Local Deterministic Adapter
      const offlineAdapter = new M2OfflineDeterministicAdapter(
        neuralEngine.getInferencePipeline() as any
      );
      this.registerAdapter(offlineAdapter);

      // 2. Register Google Gemini Production Model Adapter
      const geminiAdapter = new GeminiModelAdapter();
      this.registerAdapter(geminiAdapter);

      // 3. Register Pluggable External Provider Template
      const externalAdapter = new ExternalProviderAdapterTemplate({
        id: 'external-custom-v1',
        name: 'OpenAI/Anthropic Pluggable Bridge',
        providerName: 'Custom Endpoint',
        contextWindow: 32768,
      });
      this.registerAdapter(externalAdapter);

      // 4. Register Hybrid Local / External OpenAI-Compatible Gateway Adapter
      this.registerAdapter(new OpenAICompatibleAdapter());
    }

    // Phase 1 Baseline Fallback Provider for backward compatibility
    this.registerProvider({
      id: 'm2-standard-v1',
      name: 'M2 Standalone Core Model',
      generate: async (req: ModelRequest): Promise<ModelResponse> => {
        const start = Date.now();
        const { LocalNeuralSynthesizer } = await import('../neural/LocalNeuralSynthesizer.js');
        const text = LocalNeuralSynthesizer.synthesize(req.prompt, req.history);
        return {
          text,
          modelId: 'm2-standard-v1',
          tokenUsage: {
            promptTokens: Math.ceil(req.prompt.length / 4),
            completionTokens: Math.ceil(text.length / 4),
            totalTokens: Math.ceil((req.prompt.length + text.length) / 4),
          },
          finishReason: 'stop',
          latencyMs: Date.now() - start + 4,
        };
      },
    });

    this.status = 'active';
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const neuralEngine = this.context?.getEngine<IDeepNeuralIntelligenceEngine>(
      'deep_neural_intelligence'
    );
    const neuralHealthy = neuralEngine ? neuralEngine.getStatus() === 'active' : false;

    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active' && this.adapters.size > 0 && neuralHealthy,
      status: this.status,
      latencyMs: 1,
      message: `AI Core active. Registered adapters: ${this.adapters.size}. Active: ${this.activeAdapterId}. Shared Neural Service connected.`,
      details: {
        registeredAdapters: Array.from(this.adapters.keys()),
        activeAdapterId: this.activeAdapterId,
        sharedNeuralServiceBound: Boolean(neuralEngine),
      },
      timestamp: Date.now(),
    };
  }

  // ==========================================================================
  // Phase 2: Model Adapter Management
  // ==========================================================================

  public registerAdapter(adapter: IModelAdapter): void {
    this.adapters.set(adapter.metadata.id, adapter);
  }

  public getAdapters(): readonly IModelAdapter[] {
    return Array.from(this.adapters.values());
  }

  public getActiveAdapter(): IModelAdapter {
    const adapter = this.adapters.get(this.activeAdapterId);
    if (!adapter) {
      throw new Error(`Active model adapter '${this.activeAdapterId}' is not found.`);
    }
    return adapter;
  }

  public setActiveAdapter(adapterId: string): void {
    if (!this.adapters.has(adapterId)) {
      throw new Error(`Model adapter with id '${adapterId}' not registered in AI Core.`);
    }
    this.activeAdapterId = adapterId;
    this.activeModelId = adapterId;
  }

  // ==========================================================================
  // Phase 2: Standardized Intelligence Requests for Future Engines
  // ==========================================================================

  public async requestNeuralInference(request: InferenceRequest): Promise<InferenceResult> {
    const neuralEngine = this.context?.getEngine<IDeepNeuralIntelligenceEngine>(
      'deep_neural_intelligence'
    );
    if (!neuralEngine) {
      throw new Error('Shared Deep Neural Intelligence Engine (Layer 02) is not bound.');
    }

    this.context?.emitEvent({
      id: `ai-neural-req-${Date.now()}`,
      engineId: this.metadata.id,
      eventType: 'NEURAL_REQUEST_DISPATCHED',
      payload: { promptLength: request.prompt.length },
      timestamp: Date.now(),
    });

    return await neuralEngine.runInference(request);
  }

  public async requestEmbeddings(text: string | readonly string[]): Promise<readonly EmbeddingVector[]> {
    const neuralEngine = this.context?.getEngine<IDeepNeuralIntelligenceEngine>(
      'deep_neural_intelligence'
    );
    if (!neuralEngine) {
      throw new Error('Shared Deep Neural Intelligence Engine (Layer 02) is not bound.');
    }

    if (typeof text === 'string') {
      const single = await neuralEngine.embedText(text);
      return [single];
    } else {
      return await neuralEngine.getEmbeddingEngine().embedBatch(text);
    }
  }

  public analyzeReasoningTrace(trace: ReasoningTrace): {
    readonly explanation: string;
    readonly highlights: readonly string[];
    readonly recommendations: readonly string[];
  } {
    const neuralEngine = this.context?.getEngine<IDeepNeuralIntelligenceEngine>(
      'deep_neural_intelligence'
    );
    if (!neuralEngine) {
      throw new Error('Shared Deep Neural Intelligence Engine (Layer 02) is not bound.');
    }
    return neuralEngine.getReasoningAnalyzer().analyzeTrace(trace);
  }

  // ==========================================================================
  // Phase 1 Backward Compatibility
  // ==========================================================================

  public registerProvider(provider: IModelProvider): void {
    this.providers.set(provider.id, provider);
  }

  public getProviders(): readonly IModelProvider[] {
    return Array.from(this.providers.values());
  }

  public getActiveModelId(): string {
    return this.activeModelId;
  }

  public setActiveModelId(modelId: string): void {
    const resolvedId = modelId === 'gemini-3.8-flash' ? 'gemini-4-hydrogen' : modelId;
    if (this.adapters.has(resolvedId)) {
      this.setActiveAdapter(resolvedId);
      return;
    }
    if (!this.providers.has(resolvedId)) {
      throw new Error(`Provider or adapter with id '${modelId}' not registered in AI Core.`);
    }
    this.activeModelId = resolvedId;
  }

  public async processPrompt(request: ModelRequest): Promise<ModelResponse> {
    const rawTarget = request.modelId || this.activeModelId;
    const targetModel = rawTarget === 'gemini-3.8-flash' ? 'gemini-4-hydrogen' : rawTarget;

    // Check if routed to a Phase 2 Model Adapter
    const adapter = this.adapters.get(targetModel);
    if (adapter) {
      this.context?.emitEvent({
        id: `ai-adapter-dispatch-${Date.now()}`,
        engineId: this.metadata.id,
        eventType: 'ADAPTER_INFERENCE_TRIGGERED',
        payload: { adapterId: adapter.metadata.id, length: request.prompt.length },
        timestamp: Date.now(),
      });

      const adapterResp = await adapter.executeInference({
        prompt: request.prompt,
        systemInstruction: request.systemInstruction,
        maxNewTokens: request.maxTokens,
        temperature: request.temperature,
        history: request.history,
        sharedChatMemory: request.sharedChatMemory,
        attachments: request.attachments,
        voiceMode: request.voiceMode,
        modelTier: request.modelTier,
        reasoningDepth: request.reasoningDepth,
        enableWebGrounding: request.enableWebGrounding,
        enableAdaptiveLearning: request.enableAdaptiveLearning,
        enableAgenticTools: request.enableAgenticTools,
        thinkHarder: request.thinkHarder,
        activePlugins: request.activePlugins,
        userEmail: request.userEmail,
        onToken: request.onToken,
        onStreamChunk: request.onStreamChunk,
        abortSignal: request.abortSignal,
      });

      return {
        text: adapterResp.text,
        thinkingContent: adapterResp.thinkingContent,
        sources: adapterResp.sources,
        toolSteps: adapterResp.toolSteps,
        reasoningProfile: adapterResp.reasoningProfile,
        modelId: adapterResp.modelId,
        tokenUsage: adapterResp.tokenUsage,
        finishReason: adapterResp.finishReason,
        latencyMs: adapterResp.latencyMs,
      };
    }

    // Fallback to Phase 1 provider
    const provider = this.providers.get(targetModel);
    if (provider) {
      return await provider.generate(request);
    }

    // Default to active adapter if available
    const fallbackAdapter = this.adapters.get(this.activeAdapterId);
    if (fallbackAdapter) {
      const adapterResp = await fallbackAdapter.executeInference({
        prompt: request.prompt,
        history: request.history,
        sharedChatMemory: request.sharedChatMemory,
        attachments: request.attachments,
        voiceMode: request.voiceMode,
        modelTier: request.modelTier,
        reasoningDepth: request.reasoningDepth,
        enableWebGrounding: request.enableWebGrounding,
        enableAdaptiveLearning: request.enableAdaptiveLearning,
        enableAgenticTools: request.enableAgenticTools,
        thinkHarder: request.thinkHarder,
        activePlugins: request.activePlugins,
        userEmail: request.userEmail,
        onToken: request.onToken,
        onStreamChunk: request.onStreamChunk,
        abortSignal: request.abortSignal,
      });
      return {
        text: adapterResp.text,
        thinkingContent: adapterResp.thinkingContent,
        sources: adapterResp.sources,
        toolSteps: adapterResp.toolSteps,
        reasoningProfile: adapterResp.reasoningProfile,
        modelId: adapterResp.modelId,
        tokenUsage: adapterResp.tokenUsage,
        finishReason: adapterResp.finishReason,
        latencyMs: adapterResp.latencyMs,
      };
    }

    throw new Error(`Model provider or adapter '${targetModel}' unavailable in AI Core.`);
  }
}
