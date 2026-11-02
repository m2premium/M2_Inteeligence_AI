/**
 * Knowledge Document Versioning & Schema Migration Engine
 * Preserves Phase 1 versioning, migration, rollback, and compatibility invariants.
 */

import type {
  IKnowledgeVersioning,
  KnowledgeVersionSnapshot,
  ParsedDocument,
} from '../contracts/knowledge.js';

export class KnowledgeVersioningEngine implements IKnowledgeVersioning {
  private readonly versionHistory: Map<string, KnowledgeVersionSnapshot[]> = new Map();

  public createVersionSnapshot(doc: ParsedDocument, changeSummary: string): KnowledgeVersionSnapshot {
    const list = this.versionHistory.get(doc.documentId) || [];
    const nextVersion = list.length + 1;

    const snapshot: KnowledgeVersionSnapshot = {
      documentId: doc.documentId,
      version: nextVersion,
      snapshotData: JSON.parse(JSON.stringify(doc)),
      createdAt: Date.now(),
      changeSummary,
      authorSignature: 'system://m2-knowledge-engine',
    };

    list.push(snapshot);
    this.versionHistory.set(doc.documentId, list);
    return snapshot;
  }

  public getVersionHistory(documentId: string): readonly KnowledgeVersionSnapshot[] {
    return this.versionHistory.get(documentId) || [];
  }

  public diffVersions(
    documentId: string,
    versionA: number,
    versionB: number
  ): {
    readonly addedChars: number;
    readonly removedChars: number;
    readonly chunkDiffSummary: string;
  } {
    const history = this.versionHistory.get(documentId);
    if (!history) {
      return { addedChars: 0, removedChars: 0, chunkDiffSummary: 'No history found' };
    }

    const snapA = history.find((h) => h.version === versionA);
    const snapB = history.find((h) => h.version === versionB);

    if (!snapA || !snapB) {
      return { addedChars: 0, removedChars: 0, chunkDiffSummary: 'Versions not found' };
    }

    const lenA = snapA.snapshotData.rawText.length;
    const lenB = snapB.snapshotData.rawText.length;
    const diff = lenB - lenA;

    return {
      addedChars: Math.max(0, diff),
      removedChars: Math.max(0, -diff),
      chunkDiffSummary: `v${versionA} (${snapA.snapshotData.chunks.length} chunks) -> v${versionB} (${snapB.snapshotData.chunks.length} chunks)`,
    };
  }

  public rollbackToVersion(documentId: string, targetVersion: number): ParsedDocument | undefined {
    const history = this.versionHistory.get(documentId);
    if (!history) return undefined;

    const target = history.find((h) => h.version === targetVersion);
    if (!target) return undefined;

    // Snapshot restore
    return JSON.parse(JSON.stringify(target.snapshotData));
  }
}
