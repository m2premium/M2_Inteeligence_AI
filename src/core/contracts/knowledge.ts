/**
 * M2 Intelligence AI - Layer 04: Knowledge & Research Engine Contracts (Phase 4)
 * Defines the complete, model-agnostic Research Lifecycle:
 * REQUEST -> SOURCE DISCOVERY -> RETRIEVE -> EXTRACT -> INDEX -> ANALYZE
 * -> CROSS-CHECK -> VERIFY -> STORE -> RETRIEVE KNOWLEDGE -> CITE/TRACE
 *
 * Enforces:
 * - Multi-source search provider abstraction
 * - Authorized source connectors with robots.txt, rate limits, and access guards
 * - Local file & document parsing/chunking
 * - Hybrid keyword + vector semantic search
 * - Provenance, citations, and SHA-256 content checksums
 * - Multi-source fact cross-checking & contradiction detection
 * - Knowledge graph of entities, claims, and relations
 * - Research session and history orchestration
 * - Offline caching and online synchronization architecture
 * - Information status verification (VERIFIED, SOURCE_SUPPORTED, USER_PROVIDED, AI_GENERATED, UNVERIFIED)
 * - Safe versioning and clean future-engine integration bridges
 */

import type { IEngine } from './engine.js';

// ============================================================================
// 1. Research Lifecycle Stages & State Machine
// ============================================================================

export type ResearchLifecycleStage =
  | 'REQUEST'
  | 'SOURCE_DISCOVERY'
  | 'RETRIEVE'
  | 'EXTRACT'
  | 'INDEX'
  | 'ANALYZE'
  | 'CROSS_CHECK'
  | 'VERIFY'
  | 'STORE'
  | 'RETRIEVE_KNOWLEDGE'
  | 'CITE_TRACE';

export type ResearchSessionStatus =
  | 'IDLE'
  | 'DISCOVERING'
  | 'RETRIEVING'
  | 'PARSING'
  | 'INDEXING'
  | 'ANALYZING'
  | 'CROSS_CHECKING'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'PAUSED';

// ============================================================================
// 2. Information Quality & Verification Status
// ============================================================================

export type InformationVerificationStatus =
  | 'VERIFIED'           // Multi-source corroborated or mathematically/logically proven
  | 'SOURCE_SUPPORTED'   // Backed by reputable single source with active citation
  | 'USER_PROVIDED'      // Provided directly by user in workspace/prompt/upload
  | 'AI_GENERATED'       // Synthesized by neural model (never presented as fact without citation)
  | 'UNVERIFIED';        // Speculative, disputed, or low-credibility source

export type EpistemicClassification =
  | 'Verified official information'
  | 'Peer-reviewed research'
  | 'Multiple-source corroboration'
  | 'Single-source information'
  | 'Historical information'
  | 'Expert interpretation'
  | 'Unverified claims'
  | 'Conflicting evidence'
  | 'AI-generated inference';

export type ResearchMode =
  | 'quick'
  | 'deep'
  | 'comparative'
  | 'historical'
  | 'scientific'
  | 'legal'
  | 'investigative'
  | 'technical'
  | 'multidisciplinary';

export type ExplanationLevel =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'expert';

export type KnowledgePartitionType =
  | 'PERMANENT_REFERENCE'
  | 'TEMPORARY_RESEARCH'
  | 'USER_CONVERSATION_MEMORY'
  | 'UPLOADED_DOCUMENT'
  | 'OFFICIAL_EXTERNAL_SOURCE';

export interface WorldwideContextSnapshot {
  readonly country?: string;
  readonly stateOrRegion?: string;
  readonly locality?: string;
  readonly jurisdiction?: string;
  readonly referenceDate?: string;
  readonly languageCode?: string;
  readonly requiresClarification: boolean;
  readonly clarificationQuestions: readonly string[];
  readonly assumptionGuardNotice: string;
}

export type SourceCredibilityTier =
  | 'PEER_REVIEWED_ACADEMIC'    // Weight: 0.95 - 1.00 (arXiv, journals, DOIs)
  | 'OFFICIAL_DOCUMENTATION'     // Weight: 0.90 - 0.95 (RFCs, official SDK docs, specs)
  | 'REPUTABLE_NEWS_MEDIA'       // Weight: 0.75 - 0.85 (Reuters, AP, established tech press)
  | 'USER_SUPPLIED_DOCUMENT'     // Weight: 0.70 (Local files uploaded by operator)
  | 'COMMUNITY_KNOWLEDGE_BASE'   // Weight: 0.60 - 0.70 (Wikipedia, StackOverflow, GitHub)
  | 'UNVERIFIED_PUBLIC_WEB';     // Weight: 0.30 - 0.45 (General uncurated web pages)

