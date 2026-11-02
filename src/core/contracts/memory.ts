/**
 * M2 Intelligence AI - Layer 05: Memory & Controlled Self-Learning Engine Contracts (Phase 5)
 *
 * Defines the complete, persistent, versioned memory architecture:
 * 1. Short-term/context memory (working, active tasks, session state)
 * 2. Long-term persistent memory (durable facts, cross-session preferences)
 * 3. Episodic/task memory (task histories, tool invocations, execution outcomes)
 * 4. Semantic knowledge memory (structured concepts, entities, relational propositions)
 * 5. User-provided knowledge storage (explicit instructions, pinned rules)
 * 6. Research-derived knowledge storage (Layer 04 findings, citations, SHA-256 hashes)
 * 7. Learned-concept representation (attributes, hierarchy, relations, risk tier)
 * 8. Memory metadata, provenance, timestamp and source tracking
 * 9. Memory confidence and verification status (VERIFIED, SOURCE_SUPPORTED, USER_PROVIDED, INFERRED, UNVERIFIED, CONFLICTING, OUTDATED)
 * 10. Memory deduplication and conflict detection (non-silent discrepancy exposure)
 * 11. Memory retrieval using keyword and semantic/vector retrieval (BM25 + Cosine embeddings)
 * 12. Memory versioning and history (snapshots, diffs, atomic rollbacks)
 * 13. Memory correction and invalidation (supersededBy, audit logs)
 * 14. Forget/retention policy interface (TTL, importance pruning, privacy forget)
 * 15. Knowledge-to-memory assimilation pipeline
 * 16. Controlled Research-to-Learning pipeline (9-stage state machine + safety gate)
 * 17. Feedback-based improvement interface (positive/negative reinforcement)
 * 18. Offline memory operation and online synchronization
 * 19. Memory backup, restore and safe schema migration
 */

import type { IEngine } from './engine.js';
import type { IDeepNeuralIntelligenceEngine } from './layers.js';
import type { IAgentEngine } from './layers.js';
import type { IKnowledgeResearchEngine } from './layers.js';

// ============================================================================
// 1. Memory Tiers & Storage Categories
// ============================================================================

export type MemoryTier =
  | 'working'        // Volatile active context, conversation turns, scratchpad
  | 'short_term'     // Current session context, decaying working cache
  | 'long_term'      // Persistent durable facts, cross-session user preferences
  | 'episodic'       // Action histories, task executions, tool invocations, lessons
  | 'semantic'       // Concepts, entities, relational propositions, ontology
  | 'user_provided'  // Explicit user instructions, custom rules, pinned knowledge
  | 'research_derived'; // Assimilated Layer 04 findings with verified citations

// ============================================================================
// 2. Epistemic Classification & Verification Status
// ============================================================================

export type MemoryVerificationStatus =
  | 'VERIFIED'         // Multi-source corroborated or mathematically/formally proven
  | 'SOURCE_SUPPORTED' // Directly backed by reputable source with active citation & hash
  | 'USER_PROVIDED'    // Explicitly provided by user in prompt or settings
  | 'INFERRED'         // Deductively or inductively derived through agent reasoning
  | 'UNVERIFIED'       // Single unvetted claim or pending corroboration
  | 'CONFLICTING'      // Contradicts another stored fact; preserved with dispute record
  | 'OUTDATED';        // Superseded by newer verified information or invalidated

export type MemoryLifecycleStatus =
  | 'active'
  | 'superseded'
  | 'invalidated'
  | 'conflicting'
  | 'pending_permission' // Blocked by Safety Gate until authorized
  | 'archived';

// ============================================================================
// 3. Provenance & Metadata
// ============================================================================

export type MemorySourceType =
  | 'user'
  | 'research'
  | 'task_execution'
  | 'inference'
  | 'system'
  | 'feedback';

