/**
 * Layer 04: M2 Knowledge & Research Engine (Phase 4)
 * Complete, model-agnostic implementation of IKnowledgeResearchEngine.
 *
 * Implements the full 11-stage research lifecycle:
 * REQUEST -> SOURCE DISCOVERY -> RETRIEVE -> EXTRACT -> INDEX -> ANALYZE
 * -> CROSS-CHECK -> VERIFY -> STORE -> RETRIEVE KNOWLEDGE -> CITE/TRACE
 *
 * Enforces:
 * - Multi-source search provider abstraction
 * - Authorized web/source connector respecting robots.txt, rate limits, and access guards
 * - Local file ingestion and document parsing/chunking with token overlap
 * - Hybrid lexical BM25 + dense vector semantic search
 * - Immutable source provenance, citations, and SHA-256 integrity checksums
 * - Cross-source fact comparison and contradiction detection (never silently choosing one)
 * - Knowledge graph of entities, facts, and relations
 * - Research session and history management
 * - Offline caching and online synchronization architecture
 * - Information status verification (VERIFIED, SOURCE_SUPPORTED, USER_PROVIDED, AI_GENERATED, UNVERIFIED)
 * - Safe versioning and clean future-engine integration bridges
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';
import type {
  IAutomationEngineBridge,
  IContradictionDetector,
  ICrossSourceFactComparator,
  IDeploymentEngineBridge,
  IDeveloperEngineBridge,
  IDocumentParser,
  IKnowledgeCache,
  IKnowledgeGraph,
  IKnowledgeIndex,
  IKnowledgeResearchEngine,
  IKnowledgeSyncManager,
  IKnowledgeVersioning,
  ILocalDocumentIngestion,
  IMemoryBridge,
  IPermissionsEngineBridge,
  IResearchSessionManager,
  IResearchSynthesizer,
  IResearchVerifier,
  ISearchProviderRegistry,
  ISourceConnector,
  ISourceProvenanceTracker,
  IToolEngineBridge,
  ResearchSessionState,
} from '../contracts/knowledge.js';

import { SearchProviderRegistry } from '../knowledge/SearchProviderRegistry.js';
import { AuthorizedSourceConnector } from '../knowledge/AuthorizedSourceConnector.js';
import { DocumentParser, LocalDocumentIngestionEngine } from '../knowledge/DocumentIngestionParser.js';
import { HybridIndexEngine } from '../knowledge/HybridIndexEngine.js';
import { SourceProvenanceTracker } from '../knowledge/ProvenanceCitationTracker.js';
import { CrossSourceComparator } from '../knowledge/CrossSourceComparator.js';
import { KnowledgeGraphManager } from '../knowledge/KnowledgeGraphManager.js';
import { ResearchSessionManager } from '../knowledge/ResearchSessionManager.js';
import { ResearchSynthesizer } from '../knowledge/ResearchSynthesisTimeline.js';
import { KnowledgeCache, KnowledgeSyncManager } from '../knowledge/KnowledgeCacheSyncManager.js';
import { KnowledgeVersioningEngine } from '../knowledge/KnowledgeVersioningEngine.js';
import { ResearchVerificationEngine } from '../knowledge/ResearchVerificationEngine.js';
import {
  AutomationEngineBridge,
  DeploymentEngineBridge,
  DeveloperEngineBridge,
  MemoryBridge,
  PermissionsEngineBridge,
  ToolEngineBridge,
} from '../knowledge/FutureEngineBridges.js';
import { KnowledgeResearchLifecycle } from '../knowledge/KnowledgeResearchLifecycle.js';
import { GlobalDomainRegistry } from '../knowledge/GlobalDomainRegistry.js';
import { MultilingualIntelligenceRegistry } from '../knowledge/MultilingualIntelligence.js';
import {
  PartitionedKnowledgeMemory,
  UniversalResearchOrchestrator,
  type UniversalResearchReport,
} from '../knowledge/UniversalResearchOrchestrator.js';
import type { ExplanationLevel, ResearchMode } from '../contracts/knowledge.js';

export class KnowledgeResearchEngine implements IKnowledgeResearchEngine {
  public readonly metadata: EngineMetadata = {
    id: 'knowledge_research',
    name: 'Knowledge & Research Engine',
    layer: 4,
    tier: 'memory_knowledge',
    version: '4.0.0', // Phase 4
    supportedApiVersions: ['v1', 'v2', 'v4'],
    dependencies: ['deep_neural_intelligence'],
    capabilities: [
      'multi_source_search_abstraction',
      'authorized_web_connector',
      'document_parsing_chunking',
      'hybrid_semantic_search',
      'dense_vector_retrieval',
      'provenance_citation_tracking',
      'source_reliability_scoring',
      'cross_source_fact_comparison',
      'contradiction_detection',
      'knowledge_graph',
      'research_session_lifecycle',
      'offline_caching',
      'online_synchronization',
      'knowledge_versioning',
      'result_verification',
    ],
    description: 'Autonomous multi-source research engine with epistemic verification, contradiction detection, and citation provenance.',
  };

  private status: EngineStatus = 'registered';

  // Subsystems
  private readonly searchRegistry: ISearchProviderRegistry;
  private readonly connector: ISourceConnector;
  private readonly parser: IDocumentParser;
  private readonly localIngestion: ILocalDocumentIngestion;
  private readonly knowledgeIndex: HybridIndexEngine;
  private readonly provenanceTracker: ISourceProvenanceTracker;
  private readonly comparator: CrossSourceComparator;
  private readonly knowledgeGraph: IKnowledgeGraph;
  private readonly sessionManager: IResearchSessionManager;
  private readonly synthesizer: IResearchSynthesizer;
  private readonly cache: IKnowledgeCache;
  private readonly syncManager: IKnowledgeSyncManager;
  private readonly versioning: IKnowledgeVersioning;
  private readonly verifier: IResearchVerifier;

  // Bridges
  private readonly memoryBridge: IMemoryBridge;
  private readonly toolBridge: IToolEngineBridge;
  private readonly automationBridge: IAutomationEngineBridge;
  private readonly developerBridge: IDeveloperEngineBridge;
  private readonly deploymentBridge: IDeploymentEngineBridge;
  private readonly permissionsBridge: IPermissionsEngineBridge;

  // Lifecycle Coordinator
  private readonly lifecycleCoordinator: KnowledgeResearchLifecycle;
  private readonly globalOrchestrator: UniversalResearchOrchestrator;

  constructor(neuralEngine?: IDeepNeuralIntelligenceEngine) {
    this.searchRegistry = new SearchProviderRegistry();
    this.connector = new AuthorizedSourceConnector();
    this.parser = new DocumentParser();
    this.localIngestion = new LocalDocumentIngestionEngine(this.parser);
    this.knowledgeIndex = new HybridIndexEngine(neuralEngine);
    this.provenanceTracker = new SourceProvenanceTracker();
    this.comparator = new CrossSourceComparator();
    this.knowledgeGraph = new KnowledgeGraphManager();
    this.sessionManager = new ResearchSessionManager();
    this.synthesizer = new ResearchSynthesizer();
    this.cache = new KnowledgeCache();
    this.syncManager = new KnowledgeSyncManager();
    this.versioning = new KnowledgeVersioningEngine();
    this.verifier = new ResearchVerificationEngine();

    this.memoryBridge = new MemoryBridge();
    this.toolBridge = new ToolEngineBridge();
    this.automationBridge = new AutomationEngineBridge();
    this.developerBridge = new DeveloperEngineBridge();
    this.deploymentBridge = new DeploymentEngineBridge();
    this.permissionsBridge = new PermissionsEngineBridge();

    this.globalOrchestrator = new UniversalResearchOrchestrator();
    this.lifecycleCoordinator = new KnowledgeResearchLifecycle({
      searchRegistry: this.searchRegistry,
      connector: this.connector,
      parser: this.parser,
      localIngestion: this.localIngestion,
      knowledgeIndex: this.knowledgeIndex,
      provenanceTracker: this.provenanceTracker,
      comparator: this.comparator,
      contradictionDetector: this.comparator,
      knowledgeGraph: this.knowledgeGraph,
      sessionManager: this.sessionManager,
      synthesizer: this.synthesizer,
      cache: this.cache,
      verifier: this.verifier,
    });
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.status = 'active';

    // Wire Phase 2 Deep Neural Intelligence Engine if registered
    if (context?.getEngine) {
      try {
        const neural = context.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
        if (neural) {
          this.knowledgeIndex.setNeuralEngine(neural);
        }
      } catch {
        // Registry lookup fallback
      }
    }

    // Seed foundation architecture knowledge documents
    const seedDocs = [
      {
        id: 'seed-foundation-spec',
        title: 'M2 Intelligence AI System Specification',
        sourceUrl: 'system://foundation-spec',
        content:
          'M2 Intelligence AI is a female AI assistant by default (she/her; warm, articulate female persona and default female voice Kore; Hausa: "Ni ce M2 Intelligence AI"), founded, created, and owned by M2 Master, who is a software developer and dedicated lifelong learner in Artificial Intelligence. The official parent company owned by M2 Master is M2 Master Software and Digital Solutions (Mission: "Developing innovative software, AI-powered applications, and digital solutions that simplify life and solve real-world problems." Tagline: "Technology That Simplifies Life."). Based in the Birnin Ruwa area of Talata Mafara, Zamfara State, Nigeria (contact: m2premium.bus@gmail.com), its Main Platform is the M2 Master Ecosystem, and M2 Master Ecosystem Solutions is the dedicated unifying software under which all M2 software applications are connected and monitored to maintain their health and stability. Products include Central Father App M2 AI Master, M2 Wallet (VTU), M2 Schools (M2 School, school management), M2 Report, M2 Hospital, M2 Hotel (hotel management and service), M2 LedgerBook (business transactions), and M2 Intelligence AI (research and knowledge). M2 Intelligence AI is a modular, standalone, extensible intelligence platform built on data quality, alignment and honesty (no hallucinations), deep multi-turn context memory, cultural and multilingual specialization, and strict privacy and security.',
      },
      {
        id: 'seed-universal-coding',
        title: 'Universal Programming & Engineering Mastery',
        sourceUrl: 'system://universal-coding',
        content:
          'M2 Intelligence AI writes, debugs, reviews, and explains production-grade code across all programming languages: TypeScript, JavaScript, React, Next.js, Node.js, Python, FastAPI, Django, Go, Rust, Java, Kotlin, Swift, C, C++, C#, PHP, Ruby, SQL, PostgreSQL, Bash, Dart, Flutter, Solidity, and HTML/CSS.',
      },
      {
        id: 'seed-global-knowledge',
        title: 'Global Encyclopedic & Multilingual Knowledge',
        sourceUrl: 'system://global-knowledge',
        content:
          'Verified cross-domain knowledge base covering Artificial Intelligence, Machine Learning, APIs, Cybersecurity, Ancient History and Mythology (including Osiris, Isis, Horus, Ancient Egypt), Science, Geography (Nigeria, Africa, Kano), and multilingual research in Hausa, English, French, and Arabic.',
      },
    ];

    for (const seed of seedDocs) {
      const parsedSeed = await this.parser.parse(seed.content, 'text/markdown', {
        documentId: seed.id,
        title: seed.title,
        sourceUrl: seed.sourceUrl,
      });
      await this.knowledgeIndex.indexDocument(parsedSeed, 'OFFICIAL_DOCUMENTATION');
      if (seed.id === 'seed-foundation-spec') {
        this.versioning.createVersionSnapshot(parsedSeed, 'Initial architecture baseline seed');
      }
    }
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const totalDocs = this.knowledgeIndex.getAllRecords().length;
    const providers = this.searchRegistry.listProviders();
    const activeProviders = providers.filter((p) => p.enabled).length;

    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active',
      status: this.status,
      latencyMs: 2,
      message: `Layer 04 (Knowledge & Research) operational. Indexed records: ${totalDocs}. Active search adapters: ${activeProviders}/${providers.length}`,
      details: {
        documentCount: totalDocs,
        totalProviders: providers.length,
        activeProviders,
        graphNodes: this.knowledgeGraph.getGraphSnapshot().nodes.length,
        cacheStats: this.cache.getCacheStats(),
      },
      timestamp: Date.now(),
    };
  }

  // ==========================================================================
  // Phase 1 Backward-Compatible Methods
  // ==========================================================================

  public async ingestDocument(doc: {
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
  }> {
    const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const parsed = await this.parser.parse(doc.content, 'text/markdown', {
      documentId: docId,
      title: doc.title,
      sourceUrl: doc.source,
    });

    const record = await this.knowledgeIndex.indexDocument(parsed, 'OFFICIAL_DOCUMENTATION');
    this.versioning.createVersionSnapshot(parsed, 'Ingested via legacy API');

    return {
      id: record.documentId,
      title: record.title,
      content: record.content,
      source: record.source,
      tags: record.tags,
      embedding: record.embedding,
    };
  }

  public async searchKnowledge(query: string, limit: number = 3): Promise<readonly {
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
  }[]> {
    const hybrid = await this.knowledgeIndex.searchHybrid(query, { limit });

    return hybrid.map((h) => ({
      document: {
        id: h.record.documentId,
        title: h.record.title,
        content: h.record.content,
        source: h.record.source,
        tags: h.record.tags,
        embedding: h.record.embedding,
      },
      relevanceScore: h.combinedScore,
      matchedSnippet: h.matchedSnippet,
    }));
  }

  public getAllDocuments(): readonly {
    readonly id: string;
    readonly title: string;
    readonly content: string;
    readonly source: string;
    readonly tags: readonly string[];
    readonly embedding?: readonly number[];
  }[] {
    return this.knowledgeIndex.getAllRecords().map((r) => ({
      id: r.documentId,
      title: r.title,
      content: r.content,
      source: r.source,
      tags: r.tags,
      embedding: r.embedding,
    }));
  }

  public async deleteDocument(id: string): Promise<boolean> {
    return this.knowledgeIndex.removeDocument(`index-${id}`);
  }

  // ==========================================================================
  // Phase 4 Subsystem Accessors
  // ==========================================================================

  public getSearchProviderRegistry(): ISearchProviderRegistry {
    return this.searchRegistry;
  }

  public getSourceConnector(): ISourceConnector {
    return this.connector;
  }

  public getDocumentIngestion(): ILocalDocumentIngestion {
    return this.localIngestion;
  }

  public getDocumentParser(): IDocumentParser {
    return this.parser;
  }

  public getKnowledgeIndex(): IKnowledgeIndex {
    return this.knowledgeIndex;
  }

  public getProvenanceTracker(): ISourceProvenanceTracker {
    return this.provenanceTracker;
  }

  public getFactComparator(): ICrossSourceFactComparator {
    return this.comparator;
  }

  public getContradictionDetector(): IContradictionDetector {
    return this.comparator;
  }

  public getKnowledgeGraph(): IKnowledgeGraph {
    return this.knowledgeGraph;
  }

  public getSessionManager(): IResearchSessionManager {
    return this.sessionManager;
  }

  public getResearchSynthesizer(): IResearchSynthesizer {
    return this.synthesizer;
  }

  public getKnowledgeCache(): IKnowledgeCache {
    return this.cache;
  }

  public getSyncManager(): IKnowledgeSyncManager {
    return this.syncManager;
  }

  public getVersioning(): IKnowledgeVersioning {
    return this.versioning;
  }

  public getResearchVerifier(): IResearchVerifier {
    return this.verifier;
  }

  public async executeResearchDirective(
    userQuery: string,
    options?: {
      readonly researchGoal?: string;
      readonly maxSources?: number;
      readonly enableVectorRetrieval?: boolean;
      readonly requireMultiSourceCrossCheck?: boolean;
    }
  ): Promise<ResearchSessionState> {
    return this.lifecycleCoordinator.executeDirective(userQuery, options);
  }

  public getGlobalDomainRegistry(): GlobalDomainRegistry {
    return GlobalDomainRegistry.getInstance();
  }

  public getMultilingualRegistry(): MultilingualIntelligenceRegistry {
    return MultilingualIntelligenceRegistry.getInstance();
  }

  public getPartitionedMemory(): PartitionedKnowledgeMemory {
    return PartitionedKnowledgeMemory.getInstance();
  }

  public getUniversalOrchestrator(): UniversalResearchOrchestrator {
    return this.globalOrchestrator;
  }

  public async executeGlobalResearch(
    query: string,
    options?: { readonly mode?: ResearchMode; readonly explanationLevel?: ExplanationLevel }
  ): Promise<UniversalResearchReport> {
    return this.globalOrchestrator.execute15StepResearch({
      query,
      mode: options?.mode,
      explanationLevel: options?.explanationLevel,
      externalFetcher: async ({ query: q, maxPerConnector }) => {
        const res = await this.searchRegistry.executeMultiSourceSearch({
          text: q,
          maxResults: maxPerConnector,
        });
        return {
          results: res.aggregatedResults,
          consultedConnectors: res.providerResponses.filter((r) => !r.error).map((r) => r.providerId),
          unavailableConnectors: res.providerResponses.filter((r) => Boolean(r.error)).map((r) => r.providerId),
        };
      },
    });
  }

  // ==========================================================================
  // Future Engine Bridges
  // ==========================================================================

  public getMemoryBridge(): IMemoryBridge {
    return this.memoryBridge;
  }

  public getToolBridge(): IToolEngineBridge {
    return this.toolBridge;
  }

  public getAutomationBridge(): IAutomationEngineBridge {
    return this.automationBridge;
  }

  public getDeveloperBridge(): IDeveloperEngineBridge {
    return this.developerBridge;
  }

  public getDeploymentBridge(): IDeploymentEngineBridge {
    return this.deploymentBridge;
  }

  public getPermissionsBridge(): IPermissionsEngineBridge {
    return this.permissionsBridge;
  }
}
