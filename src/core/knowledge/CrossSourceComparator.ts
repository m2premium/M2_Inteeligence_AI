/**
 * Cross-Source Fact Comparison & Contradiction Detection Engine
 * Extracts claims from multi-source texts, corroborates claims across independent sources,
 * and detects discrepancies and contradictions.
 *
 * CRITICAL INVARIANT:
 * Always expose conflicting claims explicitly to the user. Never silently choose one!
 */

import type {
  ContradictionDetail,
  ExtractedFactClaim,
  FactCorroborationGroup,
  ICrossSourceFactComparator,
  IContradictionDetector,
  InformationVerificationStatus,
  SourceCredibilityTier,
} from '../contracts/knowledge.js';

export class CrossSourceComparator implements ICrossSourceFactComparator, IContradictionDetector {
  private claimCounter = 1;

  public async extractFactClaims(
    text: string,
    sourceMeta: { id: string; title: string; tier: SourceCredibilityTier }
  ): Promise<readonly ExtractedFactClaim[]> {
    const claims: ExtractedFactClaim[] = [];
    const sentences = text
      .split(/(?<=[.?!])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 20);

    for (const sentence of sentences) {
      // Rule-based semantic triple extraction for key knowledge statements
      const claim = this.extractTripleFromSentence(sentence, sourceMeta);
      if (claim) {
        claims.push(claim);
      }
    }

    return claims;
  }