export interface SourceReliabilityScore {
  readonly tier: SourceCredibilityTier;
  readonly score: number;              // 0.0 to 1.0
  readonly rationale: string;
  readonly domainAuthority?: number;   // 0 to 100
  readonly isPrimarySource: boolean;
  readonly peerReviewed: boolean;
}

// ============================================================================
// 3. Search Provider Abstraction & Adapters
// ============================================================================

export interface SearchProviderMetadata {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly defaultTier: SourceCredibilityTier;
  readonly supportsSemanticSearch: boolean;
  readonly supportsFullTextRetrieval: boolean;
  readonly rateLimitPerMinute: number;
  readonly requiresAuth: boolean;
  readonly enabled: boolean;
}

export interface SearchQuery {
  readonly text: string;
  readonly domainFilters?: readonly string[];
  readonly minReliabilityTier?: SourceCredibilityTier;
  readonly maxResults?: number;
  readonly timeRangeDays?: number;
  readonly requireFullText?: boolean;
}

export interface SearchResultItem {
  readonly id: string;
  readonly providerId: string;
  readonly title: string;
  readonly url: string;
  readonly snippet: string;
  readonly fullContent?: string;
  readonly author?: string;
  readonly publishedDate?: string;
  readonly sourceTier: SourceCredibilityTier;
  readonly reliabilityScore: number;
  readonly license?: string;
  readonly contentHashSha256?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface SearchProviderResponse {
  readonly providerId: string;
  readonly query: string;
  readonly results: readonly SearchResultItem[];
  readonly totalMatches: number;
  readonly executionTimeMs: number;
  readonly error?: string;
}

export interface ISearchProvider {
  readonly metadata: SearchProviderMetadata;
  isAvailable(): Promise<boolean>;
  search(query: SearchQuery): Promise<SearchProviderResponse>;
}

export interface ISearchProviderRegistry {
  registerProvider(provider: ISearchProvider): void;
  getProvider(id: string): ISearchProvider | undefined;
  listProviders(): readonly SearchProviderMetadata[];
  executeMultiSourceSearch(query: SearchQuery): Promise<{
    readonly aggregatedResults: readonly SearchResultItem[];
    readonly providerResponses: readonly SearchProviderResponse[];
    readonly deduplicatedCount: number;
  }>;
}

// ============================================================================
// 4. Authorized Source Connector & Policy Barrier
// ============================================================================

export interface ConnectorAccessPolicy {
  readonly respectRobotsTxt: boolean;
  readonly enforceRateLimits: boolean;
  readonly allowPaywallBypass: false; // Strictly forbidden
  readonly maxConcurrentRequests: number;
  readonly allowedSchemes: readonly string[]; // ['https', 'file', 'system']
}

export interface ConnectorFetchOptions {
  readonly timeoutMs?: number;
  readonly authorizationHeader?: string;
  readonly userAgent?: string;
  readonly acceptHeaders?: string;
}

export interface ConnectorFetchResult {
  readonly url: string;
  readonly success: boolean;
  readonly statusCode?: number;
  readonly content?: string;
  readonly mimeType?: string;
  readonly contentHashSha256: string;
  readonly retrievalTimestamp: number;
  readonly headers?: Record<string, string>;
  readonly error?: string;
  readonly robotsAllowed: boolean;
}

export interface ISourceConnector {
  checkRobotsAllowed(url: string): Promise<boolean>;
  fetchAuthorizedContent(url: string, options?: ConnectorFetchOptions): Promise<ConnectorFetchResult>;
  checkDomainRateLimit(domain: string): { readonly allowed: boolean; readonly waitTimeMs: number };
}

// ============================================================================
// 5. Document Ingestion & Text Extraction
// ============================================================================

export interface DocumentChunk {
  readonly chunkId: string;
  readonly documentId: string;
  readonly chunkIndex: number;
  readonly content: string;
  readonly tokenCountEstimate: number;
  readonly startCharIndex: number;
  readonly endCharIndex: number;
  readonly sectionHeader?: string;
  readonly embedding?: readonly number[];
}

export interface ParsedDocument {
  readonly documentId: string;
  readonly title: string;
  readonly rawText: string;
  readonly mimeType: string;
  readonly sourceUrl: string;
  readonly contentHashSha256: string;
  readonly chunks: readonly DocumentChunk[];
  readonly extractedMetadata: {
    readonly author?: string;
    readonly publishedDate?: string;
    readonly wordCount: number;
    readonly readingTimeMinutes: number;
    readonly detectedLanguage: string;
    readonly keywords: readonly string[];
  };
}

export interface IDocumentParser {
  parse(
    content: string,
    mimeType: string,
    options: {
      readonly documentId: string;
      readonly title: string;
      readonly sourceUrl: string;
      readonly chunkSize?: number;
      readonly chunkOverlap?: number;
    }
  ): Promise<ParsedDocument>;
}

export interface IngestFileInput {
  readonly filename: string;
  readonly mimeType: string;
  readonly content: string;
  readonly sourceTier?: SourceCredibilityTier;
  readonly tags?: readonly string[];
}

export interface ILocalDocumentIngestion {
  ingestFile(input: IngestFileInput): Promise<ParsedDocument>;
  listIngestedDocuments(): readonly ParsedDocument[];
  getIngestedDocument(documentId: string): ParsedDocument | undefined;
  deleteIngestedDocument(documentId: string): Promise<boolean>;
}

// ============================================================================
// 6. Knowledge Indexing & Hybrid Retrieval
// ============================================================================

export interface KnowledgeIndexRecord {
  readonly id: string;
  readonly documentId: string;
  readonly title: string;
  readonly content: string;
  readonly source: string;
  readonly sourceTier: SourceCredibilityTier;
  readonly verificationStatus: InformationVerificationStatus;
  readonly tags: readonly string[];
  readonly contentHashSha256: string;
  readonly indexedAt: number;
  readonly embedding?: readonly number[];
  readonly chunks: readonly DocumentChunk[];
}

export interface HybridSearchResult {
  readonly record: KnowledgeIndexRecord;
  readonly matchedChunk?: DocumentChunk;
  readonly combinedScore: number;
  readonly keywordScore: number;
  readonly semanticScore: number;
  readonly matchedSnippet: string;
  readonly verificationStatus: InformationVerificationStatus;
}

export interface IKnowledgeIndex {
  indexDocument(parsedDoc: ParsedDocument, sourceTier: SourceCredibilityTier): Promise<KnowledgeIndexRecord>;
  removeDocument(id: string): Promise<boolean>;
  searchHybrid(query: string, options?: {
    readonly limit?: number;
    readonly minScore?: number;
    readonly semanticWeight?: number; // 0.0 to 1.0 (default 0.5)
    readonly filterTier?: SourceCredibilityTier;
  }): Promise<readonly HybridSearchResult[]>;
  getAllRecords(): readonly KnowledgeIndexRecord[];
  getRecord(id: string): KnowledgeIndexRecord | undefined;
}

// ============================================================================
// 7. Provenance & Citation Tracking
// ============================================================================

export interface CitationRecord {
  readonly citationId: string;
  readonly factId: string;
  readonly sourceTitle: string;
  readonly sourceUrl: string;
  readonly sourceTier: SourceCredibilityTier;
  readonly author?: string;
  readonly publishedDate?: string;
  readonly retrievalTimestamp: number;
  readonly contentHashSha256: string;
  readonly exactQuoteSnippet?: string;
  readonly verificationStatus: InformationVerificationStatus;
  readonly licenseAttribution?: string;
}

export interface ISourceProvenanceTracker {
  registerCitation(citation: Omit<CitationRecord, 'citationId'>): CitationRecord;
  getCitation(citationId: string): CitationRecord | undefined;
  getCitationsForFact(factId: string): readonly CitationRecord[];
  formatCitation(citation: CitationRecord, style: 'inline' | 'apa' | 'ieee' | 'markdown'): string;
  exportBibliography(factIds: readonly string[]): string;
}

// ============================================================================
// 8. Cross-Source Comparison & Contradiction Detection
// ============================================================================

export interface ExtractedFactClaim {
  readonly claimId: string;
  readonly subject: string;
  readonly predicate: string;
  readonly objectValue: string;
  readonly confidence: number;
  readonly sourceDocumentId: string;
  readonly sourceTitle: string;
  readonly sourceTier: SourceCredibilityTier;
  readonly rawSentence: string;
}

export interface FactCorroborationGroup {
  readonly coreClaim: string;
  readonly corroboratingSources: readonly {
    readonly sourceId: string;
    readonly title: string;
    readonly tier: SourceCredibilityTier;
    readonly confidence: number;
  }[];
  readonly independentSourceCount: number;
  readonly verificationStatus: InformationVerificationStatus;
}

export interface ContradictionDetail {
  readonly contradictionId: string;
  readonly topic: string;
  readonly claimA: {
    readonly assertion: string;
    readonly sourceId: string;
    readonly sourceTitle: string;
    readonly sourceTier: SourceCredibilityTier;
  };
  readonly claimB: {
    readonly assertion: string;
    readonly sourceId: string;
    readonly sourceTitle: string;
    readonly sourceTier: SourceCredibilityTier;
  };
  readonly conflictType: 'direct_negation' | 'numeric_discrepancy' | 'temporal_mismatch' | 'attribute_conflict';
  readonly explanation: string;
  readonly exposedToUser: true; // Mandatory: Never silently choose one!
}

export interface ICrossSourceFactComparator {
  extractFactClaims(text: string, sourceMeta: { id: string; title: string; tier: SourceCredibilityTier }): Promise<readonly ExtractedFactClaim[]>;
  corroborateClaims(claims: readonly ExtractedFactClaim[]): {
    readonly corroboratedGroups: readonly FactCorroborationGroup[];
    readonly isolatedClaims: readonly ExtractedFactClaim[];
  };
}

export interface IContradictionDetector {
  detectContradictions(claims: readonly ExtractedFactClaim[]): Promise<readonly ContradictionDetail[]>;
}

// ============================================================================
// 9. Knowledge Relationship / Graph
// ============================================================================

export type GraphNodeType = 'entity' | 'concept' | 'document' | 'source' | 'fact';
export type GraphEdgeRelation = 'corroborates' | 'contradicts' | 'references' | 'part_of' | 'discovered_in' | 'authored_by';

export interface KnowledgeGraphNode {
  readonly id: string;
  readonly label: string;
  readonly type: GraphNodeType;
  readonly verificationStatus?: InformationVerificationStatus;
  readonly metadata?: Record<string, unknown>;
}

export interface KnowledgeGraphEdge {
  readonly id: string;
  readonly sourceNodeId: string;
  readonly targetNodeId: string;
  readonly relation: GraphEdgeRelation;
  readonly confidence: number;
  readonly explanation?: string;
}

export interface IKnowledgeGraph {
  addNode(node: KnowledgeGraphNode): void;
  addEdge(edge: KnowledgeGraphEdge): void;
  getNode(id: string): KnowledgeGraphNode | undefined;
  getNeighbors(nodeId: string): readonly { readonly node: KnowledgeGraphNode; readonly edge: KnowledgeGraphEdge }[];
  findPaths(fromNodeId: string, toNodeId: string, maxDepth?: number): readonly (readonly KnowledgeGraphEdge[])[];
  getGraphSnapshot(): { readonly nodes: readonly KnowledgeGraphNode[]; readonly edges: readonly KnowledgeGraphEdge[] };
}

// ============================================================================
// 10. Research Session & Orchestration
// ============================================================================

export interface ResearchStepRecord {
  readonly stage: ResearchLifecycleStage;
  readonly description: string;
  readonly timestamp: number;
  readonly durationMs: number;
  readonly artifactsProduced?: Record<string, unknown>;
  readonly verified: boolean;
}

export interface ResearchSessionState {
  readonly sessionId: string;
  readonly query: string;
  readonly researchGoal: string;
  readonly currentStage: ResearchLifecycleStage;
  readonly status: ResearchSessionStatus;
  readonly createdAt: number;
  readonly completedAt?: number;
  readonly stepHistory: readonly ResearchStepRecord[];
  readonly discoveredSources: readonly SearchResultItem[];
  readonly retrievedDocuments: readonly ParsedDocument[];
  readonly extractedFacts: readonly ExtractedFactClaim[];
  readonly contradictionsFound: readonly ContradictionDetail[];
  readonly citationsGenerated: readonly CitationRecord[];
  readonly synthesizedBriefing?: string;
}

export interface IResearchSessionManager {
  createSession(query: string, researchGoal: string): ResearchSessionState;
  getSession(sessionId: string): ResearchSessionState | undefined;
  listSessions(): readonly ResearchSessionState[];
  advanceStage(sessionId: string, nextStage: ResearchLifecycleStage, stepRecord: Omit<ResearchStepRecord, 'timestamp'>): ResearchSessionState;
  updateSession(sessionId: string, updates: Partial<ResearchSessionState>): ResearchSessionState;
}

// ============================================================================
// 11. Synthesis, Timeline, and Fact Analysis
// ============================================================================

export interface ChronologicalEvent {
  readonly dateString: string;
  readonly parsedTimestamp: number;
  readonly eventDescription: string;
  readonly associatedSources: readonly string[];
  readonly verificationStatus: InformationVerificationStatus;
}

export interface ComparativeMatrix {
  readonly criteria: readonly string[];
  readonly subjects: readonly string[];
  readonly cells: readonly {
    readonly subject: string;
    readonly criterion: string;
    readonly value: string;
    readonly sourceCitationIds: readonly string[];
    readonly verificationStatus: InformationVerificationStatus;
  }[];
}

export interface ResearchSynthesisResult {
  readonly executiveSummary: string;
  readonly verifiedFindings: readonly string[];
  readonly sourceSupportedFindings: readonly string[];
  readonly unresolvedContradictions: readonly ContradictionDetail[];
  readonly timeline: readonly ChronologicalEvent[];
  readonly comparativeMatrix?: ComparativeMatrix;
  readonly formalBibliography: string;
}

export interface IResearchSynthesizer {
  synthesizeResearch(session: ResearchSessionState): Promise<ResearchSynthesisResult>;
}

// ============================================================================
// 12. Knowledge Caching (Offline) & Synchronization (Online)
// ============================================================================

export interface CachedKnowledgeItem<T = unknown> {
  readonly key: string;
  readonly data: T;
  readonly cachedAt: number;
  readonly expiresAt: number;
  readonly isAvailableOffline: boolean;
  readonly contentChecksumSha256: string;
}

export interface IKnowledgeCache {
  set<T>(key: string, data: T, ttlMs?: number, allowOffline?: boolean): void;
  get<T>(key: string): T | undefined;
  has(key: string): boolean;
  remove(key: string): boolean;
  clear(): void;
  getCacheStats(): { readonly totalItems: number; readonly offlineAvailableCount: number; readonly estimatedBytes: number };
}

export interface PendingSyncItem {
  readonly id: string;
  readonly action: 'CREATE' | 'UPDATE' | 'DELETE';
  readonly entityType: 'document' | 'citation' | 'fact' | 'session';
  readonly payload: unknown;
  readonly queuedAt: number;
  readonly retryCount: number;
}

export interface IKnowledgeSyncManager {
  queueSyncAction(action: Omit<PendingSyncItem, 'id' | 'queuedAt' | 'retryCount'>): void;
  getPendingSyncQueue(): readonly PendingSyncItem[];
  synchronizeOnline(): Promise<{ readonly succeeded: number; readonly failed: number; readonly conflicts: number }>;
  isOnline(): boolean;
  setOnline(status: boolean): void;
}

// ============================================================================
// 13. Knowledge Versioning & Schema Migration
// ============================================================================

export interface KnowledgeVersionSnapshot {
  readonly documentId: string;
  readonly version: number;
  readonly snapshotData: ParsedDocument;
  readonly createdAt: number;
  readonly changeSummary: string;
  readonly authorSignature: string;
}

export interface IKnowledgeVersioning {
  createVersionSnapshot(doc: ParsedDocument, changeSummary: string): KnowledgeVersionSnapshot;
  getVersionHistory(documentId: string): readonly KnowledgeVersionSnapshot[];
  diffVersions(documentId: string, versionA: number, versionB: number): {
    readonly addedChars: number;
    readonly removedChars: number;
    readonly chunkDiffSummary: string;
  };
  rollbackToVersion(documentId: string, targetVersion: number): ParsedDocument | undefined;
}

// ============================================================================
// 14. Verification & Fact-Checking Engine
// ============================================================================

export interface ClaimVerificationResult {
  readonly claim: string;
  readonly verdict: InformationVerificationStatus;
  readonly confidenceScore: number;
  readonly supportingEvidence: readonly CitationRecord[];
  readonly refutingEvidence: readonly CitationRecord[];
  readonly rationale: string;
  readonly multiSourceConfirmed: boolean;
}

export interface IResearchVerifier {
  verifyClaim(claimText: string, searchCorpus: readonly KnowledgeIndexRecord[]): Promise<ClaimVerificationResult>;
}

// ============================================================================
// 15. Future Engine Integration Bridges (Clean Extensibility Stubs)
// ============================================================================

export interface IMemoryBridge {
  handoffWorkingKnowledge(sessionId: string, verifiedFacts: readonly string[]): Promise<boolean>;
}

export interface IToolEngineBridge {
  queryAuthorizedConnectorTool(url: string): Promise<unknown>;
}

export interface IAutomationEngineBridge {
  schedulePeriodicResearch(cronQuery: string, intervalMinutes: number): Promise<string>;
}

export interface IDeveloperEngineBridge {
  exportResearchDatasetAsJson(sessionId: string): string;
}

export interface IDeploymentEngineBridge {
  validateDataStoreMigrations(schemaVersion: string): boolean;
}

export interface IPermissionsEngineBridge {
  authorizeSourceAccess(domain: string, callerRole: string): boolean;
}

// ============================================================================
// 16. Complete Layer 04: IKnowledgeResearchEngine Interface
// ============================================================================

export interface IKnowledgeResearchEngine extends IEngine {
  // --- Phase 1 Backward Compatibility ---
  ingestDocument(doc: {
    readonly title: string;
    readonly content: string;
    readonly source: string;
    readonly tags: readonly string[];
    readonly embedding?: readonly number[];
  }): Promise<{
    readonly id: string;
    readonly title: string;
    readonly content: string;
    readonly source: string;
    readonly tags: readonly string[];
    readonly embedding?: readonly number[];
  }>;