export interface MemoryProvenance {
  readonly sourceType: MemorySourceType;
  readonly sourceRef: string;               // URL, doc ID, user prompt ID, or task ID
  readonly sourceTitle?: string;
  readonly citationId?: string;             // Provenance citation pointer from Layer 04
  readonly contentHashSha256: string;        // SHA-256 for cryptographic integrity
  readonly authorOrAgentId: string;
  readonly retrievedAt: number;
}

export interface MemoryCorrectionRecord {
  readonly correctionId: string;
  readonly timestamp: number;
  readonly previousContent: string;
  readonly newContent: string;
  readonly reason: string;
  readonly correctedBy: string;
}

export interface MemoryRiskAssessment {
  readonly level: 'low' | 'medium' | 'high' | 'critical';
  readonly category:
    | 'general'
    | 'sensitive'
    | 'financial'
    | 'medical'
    | 'legal'
    | 'system_critical'
    | 'security_critical'
    | 'policy_changing';
  readonly requiresPermission: boolean;
  readonly approvedBy?: string;
  readonly approvalTimestamp?: number;
  readonly auditNote?: string;
}

// ============================================================================
// 4. Core Memory Item Structure
// ============================================================================

export interface MemoryItem {
  readonly id: string;
  readonly tier: MemoryTier;
  readonly key: string;
  readonly content: string;
  readonly importanceScore: number;         // [0.0 - 1.0]
  readonly confidenceScore: number;         // [0.0 - 1.0]
  readonly verificationStatus: MemoryVerificationStatus;
  readonly lifecycleStatus: MemoryLifecycleStatus;
  readonly provenance: MemoryProvenance;
  readonly riskAssessment: MemoryRiskAssessment;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly accessedAt: number;
  readonly accessCount: number;
  readonly tags: readonly string[];
  readonly embedding?: readonly number[];
  readonly supersededBy?: string;            // ID of correcting memory item
  readonly correctionHistory?: readonly MemoryCorrectionRecord[];
  readonly contextMetadata?: Record<string, unknown>;
}

// ============================================================================
// 5. Learned Concept Representation
// ============================================================================

export interface LearnedConceptRelation {
  readonly targetConceptId: string;
  readonly targetConceptName: string;
  readonly relationType:
    | 'is_a'
    | 'part_of'
    | 'depends_on'
    | 'causes'
    | 'corroborates'
    | 'contradicts'
    | 'related_to';
  readonly confidence: number;
}

export interface LearnedConcept {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly definition: string;
  readonly attributes: Record<string, string | number | boolean>;
  readonly relatedConcepts: readonly LearnedConceptRelation[];
  readonly sourceReferences: readonly string[];
  readonly confidenceScore: number;
  readonly verificationStatus: MemoryVerificationStatus;
  readonly riskAssessment: MemoryRiskAssessment;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
}

// ============================================================================
// 6. Episodic & Task Execution Memory
// ============================================================================

export interface EpisodicTaskMemory {
  readonly episodeId: string;
  readonly taskId: string;
  readonly goal: string;
  readonly actionsTaken: readonly {
    readonly actionIndex: number;
    readonly toolOrAgent: string;
    readonly inputSummary: string;
    readonly outputSummary: string;
    readonly success: boolean;
    readonly durationMs: number;
  }[];
  readonly outcome: 'success' | 'failure' | 'partial';
  readonly errorDetails?: string;
  readonly lessonsLearned: readonly string[];
  readonly durationMs: number;
  readonly timestamp: number;
}

// ============================================================================
// 7. Controlled Self-Learning Pipeline
// ============================================================================

export type SelfLearningStage =
  | 'RESEARCH'
  | 'EXTRACT'
  | 'CROSS_CHECK'
  | 'VERIFY'
  | 'EVALUATE'
  | 'LEARN_ASSIMILATE'
  | 'STORE'
  | 'INDEX'
  | 'UPDATE_KNOWLEDGE';

export interface SelfLearningInput {
  readonly topic: string;
  readonly rawFinding: string;
  readonly sourceTitle: string;
  readonly sourceUrl: string;
  readonly sourceTier: string;
  readonly contentHashSha256: string;
  readonly proposedCategory?: string;
  readonly suggestedConfidence?: number;
}

