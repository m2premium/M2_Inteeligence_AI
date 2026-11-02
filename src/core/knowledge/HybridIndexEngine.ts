/**
 * Hybrid Knowledge Indexing & Retrieval Engine
 * Combines lexical BM25/keyword frequency scoring with dense vector cosine similarity.
 * Leverages Phase 2 Deep Neural Intelligence Engine for embeddings without duplication.
 */

import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';
import type {
  DocumentChunk,
  HybridSearchResult,
  IKnowledgeIndex,
  InformationVerificationStatus,
  KnowledgeIndexRecord,
  ParsedDocument,
  SourceCredibilityTier,
} from '../contracts/knowledge.js';

export class HybridIndexEngine implements IKnowledgeIndex {
  private readonly records: Map<string, KnowledgeIndexRecord> = new Map();
  private neuralEngine?: IDeepNeuralIntelligenceEngine;

  constructor(neuralEngine?: IDeepNeuralIntelligenceEngine) {
    this.neuralEngine = neuralEngine;
  }

  public setNeuralEngine(engine: IDeepNeuralIntelligenceEngine): void {
    this.neuralEngine = engine;
  }

  public async indexDocument(
    parsedDoc: ParsedDocument,
    sourceTier: SourceCredibilityTier
  ): Promise<KnowledgeIndexRecord> {
    const id = `index-${parsedDoc.documentId}`;

    // Generate or compute embedding vector
    const embedding = await this.computeEmbedding(parsedDoc.rawText);

    // Tag chunks with embeddings
    const chunksWithEmbeddings: DocumentChunk[] = await Promise.all(
      parsedDoc.chunks.map(async (c) => ({
        ...c,
        embedding: await this.computeEmbedding(c.content),
      }))
    );

    // Initial verification status based on source tier
    let initialStatus: InformationVerificationStatus = 'SOURCE_SUPPORTED';
    if (sourceTier === 'PEER_REVIEWED_ACADEMIC' || sourceTier === 'OFFICIAL_DOCUMENTATION') {
      initialStatus = 'SOURCE_SUPPORTED';
    } else if (sourceTier === 'USER_SUPPLIED_DOCUMENT') {
      initialStatus = 'USER_PROVIDED';
    } else if (sourceTier === 'UNVERIFIED_PUBLIC_WEB') {
      initialStatus = 'UNVERIFIED';
    }

    const record: KnowledgeIndexRecord = {
      id,
      documentId: parsedDoc.documentId,
      title: parsedDoc.title,
      content: parsedDoc.rawText,
      source: parsedDoc.sourceUrl,
      sourceTier,
      verificationStatus: initialStatus,
      tags: parsedDoc.extractedMetadata.keywords,
      contentHashSha256: parsedDoc.contentHashSha256,
      indexedAt: Date.now(),
      embedding,
      chunks: chunksWithEmbeddings,
    };

    this.records.set(id, record);
    return record;
  }

  public async removeDocument(id: string): Promise<boolean> {
    return this.records.delete(id);
  }

  public async searchHybrid(
    query: string,
    options?: {
      readonly limit?: number;
      readonly minScore?: number;
      readonly semanticWeight?: number;
      readonly filterTier?: SourceCredibilityTier;
    }
  ): Promise<readonly HybridSearchResult[]> {
    const limit = options?.limit || 5;
    const minScore = options?.minScore || 0.15;
    const semanticWeight = options?.semanticWeight ?? 0.5;
    const queryEmbedding = await this.computeEmbedding(query);
    const normalizedQuery = query.toLowerCase();
    const queryTokens = normalizedQuery.split(/\s+/).filter((t) => t.length >= 2);

    const results: HybridSearchResult[] = [];

    for (const record of this.records.values()) {
      if (options?.filterTier && record.sourceTier !== options.filterTier) {
        continue;
      }

      // 1. Lexical BM25-style keyword score
      let keywordScore = 0;
      const lowerTitle = record.title.toLowerCase();
      const lowerContent = record.content.toLowerCase();

      for (const token of queryTokens) {
        if (lowerTitle.includes(token)) keywordScore += 0.4;
        if (lowerContent.includes(token)) keywordScore += 0.2;
        if (record.tags.some((t) => t.toLowerCase().includes(token))) keywordScore += 0.3;
      }
      keywordScore = Math.min(1.0, keywordScore);

      // 2. Semantic vector cosine similarity
      let semanticScore = 0;
      let bestChunk: DocumentChunk | undefined;

      if (queryEmbedding && record.embedding) {
        semanticScore = this.cosineSimilarity(queryEmbedding, record.embedding);

        // Find chunk with highest semantic similarity
        let highestChunkSim = -1;
        for (const chunk of record.chunks) {
          if (chunk.embedding) {
            const sim = this.cosineSimilarity(queryEmbedding, chunk.embedding);
            if (sim > highestChunkSim) {
              highestChunkSim = sim;
              bestChunk = chunk;
            }
          }
        }
        if (highestChunkSim > semanticScore) {
          semanticScore = (semanticScore + highestChunkSim) / 2;
        }
      } else {
        semanticScore = keywordScore * 0.8;
      }

      // 3. Combined Hybrid Score
      const combinedScore = keywordScore * (1 - semanticWeight) + semanticScore * semanticWeight;

      if (combinedScore >= minScore) {
        const matchedSnippet = bestChunk
          ? bestChunk.content.slice(0, 180) + (bestChunk.content.length > 180 ? '...' : '')
          : record.content.slice(0, 180) + (record.content.length > 180 ? '...' : '');

        results.push({
          record,
          matchedChunk: bestChunk,
          combinedScore: Math.round(combinedScore * 1000) / 1000,
          keywordScore: Math.round(keywordScore * 1000) / 1000,
          semanticScore: Math.round(semanticScore * 1000) / 1000,
          matchedSnippet,
          verificationStatus: record.verificationStatus,
        });
      }
    }

    return results.sort((a, b) => b.combinedScore - a.combinedScore).slice(0, limit);
  }

  public getAllRecords(): readonly KnowledgeIndexRecord[] {
    return Array.from(this.records.values());
  }

  public getRecord(id: string): KnowledgeIndexRecord | undefined {
    return this.records.get(id);
  }

  private async computeEmbedding(text: string): Promise<readonly number[]> {
    if (this.neuralEngine) {
      try {
        const embeddingResult = await this.neuralEngine.embedText(text);
        if (embeddingResult && embeddingResult.values) {
          return embeddingResult.values;
        }
      } catch {
        // Fallback to internal projection
      }
    }

    // Built-in deterministic dense vector projection (64 dimensions)
    const dim = 64;
    const vec = new Array(dim).fill(0);
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      for (let j = 0; j < w.length; j++) {
        const code = w.charCodeAt(j);
        const idx = (code + i * 7 + j * 13) % dim;
        vec[idx] += 1 / (j + 1);
      }
    }

    // Normalize to unit length
    let norm = 0;
    for (let d = 0; d < dim; d++) norm += vec[d] * vec[d];
    norm = Math.sqrt(norm);
    if (norm > 0) {
      for (let d = 0; d < dim; d++) vec[d] /= norm;
    }

    return vec;
  }

  private cosineSimilarity(a: readonly number[], b: readonly number[]): number {
    const len = Math.min(a.length, b.length);
    if (len === 0) return 0;

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < len; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) return 0;
    const sim = dot / (Math.sqrt(normA) * Math.sqrt(normB));
    return Math.max(0, Math.min(1.0, (sim + 1) / 2)); // map [-1, 1] to [0, 1]
  }
}
