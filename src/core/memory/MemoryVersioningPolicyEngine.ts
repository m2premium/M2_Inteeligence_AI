/**
 * Layer 05: Memory Versioning & Retention Policy Engine
 * Supports immutable snapshot histories, granular version diffs, atomic rollbacks,
 * and customizable retention/forget policies with TTL expiration.
 */

import type {
  ForgetFilter,
  ForgetReport,
  IMemoryStorageSubsystem,
  IMemoryVersioningManager,
  IRetentionPolicyManager,
  MemoryDiff,
  MemoryItem,
  MemoryTier,
  MemoryVersionSnapshot,
  RetentionPolicy,
} from '../contracts/memory.js';

export class MemoryVersioningPolicyEngine implements IMemoryVersioningManager, IRetentionPolicyManager {
  private readonly versionSnapshots: Map<string, MemoryVersionSnapshot[]> = new Map();
  private policy: RetentionPolicy = {
    tierTtlsMs: {
      working: 3600000,      // 1 hour
      short_term: 86400000,  // 24 hours
    },
    minImportanceThreshold: 0.2,
    maxItemsPerTier: {
      working: 100,
      short_term: 250,
      episodic: 500,
      long_term: 2000,
      semantic: 2000,
      user_provided: 1000,
      research_derived: 2000,
    },
    preserveTags: ['pinned', 'critical', 'core', 'system', 'user_preference'],
  };

  constructor(private readonly storage: IMemoryStorageSubsystem) {}

  // ==========================================================================
  // Versioning & Rollback
  // ==========================================================================

  public createSnapshot(item: MemoryItem, changeNote: string, author: string): MemoryVersionSnapshot {
    const snapshots = this.versionSnapshots.get(item.id) || [];
    const snapshot: MemoryVersionSnapshot = {
      version: item.version,
      timestamp: Date.now(),
      itemSnapshot: { ...item },
      changeNote,
      author,
    };

    snapshots.push(snapshot);
    this.versionSnapshots.set(item.id, snapshots);
    return snapshot;
  }

  public getVersionHistory(itemId: string): readonly MemoryVersionSnapshot[] {
    return this.versionSnapshots.get(itemId) || [];
  }

  public diffVersions(itemId: string, vA: number, vB: number): MemoryDiff | null {
    const history = this.versionSnapshots.get(itemId) || [];
    const snapA = history.find(s => s.version === vA);
    const snapB = history.find(s => s.version === vB);

    if (!snapA || !snapB) return null;

    return {
      itemId,
      fromVersion: vA,
      toVersion: vB,
      contentChanged: snapA.itemSnapshot.content !== snapB.itemSnapshot.content,
      importanceDelta: Number((snapB.itemSnapshot.importanceScore - snapA.itemSnapshot.importanceScore).toFixed(3)),
      confidenceDelta: Number((snapB.itemSnapshot.confidenceScore - snapA.itemSnapshot.confidenceScore).toFixed(3)),
      oldStatus: snapA.itemSnapshot.verificationStatus,
      newStatus: snapB.itemSnapshot.verificationStatus,
    };
  }

  public async rollbackToVersion(itemId: string, targetVersion: number): Promise<MemoryItem | null> {
    const history = this.versionSnapshots.get(itemId);
    if (!history) return null;

    const targetSnapshot = history.find(s => s.version === targetVersion);
    if (!targetSnapshot) return null;

    const current = await this.storage.get(itemId);
    if (!current) return null;

    // Snapshot current before rollback
    this.createSnapshot(current, `Rollback initiated targeting v${targetVersion}`, 'system_rollback');

    const restored = await this.storage.update(itemId, {
      content: targetSnapshot.itemSnapshot.content,
      importanceScore: targetSnapshot.itemSnapshot.importanceScore,
      confidenceScore: targetSnapshot.itemSnapshot.confidenceScore,
      verificationStatus: targetSnapshot.itemSnapshot.verificationStatus,
      lifecycleStatus: targetSnapshot.itemSnapshot.lifecycleStatus,
      version: current.version + 1,
    });

    // Log the rollback snapshot
    this.createSnapshot(restored, `Rolled back to state of v${targetVersion}`, 'system_rollback');
    return restored;
  }

  // ==========================================================================
  // Retention & Forget Policies
  // ==========================================================================

  public getPolicy(): RetentionPolicy {
    return { ...this.policy };
  }

  public setPolicy(policy: RetentionPolicy): void {
    this.policy = { ...policy };
  }

  public async applyRetentionPolicy(policy: RetentionPolicy): Promise<ForgetReport> {
    const now = Date.now();
    const allItems = this.storage.getAll();
    const forgottenDetails: Array<{ id: string; key: string; tier: MemoryTier }> = [];
    let freedBytes = 0;

    for (const item of allItems) {
      // Never prune preserved tags
      if (item.tags.some(t => policy.preserveTags.includes(t))) {
        continue;
      }

      // Check TTL
      const ttl = policy.tierTtlsMs[item.tier];
      if (ttl !== undefined && now - item.accessedAt > ttl) {
        freedBytes += item.content.length + 128;
        await this.storage.delete(item.id);
        forgottenDetails.push({ id: item.id, key: item.key, tier: item.tier });
        continue;
      }

      // Check low importance threshold
      if (item.tier === 'working' && item.importanceScore < policy.minImportanceThreshold) {
        freedBytes += item.content.length + 128;
        await this.storage.delete(item.id);
        forgottenDetails.push({ id: item.id, key: item.key, tier: item.tier });
      }
    }

    return {
      forgottenCount: forgottenDetails.length,
      freedMemoryBytes: freedBytes,
      details: forgottenDetails,
    };
  }

  public async forgetByFilter(filter: ForgetFilter): Promise<ForgetReport> {
    const allItems = this.storage.getAll();
    const forgottenDetails: Array<{ id: string; key: string; tier: MemoryTier }> = [];
    let freedBytes = 0;

    for (const item of allItems) {
      if (filter.tier && item.tier !== filter.tier) continue;
      if (filter.keyPrefix && !item.key.startsWith(filter.keyPrefix)) continue;
      if (filter.olderThanTimestamp && item.createdAt >= filter.olderThanTimestamp) continue;
      if (filter.maxImportance !== undefined && item.importanceScore > filter.maxImportance) continue;
      if (filter.verificationStatus && item.verificationStatus !== filter.verificationStatus) continue;
      if (filter.sourceRef && item.provenance.sourceRef !== filter.sourceRef) continue;
      if (filter.tags && filter.tags.length > 0) {
        const matchesTag = filter.tags.some(t => item.tags.includes(t));
        if (!matchesTag) continue;
      }

      freedBytes += item.content.length + 128;
      await this.storage.delete(item.id);
      forgottenDetails.push({ id: item.id, key: item.key, tier: item.tier });
    }

    return {
      forgottenCount: forgottenDetails.length,
      freedMemoryBytes: freedBytes,
      details: forgottenDetails,
    };
  }
}
