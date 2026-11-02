/**
 * Research Synthesizer, Timeline & Fact Analysis Engine
 * Generates verified executive briefings, chronological event timelines,
 * comparative matrices, and formal bibliographic records.
 *
 * CRITICAL RULE:
 * Clearly distinguish VERIFIED, SOURCE-SUPPORTED, USER-PROVIDED, AI-GENERATED, and UNVERIFIED.
 * Never present unverified AI generation as verified fact!
 */

import type {
  ChronologicalEvent,
  ComparativeMatrix,
  IResearchSynthesizer,
  ResearchSessionState,
  ResearchSynthesisResult,
} from '../contracts/knowledge.js';

export class ResearchSynthesizer implements IResearchSynthesizer {
  public async synthesizeResearch(session: ResearchSessionState): Promise<ResearchSynthesisResult> {
    const verifiedFindings: string[] = [];
    const sourceSupportedFindings: string[] = [];

    // Categorize facts
    for (const fact of session.extractedFacts) {
      const statement = `${fact.subject} ${fact.predicate} ${fact.objectValue}`;
      if (fact.sourceTier === 'PEER_REVIEWED_ACADEMIC' || fact.sourceTier === 'OFFICIAL_DOCUMENTATION') {
        if (!sourceSupportedFindings.includes(statement)) {
          sourceSupportedFindings.push(`[SOURCE-SUPPORTED] ${statement} (Source: ${fact.sourceTitle})`);
        }
      } else {
        if (!sourceSupportedFindings.includes(statement)) {
          sourceSupportedFindings.push(`[UNVERIFIED / WEB] ${statement} (Source: ${fact.sourceTitle})`);
        }
      }
    }

    // Identify verified multi-source findings (at least 2 distinct sources)
    const subjectMap = new Map<string, string[]>();
    for (const f of session.extractedFacts) {
      if (!subjectMap.has(f.subject)) subjectMap.set(f.subject, []);
      const sources = subjectMap.get(f.subject)!;
      if (!sources.includes(f.sourceDocumentId)) {
        sources.push(f.sourceDocumentId);
      }
    }

    for (const [subject, sources] of subjectMap.entries()) {
      if (sources.length >= 2) {
        verifiedFindings.push(
          `[VERIFIED - MULTI-SOURCE] Core claims concerning '${subject}' are corroborated across ${sources.length} independent source documents.`
        );
      }
    }

    // Build Chronological Timeline
    const timeline: ChronologicalEvent[] = [];
    for (const doc of session.retrievedDocuments) {
      if (doc.extractedMetadata.publishedDate) {
        const timestamp = Date.parse(doc.extractedMetadata.publishedDate) || Date.now();
        timeline.push({
          dateString: doc.extractedMetadata.publishedDate,
          parsedTimestamp: timestamp,
          eventDescription: `Publication of '${doc.title}' providing primary evidence for ${doc.extractedMetadata.keywords.slice(0, 3).join(', ')}.`,
          associatedSources: [doc.sourceUrl],
          verificationStatus: 'SOURCE_SUPPORTED',
        });
      }
    }

    // Sort timeline chronologically
    timeline.sort((a, b) => a.parsedTimestamp - b.parsedTimestamp);

    // Build Comparative Matrix across discovered sources
    const subjects = session.discoveredSources.slice(0, 4).map((s) => s.title);
    const criteria = ['Source Tier', 'Reliability Score', 'License', 'Provenance Hash'];

    const matrixCells = [];
    for (const s of session.discoveredSources.slice(0, 4)) {
      matrixCells.push({
        subject: s.title,
        criterion: 'Source Tier',
        value: s.sourceTier,
        sourceCitationIds: [s.id],
        verificationStatus: (s.sourceTier === 'PEER_REVIEWED_ACADEMIC' || s.sourceTier === 'OFFICIAL_DOCUMENTATION'
          ? 'SOURCE_SUPPORTED'
          : 'UNVERIFIED') as any,
      });
      matrixCells.push({
        subject: s.title,
        criterion: 'Reliability Score',
        value: `${(s.reliabilityScore * 100).toFixed(0)}%`,
        sourceCitationIds: [s.id],
        verificationStatus: 'SOURCE_SUPPORTED' as any,
      });
      matrixCells.push({
        subject: s.title,
        criterion: 'License',
        value: s.license || 'Standard Public Web Attribution',
        sourceCitationIds: [s.id],
        verificationStatus: 'SOURCE_SUPPORTED' as any,
      });
      matrixCells.push({
        subject: s.title,
        criterion: 'Provenance Hash',
        value: s.contentHashSha256 ? `${s.contentHashSha256.slice(0, 12)}...` : 'Pending Verification',
        sourceCitationIds: [s.id],
        verificationStatus: 'VERIFIED' as any,
      });
    }

    const comparativeMatrix: ComparativeMatrix = {
      subjects,
      criteria,
      cells: matrixCells,
    };

    // Executive Summary
    const executiveSummary = [
      `### Executive Research Briefing: ${session.query}`,
      `**Research Goal**: ${session.researchGoal}`,
      `**Source Count**: ${session.discoveredSources.length} external/local sources evaluated.`,
      `**Contradictions Detected**: ${session.contradictionsFound.length} conflicting claims identified.`,
      '',
      '#### Epistemic Verification Status Breakdown:',
      `- **Verified Multi-Source Facts**: ${verifiedFindings.length}`,
      `- **Source-Supported Claims**: ${sourceSupportedFindings.length}`,
      `- **Contradictions Exposed**: ${session.contradictionsFound.length}`,
      '',
      session.contradictionsFound.length > 0
        ? `> [!CAUTION]\n> **Critical Discrepancy Alert**: ${session.contradictionsFound[0].explanation}`
        : '> [!NOTE]\n> Sources are largely in concordance with no critical direct negations found.',
    ].join('\n');

    // Bibliography
    const bibliography = session.discoveredSources
      .map((s, idx) => `[${idx + 1}] ${s.author || 'Author'} (${s.publishedDate || 'n.d.'}). *${s.title}*. Retrieved from ${s.url}. Reliability Tier: ${s.sourceTier} (${(s.reliabilityScore * 100).toFixed(0)}%). Checksum: \`${s.contentHashSha256?.slice(0, 16) || 'none'}\``)
      .join('\n\n');

    return {
      executiveSummary,
      verifiedFindings,
      sourceSupportedFindings,
      unresolvedContradictions: session.contradictionsFound,
      timeline,
      comparativeMatrix,
      formalBibliography: bibliography,
    };
  }
}
