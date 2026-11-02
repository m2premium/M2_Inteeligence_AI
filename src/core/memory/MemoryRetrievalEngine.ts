/**
 * Layer 05: Memory Retrieval Engine
 * Hybrid retrieval combining lexical keyword scoring (BM25-style) with
 * dense continuous vector embeddings (Phase 2 Neural Engine), recency decay,
 * and importance weighting.
 */

import type {
  IMemoryRetrievalEngine,
  IMemoryStorageSubsystem,
  MemoryItem,
  MemoryRetrievalQuery,
  MemoryRetrievalResult,
} from '../contracts/memory.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

export class MemoryRetrievalEngine implements IMemoryRetrievalEngine {
  private neuralEngine?: IDeepNeuralIntelligenceEngine;

  constructor(private readonly storage: IMemoryStorageSubsystem) {}

  public setNeuralEngine(neural: IDeepNeuralIntelligenceEngine): void {
    this.neuralEngine = neural;
  }

  public async searchHybrid(query: MemoryRetrievalQuery): Promise<readonly MemoryRetrievalResult[]> {
    const allItems = this.storage.getAll();
    const now = Date.now();

    // 1. Filter candidates
    const candidates = allItems.filter(item => {
      if (item.lifecycleStatus === 'archived' || item.lifecycleStatus === 'invalidated') {
        return false;
      }
      if (query.tiers && query.tiers.length > 0 && !query.tiers.includes(item.tier)) {
        return false;
      }
      if (query.minConfidence !== undefined && item.confidenceScore < query.minConfidence) {
        return false;
      }
      if (
        query.verificationStatuses &&
        query.verificationStatuses.length > 0 &&
        !query.verificationStatuses.includes(item.verificationStatus)
      ) {
        return false;
      }
      if (query.tags && query.tags.length > 0) {
        const hasMatchingTag = query.tags.some(t => item.tags.includes(t));
        if (!hasMatchingTag) return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      return [];
    }

    const queryNorm = query.query.toLowerCase().trim();
    const queryTokens = queryNorm.split(/\s+/).filter(t => t.length > 1);

    // Weights
    const semanticWeight = query.semanticWeight !== undefined ? Math.max(0, Math.min(1, query.semanticWeight)) : 0.45;
    const keywordWeight = 1.0 - semanticWeight;
    const importanceWeight = query.importanceWeight !== undefined ? query.importanceWeight : 0.2;
    const recencyWeight = query.recencyWeight !== undefined ? query.recencyWeight : 0.15;

    // Optional query embedding
    let queryEmbedding: readonly number[] | undefined;
    if (this.neuralEngine && semanticWeight > 0.05) {
      try {
        const embVector = await this.neuralEngine.embedText(query.query);
        queryEmbedding = embVector.values;
      } catch {
        // Fallback gracefully to lexical
      }
    }

    const scoredResults: MemoryRetrievalResult[] = [];

    for (const item of candidates) {
      // 1. Lexical Keyword Score
      const itemKeyLower = item.key.toLowerCase();
      const itemContentLower = item.content.toLowerCase();
      let matches = 0;
      let exactKeyMatch = itemKeyLower.includes(queryNorm) ? 1.0 : 0.0;

      for (const token of queryTokens) {
        if (itemContentLower.includes(token)) matches += 1.5;
        if (itemKeyLower.includes(token)) matches += 2.0;
      }
      const keywordScore = Math.min(1.0, (matches / Math.max(1, queryTokens.length * 1.5)) * 0.7 + exactKeyMatch * 0.3);

      // 2. Semantic Vector Score
      let semanticScore = 0;
      if (queryEmbedding && item.embedding && item.embedding.length === queryEmbedding.length) {
        semanticScore = this.cosineSimilarity(queryEmbedding, item.embedding);
      } else if (queryTokens.length > 0) {
        // Pseudo-semantic fallback based on term distribution
        semanticScore = keywordScore * 0.85;
      }

      // 3. Importance Score
      const importanceScore = item.importanceScore;

      // 4. Recency Score (Exponential temporal decay: halflife ~ 7 days)
      const ageHours = (now - item.accessedAt) / (1000 * 60 * 60);
      const recencyScore = Math.exp(-ageHours / (24 * 7));

      // Combined hybrid score
      const combinedScore =
        (keywordScore * keywordWeight + semanticScore * semanticWeight) * 0.65 +
        importanceScore * importanceWeight +
        recencyScore * recencyWeight;

      if (combinedScore > 0.1 || keywordScore > 0.15) {
        const snippet = this.extractSnippet(item.content, queryTokens);
        scoredResults.push({
          item,
          combinedScore: Math.min(1.0, combinedScore),
          keywordScore: Math.min(1.0, keywordScore),
          semanticScore: Math.min(1.0, semanticScore),
          importanceScore,
          recencyScore: Math.min(1.0, recencyScore),
          matchedSnippet: snippet,
        });
      }
    }

    scoredResults.sort((a, b) => b.combinedScore - a.combinedScore);

    const limit = query.limit || 10;
    return scoredResults.slice(0, limit);
  }

  private cosineSimilarity(a: readonly number[], b: readonly number[]): number {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : Math.max(0, Math.min(1, dot / denom));
  }

  private extractSnippet(content: string, tokens: readonly string[]): string {
    if (content.length <= 160) return content;
    const lower = content.toLowerCase();
    for (const token of tokens) {
      const idx = lower.indexOf(token);
      if (idx >= 0) {
        const start = Math.max(0, idx - 40);
        const end = Math.min(content.length, idx + 120);
        return `${start > 0 ? '...' : ''}${content.slice(start, end).trim()}${end < content.length ? '...' : ''}`;
      }
    }
    return `${content.slice(0, 150)}...`;
  }
}
