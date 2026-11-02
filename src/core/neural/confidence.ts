/**
 * M2 Intelligence AI - Confidence & Uncertainty Representation
 * Stable implementation of IConfidenceEstimator.
 * Computes Shannon entropy, softmax margins, calibrated confidence scores,
 * and classifies uncertainty tiers to prevent hallucinations.
 */

import type {
  ConfidenceAssessment,
  IConfidenceEstimator,
  SequenceConfidenceReport,
  TokenConfidence,
  UncertaintyLevel,
} from '../contracts/neural.js';
import { shannonEntropy, softmax } from './math.js';

export class ConfidenceEstimator implements IConfidenceEstimator {
  public assessDistribution(logits: readonly number[]): ConfidenceAssessment {
    if (logits.length === 0) {
      return {
        calibratedConfidence: 0,
        entropy: 0,
        top1Probability: 0,
        top2Margin: 0,
        uncertaintyLevel: 'EXTREME_UNCERTAINTY',
        explanation: 'Empty logit vector provided.',
      };
    }

    const probs = softmax(logits);
    const sortedProbs = [...probs].sort((a, b) => b - a);

    const top1 = sortedProbs[0] || 0;
    const top2 = sortedProbs[1] || 0;
    const margin = Math.max(0, top1 - top2);
    const entropy = shannonEntropy(probs);

    // Maximum theoretical entropy for this vocabulary slice: ln(N)
    const maxEntropy = Math.log(Math.max(2, probs.length));
    const normalizedEntropy = entropy / maxEntropy;

    // Calibrated score combines top-1 probability, decision margin, and inverted entropy
    const rawScore = 0.5 * top1 + 0.3 * margin + 0.2 * (1 - normalizedEntropy);
    const calibrated = Math.max(0.01, Math.min(0.99, Number(rawScore.toFixed(4))));

    let uncertaintyLevel: UncertaintyLevel;
    let explanation: string;

    if (calibrated >= 0.85 && margin >= 0.3) {
      uncertaintyLevel = 'HIGH_CONFIDENCE';
      explanation = `High certainty. Top-1 probability is ${(top1 * 100).toFixed(1)}% with strong margin over alternatives.`;
    } else if (calibrated >= 0.65) {
      uncertaintyLevel = 'MODERATE_CONFIDENCE';
      explanation = `Moderate certainty. Predictable distribution with some competing candidate tokens.`;
    } else if (calibrated >= 0.4) {
      uncertaintyLevel = 'HIGH_UNCERTAINTY';
      explanation = `Elevated entropy detected (${entropy.toFixed(2)} nats). Prediction exhibits substantial dispersion.`;
    } else {
      uncertaintyLevel = 'EXTREME_UNCERTAINTY';
      explanation = `Extreme entropy (${entropy.toFixed(2)} nats). Output distribution is near uniform.`;
    }

    return {
      calibratedConfidence: calibrated,
      entropy: Number(entropy.toFixed(4)),
      top1Probability: Number(top1.toFixed(4)),
      top2Margin: Number(margin.toFixed(4)),
      uncertaintyLevel,
      explanation,
    };
  }

  public computeEntropy(probabilities: readonly number[]): number {
    return shannonEntropy(probabilities);
  }

  public assessSequence(
    tokenDistributions: readonly (readonly number[])[],
    tokens: readonly string[]
  ): SequenceConfidenceReport {
    const tokenConfidences: TokenConfidence[] = [];
    let sumConfidence = 0;
    let minConfidence = 1.0;
    let sumEntropy = 0;

    for (let i = 0; i < tokenDistributions.length; i++) {
      const logits = tokenDistributions[i];
      const token = tokens[i] || `t_${i}`;
      const assessment = this.assessDistribution(logits);

      tokenConfidences.push({
        token,
        tokenId: i,
        probability: assessment.top1Probability,
        entropy: assessment.entropy,
      });

      sumConfidence += assessment.calibratedConfidence;
      if (assessment.calibratedConfidence < minConfidence) {
        minConfidence = assessment.calibratedConfidence;
      }
      sumEntropy += assessment.entropy;
    }

    const count = Math.max(1, tokenDistributions.length);
    const avgConfidence = Number((sumConfidence / count).toFixed(4));
    const avgEntropy = Number((sumEntropy / count).toFixed(4));

    let overallUncertainty: UncertaintyLevel;
    if (avgConfidence >= 0.8) overallUncertainty = 'HIGH_CONFIDENCE';
    else if (avgConfidence >= 0.6) overallUncertainty = 'MODERATE_CONFIDENCE';
    else if (avgConfidence >= 0.35) overallUncertainty = 'HIGH_UNCERTAINTY';
    else overallUncertainty = 'EXTREME_UNCERTAINTY';

    return {
      averageConfidence: avgConfidence,
      minimumConfidence: Number(minConfidence.toFixed(4)),
      sequenceEntropy: avgEntropy,
      tokens: tokenConfidences,
      overallUncertainty,
    };
  }
}
