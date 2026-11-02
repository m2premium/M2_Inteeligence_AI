/**
 * Source Provenance & Citation Tracking Engine
 * Maintains immutable provenance records, SHA-256 content hashes, retrieval timestamps,
 * and outputs academic/industry standard citations (Inline, APA, IEEE, Markdown).
 */

import type { CitationRecord, ISourceProvenanceTracker } from '../contracts/knowledge.js';

export class SourceProvenanceTracker implements ISourceProvenanceTracker {
  private readonly citations: Map<string, CitationRecord> = new Map();
  private citationSequence = 1;

  public registerCitation(citation: Omit<CitationRecord, 'citationId'>): CitationRecord {
    const citationId = `cite-${this.citationSequence++}`;
    const fullRecord: CitationRecord = {
      ...citation,
      citationId,
    };
    this.citations.set(citationId, fullRecord);
    return fullRecord;
  }

  public getCitation(citationId: string): CitationRecord | undefined {
    return this.citations.get(citationId);
  }

  public getCitationsForFact(factId: string): readonly CitationRecord[] {
    return Array.from(this.citations.values()).filter((c) => c.factId === factId);
  }

  public formatCitation(
    citation: CitationRecord,
    style: 'inline' | 'apa' | 'ieee' | 'markdown'
  ): string {
    const authorStr = citation.author || 'Anonymous';
    const dateStr = citation.publishedDate || new Date(citation.retrievalTimestamp).getFullYear().toString();
    const retrievedDate = new Date(citation.retrievalTimestamp).toISOString().split('T')[0];

    switch (style) {
      case 'inline':
        return `[${citation.citationId}]`;

      case 'apa':
        return `${authorStr} (${dateStr}). ${citation.sourceTitle}. Retrieved ${retrievedDate}, from ${citation.sourceUrl} [SHA256: ${citation.contentHashSha256.slice(0, 12)}...]`;

      case 'ieee':
        return `[${citation.citationId}] ${authorStr}, "${citation.sourceTitle}," ${dateStr}, [Online]. Available: ${citation.sourceUrl}. [Accessed: ${retrievedDate}].`;

      case 'markdown':
      default:
        return `* [${citation.sourceTitle}](${citation.sourceUrl}) - ${authorStr} (${dateStr}). Provenance Hash: \`${citation.contentHashSha256.slice(0, 16)}...\` (${citation.sourceTier})`;
    }
  }

  public exportBibliography(factIds: readonly string[]): string {
    const relevantCitations: CitationRecord[] = [];
    const seenIds = new Set<string>();

    for (const fid of factIds) {
      const list = this.getCitationsForFact(fid);
      for (const c of list) {
        if (!seenIds.has(c.citationId)) {
          seenIds.add(c.citationId);
          relevantCitations.push(c);
        }
      }
    }

    if (relevantCitations.length === 0) {
      return '*No external bibliographic citations registered for these fact records.*';
    }

    return relevantCitations
      .map((c, idx) => `[${idx + 1}] ${this.formatCitation(c, 'apa')}`)
      .join('\n\n');
  }
}
