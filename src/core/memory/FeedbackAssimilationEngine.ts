/**
 * Layer 05: Feedback Assimilation Engine
 * Processes explicit user and agent feedback (positive, negative, corrections)
 * to reinforce or downgrade memory confidence and importance scores without model retraining.
 */

import type {
  FeedbackAdjustmentResult,
  IFeedbackAssimilationEngine,
  IMemoryStorageSubsystem,
  MemoryFeedback,
  MemoryVerificationStatus,
} from '../contracts/memory.js';

export class FeedbackAssimilationEngine implements IFeedbackAssimilationEngine {
  private readonly feedbackRecords: Map<string, MemoryFeedback[]> = new Map();

  constructor(private readonly storage: IMemoryStorageSubsystem) {}

  public async submitFeedback(
    input: Omit<MemoryFeedback, 'feedbackId' | 'timestamp'>
  ): Promise<FeedbackAdjustmentResult> {
    const item = await this.storage.get(input.targetItemId);
    if (!item) {
      throw new Error(`Memory item not found for feedback: ${input.targetItemId}`);
    }

    const feedbackId = `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const feedback: MemoryFeedback = {
      ...input,
      feedbackId,
      timestamp: Date.now(),
    };

    const history = this.feedbackRecords.get(item.id) || [];
    history.push(feedback);
    this.feedbackRecords.set(item.id, history);

    let newImportance = item.importanceScore;
    let newConfidence = item.confidenceScore;
    let newStatus: MemoryVerificationStatus | undefined;

    if (input.rating === 'positive') {
      newImportance = Math.min(1.0, item.importanceScore + 0.1);
      newConfidence = Math.min(1.0, item.confidenceScore + 0.08);
      if (item.verificationStatus === 'UNVERIFIED' || item.verificationStatus === 'INFERRED') {
        newStatus = 'SOURCE_SUPPORTED';
      }
    } else if (input.rating === 'negative') {
      newImportance = Math.max(0.05, item.importanceScore - 0.2);
      newConfidence = Math.max(0.1, item.confidenceScore - 0.25);
      if (newConfidence < 0.3) {
        newStatus = 'OUTDATED';
      }
    }

    let updatedContent = item.content;
    const correctionHistory = item.correctionHistory ? [...item.correctionHistory] : [];

    if (input.explicitCorrection && input.explicitCorrection.trim() !== item.content.trim()) {
      correctionHistory.push({
        correctionId: `corr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        previousContent: item.content,
        newContent: input.explicitCorrection.trim(),
        reason: input.reason || 'User submitted correction via feedback engine',
        correctedBy: input.submittedBy,
      });
      updatedContent = input.explicitCorrection.trim();
      newStatus = 'USER_PROVIDED';
      newConfidence = 0.95;
    }

    await this.storage.update(item.id, {
      content: updatedContent,
      importanceScore: Number(newImportance.toFixed(3)),
      confidenceScore: Number(newConfidence.toFixed(3)),
      verificationStatus: newStatus || item.verificationStatus,
      lifecycleStatus: newStatus === 'OUTDATED' ? 'superseded' : 'active',
      correctionHistory,
    });

    return {
      memoryItemId: item.id,
      previousImportance: item.importanceScore,
      newImportance: Number(newImportance.toFixed(3)),
      previousConfidence: item.confidenceScore,
      newConfidence: Number(newConfidence.toFixed(3)),
      updatedVerificationStatus: newStatus,
    };
  }

  public getFeedbackHistory(itemId: string): readonly MemoryFeedback[] {
    return this.feedbackRecords.get(itemId) || [];
  }
}
