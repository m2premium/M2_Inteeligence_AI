/**
 * M2 Intelligence AI - Transformer-Compatible Processing Interface & Block
 * Stable implementation of ITransformerBlock.
 * Implements the standard canonical transformer sublayer architecture:
 * Sublayer 1: Multi-Head Self-Attention + Residual Connection + LayerNorm
 * Sublayer 2: Feed-Forward Network + Residual Connection + LayerNorm
 */

import type {
  AttentionMask,
  ITransformerBlock,
  Tensor2D,
  TransformerBlockConfig,
  TransformerBlockOutput,
} from '../contracts/neural.js';
import { MultiHeadAttentionModule } from './attention.js';
import { FeedForwardNetworkModule } from './feedforward.js';
import { layerNorm, matrixAdd } from './math.js';

export class StandardTransformerBlock implements ITransformerBlock {
  private readonly config: TransformerBlockConfig;
  private readonly attentionModule: MultiHeadAttentionModule;
  private readonly feedForwardModule: FeedForwardNetworkModule;

  constructor(config: TransformerBlockConfig) {
    this.config = config;
    this.attentionModule = new MultiHeadAttentionModule({
      modelDimension: config.modelDimension,
      numHeads: config.numHeads,
      isCausal: true,
    });
    this.feedForwardModule = new FeedForwardNetworkModule({
      inputDimension: config.modelDimension,
      hiddenDimension: config.feedForwardDimension,
      outputDimension: config.modelDimension,
      activation: config.activation,
    });
  }

  public async forward(
    input: Tensor2D,
    mask?: AttentionMask
  ): Promise<TransformerBlockOutput> {
    // 1. Multi-Head Self-Attention: Q = input, K = input, V = input
    const attnOutput = this.attentionModule.computeAttention(input, input, input, mask);

    // 2. Residual Connection 1 & Layer Normalization: Norm(input + Attention(input))
    const residual1 = matrixAdd(input, attnOutput.output);
    const norm1 = layerNorm(residual1, this.config.normEpsilon);

    // 3. Feed-Forward Neural Sublayer
    const ffnOutput = this.feedForwardModule.forward(norm1);

    // 4. Residual Connection 2 & Layer Normalization: Norm(norm1 + FFN(norm1))
    const residual2 = matrixAdd(norm1, ffnOutput);
    const norm2 = layerNorm(residual2, this.config.normEpsilon);

    // Calculate intermediate activation magnitude
    let sumSq = 0;
    let count = 0;
    for (const row of norm2) {
      for (const val of row) {
        sumSq += val * val;
        count++;
      }
    }
    const activationNorm = count > 0 ? Math.sqrt(sumSq / count) : 1.0;

    return {
      output: norm2,
      attentionOutput: attnOutput,
      intermediateActivationNorm: Number(activationNorm.toFixed(4)),
      layerIndex: this.config.layerIndex,
    };
  }

  public getLayerIndex(): number {
    return this.config.layerIndex;
  }

  public getConfig(): TransformerBlockConfig {
    return this.config;
  }
}
