/**
 * M2 Intelligence AI - M2 Offline Deterministic Model Adapter
 * Implements IModelAdapter for local, zero-network, mathematical inference.
 */

import type {
  AdapterConfigValidation,
  IModelAdapter,
  InferenceRequest,
  ModelAdapterMetadata,
  ModelAdapterResponse,
} from '../contracts/neural.js';
import type { NeuralInferencePipeline } from '../neural/pipeline.js';

export class M2OfflineDeterministicAdapter implements IModelAdapter {
  public readonly metadata: ModelAdapterMetadata = {
    id: 'm2-deterministic-local-v1',
    name: 'M2 Standalone Local Transformer',
    provider: 'm2-local',
    version: '1.0.0',
    contextWindow: 8192,
    isOfflineCapable: true,
    supportedModalities: ['text', 'code', 'embeddings'],
    requiresApiKey: false,
    description:
      'Fully standalone, offline-capable deterministic neural transformer pipeline executing local tokenization, multi-head attention, and calibrated confidence checks.',
  };

  private readonly pipeline: NeuralInferencePipeline;

  constructor(pipeline: NeuralInferencePipeline) {
    this.pipeline = pipeline;
  }

  public async isAvailable(): Promise<boolean> {
    return true; // Always available offline
  }

  public validateConfiguration(): AdapterConfigValidation {
    return {
      valid: true,
      missingSecrets: [],
      warnings: [],
      isReadyForInference: true,
    };
  }

  public async executeInference(request: InferenceRequest): Promise<ModelAdapterResponse> {
    const result = await this.pipeline.runInference(request);

    return {
      text: result.outputText,
      modelId: this.metadata.id,
      tokenUsage: {
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        totalTokens: result.totalTokens,
      },
      finishReason: 'stop',
      latencyMs: result.totalLatencyMs,
      confidenceScore: result.confidence.calibratedConfidence,
      rawMetadata: {
        executedOffline: true,
        uncertaintyLevel: result.confidence.uncertaintyLevel,
        entropy: result.confidence.entropy,
      },
    };
  }
}