export interface SelfLearningStageResult {
  readonly stage: SelfLearningStage;
  readonly status: 'passed' | 'failed' | 'pending_permission';
  readonly message: string;
  readonly timestamp: number;
  readonly details?: Record<string, unknown>;
}

export interface ControlledLearningReport {
  readonly learningId: string;
  readonly topic: string;
  readonly stages: readonly SelfLearningStageResult[];
  readonly finalStatus: 'assimilated' | 'gated_pending_permission' | 'rejected' | 'disputed';
  readonly assignedVerificationStatus: MemoryVerificationStatus;
  readonly riskAssessment: MemoryRiskAssessment;
  readonly memoryItemId?: string;
  readonly conceptId?: string;
  readonly auditTrail: string;
}

// ============================================================================
// 8. Memory Retrieval & Hybrid Ranking
// ============================================================================

export interface MemoryRetrievalQuery {
  readonly query: string;
  readonly tiers?: readonly MemoryTier[];
  readonly tags?: readonly string[];
  readonly minConfidence?: number;
  readonly verificationStatuses?: readonly MemoryVerificationStatus[];
  readonly limit?: number;
  readonly semanticWeight?: number;        // [0.0 = BM25 keyword only, 1.0 = dense vector only]
  readonly importanceWeight?: number;      // weight for importance scoring
  readonly recencyWeight?: number;         // weight for temporal recency decay
}

export interface MemoryRetrievalResult {
  readonly item: MemoryItem;
  readonly combinedScore: number;
  readonly keywordScore: number;
  readonly semanticScore: number;
  readonly importanceScore: number;
  readonly recencyScore: number;
  readonly matchedSnippet: string;
}

// ============================================================================
// 9. Conflict & Deduplication
// ============================================================================

export interface MemoryConflictDispute {
  readonly disputeId: string;
  readonly existingItemId: string;
  readonly existingContent: string;
  readonly incomingContent: string;
  readonly conflictType: 'direct_negation' | 'numeric_discrepancy' | 'factual_divergence';
  readonly detectedAt: number;
  readonly resolutionStrategy: 'preserve_both_as_conflicting' | 'pending_user_adjudication';
  readonly status: 'open' | 'resolved' | 'adjudicated';
}

export interface MemoryDeduplicationResult {
  readonly isDuplicate: boolean;
  readonly existingItem?: MemoryItem;
  readonly similarityScore: number;
  readonly actionTaken: 'created_new' | 'merged' | 'rejected_duplicate' | 'flagged_conflict';
}

// ============================================================================
// 10. Versioning, History & Rollback
// ============================================================================

export interface MemoryVersionSnapshot {
  readonly version: number;
  readonly timestamp: number;
  readonly itemSnapshot: MemoryItem;
  readonly changeNote: string;
  readonly author: string;
}

export interface MemoryDiff {
  readonly itemId: string;
  readonly fromVersion: number;
  readonly toVersion: number;
  readonly contentChanged: boolean;
  readonly importanceDelta: number;
  readonly confidenceDelta: number;
  readonly oldStatus: MemoryVerificationStatus;
  readonly newStatus: MemoryVerificationStatus;
}

// ============================================================================
// 11. Retention & Forget Policies
// ============================================================================

export interface RetentionPolicy {
  readonly tierTtlsMs: Partial<Record<MemoryTier, number>>; // e.g. working: 3600000 (1h)
  readonly minImportanceThreshold: number;                  // Items below this can be pruned
  readonly maxItemsPerTier: Partial<Record<MemoryTier, number>>;
  readonly preserveTags: readonly string[];                 // Never prune items with these tags
}

export interface ForgetFilter {
  readonly keyPrefix?: string;
  readonly tier?: MemoryTier;
  readonly tags?: readonly string[];
  readonly olderThanTimestamp?: number;
  readonly maxImportance?: number;
  readonly verificationStatus?: MemoryVerificationStatus;
  readonly sourceRef?: string;
}

