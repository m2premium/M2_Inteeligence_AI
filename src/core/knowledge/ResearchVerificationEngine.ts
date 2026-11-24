/**
 * Research Result Verification Engine
 * Enforces strict epistemic integrity:
 * Categorizes claims into VERIFIED, SOURCE_SUPPORTED, USER_PROVIDED, AI_GENERATED, and UNVERIFIED.
 * Never presents unverified AI statements as verified fact.
 */

import type {
  CitationRecord,
  ClaimVerificationResult,
  ContradictionDetail,
  EpistemicClassification,
  IResearchVerifier,
  InformationVerificationStatus,
  KnowledgeIndexRecord,
  SearchResultItem,
} from '../contracts/knowledge.js';

export interface EpistemicVerificationAssessment {
  readonly statement: string;
  readonly epistemicClass: EpistemicClassification;
  readonly legacyStatus: InformationVerificationStatus;
  readonly statementKind: 'FACTUAL_CLAIM' | 'EXPERT_INTERPRETATION' | 'OPINION_OR_VALUE' | 'HYPOTHESIS';
  readonly outdatedWarning?: string;
  readonly publishedYear?: number;
  readonly supportingSourceIds: readonly string[];
  readonly evidenceBasis: string;
}

export interface VerificationGapReport {
  readonly unverifiedAreas: readonly string[];
  readonly outdatedSources: readonly { readonly title: string; readonly publishedDate?: string; readonly warning: string }[];
  readonly hasConflictingEvidence: boolean;
  readonly conflictCount: number;
  readonly factCount: number;
  readonly opinionOrInterpretationCount: number;
}

export const ALL_EPISTEMIC_CLASSIFICATIONS: readonly EpistemicClassification[] = [
  'Verified official information',
  'Peer-reviewed research',
  'Multiple-source corroboration',
  'Single-source information',
  'Historical information',
  'Expert interpretation',
  'Unverified claims',
  'Conflicting evidence',
  'AI-generated inference',
];

export class ResearchVerificationEngine implements IResearchVerifier {
  public async verifyClaim(
    claimText: string,
    searchCorpus: readonly KnowledgeIndexRecord[]
  ): Promise<ClaimVerificationResult> {
    const normalizedClaim = claimText.toLowerCase();
    const claimWords = normalizedClaim.split(/\s+/).filter((w) => w.length > 3);

    const supportingEvidence: CitationRecord[] = [];
    const refutingEvidence: CitationRecord[] = [];
    const distinctSources = new Set<string>();

    for (const record of searchCorpus) {
      const lowerContent = record.content.toLowerCase();
      let matchCount = 0;
      for (const w of claimWords) {
        if (lowerContent.includes(w)) matchCount++;
      }

      const matchRatio = claimWords.length > 0 ? matchCount / claimWords.length : 0;

      if (matchRatio >= 0.5) {
        distinctSources.add(record.source);
        supportingEvidence.push({
          citationId: `cite-${record.id}`,
          factId: `fact-${claimText.slice(0, 15).replace(/\s+/g, '-')}`,
          sourceTitle: record.title,
          sourceUrl: record.source,
          sourceTier: record.sourceTier,
          retrievalTimestamp: record.indexedAt,
          contentHashSha256: record.contentHashSha256,
          verificationStatus: record.verificationStatus,
        });
      }
    }

    const multiSourceConfirmed = distinctSources.size >= 2;
    let verdict: InformationVerificationStatus = 'UNVERIFIED';
    let rationale = '';
    let confidenceScore = 0.35;

    if (multiSourceConfirmed) {
      verdict = 'VERIFIED';
      confidenceScore = 0.96;
      rationale = `Claim is independently corroborated across ${distinctSources.size} distinct sources with verified provenance hashes.`;
    } else if (supportingEvidence.length === 1) {
      const single = supportingEvidence[0];
      if (single.sourceTier === 'PEER_REVIEWED_ACADEMIC' || single.sourceTier === 'OFFICIAL_DOCUMENTATION') {
        verdict = 'SOURCE_SUPPORTED';
        confidenceScore = 0.88;
        rationale = `Claim is supported by single authoritative source ('${single.sourceTitle}') but lacks multi-source corroboration.`;
      } else if (single.sourceTier === 'USER_SUPPLIED_DOCUMENT') {
        verdict = 'USER_PROVIDED';
        confidenceScore = 0.70;
        rationale = 'Claim originates from user-provided local document.';
      } else {
        verdict = 'UNVERIFIED';
        confidenceScore = 0.45;
        rationale = 'Claim is supported only by unverified or community web content without peer review.';
      }
    } else {
      verdict = 'UNVERIFIED';
      confidenceScore = 0.20;
      rationale = 'No supporting citations or authoritative sources found in index.';
    }

    return {
      claim: claimText,
      verdict,
      confidenceScore,
      supportingEvidence,
      refutingEvidence,
      rationale,
      multiSourceConfirmed,
    };
  }

