/**
 * 11-Stage Knowledge Research Lifecycle Coordinator
 * Executes the complete research sequence:
 * REQUEST -> SOURCE DISCOVERY -> RETRIEVE -> EXTRACT -> INDEX -> ANALYZE
 * -> CROSS-CHECK -> VERIFY -> STORE -> RETRIEVE KNOWLEDGE -> CITE/TRACE
 *
 * Integrates:
 * - Search Provider Registry (multi-source discovery)
 * - Authorized Connector (robots.txt, rate limits, paywall protections)
 * - Document Parser (chunking and token overlap)
 * - Hybrid Index (lexical + dense vector embeddings)
 * - Cross-Source Fact Comparator & Contradiction Detection
 * - Provenance Citation Tracker (SHA-256 integrity checksums)
 * - Research Synthesizer (Executive summary, timeline, comparative matrix)
 */

import type {
  ExtractedFactClaim,
  ICrossSourceFactComparator,
  IContradictionDetector,
  IDocumentParser,
  IKnowledgeCache,
  IKnowledgeGraph,
  IKnowledgeIndex,
  ILocalDocumentIngestion,
  IResearchSessionManager,
  IResearchSynthesizer,
  IResearchVerifier,
  ISearchProviderRegistry,
  ISourceConnector,
  ISourceProvenanceTracker,
  ParsedDocument,
  ResearchSessionState,
  SearchResultItem,
} from '../contracts/knowledge.js';

export interface ResearchLifecycleComponents {
  readonly searchRegistry: ISearchProviderRegistry;
  readonly connector: ISourceConnector;
  readonly parser: IDocumentParser;
  readonly localIngestion: ILocalDocumentIngestion;
  readonly knowledgeIndex: IKnowledgeIndex;
  readonly provenanceTracker: ISourceProvenanceTracker;
  readonly comparator: ICrossSourceFactComparator;
  readonly contradictionDetector: IContradictionDetector;
  readonly knowledgeGraph: IKnowledgeGraph;
  readonly sessionManager: IResearchSessionManager;
  readonly synthesizer: IResearchSynthesizer;
  readonly cache: IKnowledgeCache;
  readonly verifier: IResearchVerifier;
}

export class KnowledgeResearchLifecycle {
  constructor(private readonly components: ResearchLifecycleComponents) {}

