/**
 * M2 Intelligence AI - Multi-Head Attention Module
 * Stable implementation of IMultiHeadAttention.
 * Implements Scaled Dot-Product Multi-Head Attention with head splitting,
 * causal/padding masking, and attention weight matrix extraction for explainability.
 */

import type {
  AttentionConfig,
  AttentionMask,
  AttentionOutput,
  IMultiHeadAttention,
  Tensor2D,
  Tensor3D,
} from '../contracts/neural.js';
import { averageAcrossHeads, matMul, softmax, transpose } from './math.js';

export class MultiHeadAttentionModule implements IMultiHeadAttention {
  private readonly config: AttentionConfig;
  private lastAttentionWeights: Tensor3D | null = null;

  constructor(customConfig?: Partial<AttentionConfig>) {
    const modelDim = customConfig?.modelDimension || 64;
    const numHeads = customConfig?.numHeads || 4;
    const headDim = Math.floor(modelDim / numHeads);

    this.config = {
      modelDimension: modelDim,
      numHeads,
      headDimension: headDim,
      isCausal: customConfig?.isCausal ?? true,
      dropoutRate: 0.0,
      ...customConfig,
    };
  }

  /**
   * Linear projection simulation for Query, Key, Value per head.
   */
  private projectHead(
    input: Tensor2D,
    headIndex: number,
    roleOffset: number
  ): Tensor2D {
    const headDim = this.config.headDimension;
    const seqLen = input.length;
    const projected: number[][] = [];

    for (let t = 0; t < seqLen; t++) {
      projected[t] = new Array(headDim);
      for (let d = 0; d < headDim; d++) {
        // Deterministic projection weighting based on headIndex, dimension, and role (Q/K/V)
        const inVal = input[t][(headIndex * headDim + d) % input[t].length] || 0;
        const weight = Math.cos((headIndex + 1) * 0.7 + (d + 1) * 0.3 + roleOffset);
        projected[t][d] = inVal * weight;
      }
    }
    return projected;
  }

  public computeAttention(
    query: Tensor2D,
    key: Tensor2D,
    value: Tensor2D,
    mask?: AttentionMask
  ): AttentionOutput {
    const seqLen = query.length;
    const numHeads = this.config.numHeads;
    const headDim = this.config.headDimension;
    const scale = Math.sqrt(headDim);

    const headOutputs: Tensor2D[] = [];
    const attentionWeightsTensor: number[][][] = [];

    for (let h = 0; h < numHeads; h++) {
      // 1. Project Q, K, V for this head
      const qHead = this.projectHead(query, h, 0.1);
      const kHead = this.projectHead(key, h, 0.4);
      const vHead = this.projectHead(value, h, 0.8);

      // 2. Compute Raw Scores: Q * K^T
      const kTranspose = transpose(kHead);
      const rawScores = matMul(qHead, kTranspose);

      // 3. Apply Scaling & Masking
      const weightsMatrix: number[][] = [];
      for (let i = 0; i < seqLen; i++) {
        const scaledRow: number[] = new Array(seqLen);
        for (let j = 0; j < seqLen; j++) {
          let score = rawScores[i][j] / scale;

          // Causal Autoregressive Masking: tokens cannot attend to future tokens (j > i)
          if ((mask?.isCausal ?? this.config.isCausal) && j > i) {
            score = -1e9;
          }

          // Custom Mask if supplied
          if (mask?.customMask && mask.customMask[i]?.[j] === 0) {
            score = -1e9;
          }

          scaledRow[j] = score;
        }

        // 4. Softmax across key sequence dimension
        weightsMatrix[i] = softmax(scaledRow);
      }

      attentionWeightsTensor.push(weightsMatrix);

      // 5. Multiply Attention Weights by Values: Weights * V
      const headOut = matMul(weightsMatrix, vHead);
      headOutputs.push(headOut);
    }

    this.lastAttentionWeights = attentionWeightsTensor;

    // 6. Concatenate Heads and project back to modelDimension
    const concatenatedOutput: number[][] = [];
    for (let t = 0; t < seqLen; t++) {
      const row: number[] = [];
      for (let h = 0; h < numHeads; h++) {
        for (let d = 0; d < headDim; d++) {
          row.push(headOutputs[h][t][d] || 0);
        }
      }
      concatenatedOutput.push(row);
    }

    const avgAttention = averageAcrossHeads(attentionWeightsTensor);

    return {
      output: concatenatedOutput,
      attentionWeights: attentionWeightsTensor,
      averageAttentionMatrix: avgAttention,
    };
  }

  public getNumHeads(): number {
    return this.config.numHeads;
  }

  public getHeadDimension(): number {
    return this.config.headDimension;
  }

  public getModelDimension(): number {
    return this.config.modelDimension;
  }

  public getConfig(): AttentionConfig {
    return this.config;
  }

  public getLastAttentionWeights(): Tensor3D | null {
    return this.lastAttentionWeights;
  }
}