  public corroborateClaims(claims: readonly ExtractedFactClaim[]): {
    readonly corroboratedGroups: readonly FactCorroborationGroup[];
    readonly isolatedClaims: readonly ExtractedFactClaim[];
  } {
    const groupsMap = new Map<string, ExtractedFactClaim[]>();

    for (const claim of claims) {
      // Normalize subject and predicate
      const key = `${claim.subject.toLowerCase()}|${claim.predicate.toLowerCase()}`;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, []);
      }
      groupsMap.get(key)!.push(claim);
    }

    const corroboratedGroups: FactCorroborationGroup[] = [];
    const isolatedClaims: ExtractedFactClaim[] = [];

    for (const [_key, groupClaims] of groupsMap.entries()) {
      // Check for distinct source document IDs
      const distinctSources = new Map<string, { title: string; tier: SourceCredibilityTier; confidence: number }>();
      for (const c of groupClaims) {
        if (!distinctSources.has(c.sourceDocumentId)) {
          distinctSources.set(c.sourceDocumentId, {
            title: c.sourceTitle,
            tier: c.sourceTier,
            confidence: c.confidence,
          });
        }
      }

      const independentSourceCount = distinctSources.size;
      const corroboratingSources = Array.from(distinctSources.entries()).map(([sourceId, meta]) => ({
        sourceId,
        title: meta.title,
        tier: meta.tier,
        confidence: meta.confidence,
      }));

      // Invariant: VERIFIED status requires at least 2 independent reputable sources!
      let verificationStatus: InformationVerificationStatus = 'SOURCE_SUPPORTED';
      if (independentSourceCount >= 2) {
        const hasHighTier = corroboratingSources.some(
          (s) => s.tier === 'PEER_REVIEWED_ACADEMIC' || s.tier === 'OFFICIAL_DOCUMENTATION'
        );
        if (hasHighTier) {
          verificationStatus = 'VERIFIED';
        }
      }

      if (independentSourceCount >= 2) {
        const primary = groupClaims[0];
        corroboratedGroups.push({
          coreClaim: `${primary.subject} ${primary.predicate} ${primary.objectValue}`,
          corroboratingSources,
          independentSourceCount,
          verificationStatus,
        });
      } else {
        isolatedClaims.push(groupClaims[0]);
      }
    }

    return {
      corroboratedGroups,
      isolatedClaims,
    };
  }

  public async detectContradictions(
    claims: readonly ExtractedFactClaim[]
  ): Promise<readonly ContradictionDetail[]> {
    const contradictions: ContradictionDetail[] = [];
    let contradictionIdCounter = 1;

    for (let i = 0; i < claims.length; i++) {
      for (let j = i + 1; j < claims.length; j++) {
        const claimA = claims[i];
        const claimB = claims[j];

        // Skip if from the exact same source document
        if (claimA.sourceDocumentId === claimB.sourceDocumentId) continue;

        // Check if discussing the same subject
        const subA = claimA.subject.toLowerCase();
        const subB = claimB.subject.toLowerCase();
        if (subA !== subB && !subA.includes(subB) && !subB.includes(subA)) continue;

        // 1. Direct Negation Check
        const isNegation = this.isDirectNegation(claimA.rawSentence, claimB.rawSentence);
        if (isNegation) {
          contradictions.push({
            contradictionId: `conflict-${contradictionIdCounter++}`,
            topic: claimA.subject,
            claimA: {
              assertion: claimA.rawSentence,
              sourceId: claimA.sourceDocumentId,
              sourceTitle: claimA.sourceTitle,
              sourceTier: claimA.sourceTier,
            },
            claimB: {
              assertion: claimB.rawSentence,
              sourceId: claimB.sourceDocumentId,
              sourceTitle: claimB.sourceTitle,
              sourceTier: claimB.sourceTier,
            },
            conflictType: 'direct_negation',
            explanation: `Source '${claimA.sourceTitle}' directly negates statement made by '${claimB.sourceTitle}'.`,
            exposedToUser: true,
          });
          continue;
        }

        // 2. Numeric Discrepancy Check
        const numA = this.extractFirstNumber(claimA.rawSentence);
        const numB = this.extractFirstNumber(claimB.rawSentence);

        if (numA !== null && numB !== null && numA !== numB) {
          // Check if predicates or attributes overlap
          if (
            claimA.predicate.toLowerCase() === claimB.predicate.toLowerCase() ||
            claimA.rawSentence.toLowerCase().includes('temperature') && claimB.rawSentence.toLowerCase().includes('temperature') ||
            claimA.rawSentence.toLowerCase().includes('qubit') && claimB.rawSentence.toLowerCase().includes('qubit')
          ) {
            contradictions.push({
              contradictionId: `conflict-${contradictionIdCounter++}`,
              topic: `${claimA.subject} (${claimA.predicate})`,
              claimA: {
                assertion: claimA.rawSentence,
                sourceId: claimA.sourceDocumentId,
                sourceTitle: claimA.sourceTitle,
                sourceTier: claimA.sourceTier,
              },
              claimB: {
                assertion: claimB.rawSentence,
                sourceId: claimB.sourceDocumentId,
                sourceTitle: claimB.sourceTitle,
                sourceTier: claimB.sourceTier,
              },
              conflictType: 'numeric_discrepancy',
              explanation: `Discrepancy detected: '${claimA.sourceTitle}' states value of ${numA}, whereas '${claimB.sourceTitle}' states value of ${numB}.`,
              exposedToUser: true,
            });
          }
        }
      }
    }

    return contradictions;
  }

  private extractTripleFromSentence(
    sentence: string,
    sourceMeta: { id: string; title: string; tier: SourceCredibilityTier }
  ): ExtractedFactClaim | null {
    const patterns = [
      /^(?:The\s+)?([A-Za-z0-9\s_-]{3,65})\s+(is|are|provides|demonstrates|achieves|operates at|requires|exceeds)\s+([^\.]+)/i,
      /([A-Za-z0-9\s_-]{3,65})\s+(contradicts|disproves|confirms|defines)\s+([^\.]+)/i,
    ];

    for (const p of patterns) {
      const match = sentence.match(p);
      if (match) {
        return {
          claimId: `claim-${this.claimCounter++}`,
          subject: match[1].trim(),
          predicate: match[2].trim().toLowerCase(),
          objectValue: match[3].trim(),
          confidence: sourceMeta.tier === 'PEER_REVIEWED_ACADEMIC' ? 0.95 : 0.85,
          sourceDocumentId: sourceMeta.id,
          sourceTitle: sourceMeta.title,
          sourceTier: sourceMeta.tier,
          rawSentence: sentence,
        };
      }
    }

    // Default heuristic for general informative sentence
    const parts = sentence.split(/\s+(?:is|are|has|contains|defines)\s+/i);
    if (parts.length === 2 && parts[0].length < 40) {
      return {
        claimId: `claim-${this.claimCounter++}`,
        subject: parts[0].trim(),
        predicate: 'states',
        objectValue: parts[1].trim(),
        confidence: 0.8,
        sourceDocumentId: sourceMeta.id,
        sourceTitle: sourceMeta.title,
        sourceTier: sourceMeta.tier,
        rawSentence: sentence,
      };
    }

    return null;
  }

  private isDirectNegation(sentA: string, sentB: string): boolean {
    const a = sentA.toLowerCase();
    const b = sentB.toLowerCase();

    const negationWords = ['not', 'never', 'fails', 'unsupported', 'disproven', 'contradict'];
    const aHasNeg = negationWords.some((w) => a.includes(` ${w} `) || a.startsWith(`${w} `));
    const bHasNeg = negationWords.some((w) => b.includes(` ${w} `) || b.startsWith(`${w} `));

    if (aHasNeg !== bHasNeg) {
      // One has negation and one does not; check vocabulary overlap
      const wordsA = new Set(a.split(/\s+/).filter((w) => w.length > 3));
      const wordsB = new Set(b.split(/\s+/).filter((w) => w.length > 3));
      let overlap = 0;
      for (const w of wordsA) {
        if (wordsB.has(w)) overlap++;
      }
      return overlap >= 3;
    }
    return false;
  }

  private extractFirstNumber(text: string): number | null {
    const match = text.match(/\b\d+(?:[\.,]\d+)?\b/);
    if (match) {
      const clean = match[0].replace(',', '');
      const parsed = parseFloat(clean);
      return isNaN(parsed) ? null : parsed;
    }
    return null;
  }
}