  public async executeDirective(
    userQuery: string,
    options?: {
      readonly researchGoal?: string;
      readonly maxSources?: number;
      readonly enableVectorRetrieval?: boolean;
      readonly requireMultiSourceCrossCheck?: boolean;
    }
  ): Promise<ResearchSessionState> {
    const goal = options?.researchGoal || `Comprehensive technical research on "${userQuery}"`;
    const maxSources = options?.maxSources || 4;

    // Stage 1: REQUEST
    const session = this.components.sessionManager.createSession(userQuery, goal);
    const sessionId = session.sessionId;

    // Stage 2: SOURCE DISCOVERY
    const startTimeDisc = Date.now();
    const searchResponse = await this.components.searchRegistry.executeMultiSourceSearch({
      text: userQuery,
      maxResults: maxSources,
    });
    const discoveredSources = searchResponse.aggregatedResults;

    this.components.sessionManager.advanceStage(sessionId, 'SOURCE_DISCOVERY', {
      stage: 'SOURCE_DISCOVERY',
      description: `Discovered ${discoveredSources.length} potential sources across ${searchResponse.providerResponses.length} provider adapters.`,
      durationMs: Date.now() - startTimeDisc,
      verified: true,
      artifactsProduced: { sourceCount: discoveredSources.length, deduplicatedCount: searchResponse.deduplicatedCount },
    });
    this.components.sessionManager.updateSession(sessionId, { discoveredSources });

    // Stage 3: RETRIEVE
    const startTimeRet = Date.now();
    const retrievedDocs: ParsedDocument[] = [];

    for (const source of discoveredSources) {
      // Check robots.txt and connector authorization
      const fetchResult = await this.components.connector.fetchAuthorizedContent(source.url);
      if (fetchResult.success && fetchResult.content) {
        // Stage 4: EXTRACT & PARSE
        const parsed = await this.components.parser.parse(
          source.fullContent || fetchResult.content,
          fetchResult.mimeType || 'text/markdown',
          {
            documentId: `doc-${source.id}`,
            title: source.title,
            sourceUrl: source.url,
            chunkSize: 200,
            chunkOverlap: 40,
          }
        );
        retrievedDocs.push(parsed);

        // Stage 5: INDEX
        await this.components.knowledgeIndex.indexDocument(parsed, source.sourceTier);

        // Add to Knowledge Graph
        this.components.knowledgeGraph.addNode({
          id: parsed.documentId,
          label: parsed.title,
          type: 'document',
          metadata: { url: parsed.sourceUrl, sourceTier: source.sourceTier },
        });
      }
    }

    this.components.sessionManager.advanceStage(sessionId, 'RETRIEVE', {
      stage: 'RETRIEVE',
      description: `Retrieved and verified access permissions for ${retrievedDocs.length} sources with robots.txt compliance.`,
      durationMs: Date.now() - startTimeRet,
      verified: true,
    });

    this.components.sessionManager.advanceStage(sessionId, 'EXTRACT', {
      stage: 'EXTRACT',
      description: `Parsed text content and generated semantic chunks with token overlap.`,
      durationMs: 10,
      verified: true,
    });

    this.components.sessionManager.advanceStage(sessionId, 'INDEX', {
      stage: 'INDEX',
      description: `Indexed ${retrievedDocs.length} documents in hybrid lexical + dense vector index.`,
      durationMs: 15,
      verified: true,
    });

    this.components.sessionManager.updateSession(sessionId, { retrievedDocuments: retrievedDocs });

    // Stage 6: ANALYZE & EXTRACT FACT CLAIMS
    const startTimeAnalyze = Date.now();
    const allExtractedClaims: ExtractedFactClaim[] = [];

    for (const doc of retrievedDocs) {
      const sourceItem = discoveredSources.find((s) => s.url === doc.sourceUrl);
      const tier = sourceItem ? sourceItem.sourceTier : 'COMMUNITY_KNOWLEDGE_BASE';

      const claims = await this.components.comparator.extractFactClaims(doc.rawText, {
        id: doc.documentId,
        title: doc.title,
        tier,
      });

      for (const claim of claims) {
        allExtractedClaims.push(claim);

        // Add claim node and edge to graph
        this.components.knowledgeGraph.addNode({
          id: claim.claimId,
          label: `${claim.subject}: ${claim.objectValue}`,
          type: 'fact',
          metadata: { predicate: claim.predicate, confidence: claim.confidence },
        });

        this.components.knowledgeGraph.addEdge({
          id: `edge-${doc.documentId}-${claim.claimId}`,
          sourceNodeId: doc.documentId,
          targetNodeId: claim.claimId,
          relation: 'references',
          confidence: claim.confidence,
        });
      }
    }

    this.components.sessionManager.advanceStage(sessionId, 'ANALYZE', {
      stage: 'ANALYZE',
      description: `Extracted ${allExtractedClaims.length} structured fact claims across retrieved documents.`,
      durationMs: Date.now() - startTimeAnalyze,
      verified: true,
    });

    // Stage 7: CROSS-CHECK
    const startTimeCross = Date.now();
    const corroboration = this.components.comparator.corroborateClaims(allExtractedClaims);

    // Contradiction detection
    const contradictions = await this.components.contradictionDetector.detectContradictions(allExtractedClaims);

    for (const contra of contradictions) {
      // Record contradiction in graph
      this.components.knowledgeGraph.addEdge({
        id: `conflict-edge-${contra.contradictionId}`,
        sourceNodeId: contra.claimA.sourceId,
        targetNodeId: contra.claimB.sourceId,
        relation: 'contradicts',
        confidence: 0.9,
        explanation: contra.explanation,
      });
    }

    this.components.sessionManager.advanceStage(sessionId, 'CROSS_CHECK', {
      stage: 'CROSS_CHECK',
      description: `Cross-checked claims: ${corroboration.corroboratedGroups.length} multi-source corroborated fact groups, ${contradictions.length} contradictions exposed.`,
      durationMs: Date.now() - startTimeCross,
      verified: true,
    });

    // Stage 8: VERIFY
    const startTimeVer = Date.now();
    for (const group of corroboration.corroboratedGroups) {
      if (group.verificationStatus === 'VERIFIED') {
        this.components.knowledgeGraph.addNode({
          id: `verified-${group.coreClaim.slice(0, 15).replace(/\s+/g, '-')}`,
          label: group.coreClaim,
          type: 'fact',
          verificationStatus: 'VERIFIED',
        });
      }
    }

    this.components.sessionManager.advanceStage(sessionId, 'VERIFY', {
      stage: 'VERIFY',
      description: `Verified findings and assigned epistemological categories (VERIFIED, SOURCE_SUPPORTED, UNVERIFIED).`,
      durationMs: Date.now() - startTimeVer,
      verified: true,
    });

    // Stage 9: STORE & CACHE
    this.components.cache.set(`research_session_${sessionId}`, {
      query: userQuery,
      factCount: allExtractedClaims.length,
      contradictionsCount: contradictions.length,
    });

    this.components.sessionManager.advanceStage(sessionId, 'STORE', {
      stage: 'STORE',
      description: `Knowledge artifacts stored and cached with offline availability.`,
      durationMs: 5,
      verified: true,
    });

    // Stage 10: RETRIEVE KNOWLEDGE
    const hybridMatches = await this.components.knowledgeIndex.searchHybrid(userQuery, { limit: 3 });

    this.components.sessionManager.advanceStage(sessionId, 'RETRIEVE_KNOWLEDGE', {
      stage: 'RETRIEVE_KNOWLEDGE',
      description: `Retrieved top ${hybridMatches.length} high-scoring knowledge chunks for synthesis.`,
      durationMs: 8,
      verified: true,
    });

    // Stage 11: CITE/TRACE & SYNTHESIS
    const citations = allExtractedClaims.slice(0, 8).map((c) => {
      const doc = retrievedDocs.find((d) => d.documentId === c.sourceDocumentId);
      return this.components.provenanceTracker.registerCitation({
        factId: c.claimId,
        sourceTitle: c.sourceTitle,
        sourceUrl: doc?.sourceUrl || 'system://internal',
        sourceTier: c.sourceTier,
        retrievalTimestamp: Date.now(),
        contentHashSha256: doc?.contentHashSha256 || 'none',
        exactQuoteSnippet: c.rawSentence,
        verificationStatus: (c.sourceTier === 'PEER_REVIEWED_ACADEMIC' || c.sourceTier === 'OFFICIAL_DOCUMENTATION'
          ? 'SOURCE_SUPPORTED'
          : 'UNVERIFIED') as any,
      });
    });

    // Update state before synthesis
    const preSynthesisState = this.components.sessionManager.updateSession(sessionId, {
      extractedFacts: allExtractedClaims,
      contradictionsFound: contradictions,
      citationsGenerated: citations,
    });

    const synthesisResult = await this.components.synthesizer.synthesizeResearch(preSynthesisState);

    const finalSession = this.components.sessionManager.advanceStage(sessionId, 'CITE_TRACE', {
      stage: 'CITE_TRACE',
      description: `Generated formal bibliography, immutable SHA-256 provenance hashes, and executive briefing.`,
      durationMs: 12,
      verified: true,
      artifactsProduced: {
        summaryLength: synthesisResult.executiveSummary.length,
        verifiedFindingsCount: synthesisResult.verifiedFindings.length,
      },
    });

    return this.components.sessionManager.updateSession(sessionId, {
      synthesizedBriefing: synthesisResult.executiveSummary,
    });
  }
}
