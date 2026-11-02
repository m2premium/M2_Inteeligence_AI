/**
 * M2 Intelligence AI - Context Processing & Context-Window Management
 * Stable implementation of IContextWindowManager.
 * Implements token budgeting, multi-role context prioritization,
 * sliding-window compaction, and utilization threshold analytics.
 */

import type {
  ContextAllocationResult,
  ContextItem,
  ContextUtilization,
  IContextWindowManager,
} from '../contracts/neural.js';

export class ContextWindowManager implements IContextWindowManager {
  private maxContextTokens: number;

  constructor(maxContextTokens: number = 8192) {
    this.maxContextTokens = maxContextTokens;
  }

  public getMaxContextTokens(): number {
    return this.maxContextTokens;
  }

  public setMaxContextTokens(tokens: number): void {
    if (tokens < 256) {
      throw new Error(`Context limit cannot be set below 256 tokens (requested: ${tokens})`);
    }
    this.maxContextTokens = tokens;
  }

  public calculateUtilization(tokenCount: number): ContextUtilization {
    const percentage = Number(((tokenCount / this.maxContextTokens) * 100).toFixed(2));
    const remaining = Math.max(0, this.maxContextTokens - tokenCount);

    return {
      currentTokens: tokenCount,
      maxTokens: this.maxContextTokens,
      utilizationPercentage: percentage,
      remainingTokens: remaining,
      isWarningThreshold: percentage >= 80.0,
      isCriticalThreshold: percentage >= 95.0,
    };
  }

  public allocateContext(
    items: readonly ContextItem[],
    customMaxBudget?: number
  ): ContextAllocationResult {
    const maxBudget = customMaxBudget || this.maxContextTokens;
    // Reserve 25% of budget for generation completion
    const generationReserve = Math.floor(maxBudget * 0.25);
    const availablePromptBudget = maxBudget - generationReserve;

    const allocated: ContextItem[] = [];
    const evicted: ContextItem[] = [];

    // Sort items by priority descending (higher priority kept first),
    // then by timestamp descending (more recent kept first)
    const sorted = [...items].sort((a, b) => {
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return b.timestamp - a.timestamp;
    });

    let usedTokens = 0;
    let systemTokens = 0;
    let conversationTokens = 0;
    let retrievalTokens = 0;

    for (const item of sorted) {
      if (usedTokens + item.tokenCount <= availablePromptBudget) {
        allocated.push(item);
        usedTokens += item.tokenCount;

        if (item.role === 'system') systemTokens += item.tokenCount;
        else if (item.role === 'retrieval_chunk') retrievalTokens += item.tokenCount;
        else conversationTokens += item.tokenCount;
      } else {
        evicted.push(item);
      }
    }

    // Restore chronological order for the allocated items
    allocated.sort((a, b) => a.timestamp - b.timestamp);

    return {
      allocatedItems: allocated,
      evictedItems: evicted,
      totalTokens: usedTokens,
      maxBudget,
      budgetBreakdown: {
        systemTokens,
        conversationTokens,
        retrievalTokens,
        generationReserve,
      },
    };
  }

  public compactContext(
    items: readonly ContextItem[],
    targetBudget: number
  ): readonly ContextItem[] {
    const allocation = this.allocateContext(items, targetBudget);
    return allocation.allocatedItems;
  }
}
