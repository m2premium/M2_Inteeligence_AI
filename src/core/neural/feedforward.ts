/**
 * M2 Intelligence AI - Feed-Forward Neural Processing Interface & Module
 * Stable implementation of IFeedForwardNetwork.
 * Implements two-layer position-wise MLP with configurable expansion and activation functions.
 */

import type {
  ActivationType,
  FeedForwardConfig,
  IFeedForwardNetwork,
  Tensor2D,
} from '../contracts/neural.js';
import { gelu, relu } from './math.js';

export class FeedForwardNetworkModule implements IFeedForwardNetwork {
  private readonly config: FeedForwardConfig;

  constructor(customConfig?: Partial<FeedForwardConfig>) {
    const inputDim = customConfig?.inputDimension || 64;
    const hiddenDim = customConfig?.hiddenDimension || inputDim * 4; // 4x expansion standard

    this.config = {
      inputDimension: inputDim,
      hiddenDimension: hiddenDim,
      outputDimension: customConfig?.outputDimension || inputDim,
      activation: customConfig?.activation || 'GELU',
    };
  }

  private applyActivation(val: number): number {
    switch (this.config.activation) {
      case 'GELU':
        return gelu(val);
      case 'ReLU':
        return relu(val);
      case 'SwiGLU': {
        // Swish(x) * x = (x * sigmoid(x)) * x
        const sig = 1 / (1 + Math.exp(-val));
        return val * sig * val;
      }
      default:
        return gelu(val);
    }
  }

  public forward(input: Tensor2D): Tensor2D {
    const seqLen = input.length;
    const inDim = this.config.inputDimension;
    const hidDim = this.config.hiddenDimension;
    const outDim = this.config.outputDimension;

    const output: number[][] = [];

    for (let t = 0; t < seqLen; t++) {
      const row = input[t];

      // 1. Expand to Hidden Dimension with Activation
      const hidden: number[] = new Array(hidDim);
      for (let h = 0; h < hidDim; h++) {
        let sum = 0;
        for (let d = 0; d < inDim; d++) {
          const w = Math.sin((h + 1) * 0.4 + (d + 1) * 0.2);
          sum += (row[d] || 0) * w;
        }
        hidden[h] = this.applyActivation(sum);
      }

      // 2. Project back to Output Dimension
      const projectedRow: number[] = new Array(outDim);
      for (let o = 0; o < outDim; o++) {
        let sum = 0;
        for (let h = 0; h < hidDim; h++) {
          const w = Math.cos((o + 1) * 0.5 + (h + 1) * 0.1);
          sum += hidden[h] * w;
        }
        projectedRow[o] = sum;
      }

      output.push(projectedRow);
    }

    return output;
  }

  public getActivationType(): ActivationType {
    return this.config.activation;
  }

  public getDimensions(): { inputDimension: number; hiddenDimension: number; outputDimension: number } {
    return {
      inputDimension: this.config.inputDimension,
      hiddenDimension: this.config.hiddenDimension,
      outputDimension: this.config.outputDimension,
    };
  }

  public getConfig(): FeedForwardConfig {
    return this.config;
  }
}
