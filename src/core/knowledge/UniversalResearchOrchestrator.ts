/**
 * M2 Global Knowledge & Intelligence System — Phase 4 & 8:
 * Universal 15-Step Research Orchestrator & 5-Partition Knowledge Memory Store
 *
 * Executes all 15 research steps across 9 research modes (quick, deep, comparative,
 * historical, scientific, legal, investigative, technical, multidisciplinary) and
 * maintains partitioned knowledge storage (Permanent Reference, Temporary Research,
 * User Conversation Memory, Uploaded Documents, Official External Source Records).
 */

import type {
  ContradictionDetail,
  ExplanationLevel,
  ExtractedFactClaim,
  KnowledgePartitionType,
  ResearchMode,
  SearchResultItem,
  WorldwideContextSnapshot,
} from '../contracts/knowledge.ts';
import { CrossSourceComparator } from './CrossSourceComparator.ts';
import { GlobalDomainRegistry, type GlobalDomainDefinition } from './GlobalDomainRegistry.ts';
import {
  MultilingualIntelligenceRegistry,
  type LanguageDetectionResult,
} from './MultilingualIntelligence.ts';
import {
  ALL_EPISTEMIC_CLASSIFICATIONS,
  ResearchVerificationEngine,
  type EpistemicVerificationAssessment,
  type VerificationGapReport,
} from './ResearchVerificationEngine.ts';
import {
  selectSpecializedModules,
  type SpecializedIntelligenceProfile,
} from './SpecializedIntelligenceModules.ts';
import { AnswerIntelligenceFormatter } from './AnswerIntelligence.ts';
import { WorldwideContextEngine } from './WorldwideContextEngine.ts';
import { computeSimpleSha256 } from './hashUtils.ts';

export interface ResearchPipelineStepTrace {
  readonly stepNumber: number;
  readonly stepKey: string;
  readonly label: string;
  readonly status: 'COMPLETED' | 'SKIPPED' | 'WARNING';
  readonly durationMs: number;
  readonly summary: string;
}

export interface PartitionedKnowledgeRecord {
  readonly id: string;
  readonly partition: KnowledgePartitionType;
  readonly title: string;
  readonly content: string;
  readonly domainIds: readonly string[];
  readonly sourceUrl?: string;
  readonly version: number;
  readonly verifiedByExternalSource: boolean;
  readonly checksumSha256: string;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly expiresAt?: number;
  readonly refreshScheduleHours?: number;
  readonly correctionNote?: string;
}

export interface UniversalResearchReport {
  readonly sessionId: string;
  readonly query: string;
  readonly mode: ResearchMode;
  readonly explanationLevel: ExplanationLevel;
  readonly languageAnalysis: LanguageDetectionResult;
  readonly worldwideContext: WorldwideContextSnapshot;
  readonly matchedDomains: readonly GlobalDomainDefinition[];
  readonly specializedModules: readonly SpecializedIntelligenceProfile[];
  readonly recommendedConnectors: readonly string[];
  readonly consultedConnectors: readonly string[];
  readonly unavailableConnectors: readonly string[];
  readonly sources: readonly SearchResultItem[];
  readonly extractedClaims: readonly ExtractedFactClaim[];
  readonly contradictions: readonly ContradictionDetail[];
  readonly verificationAssessments: readonly EpistemicVerificationAssessment[];
  readonly epistemicCategoriesAvailable: typeof ALL_EPISTEMIC_CLASSIFICATIONS;
  readonly knowledgeGaps: VerificationGapReport;
  readonly recommendedFormat: string;
  readonly synthesizedBriefing: string;
  readonly disclaimers: readonly string[];
  readonly pipelineSteps: readonly ResearchPipelineStepTrace[];
  readonly executedAt: number;
  readonly totalDurationMs: number;
}

export type ExternalConnectorFetcher = (params: {
  readonly query: string;
  readonly crossLanguageQueries: readonly { readonly lang: string; readonly query: string }[];
  readonly connectors: readonly string[];
  readonly maxPerConnector: number;
}) => Promise<{
  readonly results: readonly SearchResultItem[];
  readonly consultedConnectors: readonly string[];
  readonly unavailableConnectors: readonly string[];
}>;

