/**
 * Specialized Agent Extension Registry (Phase 3 Subsystem 16)
 * Safe extension points for future specialized agents (Researcher, Coder, Auditor).
 */

import type {
  DecomposedPlan,
  ISpecializedAgent,
  ParsedIntention,
  PlannedStep,
  SpecializedAgentMetadata,
} from '../contracts/agent.js';

export abstract class BaseSpecializedAgent implements ISpecializedAgent {
  public abstract readonly metadata: SpecializedAgentMetadata;

  public async enrichIntention(intention: ParsedIntention): Promise<ParsedIntention> {
    return intention;
  }

  public async customizePlan(plan: DecomposedPlan): Promise<DecomposedPlan> {
    return plan;
  }

  public async preExecutionValidate(step: PlannedStep): Promise<boolean> {
    return true;
  }
}

export class ResearcherSpecializedAgent extends BaseSpecializedAgent {
  public readonly metadata: SpecializedAgentMetadata = {
    agentRole: 'researcher',
    displayName: 'M2 Research Intelligence Agent',
    description: 'Specialized in semantic literature synthesis, knowledge citation, and factual grounding.',
    supportedDomains: ['research', 'general'],
    defaultRiskThreshold: 'read_only',
    customTools: ['knowledge_search', 'report_synthesizer'],
  };

  public override async enrichIntention(intention: ParsedIntention): Promise<ParsedIntention> {
    return {
      ...intention,
      requiredCapabilities: Array.from(
        new Set([...intention.requiredCapabilities, 'vector_search', 'citation_grounding'])
      ),
    };
  }
}

export class CodeEngineeringSpecializedAgent extends BaseSpecializedAgent {
  public readonly metadata: SpecializedAgentMetadata = {
    agentRole: 'software_engineer',
    displayName: 'M2 Code Engineering Agent',
    description: 'Specialized in AST code analysis, syntactic transformations, and regression invariants.',
    supportedDomains: ['code', 'automation'],
    defaultRiskThreshold: 'moderate',
    customTools: ['ast_inspector', 'code_patcher'],
  };

  public override async enrichIntention(intention: ParsedIntention): Promise<ParsedIntention> {
    return {
      ...intention,
      requiredCapabilities: Array.from(
        new Set([...intention.requiredCapabilities, 'ast_analysis', 'syntactic_verification'])
      ),
    };
  }
}

export class SecurityGovernanceSpecializedAgent extends BaseSpecializedAgent {
  public readonly metadata: SpecializedAgentMetadata = {
    agentRole: 'security_governance',
    displayName: 'M2 Security & Policy Governance Agent',
    description: 'Specialized in permission invariants, privilege boundaries, and cryptographic audit trails.',
    supportedDomains: ['governance', 'automation'],
    defaultRiskThreshold: 'high',
    customTools: ['system_validator', 'infrastructure_deployer'],
  };

  public override async preExecutionValidate(step: PlannedStep): Promise<boolean> {
    // Strictest possible checks for security actions
    if (step.riskLevel === 'critical' && !step.requiresAuthorization) {
      return false; // Invariant violation: Critical actions must mandate authorization!
    }
    return true;
  }
}
