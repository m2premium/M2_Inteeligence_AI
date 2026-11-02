/**
 * Intention Parser (Phase 3 Subsystem 01)
 * Analyzes raw user prompts and queries using AI Core and Deep Neural Tokenization
 * to extract structured goals, constraints, entity references, and complexity ratings.
 */

import type { IIntentionParser, ParsedIntention } from '../contracts/agent.js';
import type { IAICoreEngine, IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

export class IntentionParser implements IIntentionParser {
  constructor(
    private readonly aiCoreProvider?: () => IAICoreEngine | undefined,
    private readonly neuralEngineProvider?: () => IDeepNeuralIntelligenceEngine | undefined
  ) {}

  public async parseIntention(rawPrompt: string): Promise<ParsedIntention> {
    const trimmed = rawPrompt.trim();
    if (!trimmed) {
      throw new Error('Cannot parse empty intention prompt.');
    }

    const intentionId = `intent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const lower = trimmed.toLowerCase();

    // 1. Domain Category Classification
    let domainCategory: ParsedIntention['domainCategory'] = 'general';
    if (
      lower.includes('code') ||
      lower.includes('refactor') ||
      lower.includes('bug') ||
      lower.includes('typescript') ||
      lower.includes('function') ||
      lower.includes('test')
    ) {
      domainCategory = 'code';
    } else if (
      lower.includes('research') ||
      lower.includes('search') ||
      lower.includes('analyze') ||
      lower.includes('summarize') ||
      lower.includes('paper')
    ) {
      domainCategory = 'research';
    } else if (
      lower.includes('automate') ||
      lower.includes('pipeline') ||
      lower.includes('workflow') ||
      lower.includes('trigger') ||
      lower.includes('schedule')
    ) {
      domainCategory = 'automation';
    } else if (
      lower.includes('policy') ||
      lower.includes('permission') ||
      lower.includes('audit') ||
      lower.includes('security') ||
      lower.includes('governance')
    ) {
      domainCategory = 'governance';
    }

    // 2. Extract Entities and Constraints
    const constraints: string[] = [];
    if (lower.includes('read only') || lower.includes('read-only') || lower.includes('safe')) {
      constraints.push('MUST_BE_READ_ONLY');
    }
    if (lower.includes('fast') || lower.includes('quick')) {
      constraints.push('LOW_LATENCY_PRIORITY');
    }
    if (lower.includes('offline') || lower.includes('local')) {
      constraints.push('OFFLINE_EXECUTION_ONLY');
    }
    if (lower.includes('require approval') || lower.includes('confirm')) {
      constraints.push('EXPLICIT_APPROVAL_REQUIRED');
    }

    // 3. Extract Target Entities (quoted strings, keywords, identifiers)
    const entityMatches = trimmed.match(/"([^"]+)"|'([^']+)'|\b([A-Z][a-zA-Z0-9_]{2,})\b/g) || [];
    const targetEntities = Array.from(
      new Set(entityMatches.map((e) => e.replace(/['"]/g, '').trim()))
    ).slice(0, 8);

    // 4. Required Capabilities Identification
    const requiredCapabilities: string[] = [];
    if (domainCategory === 'code') requiredCapabilities.push('ast_analysis', 'code_generation');
    if (domainCategory === 'research') requiredCapabilities.push('vector_search', 'knowledge_indexing');
    if (domainCategory === 'automation') requiredCapabilities.push('workflow_execution', 'state_machine');
    if (domainCategory === 'governance') requiredCapabilities.push('policy_evaluation', 'audit_hash_chain');
    requiredCapabilities.push('tool_dispatch', 'result_verification');

    // 5. Complexity Estimation
    let estimatedComplexity: ParsedIntention['estimatedComplexity'] = 'moderate';
    const wordCount = trimmed.split(/\s+/).length;
    if (wordCount <= 5 && targetEntities.length === 0) {
      estimatedComplexity = 'trivial';
    } else if (wordCount > 35 || constraints.length >= 3 || lower.includes('deploy') || lower.includes('delete')) {
      estimatedComplexity = 'critical';
    } else if (wordCount > 18 || targetEntities.length >= 3) {
      estimatedComplexity = 'complex';
    }

    // 6. Leverage Phase 2 Deep Neural Intelligence for Confidence & Embeddings
    let confidenceScore = 0.88;
    try {
      const neuralEngine = this.neuralEngineProvider?.();
      if (neuralEngine) {
        const tokens = neuralEngine.tokenize(trimmed);
        const vocabCoverage = tokens.tokens.filter((t) => t.id !== 1).length / (tokens.totalTokens || 1);
        confidenceScore = Math.min(0.98, Math.max(0.65, Number((vocabCoverage * 0.95).toFixed(2))));
      }
    } catch {
      confidenceScore = 0.82;
    }

    // 7. Formulate Clean Primary Goal Title
    let primaryGoal = trimmed.split(/[\.\n]/)[0].trim();
    if (primaryGoal.length > 90) {
      primaryGoal = primaryGoal.slice(0, 87) + '...';
    }

    return {
      intentionId,
      rawPrompt: trimmed,
      primaryGoal,
      domainCategory,
      constraints,
      requiredCapabilities,
      targetEntities,
      estimatedComplexity,
      confidenceScore,
      parsedAt: Date.now(),
    };
  }
}
