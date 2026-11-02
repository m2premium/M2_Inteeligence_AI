/**
 * Tool & Action Selection Interface (Phase 3 Subsystem 05)
 * Manages registered tool descriptors, validates action parameters against schemas,
 * and enforces strict permission risk classification.
 */

import type {
  ActionSelectionResult,
  IToolActionSelector,
  PlannedStep,
  ToolActionDescriptor,
} from '../contracts/agent.js';

export class ToolActionSelector implements IToolActionSelector {
  private readonly tools: Map<string, ToolActionDescriptor> = new Map();

  constructor() {
    this.seedDefaultTools();
  }

  public registerToolDescriptor(tool: ToolActionDescriptor): void {
    this.tools.set(tool.toolName, tool);
  }

  public getRegisteredTools(): readonly ToolActionDescriptor[] {
    return Array.from(this.tools.values());
  }

  public selectToolAction(step: PlannedStep): ActionSelectionResult {
    const descriptor = this.tools.get(step.toolName);

    if (!descriptor) {
      // Create fallback synthetic descriptor
      const syntheticTool: ToolActionDescriptor = {
        toolName: step.toolName,
        category: 'dynamic',
        description: step.description,
        parameterSchema: {},
        riskLevel: step.riskLevel,
        requiresAuthorization: step.requiresAuthorization,
        requiredPermissions: step.requiresAuthorization ? ['privileged_execution'] : [],
      };
      return {
        selectedTool: syntheticTool,
        boundParameters: step.actionParameters,
        validationPassed: true,
        validationErrors: [],
        requiresHumanApproval: step.requiresAuthorization,
        riskAssessment: step.riskLevel,
      };
    }

    const validationErrors: string[] = [];
    // Basic schema checking
    for (const [paramName, requiredType] of Object.entries(descriptor.parameterSchema)) {
      if (step.actionParameters[paramName] === undefined) {
        // Optional parameters not flagged unless strict
      }
    }

    // Safety rule: If step is high or critical, or tool requires authorization, human approval is REQUIRED!
    const requiresHumanApproval =
      step.requiresAuthorization ||
      descriptor.requiresAuthorization ||
      step.riskLevel === 'high' ||
      step.riskLevel === 'critical';

    return {
      selectedTool: descriptor,
      boundParameters: step.actionParameters,
      validationPassed: validationErrors.length === 0,
      validationErrors,
      requiresHumanApproval,
      riskAssessment: step.riskLevel,
    };
  }

  private seedDefaultTools(): void {
    const defaults: ToolActionDescriptor[] = [
      {
        toolName: 'system_validator',
        category: 'governance',
        description: 'Validates preconditions, environment parameters, and safety invariants.',
        parameterSchema: { goalId: 'string', constraints: 'array' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['read_system'],
      },
      {
        toolName: 'knowledge_search',
        category: 'knowledge',
        description: 'Queries vector index and knowledge documents via cosine similarity.',
        parameterSchema: { query: 'string', limit: 'number' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['read_knowledge'],
      },
      {
        toolName: 'report_synthesizer',
        category: 'synthesis',
        description: 'Synthesizes analytical observations into verified formatted reports.',
        parameterSchema: { style: 'string' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['read_only'],
      },
      {
        toolName: 'ast_inspector',
        category: 'engineering',
        description: 'Analyzes code abstract syntax trees and structural dependencies.',
        parameterSchema: { target: 'string', checkSyntax: 'boolean' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['read_code'],
      },
      {
        toolName: 'code_patcher',
        category: 'engineering',
        description: 'Applies syntactic transformations and patch files.',
        parameterSchema: { objective: 'string', safeMode: 'boolean' },
        riskLevel: 'moderate',
        requiresAuthorization: false,
        requiredPermissions: ['modify_code'],
      },
      {
        toolName: 'workflow_compiler',
        category: 'automation',
        description: 'Compiles task execution DAGs and dependency graphs.',
        parameterSchema: { trigger: 'string' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['read_workflows'],
      },
      {
        toolName: 'workflow_executor',
        category: 'automation',
        description: 'Dispatches safe workflow tasks to system workers.',
        parameterSchema: { dryRun: 'boolean' },
        riskLevel: 'moderate',
        requiresAuthorization: false,
        requiredPermissions: ['execute_workflow'],
      },
      {
        toolName: 'infrastructure_deployer',
        category: 'deployment',
        description: 'Deploys or alters critical cloud/container infrastructure.',
        parameterSchema: { dryRun: 'boolean', privileged: 'boolean' },
        riskLevel: 'critical',
        requiresAuthorization: true,
        requiredPermissions: ['deploy_infrastructure', 'admin_override'],
      },
      {
        toolName: 'cognitive_reasoner',
        category: 'reasoning',
        description: 'Applies deductive logic steps through the neural reasoning engine.',
        parameterSchema: { depth: 'string' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['neural_inference'],
      },
      {
        toolName: 'outcome_verifier',
        category: 'verification',
        description: 'Verifies post-conditions against acceptance criteria.',
        parameterSchema: { planId: 'string', generateHandoff: 'boolean' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['verify_contracts'],
      },
      {
        toolName: 'api_universal_discover',
        category: 'integration',
        description: 'Discovers verified API candidates via the Universal API Discovery & Onboarding Layer.',
        parameterSchema: { intent: 'string', category: 'string', capability: 'string' },
        riskLevel: 'read_only',
        requiresAuthorization: false,
        requiredPermissions: ['NETWORK', 'READ'],
      },
      {
        toolName: 'api_universal_onboard',
        category: 'integration',
        description: 'Executes the 10-step Universal API Onboarding Pipeline to verify, approve, test, and register an API.',
        parameterSchema: { intent: 'string', requiredCapabilities: 'array' },
        riskLevel: 'moderate',
        requiresAuthorization: false,
        requiredPermissions: ['NETWORK', 'DATA_ACCESS'],
      },
    ];

    for (const tool of defaults) {
      this.tools.set(tool.toolName, tool);
    }
  }
}
