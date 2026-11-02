/**
 * Context Assembler (Phase 3 Subsystem 02)
 * Assembles multi-source working context and integrates with Phase 2 Context Window Manager
 * to enforce strict token budgeting before task planning.
 */

import type {
  AssembledAgentContext,
  ContextSourceItem,
  IContextAssembler,
  ParsedIntention,
} from '../contracts/agent.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

export class ContextAssembler implements IContextAssembler {
  private readonly defaultTokenLimit = 4096;

  constructor(
    private readonly neuralEngineProvider?: () => IDeepNeuralIntelligenceEngine | undefined
  ) {}

  public async assembleContext(
    intention: ParsedIntention,
    sessionHistory: readonly string[] = []
  ): Promise<AssembledAgentContext> {
    const contextId = `ctx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const items: ContextSourceItem[] = [];

    // 1. System Policy & Safety Directives
    const systemPolicyText =
      'M2 Agent Safety Invariant: Destructive, deployment, security, and deletion actions require explicit human authorization token. Never claim completion without verification.';
    items.push({
      sourceId: 'src-system-policy',
      sourceType: 'system_policy',
      content: systemPolicyText,
      tokenCount: Math.ceil(systemPolicyText.length / 4),
      priority: 100,
    });

    // 2. User Intention Directives
    const userDirectiveText = `Goal: ${intention.primaryGoal} | Domain: ${intention.domainCategory} | Complexity: ${intention.estimatedComplexity}`;
    items.push({
      sourceId: 'src-user-directive',
      sourceType: 'user_directive',
      content: userDirectiveText,
      tokenCount: Math.ceil(userDirectiveText.length / 4),
      priority: 95,
    });

    // 3. Session History
    if (sessionHistory.length > 0) {
      const historySummary = sessionHistory.slice(-3).join(' \n ');
      items.push({
        sourceId: 'src-session-history',
        sourceType: 'session_history',
        content: `Prior Context:\n${historySummary}`,
        tokenCount: Math.ceil(historySummary.length / 4),
        priority: 75,
      });
    }

    // 4. Memory Reference (Stub for Layer 05 handoff)
    const memoryRefText = `Entities: [${intention.targetEntities.join(', ')}] | Constraints: [${intention.constraints.join(', ')}]`;
    items.push({
      sourceId: 'src-memory-ref',
      sourceType: 'memory_reference',
      content: memoryRefText,
      tokenCount: Math.ceil(memoryRefText.length / 4),
      priority: 85,
    });

    // 5. Token Calculation & Window Allocation through Layer 02
    let totalTokens = items.reduce((acc, item) => acc + item.tokenCount, 0);
    let tokenBudgetLimit = this.defaultTokenLimit;

    try {
      const neuralEngine = this.neuralEngineProvider?.();
      if (neuralEngine) {
        tokenBudgetLimit = neuralEngine.getContextWindowManager().getMaxContextTokens();
        // Exact token count using Phase 2 Tokenizer
        const concatenated = items.map((i) => i.content).join('\n');
        totalTokens = neuralEngine.tokenize(concatenated).totalTokens;
      }
    } catch {
      // Fallback to estimated token counts
    }

    const budgetUtilizationPct = Math.min(
      100,
      Number(((totalTokens / tokenBudgetLimit) * 100).toFixed(1))
    );
    const isWithinBudget = totalTokens <= tokenBudgetLimit;

    return {
      contextId,
      items,
      totalTokens,
      tokenBudgetLimit,
      budgetUtilizationPct,
      isWithinBudget,
      assembledAt: Date.now(),
    };
  }
}
