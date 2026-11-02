/**
 * Agent Confidence & Uncertainty Evaluator (Phase 3 Subsystem 10)
 * Evaluates comprehensive multi-stage confidence, certainty indices,
 * and escalation triggers across the agent lifecycle.
 */

import type {
  AgentConfidenceReport,
  AgentTaskState,
  IAgentConfidenceEvaluator,
} from '../contracts/agent.js';

export class AgentConfidenceEvaluator implements IAgentConfidenceEvaluator {
  public evaluateTaskConfidence(task: AgentTaskState): AgentConfidenceReport {
    const intentionConfidence = task.intention.confidenceScore;
    const planFeasibilityConfidence = task.plan.planConfidence;

    // Evaluate step execution & verification confidences
    let execSum = 0;
    let verifySum = 0;
    let evaluatedCount = 0;

    for (const stepState of task.stepStates) {
      if (stepState.verification) {
        evaluatedCount++;
        execSum += stepState.status === 'COMPLETED' ? 0.95 : 0.2;
        verifySum += stepState.verification.confidenceScore;
      }
    }

    const executionConfidence = evaluatedCount > 0 ? execSum / evaluatedCount : 0.85;
    const verificationConfidence = evaluatedCount > 0 ? verifySum / evaluatedCount : 0.88;

    // Weighted Overall Certainty Index
    const overallCertaintyIndex = Number(
      (
        intentionConfidence * 0.25 +
        planFeasibilityConfidence * 0.25 +
        executionConfidence * 0.25 +
        verificationConfidence * 0.25
      ).toFixed(2)
    );

    const isUncertaintyTriggered = overallCertaintyIndex < 0.65;
    let uncertaintyLevel: AgentConfidenceReport['uncertaintyLevel'] = 'LOW_UNCERTAINTY';
    if (overallCertaintyIndex < 0.5) {
      uncertaintyLevel = 'HIGH_UNCERTAINTY';
    } else if (overallCertaintyIndex < 0.75) {
      uncertaintyLevel = 'MODERATE_UNCERTAINTY';
    }

    const recommendations: string[] = [];
    if (uncertaintyLevel === 'HIGH_UNCERTAINTY') {
      recommendations.push(
        'Trigger human-in-the-loop review before continuing execution.',
        'Refine intention prompt with additional constraints.'
      );
    } else if (uncertaintyLevel === 'MODERATE_UNCERTAINTY') {
      recommendations.push('Monitor post-condition verification closely on sensitive steps.');
    } else {
      recommendations.push('All confidence and invariant margins are within optimal operating thresholds.');
    }

    return {
      overallCertaintyIndex,
      intentionConfidence,
      planFeasibilityConfidence,
      executionConfidence,
      verificationConfidence,
      isUncertaintyTriggered,
      uncertaintyLevel,
      recommendations,
    };
  }
}