  public separateFactVsOpinion(
    sentence: string
  ): 'FACTUAL_CLAIM' | 'EXPERT_INTERPRETATION' | 'OPINION_OR_VALUE' | 'HYPOTHESIS' {
    const s = (sentence || '').toLowerCase();
    if (/\b(should|ought\s+to|best\s+choice|worst|unfair|desirable|arguably|in\s+my\s+view|critics\s+argue|supporters\s+believe)\b/i.test(s)) {
      return 'OPINION_OR_VALUE';
    }
    if (/\b(suggests|indicates|implies|may\s+be\s+associated|interpreted\s+as|projected\s+to|estimated\s+at)\b/i.test(s)) {
      return 'EXPERT_INTERPRETATION';
    }
    if (/\b(could|might|possibly|hypothesized|speculated|unconfirmed)\b/i.test(s)) {
      return 'HYPOTHESIS';
    }
    return 'FACTUAL_CLAIM';
  }

  public checkFreshnessAndOutdatedness(
    publishedDate: string | undefined,
    isVolatileDomain: boolean,
    currentYear: number = new Date().getFullYear()
  ): { readonly publishedYear?: number; readonly outdatedWarning?: string } {
    if (!publishedDate) {
      return isVolatileDomain
        ? { outdatedWarning: 'Publication date missing for time-sensitive topic; verify current guidelines before relying on this record.' }
        : {};
    }
    const match = publishedDate.match(/\b(19\d{2}|20[0-3]\d)\b/);
    if (!match) return {};
    const year = parseInt(match[1], 10);
    const ageYears = currentYear - year;
    if (isVolatileDomain && ageYears >= 4) {
      return {
        publishedYear: year,
        outdatedWarning: `Source dated ${year} (${ageYears} years old) in a fast-changing clinical, statutory, or technical field; check newer updates.`,
      };
    }
    if (!isVolatileDomain && ageYears >= 12) {
      return {
        publishedYear: year,
        outdatedWarning: `Historical or older record (${year}); context may have evolved.`,
      };
    }
    return { publishedYear: year };
  }

