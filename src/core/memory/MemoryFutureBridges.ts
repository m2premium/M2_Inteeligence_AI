/**
 * Layer 05: Future Engine Bridges
 * Provides clean, decoupled interfaces for Agent (Layer 03), Knowledge (Layer 04),
 * Tool (Layer 06), and Permissions (Layer 11) engines.
 */

import type {
  EpisodicTaskMemory,
  IAgentEngineMemoryBridge,
  IKnowledgeEngineMemoryBridge,
  IPermissionsEngineMemoryBridge,
  IToolEngineMemoryBridge,
  MemoryItem,
  MemoryRiskAssessment,
} from '../contracts/memory.js';
import type { MemoryStorageSubsystem } from './MemoryStorageSubsystem.js';
import type { MemoryBackupSyncManager } from './MemoryBackupSyncManager.js';
import { computeSimpleSha256 } from './MemoryStorageSubsystem.js';

export class AgentEngineMemoryBridge implements IAgentEngineMemoryBridge {
  constructor(private readonly backupSync: MemoryBackupSyncManager) {}

  public async recordEpisodicTask(
    episodeInput: Omit<EpisodicTaskMemory, 'episodeId' | 'timestamp'>
  ): Promise<EpisodicTaskMemory> {
    const episodeId = `ep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const episode: EpisodicTaskMemory = {
      ...episodeInput,
      episodeId,
      timestamp: Date.now(),
    };

    this.backupSync.recordEpisode(episode);
    return episode;
  }

  public async recallRelevantExperiences(goal: string, limit: number = 5): Promise<readonly EpisodicTaskMemory[]> {
    const allEpisodes = this.backupSync.getEpisodes();
    const goalTokens = goal.toLowerCase().split(/\s+/).filter(t => t.length > 2);

    const scored = allEpisodes.map(ep => {
      let matches = 0;
      const text = `${ep.goal} ${ep.lessonsLearned.join(' ')}`.toLowerCase();
      for (const t of goalTokens) {
        if (text.includes(t)) matches++;
      }
      return { ep, score: matches };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.ep);
  }
}

export class KnowledgeEngineMemoryBridge implements IKnowledgeEngineMemoryBridge {
  constructor(private readonly storage: MemoryStorageSubsystem) {}

  public async assimilateResearchedDocument(
    docId: string,
    title: string,
    content: string,
    citations: readonly string[]
  ): Promise<readonly MemoryItem[]> {
    const key = `knowledge:doc:${docId.toLowerCase().replace(/[^a-z0-9_]/g, '_')}`;
    const stored = await this.storage.store({
      key,
      content,
      tier: 'research_derived',
      importanceScore: 0.88,
      confidenceScore: 0.9,
      verificationStatus: 'SOURCE_SUPPORTED',
      lifecycleStatus: 'active',
      provenance: {
        sourceType: 'research',
        sourceRef: docId,
        sourceTitle: title,
        citationId: citations[0] || 'cit-layer04',
        contentHashSha256: computeSimpleSha256(content),
        authorOrAgentId: 'knowledge_research_engine',
        retrievedAt: Date.now(),
      },
      riskAssessment: {
        level: 'low',
        category: 'general',
        requiresPermission: false,
      },
      tags: ['layer04_assimilated', 'document', docId],
    });

    return [stored];
  }
}

export class ToolEngineMemoryBridge implements IToolEngineMemoryBridge {
  private readonly toolMetrics: Map<string, { calls: number; successes: number; totalMs: number }> = new Map();

  public recordToolUsage(toolName: string, success: boolean, executionTimeMs: number): void {
    const current = this.toolMetrics.get(toolName) || { calls: 0, successes: 0, totalMs: 0 };
    this.toolMetrics.set(toolName, {
      calls: current.calls + 1,
      successes: current.successes + (success ? 1 : 0),
      totalMs: current.totalMs + executionTimeMs,
    });
  }

  public getToolMetrics(): Record<string, { calls: number; successRate: number; avgMs: number }> {
    const res: Record<string, { calls: number; successRate: number; avgMs: number }> = {};
    for (const [name, data] of this.toolMetrics.entries()) {
      res[name] = {
        calls: data.calls,
        successRate: data.calls > 0 ? Number((data.successes / data.calls).toFixed(2)) : 0,
        avgMs: data.calls > 0 ? Math.round(data.totalMs / data.calls) : 0,
      };
    }
    return res;
  }
}

export class PermissionsEngineMemoryBridge implements IPermissionsEngineMemoryBridge {
  public validateLearningPermission(category: MemoryRiskAssessment['category']): boolean {
    // Categories that are safe for automatic learning
    if (category === 'general') return true;
    // Sensitive/critical categories require explicit operator authorization
    return false;
  }
}