export interface ForgetReport {
  readonly forgottenCount: number;
  readonly freedMemoryBytes: number;
  readonly details: readonly { readonly id: string; readonly key: string; readonly tier: MemoryTier }[];
}

// ============================================================================
// 12. Feedback-Based Improvement
// ============================================================================

export interface MemoryFeedback {
  readonly feedbackId: string;
  readonly targetItemId: string;
  readonly rating: 'positive' | 'negative' | 'neutral';
  readonly explicitCorrection?: string;
  readonly reason?: string;
  readonly submittedBy: string;
  readonly timestamp: number;
}

export interface FeedbackAdjustmentResult {
  readonly memoryItemId: string;
  readonly previousImportance: number;
  readonly newImportance: number;
  readonly previousConfidence: number;
  readonly newConfidence: number;
  readonly updatedVerificationStatus?: MemoryVerificationStatus;
}

// ============================================================================
// 13. Backup, Restore & Schema Migration
// ============================================================================

export interface MemoryBackupPayload {
  readonly schemaVersion: string;         // '5.0.0'
  readonly exportedAt: number;
  readonly appName: string;
  readonly totalItems: number;
  readonly items: readonly MemoryItem[];
  readonly concepts: readonly LearnedConcept[];
  readonly episodes: readonly EpisodicTaskMemory[];
  readonly checksumSha256: string;
}

export interface MemoryMigrationResult {
  readonly sourceVersion: string;
  readonly targetVersion: string;
  readonly itemsMigrated: number;
  readonly itemsDiscarded: number;
  readonly errors: readonly string[];
  readonly success: boolean;
}

// ============================================================================
// 14. Subsystem Interfaces
// ============================================================================

export interface IMemoryStorageSubsystem {
  store(item: Omit<MemoryItem, 'id' | 'createdAt' | 'updatedAt' | 'accessedAt' | 'accessCount' | 'version'>): Promise<MemoryItem>;
  get(idOrKey: string): Promise<MemoryItem | undefined>;
  listByTier(tier: MemoryTier): readonly MemoryItem[];
  getAll(): readonly MemoryItem[];
  update(id: string, updates: Partial<MemoryItem>): Promise<MemoryItem>;
  delete(id: string): Promise<boolean>;
  recordAccess(id: string): void;
}

export interface ILearnedConceptManager {
  defineConcept(concept: Omit<LearnedConcept, 'id' | 'createdAt' | 'updatedAt' | 'version'>): Promise<LearnedConcept>;
  getConcept(idOrName: string): Promise<LearnedConcept | undefined>;
  listConcepts(): readonly LearnedConcept[];
  linkConcepts(sourceId: string, targetId: string, relation: LearnedConceptRelation['relationType'], confidence: number): Promise<boolean>;
  updateConcept(id: string, updates: Partial<LearnedConcept>): Promise<LearnedConcept>;
}

export interface IMemoryRetrievalEngine {
  searchHybrid(query: MemoryRetrievalQuery): Promise<readonly MemoryRetrievalResult[]>;
  setNeuralEngine(neural: IDeepNeuralIntelligenceEngine): void;
}

export interface IMemoryConflictDetector {
  checkConflict(incoming: { key: string; content: string; sourceTier: string }): Promise<MemoryConflictDispute | null>;
  listOpenDisputes(): readonly MemoryConflictDispute[];
  resolveDispute(disputeId: string, resolution: 'keep_existing' | 'adopt_incoming' | 'merge_both'): Promise<boolean>;
}

export interface IControlledSelfLearningPipeline {
  executeSelfLearning(input: SelfLearningInput): Promise<ControlledLearningReport>;
  approveGatedLearning(learningId: string, approvedBy: string): Promise<ControlledLearningReport>;
  listGatedProposals(): readonly ControlledLearningReport[];
}

export interface IMemoryVersioningManager {
  createSnapshot(item: MemoryItem, changeNote: string, author: string): MemoryVersionSnapshot;
  getVersionHistory(itemId: string): readonly MemoryVersionSnapshot[];
  diffVersions(itemId: string, vA: number, vB: number): MemoryDiff | null;
  rollbackToVersion(itemId: string, targetVersion: number): Promise<MemoryItem | null>;
}

