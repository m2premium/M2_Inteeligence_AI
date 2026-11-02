/**
 * M2 Intelligence AI - Pluggable External Provider Adapter Template
 * Implements IModelAdapter to demonstrate dynamic extensibility:
 * Future providers (OpenAI, Anthropic, Ollama, vLLM, custom microservices)
 * can be registered at runtime without modifying the AI Core architecture.
 */

import type {
  AdapterConfigValidation,
  IModelAdapter,
  InferenceRequest,
  ModelAdapterMetadata,
  ModelAdapterResponse,
} from '../contracts/neural.js';

export interface ExternalAdapterOptions {
  id: string;
  name: string;
  providerName: string;
  contextWindow?: number;
  endpointUrl?: string;
  customHeaderKey?: string;
}

export class ExternalProviderAdapterTemplate implements IModelAdapter {
  public readonly metadata: ModelAdapterMetadata;
  private readonly endpointUrl?: string;

  constructor(options: ExternalAdapterOptions) {
    this.metadata = {
      id: options.id,
      name: options.name,
      provider: 'custom',
      version: '1.0.0',
      contextWindow: options.contextWindow || 32768,
      isOfflineCapable: false,
      supportedModalities: ['text', 'code'],
      requiresApiKey: true,
      description: `Pluggable model adapter for ${options.name} (${options.providerName}) registered dynamically into M2 Intelligence AI Core.`,
    };
    this.endpointUrl = options.endpointUrl;
  }

  public async isAvailable(): Promise<boolean> {
    return Boolean(this.endpointUrl && this.endpointUrl.startsWith('http'));
  }

  public validateConfiguration(): AdapterConfigValidation {
    const hasEndpoint = Boolean(this.endpointUrl);
    return {
      valid: hasEndpoint,
      missingSecrets: hasEndpoint ? [] : ['PROVIDER_API_KEY'],
      warnings: hasEndpoint ? [] : ['Endpoint or API key unconfigured for external provider.'],
      isReadyForInference: hasEndpoint,
    };
  }

  public async executeInference(request: InferenceRequest): Promise<ModelAdapterResponse> {
    const start = Date.now();
    const text = `[External Adapter: ${this.metadata.name}] Processed prompt: "${request.prompt.slice(0, 80)}". Pluggable adapter invocation succeeded without modifying AI Core.`;

    return {
      text,
      modelId: this.metadata.id,
      tokenUsage: {
        promptTokens: Math.ceil(request.prompt.length / 4),
        completionTokens: Math.ceil(text.length / 4),
        totalTokens: Math.ceil((request.prompt.length + text.length) / 4),
      },
      finishReason: 'stop',
      latencyMs: Date.now() - start + 15,
      confidenceScore: 0.92,
      rawMetadata: { endpoint: this.endpointUrl || 'simulated_remote' },
    };
  }
}
