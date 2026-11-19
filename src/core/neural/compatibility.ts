/**
 * M2 Intelligence AI - Neural Model / Version Metadata & Compatibility Checks
 * Stable implementation of INeuralCompatibilityRegistry.
 * Enforces SemVer compliance, dimension continuity checks, and context window invariants
 * to ensure neural updates never silently break existing functionality.
 */

import type {
  CompatibilityCheckResult,
  INeuralCompatibilityRegistry,
  NeuralModelMetadata,
} from '../contracts/neural.js';

export class NeuralCompatibilityRegistry implements INeuralCompatibilityRegistry {
  private readonly models: Map<string, NeuralModelMetadata> = new Map();

  constructor() {
    this.registerDefaultModels();
  }

  private registerDefaultModels(): void {
    // 1. M2 Standalone Local Transformer Model
    this.registerModelMetadata({
      modelId: 'm2-deterministic-local-v1',
      modelName: 'M2 Standalone Local Transformer',
      architectureType: 'M2-DenseTransformer-CausalAttention',
      modelVersion: '1.0.0',
      minCompatibleCoreVersion: '1.0.0',
      maxCompatibleCoreVersion: '2.0.0',
      contextWindow: 8192,
      embeddingDimension: 64,
      parameterCountDescriptor: 'Compact Modular Foundation',
      quantizations: ['FP32', 'FP16', 'INT8'],
    });

    // 2. Google Gemini 4 Hydrogen Adapter Profile
    this.registerModelMetadata({
      modelId: 'gemini-4-hydrogen',
      modelName: 'Google Gemini 4 Hydrogen (Adapter)',
      architectureType: 'Gemini-Multimodal-Transformer',
      modelVersion: '2.0.0',
      minCompatibleCoreVersion: '1.0.0',
      maxCompatibleCoreVersion: '3.0.0',
      contextWindow: 1048576,
      embeddingDimension: 768,
      parameterCountDescriptor: 'Frontier Production Model',
      quantizations: ['Remote-Service'],
    });

    // Legacy compatibility alias
    this.registerModelMetadata({
      modelId: 'gemini-3.8-flash',
      modelName: 'Google Gemini 4 Hydrogen (Legacy Alias)',
      architectureType: 'Gemini-Multimodal-Transformer',
      modelVersion: '1.0.0',
      minCompatibleCoreVersion: '1.0.0',
      maxCompatibleCoreVersion: '3.0.0',
      contextWindow: 1048576,
      embeddingDimension: 768,
      parameterCountDescriptor: 'Frontier Production Model',
      quantizations: ['Remote-Service'],
    });

    // 3. Custom External Model Template Profile
    this.registerModelMetadata({
      modelId: 'external-custom-v1',
      modelName: 'External OpenAI/Anthropic Compatible Model',
      architectureType: 'External-Inference-Endpoint',
      modelVersion: '1.0.0',
      minCompatibleCoreVersion: '1.0.0',
      maxCompatibleCoreVersion: '3.0.0',
      contextWindow: 32768,
      embeddingDimension: 1536,
      parameterCountDescriptor: 'Pluggable External API',
      quantizations: ['Remote-Service'],
    });
  }

  public registerModelMetadata(meta: NeuralModelMetadata): void {
    this.models.set(meta.modelId, meta);
  }

  public getModelMetadata(modelId: string): NeuralModelMetadata | undefined {
    return this.models.get(modelId);
  }

  public listRegisteredModels(): readonly NeuralModelMetadata[] {
    return Array.from(this.models.values());
  }

  public verifyCompatibility(
    modelId: string,
    currentCoreVersion: string
  ): CompatibilityCheckResult {
    const issues: string[] = [];
    const warnings: string[] = [];

    const model = this.models.get(modelId);
    if (!model) {
      return {
        compatible: false,
        modelId,
        coreVersion: currentCoreVersion,
        issues: [`Model '${modelId}' is not registered in the Neural Compatibility Registry.`],
        warnings: [],
      };
    }

    // SemVer validation
    const semVerRegex = /^\d+\.\d+\.\d+/;
    if (!semVerRegex.test(model.modelVersion)) {
      issues.push(`Model '${modelId}' declares invalid SemVer version: '${model.modelVersion}'`);
    }

    // Check version range
    const [coreMajor] = currentCoreVersion.split('.').map(Number);
    const [minMajor] = model.minCompatibleCoreVersion.split('.').map(Number);
    const [maxMajor] = model.maxCompatibleCoreVersion.split('.').map(Number);

    if (coreMajor < minMajor) {
      issues.push(
        `Current AI Core version (v${currentCoreVersion}) is older than minimum supported version (v${model.minCompatibleCoreVersion}).`
      );
    }

    if (coreMajor > maxMajor) {
      issues.push(
        `Current AI Core version (v${currentCoreVersion}) exceeds maximum tested major version (v${model.maxCompatibleCoreVersion}).`
      );
    }

    // Invariant: Context window must be positive
    if (model.contextWindow <= 0) {
      issues.push(`Context window must be > 0 (found: ${model.contextWindow})`);
    }

    // Invariant: Embedding dimension must be positive and divisible by 2 for rotary/sinusoidal
    if (model.embeddingDimension <= 0 || model.embeddingDimension % 2 !== 0) {
      issues.push(
        `Embedding dimension (${model.embeddingDimension}) must be positive and even.`
      );
    }

    if (model.contextWindow > 100000) {
      warnings.push(
        `Context window (${model.contextWindow}) requires remote adapter acceleration.`
      );
    }

    return {
      compatible: issues.length === 0,
      modelId,
      coreVersion: currentCoreVersion,
      issues,
      warnings,
    };
  }
}
