/**
 * Task Decomposition & Planning Engine (Phase 3 Subsystem 03)
 * Decomposes complex user goals into atomic, verifiable planned steps.
 * Explicitly evaluates permission risk tiers and authorization gates.
 */

import type {
  ActionRiskLevel,
  AssembledAgentContext,
  DecomposedPlan,
  ITaskPlanner,
  ParsedIntention,
  PlannedStep,
} from '../contracts/agent.js';

export class TaskPlanner implements ITaskPlanner {
  public async createPlan(
    intention: ParsedIntention,
    context: AssembledAgentContext
  ): Promise<DecomposedPlan> {
    const planId = `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const steps: PlannedStep[] = [];

    // Step 1: Input & Context Invariant Validation (Read-only)
    steps.push({
      stepNumber: 1,
      stepId: `step-${planId}-1`,
      title: 'Analyze Task Preconditions & Constraints',
      description: `Validate inputs for goal: "${intention.primaryGoal}". Check compliance with ${intention.constraints.length} constraints.`,
      toolName: 'system_validator',
      actionParameters: {
        goalId: intention.intentionId,
        constraints: intention.constraints,
        contextId: context.contextId,
      },
      preconditions: ['context_assembled'],
      expectedOutcome: 'Preconditions verified; context within budget limits.',
      riskLevel: 'read_only',
      requiresAuthorization: false,
      maxRetries: 2,
      timeoutMs: 5000,
    });

    // Generate Domain-Specific Execution Steps
    if (intention.domainCategory === 'research') {
      steps.push({
        stepNumber: 2,
        stepId: `step-${planId}-2`,
        title: 'Query Semantic Index & Synthesize Findings',
        description: `Execute vector search across knowledge base for entities: ${intention.targetEntities.join(', ') || 'general topic'}`,
        toolName: 'knowledge_search',
        actionParameters: {
          query: intention.primaryGoal,
          entities: intention.targetEntities,
          limit: 5,
        },
        preconditions: ['preconditions_verified'],
        expectedOutcome: 'Relevant knowledge records extracted and ranked by relevance.',
        riskLevel: 'read_only',
        requiresAuthorization: false,
        maxRetries: 2,
        timeoutMs: 10000,
      });

      steps.push({
        stepNumber: 3,
        stepId: `step-${planId}-3`,
        title: 'Compile Research Dossier & Verify Grounding',
        description: 'Synthesize research observations into structured analytical report with citation links.',
        toolName: 'report_synthesizer',
        actionParameters: {
          style: 'concise',
          includeConfidence: true,
        },
        preconditions: ['knowledge_extracted'],
        expectedOutcome: 'Complete, fact-checked research dossier ready for delivery.',
        riskLevel: 'read_only',
        requiresAuthorization: false,
        maxRetries: 1,
        timeoutMs: 8000,
      });
    } else if (intention.domainCategory === 'code') {
      steps.push({
        stepNumber: 2,
        stepId: `step-${planId}-2`,
        title: 'Inspect AST & Static Invariants',
        description: `Perform structural inspection for target module: ${intention.targetEntities[0] || 'codebase'}`,
        toolName: 'ast_inspector',
        actionParameters: {
          target: intention.targetEntities[0] || 'src/',
          checkSyntax: true,
        },
        preconditions: ['preconditions_verified'],
        expectedOutcome: 'AST node hierarchy and type dependencies mapped.',
        riskLevel: 'read_only',
        requiresAuthorization: false,
        maxRetries: 2,
        timeoutMs: 8000,
      });

      // Code modification requires low-to-moderate risk checking
      const isSensitiveCodeChange =
        intention.rawPrompt.toLowerCase().includes('delete') ||
        intention.rawPrompt.toLowerCase().includes('refactor all');

      steps.push({
        stepNumber: 3,
        stepId: `step-${planId}-3`,
        title: 'Generate & Validate Code Patches',
        description: 'Formulate syntactic transformation patch with regression test validation.',
        toolName: 'code_patcher',
        actionParameters: {
          objective: intention.primaryGoal,
          safeMode: true,
        },
        preconditions: ['ast_mapped'],
        expectedOutcome: 'Verified code transformation candidate adhering to SemVer.',
        riskLevel: isSensitiveCodeChange ? 'high' : 'moderate',
        requiresAuthorization: isSensitiveCodeChange,
        maxRetries: 1,
        timeoutMs: 12000,
      });
    } else if (intention.domainCategory === 'automation') {
      const isPrivileged =
        intention.rawPrompt.toLowerCase().includes('deploy') ||
        intention.rawPrompt.toLowerCase().includes('database') ||
        intention.rawPrompt.toLowerCase().includes('credential') ||
        intention.rawPrompt.toLowerCase().includes('delete');

      const riskLevel: ActionRiskLevel = isPrivileged ? 'critical' : 'moderate';

      steps.push({
        stepNumber: 2,
        stepId: `step-${planId}-2`,
        title: 'Formulate Automation Workflow DAG',
        description: `Construct execution graph for workflow trigger: ${intention.primaryGoal}`,
        toolName: 'workflow_compiler',
        actionParameters: {
          trigger: 'scheduled_or_event',
          nodes: intention.targetEntities,
        },
        preconditions: ['preconditions_verified'],
        expectedOutcome: 'Acyclic workflow DAG compiled with safety barriers.',
        riskLevel: 'read_only',
        requiresAuthorization: false,
        maxRetries: 1,
        timeoutMs: 6000,
      });

      steps.push({
        stepNumber: 3,
        stepId: `step-${planId}-3`,
        title: 'Execute Automated Pipeline Sequence',
        description: isPrivileged
          ? 'CRITICAL PRIVILEGED ACTION: Deploy/modify infrastructure resources. REQUIRES HUMAN AUTHORIZATION TOKEN.'
          : 'Dispatch automated tasks across registered engine workers.',
        toolName: isPrivileged ? 'infrastructure_deployer' : 'workflow_executor',
        actionParameters: {
          dryRun: false,
          privileged: isPrivileged,
        },
        preconditions: ['dag_compiled'],
        expectedOutcome: 'Target actions executed; execution artifacts recorded.',
        riskLevel,
        requiresAuthorization: isPrivileged,
        maxRetries: isPrivileged ? 0 : 2, // Never auto-retry privileged critical actions!
        timeoutMs: 15000,
      });
    } else {
      // General / Governance task
      steps.push({
        stepNumber: 2,
        stepId: `step-${planId}-2`,
        title: 'Formulate Analytical Strategy',
        description: `Evaluate objective parameters against foundation contracts: ${intention.primaryGoal}`,
        toolName: 'cognitive_reasoner',
        actionParameters: {
          depth: 'exhaustive',
          safetyCheck: true,
        },
        preconditions: ['preconditions_verified'],
        expectedOutcome: 'Logical reasoning trace and conclusion derived.',
        riskLevel: 'read_only',
        requiresAuthorization: false,
        maxRetries: 2,
        timeoutMs: 8000,
      });
    }

    // Final Common Step: Verification & Outcome Packaging
    const finalStepNumber = steps.length + 1;
    steps.push({
      stepNumber: finalStepNumber,
      stepId: `step-${planId}-${finalStepNumber}`,
      title: 'Synthesize Verifiable Outcome & Update Memory Handoff',
      description: 'Perform acceptance invariant verification and export structured memory handoff.',
      toolName: 'outcome_verifier',
      actionParameters: {
        planId,
        generateHandoff: true,
      },
      preconditions: [`step_${finalStepNumber - 1}_completed`],
      expectedOutcome: 'Final result certified; state committed to immutable audit log.',
      riskLevel: 'read_only',
      requiresAuthorization: false,
      maxRetries: 1,
      timeoutMs: 5000,
    });

    const estimatedTotalDurationMs = steps.reduce((sum, s) => sum + s.timeoutMs, 0);
    const planConfidence = Number(
      Math.min(0.96, Math.max(0.7, intention.confidenceScore - steps.length * 0.02)).toFixed(2)
    );

    return {
      planId,
      intentionId: intention.intentionId,
      goalTitle: intention.primaryGoal,
      steps,
      estimatedTotalDurationMs,
      planConfidence,
      createdAt: Date.now(),
    };
  }
}
