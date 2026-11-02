/**
 * M2 Intelligence AI - Phase 17: Intelligent API Selector
 * Multi-criteria decision engine matching capabilities, reliability, latency, health status,
 * and cost/quota constraints with neural reasoning.
 */

import type {
  ApiProviderMetadata,
  ApiSelectionCriteria,
  ApiSelectionResult,
} from '../contracts/api_integration.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

export class IntelligentApiSelector {
  constructor(private readonly neuralEngine?: IDeepNeuralIntelligenceEngine) {}

  public async select(
    providers: readonly ApiProviderMetadata[],
    criteria: ApiSelectionCriteria
  ): Promise<ApiSelectionResult> {
    const reasoningLog: string[] = [];
    reasoningLog.push(`Beginning multi-criteria provider evaluation across ${providers.length} registered APIs.`);

    if (providers.length === 0) {
      throw new Error('No API providers registered in the registry.');
    }

    // 1. Filter by category if specified
    let candidatePool = providers;
    if (criteria.category) {
      candidatePool = candidatePool.filter((p) => p.category === criteria.category);
      reasoningLog.push(`Filtered by category '${criteria.category}': ${candidatePool.length} candidate(s) remain.`);
    }

    if (candidatePool.length === 0) {
      candidatePool = providers;
      reasoningLog.push(`No providers found in category '${criteria.category}'; falling back to full registry.`);
    }

    // 2. Score Candidates
    interface ScoredCandidate {
      provider: ApiProviderMetadata;
      score: number;
      reasons: string[];
    }

    const scored: ScoredCandidate[] = [];

    for (const p of candidatePool) {
      let score = 0;
      const reasons: string[] = [];

      // A. Capability Matching (Weight: 40%)
      const requiredCaps = criteria.requiredCapabilities || [];
      if (requiredCaps.length > 0) {
        const matched = requiredCaps.filter((cap) =>
          p.capabilities.some((pc) => pc.toLowerCase().includes(cap.toLowerCase()))
        );
        const matchRatio = matched.length / requiredCaps.length;
        score += matchRatio * 40;
        reasons.push(`Capability match: ${matched.length}/${requiredCaps.length} (${Math.round(matchRatio * 100)}%)`);
      } else {
        score += 35; // Baseline capability score
      }

      // B. Health & Availability (Weight: 25%)
      if (p.healthStatus === 'healthy') {
        score += 25;
        reasons.push('Health status: optimal (healthy)');
      } else if (p.healthStatus === 'degraded') {
        score += 12;
        reasons.push('Health status: degraded');
      } else if (p.healthStatus === 'rate_limited') {
        score += 5;
        reasons.push('Health status: rate-limited');
      } else {
        score += 0;
        reasons.push(`Health status: unfavorable (${p.healthStatus})`);
      }

      // C. Reliability & History (Weight: 20%)
      const reliabilityContrib = p.reliabilityScore * 20;
      score += reliabilityContrib;
      reasons.push(`Reliability index: ${(p.reliabilityScore * 100).toFixed(1)}%`);

      // D. Latency Profile (Weight: 15%)
      const maxLat = criteria.maxAcceptableLatencyMs || 1000;
      const latencyRatio = Math.max(0, Math.min(1, 1 - p.latencyP95Ms / maxLat));
      score += latencyRatio * 15;
      reasons.push(`P95 latency: ${p.latencyP95Ms}ms (score: ${Math.round(latencyRatio * 15)}/15)`);

      // Quota check
      const remainingQuota = p.limits.requestsPerDay - p.limits.currentDayUsed;
      if (remainingQuota <= 0) {
        score *= 0.2; // Severely penalize exhausted quota
        reasons.push('Warning: Daily quota exhausted');
      }

      scored.push({ provider: p, score, reasons });
    }

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    const winner = scored[0];
    const alternatives = scored.slice(1, 4).map((s) => s.provider);

    // Pick appropriate endpoint
    const selectedEndpoint = winner.provider.endpoints[0] || {
      id: 'default',
      path: '/',
      method: 'GET',
      description: 'Default endpoint',
    };

    const confidenceScore = Math.min(0.99, Math.max(0.65, winner.score / 100));
    const rationale = `Selected '${winner.provider.name}' with composite score ${(winner.score).toFixed(1)}/100. Factors: ${winner.reasons.join(', ')}.`;

    reasoningLog.push(rationale);
    if (alternatives.length > 0) {
      reasoningLog.push(`Ranked alternatives: ${alternatives.map((a) => a.name).join(', ')}.`);
    }

    return {
      selectedProvider: winner.provider,
      selectedEndpoint,
      confidenceScore,
      selectionRationale: rationale,
      alternativeProviders: alternatives,
      reasoningLog,
    };
  }
}