export interface IRetentionPolicyManager {
  applyRetentionPolicy(policy: RetentionPolicy): Promise<ForgetReport>;
  forgetByFilter(filter: ForgetFilter): Promise<ForgetReport>;
  getPolicy(): RetentionPolicy;
  setPolicy(policy: RetentionPolicy): void;
}

export interface IFeedbackAssimilationEngine {
  submitFeedback(feedback: Omit<MemoryFeedback, 'feedbackId' | 'timestamp'>): Promise<FeedbackAdjustmentResult>;
  getFeedbackHistory(itemId: string): readonly MemoryFeedback[];
}

export interface IMemoryBackupSyncManager {
  createBackup(): MemoryBackupPayload;
  restoreBackup(payload: MemoryBackupPayload): Promise<boolean>;
  migrateFromLegacy(legacyItems: readonly any[]): Promise<MemoryMigrationResult>;
  isOnline(): boolean;
  setOnline(online: boolean): void;
  getPendingSyncQueue(): readonly { id: string; action: string; timestamp: number }[];
  synchronizeOnline(): Promise<{ syncedCount: number; errors: readonly string[] }>;
}

// ============================================================================
// 15. Future-Engine Bridges
// ============================================================================

export interface IAgentEngineMemoryBridge {
  recordEpisodicTask(episode: Omit<EpisodicTaskMemory, 'episodeId' | 'timestamp'>): Promise<EpisodicTaskMemory>;
  recallRelevantExperiences(goal: string, limit?: number): Promise<readonly EpisodicTaskMemory[]>;
}

export interface IKnowledgeEngineMemoryBridge {
  assimilateResearchedDocument(docId: string, title: string, content: string, citations: readonly string[]): Promise<readonly MemoryItem[]>;
}

export interface IToolEngineMemoryBridge {
  recordToolUsage(toolName: string, success: boolean, executionTimeMs: number): void;
}

export interface IPermissionsEngineMemoryBridge {
  validateLearningPermission(category: MemoryRiskAssessment['category']): boolean;
}

// ============================================================================
// 16. Unified Layer 05 Engine Interface
// ============================================================================

export interface IMemoryEngine extends IEngine {
  // --- Phase 1 Backward-Compatible Methods ---
  store(key: string, content: string, tier?: MemoryTier, importance?: number): Promise<MemoryItem>;
  retrieve(key: string): Promise<MemoryItem | undefined>;
  searchByTier(tier: MemoryTier): readonly MemoryItem[];
  compactMemory(): Promise<{ readonly itemsCompacted: number; readonly freedSlots: number }>;
  clearTier(tier: MemoryTier): Promise<void>;

  // --- Phase 5 Advanced Storage Accessors ---
  getStorageSubsystem(): IMemoryStorageSubsystem;
  getConceptManager(): ILearnedConceptManager;
  getRetrievalEngine(): IMemoryRetrievalEngine;
  getConflictDetector(): IMemoryConflictDetector;
  getSelfLearningPipeline(): IControlledSelfLearningPipeline;
  getVersioningManager(): IMemoryVersioningManager;
  getRetentionManager(): IRetentionPolicyManager;
  getFeedbackEngine(): IFeedbackAssimilationEngine;
  getBackupSyncManager(): IMemoryBackupSyncManager;

  // --- Controlled Learning Directives ---
  learnFromResearch(input: SelfLearningInput): Promise<ControlledLearningReport>;
  correctMemory(id: string, newContent: string, reason: string, correctedBy?: string): Promise<MemoryItem>;
  invalidateMemory(id: string, reason: string): Promise<MemoryItem>;

  // --- Bridges ---
  getAgentBridge(): IAgentEngineMemoryBridge;
  getKnowledgeBridge(): IKnowledgeEngineMemoryBridge;
  getToolBridge(): IToolEngineMemoryBridge;
  getPermissionsBridge(): IPermissionsEngineMemoryBridge;
}
