/**
 * M2 Intelligence AI - Embedding Engine
 * Stable implementation of IEmbeddingEngine.
 * Provides deterministic continuous vector representations, token embedding lookup,
 * batch embeddings, and mathematical cosine similarity.
 */

import type {
  EmbeddingConfig,
  EmbeddingVector,
  IEmbeddingEngine,
  Tensor2D,
} from '../contracts/neural.js';
import { cosineSimilarity } from './math.js';

export class StandardEmbeddingEngine implements IEmbeddingEngine {
  private readonly config: EmbeddingConfig;

  constructor(customConfig?: Partial<EmbeddingConfig>) {
    this.config = {
      dimensions: 64,
      normalize: true,
      precision: 'float32',
      maxVocabSize: 32000,
      ...customConfig,
    };
  }

  /**
   * Generates a deterministic high-dimensional vector for a given integer token ID.
   */
  private generateTokenEmbedding(tokenId: number): number[] {
    const dim = this.config.dimensions;
    const vector = new Array(dim);
    for (let d = 0; d < dim; d++) {
      // Deterministic trigonometric projection
      const freq = Math.pow(10000, (2 * (d % (dim / 2))) / dim);
      const angle = (tokenId + 1) / freq + (d * 0.1);
      vector[d] = Math.sin(angle);
    }

    if (this.config.normalize) {
      const norm = Math.sqrt(vector.reduce((acc, val) => acc + val * val, 0)) || 1;
      return vector.map((v) => Number((v / norm).toFixed(5)));
    }
    return vector;
  }

  public async embedTokens(tokenIds: readonly number[]): Promise<Tensor2D> {
    return tokenIds.map((id) => this.generateTokenEmbedding(id));
  }

  public async embedText(text: string): Promise<EmbeddingVector> {
    const dim = this.config.dimensions;
    const values = new Array(dim).fill(0);

    if (!text || text.trim().length === 0) {
      return { values, dimensions: dim };
    }

    // Hash subwords and accumulate dimensional projection
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      const slot = (code * 37 + i * 13) % dim;
      values[slot] += (code % 15) / 15;
    }

    // Normalization
    const norm = Math.sqrt(values.reduce((sum, v) => sum + v * v, 0)) || 1;
    const normalized = values.map((v) => Number((v / norm).toFixed(5)));

    return {
      values: normalized,
      dimensions: dim,
    };
  }

  public async embedBatch(texts: readonly string[]): Promise<readonly EmbeddingVector[]> {
    return Promise.all(texts.map((t) => this.embedText(t)));
  }

  public computeCosineSimilarity(a: readonly number[], b: readonly number[]): number {
    return cosineSimilarity(a, b);
  }

  public getDimensions(): number {
    return this.config.dimensions;
  }

  public getConfig(): EmbeddingConfig {
    return this.config;
  }
}