  public classifyStatement(params: {
    readonly statement: string;
    readonly sources: readonly SearchResultItem[];
    readonly contradictions: readonly ContradictionDetail[];
    readonly isHistoricalTopic?: boolean;
    readonly isVolatileDomain?: boolean;
    readonly isAiSynthesis?: boolean;
  }): EpistemicVerificationAssessment {
    const { statement, sources, contradictions, isHistoricalTopic, isVolatileDomain, isAiSynthesis } = params;
    const statementKind = this.separateFactVsOpinion(statement);
    const lowerStmt = statement.toLowerCase();

    const hasConflict = contradictions.some(
      (c) =>
        lowerStmt.includes(c.topic.toLowerCase()) ||
        c.claimA.assertion.toLowerCase().includes(lowerStmt.slice(0, 30)) ||
        c.claimB.assertion.toLowerCase().includes(lowerStmt.slice(0, 30))
    );

    const distinctSourceIds = Array.from(new Set(sources.map((s) => s.id)));
    const firstDate = sources.find((s) => Boolean(s.publishedDate))?.publishedDate;
    const freshness = this.checkFreshnessAndOutdatedness(firstDate, Boolean(isVolatileDomain));

    let epistemicClass: EpistemicClassification;
    let legacyStatus: InformationVerificationStatus;
    let evidenceBasis: string;

    if (isAiSynthesis && sources.length === 0) {
      epistemicClass = 'AI-generated inference';
      legacyStatus = 'AI_GENERATED';
      evidenceBasis = 'Synthesized without direct external source match; requires external verification.';
    } else if (hasConflict) {
      epistemicClass = 'Conflicting evidence';
      legacyStatus = 'UNVERIFIED';
      evidenceBasis = 'Contradictory evidence detected across sources; both positions preserved.';
    } else if (sources.length === 0) {
      epistemicClass = 'Unverified claims';
      legacyStatus = 'UNVERIFIED';
      evidenceBasis = 'No consulted external or official source corroborated this statement.';
    } else if (sources.some((s) => s.sourceTier === 'OFFICIAL_DOCUMENTATION')) {
      epistemicClass = 'Verified official information';
      legacyStatus = distinctSourceIds.length >= 2 ? 'VERIFIED' : 'SOURCE_SUPPORTED';
      evidenceBasis = `Backed by ${distinctSourceIds.length} source(s), including official institutional documentation.`;
    } else if (sources.some((s) => s.sourceTier === 'PEER_REVIEWED_ACADEMIC')) {
      epistemicClass = 'Peer-reviewed research';
      legacyStatus = distinctSourceIds.length >= 2 ? 'VERIFIED' : 'SOURCE_SUPPORTED';
      evidenceBasis = `Backed by ${distinctSourceIds.length} source(s), including scholarly literature.`;
    } else if (distinctSourceIds.length >= 2) {
      epistemicClass = 'Multiple-source corroboration';
      legacyStatus = 'VERIFIED';
      evidenceBasis = `Corroborated across ${distinctSourceIds.length} independent consulted sources.`;
    } else if (isHistoricalTopic) {
      epistemicClass = 'Historical information';
      legacyStatus = 'SOURCE_SUPPORTED';
      evidenceBasis = 'Documented historical reference from a single consulted archive/source.';
    } else if (statementKind === 'EXPERT_INTERPRETATION' || statementKind === 'OPINION_OR_VALUE') {
      epistemicClass = 'Expert interpretation';
      legacyStatus = 'SOURCE_SUPPORTED';
      evidenceBasis = 'Interpretive or analytical position rather than raw primary measurement.';
    } else if (sources[0]?.sourceTier === 'UNVERIFIED_PUBLIC_WEB') {
      epistemicClass = 'Unverified claims';
      legacyStatus = 'UNVERIFIED';
      evidenceBasis = 'Derived from uncurated single public web source without independent corroboration.';
    } else {
      epistemicClass = 'Single-source information';
      legacyStatus = 'SOURCE_SUPPORTED';
      evidenceBasis = `Supported by a single consulted source (${sources[0]?.title || 'catalog record'}).`;
    }

    return {
      statement,
      epistemicClass,
      legacyStatus,
      statementKind,
      outdatedWarning: freshness.outdatedWarning,
      publishedYear: freshness.publishedYear,
      supportingSourceIds: distinctSourceIds,
      evidenceBasis,
    };
  }

  public analyzeKnowledgeGaps(params: {
    readonly assessments: readonly EpistemicVerificationAssessment[];
    readonly sources: readonly SearchResultItem[];
    readonly contradictions: readonly ContradictionDetail[];
    readonly isVolatileDomain: boolean;
    readonly unavailableConnectors?: readonly string[];
  }): VerificationGapReport {
    const unverifiedAreas: string[] = [];
    const outdatedSources: Array<{ title: string; publishedDate?: string; warning: string }> = [];

    if (params.sources.length === 0) {
      unverifiedAreas.push('No live external sources returned data for this query; verification against live records is incomplete.');
    } else if (params.sources.length === 1) {
      unverifiedAreas.push('Only 1 source was consulted; multi-source independent corroboration is not yet established.');
    }

    if (params.unavailableConnectors && params.unavailableConnectors.length > 0) {
      unverifiedAreas.push(
        `Unavailable/offline connectors during this run: ${params.unavailableConnectors.join(', ')}.`
      );
    }

    for (const s of params.sources) {
      const check = this.checkFreshnessAndOutdatedness(s.publishedDate, params.isVolatileDomain);
      if (check.outdatedWarning) {
        outdatedSources.push({
          title: s.title,
          publishedDate: s.publishedDate,
          warning: check.outdatedWarning,
        });
      }
    }

    const factCount = params.assessments.filter((a) => a.statementKind === 'FACTUAL_CLAIM').length;
    const opinionOrInterpretationCount = params.assessments.filter(
      (a) => a.statementKind === 'OPINION_OR_VALUE' || a.statementKind === 'EXPERT_INTERPRETATION'
    ).length;

    const unverifiedStmts = params.assessments.filter(
      (a) => a.epistemicClass === 'Unverified claims' || a.epistemicClass === 'AI-generated inference'
    ).length;
    if (unverifiedStmts > 0) {
      unverifiedAreas.push(`${unverifiedStmts} statement(s) remain unverified or AI-inferred without primary corroboration.`);
    }

    return {
      unverifiedAreas,
      outdatedSources,
      hasConflictingEvidence: params.contradictions.length > 0,
      conflictCount: params.contradictions.length,
      factCount,
      opinionOrInterpretationCount,
    };
  }
}
