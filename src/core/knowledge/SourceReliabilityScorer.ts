/**
 * Source Reliability & Credibility Scorer
 * Evaluates source credibility based on tier, domain authority, peer-review status,
 * and primary vs. secondary classification.
 */

import type { SourceCredibilityTier, SourceReliabilityScore } from '../contracts/knowledge.js';

export class SourceReliabilityScorer {
  public static evaluateSource(
    sourceUrl: string,
    tier: SourceCredibilityTier,
    options?: {
      readonly isPrimary?: boolean;
      readonly peerReviewed?: boolean;
      readonly domainAuthority?: number;
    }
  ): SourceReliabilityScore {
    let baseScore = 0.5;
    let rationale = '';

    switch (tier) {
      case 'PEER_REVIEWED_ACADEMIC':
        baseScore = 0.96;
        rationale = 'Academic publication subject to rigorous formal peer review and methodological scrutiny.';
        break;
      case 'OFFICIAL_DOCUMENTATION':
        baseScore = 0.94;
        rationale = 'Official vendor/standards documentation, technical RFC, or canonical specification.';
        break;
      case 'REPUTABLE_NEWS_MEDIA':
        baseScore = 0.80;
        rationale = 'Established news publication with editorial oversight and fact-checking protocols.';
        break;
      case 'USER_SUPPLIED_DOCUMENT':
        baseScore = 0.70;
        rationale = 'Directly provided by user/operator; trusted within the current session scope.';
        break;
      case 'COMMUNITY_KNOWLEDGE_BASE':
        baseScore = 0.65;
        rationale = 'Crowdsourced technical community documentation (Wikipedia, StackOverflow, GitHub).';
        break;
      case 'UNVERIFIED_PUBLIC_WEB':
      default:
        baseScore = 0.38;
        rationale = 'Unindexed or uncurated open web content without verifiable editorial provenance.';
        break;
    }

    if (options?.isPrimary) {
      baseScore = Math.min(1.0, baseScore + 0.03);
    }
    if (options?.peerReviewed && tier !== 'PEER_REVIEWED_ACADEMIC') {
      baseScore = Math.min(1.0, baseScore + 0.05);
    }

    return {
      tier,
      score: Math.round(baseScore * 100) / 100,
      rationale,
      domainAuthority: options?.domainAuthority || this.estimateDomainAuthority(sourceUrl),
      isPrimarySource: options?.isPrimary ?? (tier === 'OFFICIAL_DOCUMENTATION'),
      peerReviewed: options?.peerReviewed ?? (tier === 'PEER_REVIEWED_ACADEMIC'),
    };
  }

  private static estimateDomainAuthority(url: string): number {
    if (url.includes('.gov') || url.includes('.edu') || url.includes('rfc-editor.org')) return 95;
    if (url.includes('arxiv.org') || url.includes('ieee.org') || url.includes('doi.org')) return 92;
    if (url.includes('github.com') || url.includes('wikipedia.org')) return 80;
    if (url.includes('system://') || url.includes('file://')) return 90;
    return 60;
  }
}