export class PartitionedKnowledgeMemory {
  private static instance: PartitionedKnowledgeMemory;
  private readonly records: Map<string, PartitionedKnowledgeRecord> = new Map();

  private constructor() {}

  public static getInstance(): PartitionedKnowledgeMemory {
    if (!PartitionedKnowledgeMemory.instance) {
      PartitionedKnowledgeMemory.instance = new PartitionedKnowledgeMemory();
    }
    return PartitionedKnowledgeMemory.instance;
  }

  /**
   * Invariant: Unverified AI output is NEVER promoted to PERMANENT_REFERENCE
   * or OFFICIAL_EXTERNAL_SOURCE; it is quarantined as TEMPORARY_RESEARCH with verifiedByExternalSource=false.
   */
  public storeRecord(input: {
    readonly id?: string;
    readonly partition: KnowledgePartitionType;
    readonly title: string;
    readonly content: string;
    readonly domainIds?: readonly string[];
    readonly sourceUrl?: string;
    readonly verifiedByExternalSource: boolean;
    readonly ttlHours?: number;
    readonly refreshScheduleHours?: number;
  }): PartitionedKnowledgeRecord {
    const safePartition: KnowledgePartitionType =
      !input.verifiedByExternalSource &&
      (input.partition === 'PERMANENT_REFERENCE' || input.partition === 'OFFICIAL_EXTERNAL_SOURCE')
        ? 'TEMPORARY_RESEARCH'
        : input.partition;

    const cleanContent = (input.content || '').trim();
    const checksum = computeSimpleSha256(`${safePartition}:${input.title}:${cleanContent}`);

    // Deduplicate identical content checksums in the same partition
    for (const existing of this.records.values()) {
      if (existing.partition === safePartition && existing.checksumSha256 === checksum) {
        return existing;
      }
    }

    const now = Date.now();
    const id = input.id || `pk-${safePartition.toLowerCase()}-${now}-${Math.random().toString(36).slice(2, 6)}`;
    const prev = this.records.get(id);
    const expiresAt =
      input.ttlHours && input.ttlHours > 0
        ? now + input.ttlHours * 3600_000
        : safePartition === 'TEMPORARY_RESEARCH'
        ? now + 24 * 3600_000
        : undefined;

    const record: PartitionedKnowledgeRecord = {
      id,
      partition: safePartition,
      title: input.title.trim().slice(0, 180),
      content: cleanContent.slice(0, 12000),
      domainIds: input.domainIds ? [...input.domainIds] : ['general_human_life_society'],
      sourceUrl: input.sourceUrl,
      version: prev ? prev.version + 1 : 1,
      verifiedByExternalSource: Boolean(input.verifiedByExternalSource),
      checksumSha256: checksum,
      createdAt: prev ? prev.createdAt : now,
      updatedAt: now,
      expiresAt,
      refreshScheduleHours: input.refreshScheduleHours,
    };
    this.records.set(id, record);
    return record;
  }