  searchKnowledge(query: string, limit?: number): Promise<readonly {
    readonly document: {
      readonly id: string;
      readonly title: string;
      readonly content: string;
      readonly source: string;
      readonly tags: readonly string[];
      readonly embedding?: readonly number[];
    };
    readonly relevanceScore: number;
    readonly matchedSnippet: string;
  }[]>;

  getAllDocuments(): readonly {
    readonly id: string;
    readonly title: string;
    readonly content: string;
    readonly source: string;
    readonly tags: readonly string[];
    readonly embedding?: readonly number[];
  }[];

  deleteDocument(id: string): Promise<boolean>;

  // --- Phase 4 Full Research Lifecycle Subsystem Accessors ---
  getSearchProviderRegistry(): ISearchProviderRegistry;
  getSourceConnector(): ISourceConnector;
  getDocumentIngestion(): ILocalDocumentIngestion;
  getDocumentParser(): IDocumentParser;
  getKnowledgeIndex(): IKnowledgeIndex;
  getProvenanceTracker(): ISourceProvenanceTracker;
  getFactComparator(): ICrossSourceFactComparator;
  getContradictionDetector(): IContradictionDetector;
  getKnowledgeGraph(): IKnowledgeGraph;
  getSessionManager(): IResearchSessionManager;
  getResearchSynthesizer(): IResearchSynthesizer;
  getKnowledgeCache(): IKnowledgeCache;
  getSyncManager(): IKnowledgeSyncManager;
  getVersioning(): IKnowledgeVersioning;
  getResearchVerifier(): IResearchVerifier;

  // --- Phase 4 Core Workflow Execution ---
  executeResearchDirective(
    userQuery: string,
    options?: {
      readonly researchGoal?: string;
      readonly maxSources?: number;
      readonly enableVectorRetrieval?: boolean;
      readonly requireMultiSourceCrossCheck?: boolean;
    }
  ): Promise<ResearchSessionState>;

  // --- Future Engine Bridges ---
  getMemoryBridge(): IMemoryBridge;
  getToolBridge(): IToolEngineBridge;
  getAutomationBridge(): IAutomationEngineBridge;
  getDeveloperBridge(): IDeveloperEngineBridge;
  getDeploymentBridge(): IDeploymentEngineBridge;
  getPermissionsBridge(): IPermissionsEngineBridge;
}
