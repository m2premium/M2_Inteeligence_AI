/**
 * M2 Intelligence AI - Reasoning & Execution Analysis Interface & Engine
 * Stable implementation of IReasoningExecutionAnalyzer.
 * Provides introspective explainability, attention concentration analysis,
 * token saliency scoring, and cognitive trace auditing.
 */

import type {
  AttentionAnalysis,
  IReasoningExecutionAnalyzer,
  ReasoningTrace,
  Tensor2D,
} from '../contracts/neural.js';

export class ReasoningExecutionAnalyzer implements IReasoningExecutionAnalyzer {
  public computeAttentionAnalysis(
    tokens: readonly string[],
    averageAttention: Tensor2D
  ): AttentionAnalysis {
    if (tokens.length === 0 || averageAttention.length === 0) {
      return {
        concentrationScore: 0,
        focalTokens: [],
        selfAttentionSparsity: 1.0,
      };
    }

    const seqLen = tokens.length;
    // Calculate cumulative incoming attention per token (column sums)
    const tokenImportance: { token: string; weight: number }[] = [];

    for (let j = 0; j < seqLen; j++) {
      let incomingSum = 0;
      for (let i = 0; i < seqLen; i++) {
        incomingSum += averageAttention[i]?.[j] || 0;
      }
      tokenImportance.push({
        token: tokens[j],
        weight: Number((incomingSum / seqLen).toFixed(4)),
      });
    }

    // Sort by importance to get focal tokens
    const sorted = [...tokenImportance].sort((a, b) => b.weight - a.weight);
    const focalTokens = sorted.slice(0, Math.min(5, seqLen));

    // Calculate attention concentration using Gini-like dispersion
    const weights = tokenImportance.map((t) => t.weight);
    const mean = weights.reduce((a, b) => a + b, 0) / weights.length || 1;
    const variance =
      weights.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / weights.length;
    const concentration = Math.min(1.0, Math.sqrt(variance) * 2);

    // Estimate matrix sparsity (percentage of weights < 0.05)
    let sparseCount = 0;
    let totalCells = 0;
    for (let i = 0; i < seqLen; i++) {
      for (let j = 0; j < seqLen; j++) {
        if ((averageAttention[i]?.[j] || 0) < 0.05) {
          sparseCount++;
        }
        totalCells++;
      }
    }
    const sparsity = totalCells > 0 ? Number((sparseCount / totalCells).toFixed(3)) : 0;

    return {
      concentrationScore: Number(concentration.toFixed(3)),
      focalTokens,
      selfAttentionSparsity: sparsity,
    };
  }

  public analyzeTrace(trace: ReasoningTrace): {
    readonly explanation: string;
    readonly highlights: readonly string[];
    readonly recommendations: readonly string[];
  } {
    const highlights: string[] = [];
    const recommendations: string[] = [];

    highlights.push(
      `Inference executed across ${trace.steps.length} cognitive stages in ${trace.executionDurationMs}ms.`
    );

    const focalStr = trace.attentionAnalysis.focalTokens
      .map((t) => `"${t.token}" (${(t.weight * 100).toFixed(1)}%)`)
      .join(', ');
    highlights.push(`Primary attention focus allocated to: ${focalStr || 'none'}.`);

    if (trace.confidenceAssessment.uncertaintyLevel === 'HIGH_UNCERTAINTY') {
      recommendations.push(
        'Prediction exhibited elevated entropy. Consider decomposing the prompt into step-wise reasoning.'
      );
    }

    if (trace.attentionAnalysis.concentrationScore < 0.25) {
      recommendations.push(
        'Attention was highly diffuse across tokens; prompt clarification may improve focus.'
      );
    }

    if (!trace.safetyInvariantsPassed) {
      recommendations.push('Safety invariants triggered attention guardrails.');
    }

    const explanation = `Neural reasoning pipeline completed with ${trace.confidenceAssessment.uncertaintyLevel} (${(trace.confidenceAssessment.calibratedConfidence * 100).toFixed(1)}% confidence). Attention sparsity: ${(trace.attentionAnalysis.selfAttentionSparsity * 100).toFixed(1)}%.`;

    return {
      explanation,
      highlights,
      recommendations,
    };
  }
}