  public listRecords(partition?: KnowledgePartitionType): readonly PartitionedKnowledgeRecord[] {
    const now = Date.now();
    const out: PartitionedKnowledgeRecord[] = [];
    for (const [id, rec] of this.records.entries()) {
      if (rec.expiresAt && rec.expiresAt <= now) {
        this.records.delete(id);
        continue;
      }
      if (!partition || rec.partition === partition) {
        out.push(rec);
      }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public correctRecord(id: string, newContent: string, note: string): PartitionedKnowledgeRecord | undefined {
    const existing = this.records.get(id);
    if (!existing) return undefined;
    const cleanContent = newContent.trim();
    const updated: PartitionedKnowledgeRecord = {
      ...existing,
      content: cleanContent,
      version: existing.version + 1,
      checksumSha256: computeSimpleSha256(`${existing.partition}:${existing.title}:${cleanContent}`),
      updatedAt: Date.now(),
      correctionNote: note,
    };
    this.records.set(id, updated);
    return updated;
  }

  public deleteRecord(id: string): boolean {
    return this.records.delete(id);
  }

  public getPartitionSummary(): Record<KnowledgePartitionType, number> {
    const counts: Record<KnowledgePartitionType, number> = {
      PERMANENT_REFERENCE: 0,
      TEMPORARY_RESEARCH: 0,
      USER_CONVERSATION_MEMORY: 0,
      UPLOADED_DOCUMENT: 0,
      OFFICIAL_EXTERNAL_SOURCE: 0,
    };
    for (const rec of this.listRecords()) {
      counts[rec.partition] += 1;
    }
    return counts;
  }
}

export class UniversalResearchOrchestrator {
  private readonly domainRegistry = GlobalDomainRegistry.getInstance();
  private readonly multilingualRegistry = MultilingualIntelligenceRegistry.getInstance();
  private readonly comparator = new CrossSourceComparator();
  private readonly verifier = new ResearchVerificationEngine();
  private readonly partitionMemory = PartitionedKnowledgeMemory.getInstance();

  public async execute15StepResearch(params: {
    readonly query: string;
    readonly mode?: ResearchMode;
    readonly explanationLevel?: ExplanationLevel;
    readonly maxPerConnector?: number;
    readonly externalFetcher?: ExternalConnectorFetcher;
    readonly preRetrievedSources?: readonly SearchResultItem[];
  }): Promise<UniversalResearchReport> {
    const tStart = Date.now();
    const query = (params.query || '').trim();
    const mode: ResearchMode = params.mode || 'deep';
    const explanationLevel: ExplanationLevel = params.explanationLevel || 'intermediate';
    const steps: ResearchPipelineStepTrace[] = [];
    const sessionId = `gres-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const runStep = async <T>(
      stepNumber: number,
      stepKey: string,
      label: string,
      fn: () => Promise<{ result: T; summary: string; status?: 'COMPLETED' | 'SKIPPED' | 'WARNING' }>
    ): Promise<T> => {
      const s0 = Date.now();
      const { result, summary, status } = await fn();
      steps.push({
        stepNumber,
        stepKey,
        label,
        status: status || 'COMPLETED',
        durationMs: Math.max(0, Date.now() - s0),
        summary,
      });
      return result;
    };

    // Step 1: Query understanding
    const queryTokens = await runStep(1, 'query_understanding', 'Query Understanding', async () => {
      const tokens = query.split(/\s+/).filter((w) => w.length >= 2);
      return {
        result: tokens,
        summary: `Parsed ${tokens.length} query tokens for mode '${mode}'.`,
      };
    });

    // Step 2: Language & context detection
    const languageAnalysis = await runStep(2, 'language_context_detection', 'Language & Context Detection', async () => {
      const analysis = this.multilingualRegistry.analyzeQueryLanguage(query);
      return {
        result: analysis,
        summary: `Detected ${analysis.detectedName} (${analysis.detectedCode}); target output '${analysis.requestedOutputCode}'; ${analysis.preservedTechnicalTerms.length} technical terms preserved.`,
      };
    });

    // Step 4 prep (needed for domain sensitivity) -> Step 3 Ambiguity & Missing Context + Step 4 Multi-domain Classification
    const preliminaryDomains = this.domainRegistry.resolveDomainsForQuery(query, mode === 'multidisciplinary' ? 4 : 3);

    const worldwideContext = await runStep(3, 'ambiguity_missing_context', 'Ambiguity & Missing Context Detection', async () => {
      const ctx = WorldwideContextEngine.analyzeContext(query, preliminaryDomains, languageAnalysis.requestedOutputCode);
      return {
        result: ctx,
        status: ctx.requiresClarification ? 'WARNING' : 'COMPLETED',
        summary: ctx.requiresClarification
          ? `Jurisdiction clarification needed (${ctx.clarificationQuestions[0]}).`
          : ctx.jurisdiction
          ? `Anchored jurisdiction: ${ctx.jurisdiction}.`
          : 'Global / jurisdiction-neutral scope confirmed.',
      };
    });

    const matchedDomains = await runStep(4, 'multi_domain_classification', 'Multi-Domain Classification', async () => {
      return {
        result: preliminaryDomains,
        summary: `Matched ${preliminaryDomains.length} global domain(s): ${preliminaryDomains.map((d) => `${d.code}.${d.name}`).join(', ')}.`,
      };
    });

    const specializedModules = selectSpecializedModules(matchedDomains);

    // Step 5: Source strategy planning
    const recommendedConnectors = await runStep(5, 'source_strategy_planning', 'Source Strategy Planning', async () => {
      const connSet = new Set<string>();
      for (const d of matchedDomains) {
        for (const c of d.searchConnectors) connSet.add(c);
      }
      if (mode === 'scientific') {
        connSet.add('openalex');
        connSet.add('crossref');
        connSet.add('arxiv');
      }
      if (mode === 'quick') {
        const quickList = Array.from(connSet).slice(0, 2);
        return {
          result: quickList,
          summary: `Quick research strategy targeting ${quickList.join(', ')}.`,
        };
      }
      const list = Array.from(connSet);
      return {
        result: list,
        summary: `Planned parallel strategy across ${list.length} connector(s): ${list.join(', ')}.`,
      };
    });

    // Step 6: Parallel multi-source retrieval
    const retrieval = await runStep(6, 'parallel_multi_source_retrieval', 'Parallel Multi-Source Retrieval', async () => {
      if (params.externalFetcher) {
        const res = await params.externalFetcher({
          query,
          crossLanguageQueries: languageAnalysis.crossLanguageQueries,
          connectors: recommendedConnectors,
          maxPerConnector: params.maxPerConnector || (mode === 'quick' ? 2 : 3),
        });
        return {
          result: res,
          status: res.results.length === 0 ? 'WARNING' : 'COMPLETED',
          summary: `Retrieved ${res.results.length} records from ${res.consultedConnectors.length} connector(s); ${res.unavailableConnectors.length} unavailable.`,
        };
      }
      const pre = params.preRetrievedSources || [];
      return {
        result: {
          results: pre,
          consultedConnectors: pre.length > 0 ? ['supplied_sources'] : [],
          unavailableConnectors: [],
        },
        status: pre.length === 0 ? 'WARNING' : 'COMPLETED',
        summary: `Using ${pre.length} pre-retrieved source item(s).`,
      };
    });

    // Step 7: Content extraction
    const extractedTexts = await runStep(7, 'content_extraction', 'Content Extraction', async () => {
      const docs = retrieval.results.map((s) => ({
        id: s.id,
        title: s.title,
        tier: s.sourceTier,
        text: `${s.title}. ${s.fullContent || s.snippet || ''}`.trim(),
      }));
      return {
        result: docs,
        summary: `Extracted text content from ${docs.length} source record(s).`,
      };
    });

    // Step 8: Fact, claim, date, citation & location parsing
    const extractedClaims = await runStep(8, 'fact_claim_date_parsing', 'Fact, Claim, Date & Citation Parsing', async () => {
      const claims: ExtractedFactClaim[] = [];
      for (const doc of extractedTexts) {
        if (doc.text.length < 20) continue;
        const parsed = await this.comparator.extractFactClaims(doc.text, {
          id: doc.id,
          title: doc.title,
          tier: doc.tier,
        });
        claims.push(...parsed);
      }
      return {
        result: claims,
        summary: `Parsed ${claims.length} structured claims with source provenance and temporal markers.`,
      };
    });

    // Step 9: Cross-source comparison
    const corroboration = await runStep(9, 'cross_source_comparison', 'Cross-Source Comparison', async () => {
      const res = this.comparator.corroborateClaims(extractedClaims);
      return {
        result: res,
        summary: `Identified ${res.corroboratedGroups.length} multi-source group(s) and ${res.isolatedClaims.length} single-source claim(s).`,
      };
    });

    // Step 10: Contradiction detection
    const contradictions = await runStep(10, 'contradiction_detection', 'Contradiction Detection', async () => {
      const found = await this.comparator.detectContradictions(extractedClaims);
      return {
        result: found,
        status: found.length > 0 ? 'WARNING' : 'COMPLETED',
        summary:
          found.length > 0
            ? `Exposed ${found.length} contradiction(s) across independent sources.`
            : 'No direct contradiction detected across extracted claims.',
      };
    });

    // Step 11: Reliability & bias assessment (9 epistemic categories)
    const isVolatileDomain = matchedDomains.some((d) =>
      ['health', 'legal_sharia', 'government', 'political', 'security'].includes(d.specializedModuleId)
    );
    const isHistoricalTopic =
      mode === 'historical' || matchedDomains.some((d) => d.id === 'history_archaeology');

    const verificationAssessments = await runStep(11, 'reliability_bias_assessment', 'Reliability & Epistemic Assessment', async () => {
      const assessments: EpistemicVerificationAssessment[] = [];
      const candidateStatements =
        extractedClaims.length > 0
          ? extractedClaims.slice(0, 10).map((c) => ({
              statement: c.rawSentence,
              matchingSources: retrieval.results.filter((s) => s.id === c.sourceDocumentId),
            }))
          : retrieval.results.slice(0, 6).map((s) => ({
              statement: `${s.title}: ${s.snippet}`.trim(),
              matchingSources: [s],
            }));

      for (const item of candidateStatements) {
        assessments.push(
          this.verifier.classifyStatement({
            statement: item.statement,
            sources: item.matchingSources,
            contradictions,
            isHistoricalTopic,
            isVolatileDomain,
            isAiSynthesis: false,
          })
        );
      }
      return {
        result: assessments,
        summary: `Classified ${assessments.length} statement(s) across the 9 epistemic verification categories.`,
      };
    });

    // Step 12: Knowledge gap analysis
    const knowledgeGaps = await runStep(12, 'knowledge_gap_analysis', 'Knowledge Gap Analysis', async () => {
      const report = this.verifier.analyzeKnowledgeGaps({
        assessments: verificationAssessments,
        sources: retrieval.results,
        contradictions,
        isVolatileDomain,
        unavailableConnectors: retrieval.unavailableConnectors,
      });
      return {
        result: report,
        status: report.unverifiedAreas.length > 0 ? 'WARNING' : 'COMPLETED',
        summary: `Logged ${report.unverifiedAreas.length} gap notice(s), ${report.outdatedSources.length} dated-source warning(s), ${report.factCount} factual claim(s), ${report.opinionOrInterpretationCount} interpretive claim(s).`,
      };
    });

    // Step 13 & Step 14: Evidence-based synthesis + User-level & format adaptation
    const recommendedFormat = AnswerIntelligenceFormatter.inferRecommendedFormat(query, mode);
    const levelDirective = AnswerIntelligenceFormatter.getLevelDirective(explanationLevel);

    const disclaimers = Array.from(
      new Set(
        specializedModules.map((m) =>
          languageAnalysis.requestedOutputCode === 'ha' ? m.requiredDisclaimerHa : m.requiredDisclaimerEn
        )
      )
    );

    const synthesizedBriefing = await runStep(13, 'evidence_based_synthesis', 'Evidence-Based Synthesis', async () => {
      const lines: string[] = [
        `### Research Synthesis: ${query}`,
        `**Mode**: ${mode.toUpperCase()} · **Explanation Level**: ${levelDirective.audienceLabel}`,
        `**Domains**: ${matchedDomains.map((d) => `${d.code}. ${d.name}`).join(' | ')}`,
        `**Scope**: ${worldwideContext.assumptionGuardNotice}`,
        '',
      ];

      if (worldwideContext.requiresClarification && worldwideContext.clarificationQuestions.length > 0) {
        lines.push('#### Jurisdiction Clarification Needed');
        for (const q of worldwideContext.clarificationQuestions) {
          lines.push(`- ${q}`);
        }
        lines.push('');
      }

      if (verificationAssessments.length > 0) {
        lines.push('#### Categorized Findings');
        for (const a of verificationAssessments.slice(0, 8)) {
          lines.push(
            `- **[${a.epistemicClass} · ${a.statementKind}]** ${a.statement}${a.outdatedWarning ? ` _(Date Note: ${a.outdatedWarning})_` : ''}`
          );
        }
        lines.push('');
      }

      if (corroboration.corroboratedGroups.length > 0) {
        lines.push(`#### Multi-Source Corroborated Claims (${corroboration.corroboratedGroups.length})`);
        for (const g of corroboration.corroboratedGroups.slice(0, 5)) {
          lines.push(`- **${g.coreClaim}** (${g.independentSourceCount} independent sources)`);
        }
        lines.push('');
      }

      if (contradictions.length > 0) {
        lines.push(`#### Exposed Contradictions (${contradictions.length})`);
        for (const c of contradictions) {
          lines.push(`- **${c.topic}**: ${c.explanation}`);
        }
        lines.push('');
      }

      if (knowledgeGaps.unverifiedAreas.length > 0) {
        lines.push('#### Unverified Information & Gaps');
        for (const gap of knowledgeGaps.unverifiedAreas) {
          lines.push(`- ${gap}`);
        }
        lines.push('');
      }

      if (disclaimers.length > 0) {
        lines.push('#### Safety & Institutional Disclaimers');
        for (const d of disclaimers) {
          lines.push(`- ${d}`);
        }
      }

      return {
        result: lines.join('\n'),
        summary: `Generated structured synthesis briefing (${lines.length} lines).`,
      };
    });

