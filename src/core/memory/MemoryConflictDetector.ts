/**
 * Layer 05: Memory Conflict & Deduplication Detector
 * Guarantees that conflicting or contradictory knowledge is NEVER silently overwritten.
 * Flagged items are categorized as CONFLICTING with side-by-side dispute records.
 */

import type {
  IMemoryConflictDetector,
  IMemoryStorageSubsystem,
  MemoryConflictDispute,
  MemoryItem,
} from '../contracts/memory.js';

export class MemoryConflictDetector implements IMemoryConflictDetector {
  private readonly disputes: Map<string, MemoryConflictDispute> = new Map();

  constructor(private readonly storage: IMemoryStorageSubsystem) {}

  public async checkConflict(incoming: {
    key: string;
    content: string;
    sourceTier: string;
  }): Promise<MemoryConflictDispute | null> {
    const existing = await this.storage.get(incoming.key);
    if (!existing) {
      // Check for content-level conflict across same tier or category
      return this.scanContentContradictions(incoming.content);
    }

    // If existing item has essentially identical content, it's a deduplication case, not a conflict
    if (this.normalizeText(existing.content) === this.normalizeText(incoming.content)) {
      return null;
    }

    // Check for numerical discrepancy
    const numericDiscrepancy = this.checkNumericDiscrepancy(existing.content, incoming.content);
    if (numericDiscrepancy) {
      return this.registerDispute(
        existing.id,
        existing.content,
        incoming.content,
        'numeric_discrepancy'
      );
    }

    // Check for direct negation (e.g. is vs is not, enabled vs disabled, true vs false)
    const directNegation = this.checkDirectNegation(existing.content, incoming.content);
    if (directNegation) {
      return this.registerDispute(
        existing.id,
        existing.content,
        incoming.content,
        'direct_negation'
      );
    }

    // General factual divergence on same key
    return this.registerDispute(
      existing.id,
      existing.content,
      incoming.content,
      'factual_divergence'
    );
  }

  private scanContentContradictions(incomingContent: string): MemoryConflictDispute | null {
    const allItems = this.storage.getAll();
    const incomingNorm = this.normalizeText(incomingContent);

    for (const item of allItems) {
      if (item.tier === 'working') continue;
      const existingNorm = this.normalizeText(item.content);

      if (this.checkNumericDiscrepancy(existingNorm, incomingNorm)) {
        // Only if they share significant token overlap (talking about the same entity/fact)
        if (this.calculateTokenOverlap(existingNorm, incomingNorm) > 0.45) {
          return this.registerDispute(item.id, item.content, incomingContent, 'numeric_discrepancy');
        }
      }

      if (this.checkDirectNegation(existingNorm, incomingNorm)) {
        if (this.calculateTokenOverlap(existingNorm, incomingNorm) > 0.45) {
          return this.registerDispute(item.id, item.content, incomingContent, 'direct_negation');
        }
      }
    }

    return null;
  }

  private registerDispute(
    existingItemId: string,
    existingContent: string,
    incomingContent: string,
    conflictType: MemoryConflictDispute['conflictType']
  ): MemoryConflictDispute {
    const disputeId = `dispute-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const dispute: MemoryConflictDispute = {
      disputeId,
      existingItemId,
      existingContent,
      incomingContent,
      conflictType,
      detectedAt: Date.now(),
      resolutionStrategy: 'preserve_both_as_conflicting',
      status: 'open',
    };

    this.disputes.set(disputeId, dispute);

    // Update existing item status to CONFLICTING
    void this.storage.update(existingItemId, {
      verificationStatus: 'CONFLICTING',
      lifecycleStatus: 'conflicting',
    });

    return dispute;
  }

  public listOpenDisputes(): readonly MemoryConflictDispute[] {
    return Array.from(this.disputes.values());
  }

  public async resolveDispute(
    disputeId: string,
    resolution: 'keep_existing' | 'adopt_incoming' | 'merge_both'
  ): Promise<boolean> {
    const dispute = this.disputes.get(disputeId);
    if (!dispute) return false;

    if (resolution === 'adopt_incoming') {
      await this.storage.update(dispute.existingItemId, {
        content: dispute.incomingContent,
        verificationStatus: 'SOURCE_SUPPORTED',
        lifecycleStatus: 'active',
      });
    } else if (resolution === 'keep_existing') {
      await this.storage.update(dispute.existingItemId, {
        verificationStatus: 'VERIFIED',
        lifecycleStatus: 'active',
      });
    } else {
      // Merge both with explicit multi-perspective notation
      const merged = `${dispute.existingContent} [Alternative source reports: ${dispute.incomingContent}]`;
      await this.storage.update(dispute.existingItemId, {
        content: merged,
        verificationStatus: 'SOURCE_SUPPORTED',
        lifecycleStatus: 'active',
      });
    }

    const updatedDispute: MemoryConflictDispute = {
      ...dispute,
      status: 'resolved',
    };
    this.disputes.set(disputeId, updatedDispute);
    return true;
  }

  private normalizeText(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  private checkNumericDiscrepancy(textA: string, textB: string): boolean {
    const numbersA = textA.match(/\b\d+(?:\.\d+)?%?\b/g) || [];
    const numbersB = textB.match(/\b\d+(?:\.\d+)?%?\b/g) || [];

    if (numbersA.length > 0 && numbersB.length > 0) {
      // If they contain differing primary numbers
      const setA = new Set(numbersA);
      const setB = new Set(numbersB);
      let diff = false;
      for (const n of setA) {
        if (!setB.has(n)) diff = true;
      }
      return diff;
    }
    return false;
  }

  private checkDirectNegation(textA: string, textB: string): boolean {
    const normA = textA.toLowerCase();
    const normB = textB.toLowerCase();

    const negationPairs: [string, string][] = [
      ['is not', 'is'],
      ['does not', 'does'],
      ['disabled', 'enabled'],
      ['failed', 'succeeded'],
      ['false', 'true'],
      ['invalid', 'valid'],
      ['forbidden', 'allowed'],
      ['cannot', 'can'],
      ['disproven', 'proven'],
      ['refuted', 'confirmed'],
    ];

    for (const [neg, pos] of negationPairs) {
      if ((normA.includes(neg) && normB.includes(pos) && !normB.includes(neg)) ||
          (normB.includes(neg) && normA.includes(pos) && !normA.includes(neg))) {
        return true;
      }
    }
    return false;
  }

  private calculateTokenOverlap(a: string, b: string): number {
    const tokensA = new Set(a.split(/\s+/).filter(t => t.length > 2));
    const tokensB = new Set(b.split(/\s+/).filter(t => t.length > 2));
    if (tokensA.size === 0 || tokensB.size === 0) return 0;

    let shared = 0;
    for (const token of tokensA) {
      if (tokensB.has(token)) shared++;
    }
    return (2 * shared) / (tokensA.size + tokensB.size);
  }
}
