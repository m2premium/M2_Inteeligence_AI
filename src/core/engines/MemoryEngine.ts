/**
 * Layer 05: Memory & Controlled Self-Learning Engine (Phase 5)
 *
 * Implements the unified, persistent, versioned memory architecture:
 * - Multi-tier storage: working, short_term, long_term, episodic, semantic, user_provided, research_derived
 * - Epistemic classification: VERIFIED, SOURCE_SUPPORTED, USER_PROVIDED, INFERRED, UNVERIFIED, CONFLICTING, OUTDATED
 * - Auditable 9-stage Controlled Self-Learning Pipeline with rigorous Safety Gate
 * - Zero model-weight modification: Memory-grounded assimilation preventing poisoning
 * - Hybrid BM25 lexical + dense neural vector retrieval
 * - Non-silent contradiction and conflict exposure
 * - Cryptographic SHA-256 provenance tracking
 * - Full versioning, snapshots, diffs, and atomic rollback
 * - Feedback assimilation, retention policies, and safe schema migration
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type {
  ControlledLearningReport,
  IAgentEngineMemoryBridge,
  IControlledSelfLearningPipeline,
  IFeedbackAssimilationEngine,
  IKnowledgeEngineMemoryBridge,
  ILearnedConceptManager,
  IMemoryBackupSyncManager,
  IMemoryConflictDetector,
  IMemoryEngine,
  IMemoryRetrievalEngine,
  IMemoryStorageSubsystem,
  IMemoryVersioningManager,
  IPermissionsEngineMemoryBridge,
  IRetentionPolicyManager,
  IToolEngineMemoryBridge,
  MemoryItem,
  MemoryTier,
  SelfLearningInput,
} from '../contracts/memory.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

import { MemoryStorageSubsystem, computeSimpleSha256 } from '../memory/MemoryStorageSubsystem.js';
import { LearnedConceptManager } from '../memory/LearnedConceptManager.js';
import { MemoryConflictDetector } from '../memory/MemoryConflictDetector.js';
import { MemoryRetrievalEngine } from '../memory/MemoryRetrievalEngine.js';
import { ControlledSelfLearningPipeline } from '../memory/ControlledSelfLearningPipeline.js';
import { MemoryVersioningPolicyEngine } from '../memory/MemoryVersioningPolicyEngine.js';
import { FeedbackAssimilationEngine } from '../memory/FeedbackAssimilationEngine.js';
import { MemoryBackupSyncManager } from '../memory/MemoryBackupSyncManager.js';
import {
  AgentEngineMemoryBridge,
  KnowledgeEngineMemoryBridge,
  PermissionsEngineMemoryBridge,
  ToolEngineMemoryBridge,
} from '../memory/MemoryFutureBridges.js';
import { PartitionedKnowledgeMemory } from '../knowledge/UniversalResearchOrchestrator.js';

export class MemoryEngine implements IMemoryEngine {
  public readonly metadata: EngineMetadata = {
    id: 'memory_engine',
    name: 'Memory and Controlled Self-Learning Engine',
    layer: 5,
    tier: 'memory_knowledge',
    version: '5.0.0',
    supportedApiVersions: ['v1', 'v2', 'v3', 'v4', 'v5'],
    dependencies: [],
    capabilities: [
      'working_memory',
      'short_term_memory',
      'long_term_memory',
      'episodic_task_memory',
      'semantic_concept_memory',
      'user_provided_storage',
      'research_derived_storage',
      'controlled_self_learning',
      'epistemic_classification',
      'hybrid_vector_retrieval',
      'non_silent_conflict_detection',
      'provenance_sha256_tracking',
      'memory_versioning_rollback',
      'retention_ttl_policies',
      'feedback_reinforcement',
      'offline_sync_migration',
    ],
    description:
      'Persistent, versioned memory architecture with controlled 9-stage self-learning, multi-tier isolation, non-silent conflict exposure, and safe schema migration.',
  };

  private status: EngineStatus = 'registered';

  // Subsystems
  private readonly storageSubsystem: MemoryStorageSubsystem;
  private readonly conceptManager: LearnedConceptManager;
  private readonly conflictDetector: MemoryConflictDetector;
  private readonly retrievalEngine: MemoryRetrievalEngine;
  private readonly selfLearningPipeline: ControlledSelfLearningPipeline;
  private readonly versioningPolicyEngine: MemoryVersioningPolicyEngine;
  private readonly feedbackEngine: FeedbackAssimilationEngine;
  private readonly backupSyncManager: MemoryBackupSyncManager;

  // Bridges
  private readonly agentBridge: AgentEngineMemoryBridge;
  private readonly knowledgeBridge: KnowledgeEngineMemoryBridge;
  private readonly toolBridge: ToolEngineMemoryBridge;
  private readonly permissionsBridge: PermissionsEngineMemoryBridge;

  constructor() {
    this.storageSubsystem = new MemoryStorageSubsystem();
    this.conceptManager = new LearnedConceptManager();
    this.conflictDetector = new MemoryConflictDetector(this.storageSubsystem);
    this.retrievalEngine = new MemoryRetrievalEngine(this.storageSubsystem);
    this.selfLearningPipeline = new ControlledSelfLearningPipeline(
      this.storageSubsystem,
      this.conceptManager,
      this.conflictDetector
    );
    this.versioningPolicyEngine = new MemoryVersioningPolicyEngine(this.storageSubsystem);
    this.feedbackEngine = new FeedbackAssimilationEngine(this.storageSubsystem);
    this.backupSyncManager = new MemoryBackupSyncManager(this.storageSubsystem, this.conceptManager);

    this.agentBridge = new AgentEngineMemoryBridge(this.backupSyncManager);
    this.knowledgeBridge = new KnowledgeEngineMemoryBridge(this.storageSubsystem);
    this.toolBridge = new ToolEngineMemoryBridge();
    this.permissionsBridge = new PermissionsEngineMemoryBridge();
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.status = 'active';

    // Bridge with Phase 2 Neural Intelligence if registered in container
    try {
      const neuralEngine = context.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
      if (neuralEngine) {
        this.retrievalEngine.setNeuralEngine(neuralEngine);
      }
    } catch {
      // Graceful fallback
    }

    // Snapshot baseline items
    const all = this.storageSubsystem.getAll();
    for (const item of all) {
      this.versioningPolicyEngine.createSnapshot(item, 'Initial engine baseline state', 'system_init');
    }
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const allItems = this.storageSubsystem.getAll();
    const concepts = this.conceptManager.listConcepts();
    const disputes = this.conflictDetector.listOpenDisputes();
    const gatedProposals = this.selfLearningPipeline.listGatedProposals();

    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active',
      status: this.status,
      latencyMs: 1,
      message: `Layer 05 Memory Engine operational. Items: ${allItems.length}, Concepts: ${concepts.length}, Open Disputes: ${disputes.length}`,
      details: {
        totalItems: allItems.length,
        conceptsCount: concepts.length,
        openDisputesCount: disputes.length,
        gatedProposalsCount: gatedProposals.length,
        workingCount: this.storageSubsystem.listByTier('working').length,
        shortTermCount: this.storageSubsystem.listByTier('short_term').length,
        longTermCount: this.storageSubsystem.listByTier('long_term').length,
        episodicCount: this.storageSubsystem.listByTier('episodic').length,
        semanticCount: this.storageSubsystem.listByTier('semantic').length,
        userProvidedCount: this.storageSubsystem.listByTier('user_provided').length,
        researchDerivedCount: this.storageSubsystem.listByTier('research_derived').length,
        isOnline: this.backupSyncManager.isOnline(),
      },
      timestamp: Date.now(),
    };
  }

  // ==========================================================================
  // Phase 1 Backward-Compatible Methods
  // ==========================================================================

  public async store(
    key: string,
    content: string,
    tier: MemoryTier = 'working',
    importance: number = 0.5
  ): Promise<MemoryItem> {
    const stored = await this.storageSubsystem.store({
      key,
      content,
      tier,
      importanceScore: Math.max(0, Math.min(1, importance)),
      confidenceScore: tier === 'user_provided' ? 0.95 : 0.8,
      verificationStatus: tier === 'user_provided' ? 'USER_PROVIDED' : 'SOURCE_SUPPORTED',
      lifecycleStatus: 'active',
      provenance: {
        sourceType: tier === 'user_provided' ? 'user' : 'system',
        sourceRef: `key:${key}`,
        contentHashSha256: computeSimpleSha256(content),
        authorOrAgentId: 'operator',
        retrievedAt: Date.now(),
      },
      riskAssessment: {
        level: 'low',
        category: 'general',
        requiresPermission: false,
      },
      tags: [tier, 'stored_v1_api'],
    });

    this.versioningPolicyEngine.createSnapshot(stored, 'Stored via memory API', 'operator');
    return stored;
  }

  public async retrieve(key: string): Promise<MemoryItem | undefined> {
    return this.storageSubsystem.get(key);
  }

  public searchByTier(tier: MemoryTier): readonly MemoryItem[] {
    return this.storageSubsystem.listByTier(tier);
  }

  public async compactMemory(): Promise<{ readonly itemsCompacted: number; readonly freedSlots: number }> {
    const report = await this.versioningPolicyEngine.applyRetentionPolicy(
      this.versioningPolicyEngine.getPolicy()
    );
    return {
      itemsCompacted: report.forgottenCount,
      freedSlots: report.forgottenCount,
    };
  }

  public async clearTier(tier: MemoryTier): Promise<void> {
    this.storageSubsystem.clearTier(tier);
  }

  // ==========================================================================
  // Subsystem Accessors
  // ==========================================================================

  public getStorageSubsystem(): IMemoryStorageSubsystem {
    return this.storageSubsystem;
  }

  public getConceptManager(): ILearnedConceptManager {
    return this.conceptManager;
  }

  public getRetrievalEngine(): IMemoryRetrievalEngine {
    return this.retrievalEngine;
  }

  public getConflictDetector(): IMemoryConflictDetector {
    return this.conflictDetector;
  }

  public getSelfLearningPipeline(): IControlledSelfLearningPipeline {
    return this.selfLearningPipeline;
  }

  public getVersioningManager(): IMemoryVersioningManager {
    return this.versioningPolicyEngine;
  }

  public getRetentionManager(): IRetentionPolicyManager {
    return this.versioningPolicyEngine;
  }

  public getFeedbackEngine(): IFeedbackAssimilationEngine {
    return this.feedbackEngine;
  }

  public getBackupSyncManager(): IMemoryBackupSyncManager {
    return this.backupSyncManager;
  }

  // ==========================================================================
  // Controlled Learning Directives
  // ==========================================================================

  public async learnFromResearch(input: SelfLearningInput): Promise<ControlledLearningReport> {
    return this.selfLearningPipeline.executeSelfLearning(input);
  }

  public async correctMemory(
    id: string,
    newContent: string,
    reason: string,
    correctedBy: string = 'operator'
  ): Promise<MemoryItem> {
    const existing = await this.storageSubsystem.get(id);
    if (!existing) {
      throw new Error(`Cannot correct non-existent memory item with ID: ${id}`);
    }

    const previousContent = existing.content;
    const correctionHistory = existing.correctionHistory ? [...existing.correctionHistory] : [];
    correctionHistory.push({
      correctionId: `corr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      previousContent,
      newContent,
      reason,
      correctedBy,
    });

    const updated = await this.storageSubsystem.update(id, {
      content: newContent,
      verificationStatus: 'USER_PROVIDED',
      lifecycleStatus: 'active',
      correctionHistory,
    });

    this.versioningPolicyEngine.createSnapshot(
      updated,
      `Correction applied: ${reason}`,
      correctedBy
    );

    return updated;
  }

  public async invalidateMemory(id: string, reason: string): Promise<MemoryItem> {
    const existing = await this.storageSubsystem.get(id);
    if (!existing) {
      throw new Error(`Cannot invalidate non-existent memory item with ID: ${id}`);
    }

    const updated = await this.storageSubsystem.update(id, {
      verificationStatus: 'OUTDATED',
      lifecycleStatus: 'invalidated',
    });

    this.versioningPolicyEngine.createSnapshot(
      updated,
      `Invalidated: ${reason}`,
      'system_audit'
    );

    return updated;
  }

  // ==========================================================================
  // Future Engine Bridges
  // ==========================================================================

  public getAgentBridge(): IAgentEngineMemoryBridge {
    return this.agentBridge;
  }

  public getKnowledgeBridge(): IKnowledgeEngineMemoryBridge {
    return this.knowledgeBridge;
  }

  public getToolBridge(): IToolEngineMemoryBridge {
    return this.toolBridge;
  }

  public getPermissionsBridge(): IPermissionsEngineMemoryBridge {
    return this.permissionsBridge;
  }

  public getPartitionedKnowledgeMemory(): PartitionedKnowledgeMemory {
    return PartitionedKnowledgeMemory.getInstance();
  }
}
