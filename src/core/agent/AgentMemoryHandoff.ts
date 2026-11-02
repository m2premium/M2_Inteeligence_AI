/**
 * Agent Memory & Context Handoff Interface (Phase 3 Subsystem 12)
 * Packages completed agent execution state, finalized facts, decisions, and artifacts
 * for seamless handoff to future Memory (Layer 05) and Knowledge (Layer 04) engines.
 */

import type {
  AgentTaskState,
  IAgentMemoryHandoff,
  MemoryHandoffPayload,
} from '../contracts/agent.js';

export class AgentMemoryHandoff implements IAgentMemoryHandoff {
  public exportMemoryHandoff(task: AgentTaskState): MemoryHandoffPayload {
    const finalizedFacts: string[] = [
      `Goal "${task.intention.primaryGoal}" resolved with final status: ${task.status}.`,
      `Domain: ${task.intention.domainCategory}; executed ${task.stepStates.filter((s) => s.status === 'COMPLETED').length}/${task.plan.steps.length} planned steps.`,
    ];

    const keyDecisions: string[] = [];
    const toolArtifacts: Record<string, unknown> = {};

    for (const stepState of task.stepStates) {
      if (stepState.status === 'COMPLETED') {
        keyDecisions.push(`Step ${stepState.step.stepNumber} [${stepState.step.toolName}]: Verified.`);
        if (stepState.output?.rawResult) {
          toolArtifacts[stepState.step.stepId] = stepState.output.rawResult;
        }
      } else if (stepState.status === 'FAILED') {
        keyDecisions.push(`Step ${stepState.step.stepNumber} [${stepState.step.toolName}]: Failed (${stepState.error || 'Unknown error'}).`);
      }
    }

    return {
      sessionId: task.sessionId,
      taskId: task.taskId,
      intentionSummary: task.intention.primaryGoal,
      finalizedFacts,
      keyDecisions,
      toolArtifacts,
      exportedAt: Date.now(),
    };
  }
}