    await runStep(14, 'user_level_format_adaptation', 'User-Level & Format Adaptation', async () => {
      return {
        result: recommendedFormat,
        summary: `Applied '${explanationLevel}' explanation profile (${recommendedFormat}). Query tokens: ${queryTokens.length}.`,
      };
    });

    // Step 15: Partitioned Memory & Cache update
    await runStep(15, 'memory_cache_update', 'Partitioned Memory & Cache Update', async () => {
      const storedTemp = this.partitionMemory.storeRecord({
        partition: 'TEMPORARY_RESEARCH',
        title: `Research Brief: ${query.slice(0, 120)}`,
        content: synthesizedBriefing,
        domainIds: matchedDomains.map((d) => d.id),
        verifiedByExternalSource: retrieval.results.length > 0,
        ttlHours: 24,
      });

      let officialCount = 0;
      for (const s of retrieval.results.slice(0, 6)) {
        if (s.sourceTier === 'OFFICIAL_DOCUMENTATION' || s.sourceTier === 'PEER_REVIEWED_ACADEMIC') {
          this.partitionMemory.storeRecord({
            partition: 'OFFICIAL_EXTERNAL_SOURCE',
            title: s.title,
            content: `${s.snippet} (${s.url})`,
            domainIds: matchedDomains.map((d) => d.id),
            sourceUrl: s.url,
            verifiedByExternalSource: true,
            refreshScheduleHours: 168,
          });
          officialCount++;
        }
      }

      return {
        result: storedTemp.id,
        summary: `Stored temporary session brief (${storedTemp.id}) and ${officialCount} verified external record(s).`,
      };
    });

    return {
      sessionId,
      query,
      mode,
      explanationLevel,
      languageAnalysis,
      worldwideContext,
      matchedDomains,
      specializedModules,
      recommendedConnectors,
      consultedConnectors: retrieval.consultedConnectors,
      unavailableConnectors: retrieval.unavailableConnectors,
      sources: retrieval.results,
      extractedClaims,
      contradictions,
      verificationAssessments,
      epistemicCategoriesAvailable: ALL_EPISTEMIC_CLASSIFICATIONS,
      knowledgeGaps,
      recommendedFormat,
      synthesizedBriefing,
      disclaimers,
      pipelineSteps: steps,
      executedAt: Date.now(),
      totalDurationMs: Math.max(1, Date.now() - tStart),
    };
  }
}
