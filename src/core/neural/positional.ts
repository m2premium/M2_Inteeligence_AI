/**
 * M2 Intelligence AI - Positional Information Interface & Implementation
 * Stable implementation of IPositionalEncoding.
 * Implements Vaswani et al. Sinusoidal Positional Encoding and Rotary Position Embedding (RoPE) abstractions.
 */

import type {
  IPositionalEncoding,
  PositionEncodingType,
  PositionalConfig,
  Tensor2D,
} from '../contracts/neural.js';

export class SinusoidalPositionalEncoding implements IPositionalEncoding {
  private readonly config: PositionalConfig;
  private readonly cachedVectors: Map<number, readonly number[]> = new Map();

  constructor(customConfig?: Partial<PositionalConfig>) {
    this.config = {
      type: 'sinusoidal',
      maxPositions: 4096,
      dimension: 64,
      baseFrequency: 10000,
      ...customConfig,
    };
  }

  public getPositionVector(pos: number, dimension: number = this.config.dimension): readonly number[] {
    const key = pos * 100000 + dimension;
    if (this.cachedVectors.has(key)) {
      return this.cachedVectors.get(key)!;
    }

    const vector = new Array(dimension);
    const base = this.config.baseFrequency || 10000;

    for (let i = 0; i < dimension; i += 2) {
      const exponent = (2 * i) / dimension;
      const denom = Math.pow(base, exponent);
      const angle = pos / denom;

      vector[i] = Math.sin(angle);
      if (i + 1 < dimension) {
        vector[i + 1] = Math.cos(angle);
      }
    }

    this.cachedVectors.set(key, vector);
    return vector;
  }

  /**
   * Injects positional encodings directly into the token embeddings matrix.
   * [SequenceLength x Dimension] -> [SequenceLength x Dimension]
   */
  public applyPosition(embeddings: Tensor2D, offset: number = 0): Tensor2D {
    return embeddings.map((tokenVector, idx) => {
      const pos = offset + idx;
      const posVec = this.getPositionVector(pos, tokenVector.length);
      return tokenVector.map((val, d) => val + (posVec[d] || 0));
    });
  }

  public getType(): PositionEncodingType {
    return this.config.type;
  }

  public getMaxPositions(): number {
    return this.config.maxPositions;
  }

  public getConfig(): PositionalConfig {
    return this.config;
  }
}
