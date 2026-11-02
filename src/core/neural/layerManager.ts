/**
 * M2 Intelligence AI - Configurable Neural Layer / Deep-Layer Manager
 * Stable implementation of INeuralLayerManager.
 * Manages the composition, ordering, dynamic stacking, and sequential forward-pass
 * validation of deep neural layers.
 */

import type {
  AttentionMask,
  INeuralLayerManager,
  ITransformerBlock,
  LayerPassResult,
  LayerStackValidationResult,
  NeuralLayerDescriptor,
  Tensor2D,
  TransformerBlockConfig,
  TransformerBlockOutput,
} from '../contracts/neural.js';
import { StandardTransformerBlock } from './transformerBlock.js';

export class NeuralLayerManager implements INeuralLayerManager {
  private readonly blocks: StandardTransformerBlock[] = [];
  private readonly modelDimension: number;

  constructor(initialBlockCount: number = 4, modelDimension: number = 64) {
    this.modelDimension = modelDimension;
    for (let i = 0; i < initialBlockCount; i++) {
      this.addBlock({
        modelDimension,
        numHeads: 4,
        feedForwardDimension: modelDimension * 4,
        activation: 'GELU',
        normEpsilon: 1e-5,
      });
    }
  }

  public addBlock(config: Omit<TransformerBlockConfig, 'layerIndex'>): string {
    const nextIndex = this.blocks.length;
    const fullConfig: TransformerBlockConfig = {
      ...config,
      layerIndex: nextIndex,
    };
    const block = new StandardTransformerBlock(fullConfig);
    this.blocks.push(block);
    return `neural-block-${nextIndex}`;
  }

  public removeBlock(layerIndex: number): boolean {
    if (layerIndex < 0 || layerIndex >= this.blocks.length || this.blocks.length <= 1) {
      // Must maintain at least 1 layer for stability
      return false;
    }
    this.blocks.splice(layerIndex, 1);
    return true;
  }

  public getBlocks(): readonly ITransformerBlock[] {
    return [...this.blocks];
  }

  public getDescriptors(): readonly NeuralLayerDescriptor[] {
    return this.blocks.map((b) => ({
      id: `layer-${b.getLayerIndex()}`,
      layerIndex: b.getLayerIndex(),
      type: 'transformer_block',
      modelDimension: b.getConfig().modelDimension,
      active: true,
    }));
  }

  public async forwardPass(
    input: Tensor2D,
    mask?: AttentionMask
  ): Promise<LayerPassResult> {
    const start = Date.now();
    let currentActivation = input;
    const layerOutputs: TransformerBlockOutput[] = [];

    for (const block of this.blocks) {
      const output = await block.forward(currentActivation, mask);
      layerOutputs.push(output);
      currentActivation = output.output;
    }

    return {
      output: currentActivation,
      layerOutputs,
      totalStages: this.blocks.length,
      passLatencyMs: Date.now() - start,
    };
  }

  public validateLayerStack(): LayerStackValidationResult {
    const issues: string[] = [];
    let estParams = 0;

    if (this.blocks.length === 0) {
      issues.push('Layer stack cannot be empty.');
    }

    for (let i = 0; i < this.blocks.length; i++) {
      const cfg = this.blocks[i].getConfig();

      // Check head divisibility
      if (cfg.modelDimension % cfg.numHeads !== 0) {
        issues.push(
          `Layer ${i}: modelDimension (${cfg.modelDimension}) must be divisible by numHeads (${cfg.numHeads}).`
        );
      }

      // Check continuity
      if (i > 0) {
        const prevCfg = this.blocks[i - 1].getConfig();
        if (prevCfg.modelDimension !== cfg.modelDimension) {
          issues.push(
            `Layer dimension mismatch between Layer ${i - 1} (${prevCfg.modelDimension}) and Layer ${i} (${cfg.modelDimension}).`
          );
        }
      }

      // Estimate parameter count for this transformer block:
      // MHA: 4 * (d_model * d_model) + FFN: 2 * (d_model * d_ff) + 4 * d_model (biases/norms)
      const mhaParams = 4 * cfg.modelDimension * cfg.modelDimension;
      const ffnParams = 2 * cfg.modelDimension * cfg.feedForwardDimension;
      const normParams = 4 * cfg.modelDimension;
      estParams += mhaParams + ffnParams + normParams;
    }

    return {
      valid: issues.length === 0,
      totalLayers: this.blocks.length,
      issues,
      totalParametersEst: estParams,
    };
  }

  public getLayerCount(): number {
    return this.blocks.length;
  }

  public getModelDimension(): number {
    return this.modelDimension;
  }
}
