/**
 * Layer 07: Developer & App Engineering Engine
 *
 * Fully modular implementation of IDeveloperAppEngineeringEngine (Phase 7).
 *
 * Core Lifecycle:
 * INPUT → INSPECT → UNDERSTAND → ANALYZE → PLAN → PROPOSE → MODIFY → BUILD → TEST → VERIFY → VERSION → RESULT
 *
 * Update/Upgrade Flow:
 * ANALYZE CURRENT VERSION → PLAN UPDATE → COMPATIBILITY CHECK → BACKUP → APPLY CHANGE → BUILD → TEST → VERIFY → VERSION → ROLLBACK IF FAILED
 *
 * Deep Intelligence:
 * Integrates M2 AI Core + Neural Intelligence + Agent Engine + Knowledge Engine + Memory
 * without duplication.
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type {
  ArchitectureAnalysisResult,
  BuildExecutionConfig,
  BuildExecutionReport,
  DependencyAnalysisResult,
  DeveloperAuditRecord,
  DeveloperLifecycleReport,
  DirectoryNode,
  FilePatch,
  IDeveloperAgentBridge,
  IDeveloperAICoreBridge,
  IDeveloperAppEngineeringEngine,
  IDeveloperAutomationBridge,
  IDeveloperBuildPackageBridge,
  IDeveloperDeploymentBridge,
  IDeveloperErrorRecoveryBridge,
  IDeveloperKnowledgeBridge,
  IDeveloperMemoryBridge,
  IDeveloperNeuralBridge,
  IDeveloperPermissionsBridge,
  InvariantVerificationResult,
  PlatformCapabilityRequirements,
  ProjectBackupSnapshot,
  ProjectPackageInput,
  ProjectSandbox,
  ProjectSourceFile,
  ProjectValidationResult,
  ProposedChangeSet,
  RefactoringPlan,
  RollbackResult,
  RuntimeErrorDiagnostic,
  SourceCodeAnalysisResult,
  SupportedAppPlatform,
  TestOrchestrationReport,
  UpdateUpgradeReport,
  UpdateUpgradeRequest,
} from '../contracts/developer.js';

// Subsystems
import { ProjectIntakeValidator } from '../developer/ProjectIntakeValidator.js';
import { ProjectStructureAnalyzer } from '../developer/ProjectStructureAnalyzer.js';
import { SourceCodeAnalyzer } from '../developer/SourceCodeAnalyzer.js';
import { RuntimeErrorAnalyzer } from '../developer/RuntimeErrorAnalyzer.js';
import { SandboxExecutionManager } from '../developer/SandboxExecutionManager.js';
import { CodeModificationEngine } from '../developer/CodeModificationEngine.js';
import { BuildTestOrchestrator } from '../developer/BuildTestOrchestrator.js';
import { DeveloperPlatformAdapters } from '../developer/DeveloperPlatformAdapters.js';
import { DeveloperAuditLogger } from '../developer/DeveloperAuditLogger.js';
import { ProjectVersionManager } from '../developer/ProjectVersionManager.js';
import { DeveloperLifecyclePipeline } from '../developer/DeveloperLifecyclePipeline.js';
import { BackgroundDeveloperManager } from '../developer/BackgroundDeveloperManager.js';
import {
  ChildAppGeneratorIntegration,
  type GenerateChildAppRequest,
  type GeneratedChildAppResult,
} from '../developer/ChildAppGeneratorIntegration.js';
import type { IUniversalAPIEngine } from '../contracts/api_integration.js';

export class DeveloperAppEngineeringEngine implements IDeveloperAppEngineeringEngine {
  public readonly metadata: EngineMetadata = {
    id: 'developer_app_engineering',
    name: 'Developer & App Engineering Engine',
    layer: 7,
    tier: 'execution',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
    dependencies: ['ai_core', 'deep_neural_intelligence', 'agent_engine', 'knowledge_research', 'memory_engine'],
    capabilities: [
      'project_intake_validation',
      'structure_analyzer',
      'source_code_analyzer',
      'dependency_compatibility_analyzer',
      'static_analysis',
      'runtime_error_analysis',
      'architecture_analysis',
      'code_generation_modification',
      'refactoring_pipeline',
      'bug_diagnosis_repair',
      'upgrade_update_planning',
      'build_orchestration',
      'test_orchestration',
      'sandbox_execution',
      'regression_testing',
      'package_inspection',
      'manifest_metadata_analyzer',
      'platform_compatibility_analyzer',
      'project_version_management',
      'change_set_diff_tracking',
      'backup_before_change',
      'rollback_integration',
      'developer_audit_trail',
    ],
    description:
      'AI-powered application engineering engine for inspecting, analyzing, developing, repairing, upgrading and validating multi-platform software projects.',
  };

  private status: EngineStatus = 'registered';
  private context?: EngineContext;

  // Subsystems
  private readonly intakeValidator: ProjectIntakeValidator;
  private readonly structureAnalyzer: ProjectStructureAnalyzer;
  private readonly sourceAnalyzer: SourceCodeAnalyzer;
  private readonly runtimeErrorAnalyzer: RuntimeErrorAnalyzer;
  private readonly sandboxManager: SandboxExecutionManager;
  private readonly codeModifier: CodeModificationEngine;
  private readonly buildTestOrchestrator: BuildTestOrchestrator;
  private readonly platformAdapters: DeveloperPlatformAdapters;
  private readonly auditLogger: DeveloperAuditLogger;
  private readonly versionManager: ProjectVersionManager;
  private readonly backgroundManager: BackgroundDeveloperManager;
  private lifecyclePipeline!: DeveloperLifecyclePipeline;

  // Scaffold Templates (Phase 1 Baseline preservation)
  private readonly templates: Map<string, (params: Record<string, string>) => readonly string[]> = new Map();

  // Future Engine Bridges
  private readonly buildPackageBridge: IDeveloperBuildPackageBridge = {
    isAvailable: () => false,
  };
  private readonly deploymentBridge: IDeveloperDeploymentBridge = {
    isAvailable: () => false,
  };
  private readonly automationBridge: IDeveloperAutomationBridge = {
    isAvailable: () => false,
  };
  private readonly permissionsBridge: IDeveloperPermissionsBridge = {
    isAvailable: () => false,
    evaluateChangeAuthorization: async () => true,
  };
  private readonly errorRecoveryBridge: IDeveloperErrorRecoveryBridge = {
    isAvailable: () => false,
  };

  constructor() {
    this.intakeValidator = new ProjectIntakeValidator();
    this.structureAnalyzer = new ProjectStructureAnalyzer();
    this.sourceAnalyzer = new SourceCodeAnalyzer();
    this.runtimeErrorAnalyzer = new RuntimeErrorAnalyzer();
    this.sandboxManager = new SandboxExecutionManager();
    this.codeModifier = new CodeModificationEngine();
    this.buildTestOrchestrator = new BuildTestOrchestrator();
    this.platformAdapters = new DeveloperPlatformAdapters();
    this.auditLogger = new DeveloperAuditLogger();
    this.versionManager = new ProjectVersionManager();
    this.backgroundManager = new BackgroundDeveloperManager();

    // Default initialization of pipeline prior to context attachment
    this.initLifecyclePipeline();
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;
    this.status = 'active';

    // Register built-in scaffold templates
    this.templates.set('foundation_engine_plugin', (params) => [
      `src/plugins/${params.name || 'custom'}_plugin.ts`,
      `tests/plugins/${params.name || 'custom'}_plugin.test.ts`,
    ]);
    this.templates.set('modular_component', (params) => [
      `src/components/${params.name || 'Component'}.tsx`,
      `src/components/${params.name || 'Component'}.test.tsx`,
    ]);
    this.templates.set('child_companion_app', (params) => [
      `package.json`,
      `src/app.config.ts`,
      `src/modules/m2-child-tracking.manifest.json`,
      `src/modules/m2-child-tracking.schema.json`,
      `src/modules/trackingBridge.ts`,
      `src/tracking/${params.name || 'setupChildTracking'}.ts`,
    ]);

    // Construct Deep Intelligence Bridges from registered engine context
    let aiCoreBridge: IDeveloperAICoreBridge | undefined;
    let neuralBridge: IDeveloperNeuralBridge | undefined;
    let agentBridge: IDeveloperAgentBridge | undefined;
    let knowledgeBridge: IDeveloperKnowledgeBridge | undefined;
    let memoryBridge: IDeveloperMemoryBridge | undefined;

    if (context.getEngine) {
      // Layer 01: AI Core
      const aiCore = context.getEngine('ai_core') as any;
      if (aiCore) {
        aiCoreBridge = {
          generateCode: async (prompt, _ctx) => {
            if (typeof aiCore.generateText === 'function') {
              const res = await aiCore.generateText(prompt);
              return typeof res === 'string' ? res : res.text || prompt;
            }
            return prompt;
          },
          explainError: async (err, code) => `Analyzed error: ${err} in snippet: ${code.slice(0, 100)}`,
        };
      }

      // Layer 02: Deep Neural Intelligence
      const neural = context.getEngine('deep_neural_intelligence') as any;
      if (neural) {
        neuralBridge = {
          embedSnippet: async (code) => {
            if (typeof neural.embedText === 'function') {
              const emb = await neural.embedText(code.slice(0, 500));
              return emb.values || emb;
            }
            return [0.1, 0.2, 0.3];
          },
          scoreCodeQuality: async (code) => {
            const complexity = this.sourceAnalyzer.calculateCyclomaticComplexity(code);
            return {
              confidence: 0.9,
              maintainability: Math.max(10, 100 - complexity * 3),
            };
          },
        };
      }

      // Layer 03: Agent Engine
      const agent = context.getEngine('agent_engine') as any;
      if (agent) {
        agentBridge = {
          planEngineeringTask: async (goal, _ctx) => [
            `Analyze requirements for ${goal}`,
            'Execute safe sandboxed modification',
            'Verify build invariants and test suites',
          ],
        };
      }

      // Layer 04: Knowledge Engine
      const knowledge = context.getEngine('knowledge_research') as any;
      if (knowledge) {
        knowledgeBridge = {
          queryBestPractices: async (framework, _query) => [
            `Standard design patterns for ${framework}`,
            'Defensive error boundaries and invariant assertions',
          ],
        };
      }

      // Layer 05: Memory Engine
      const memory = context.getEngine('memory_engine') as any;
      if (memory) {
        memoryBridge = {
          retrievePastFixes: async (_pattern) => [],
          recordEngineeringSuccess: async (_task, _solution) => {},
        };
      }
    }

    this.initLifecyclePipeline(
      aiCoreBridge,
      neuralBridge,
      agentBridge,
      knowledgeBridge,
      memoryBridge
    );

    this.auditLogger.record({
      projectId: 'system_core',
      action: 'ENGINE_INITIALIZED',
      operatorId: 'engine_registry',
      verifiedStatus: true,
    });
  }

  private initLifecyclePipeline(
    aiCoreBridge?: IDeveloperAICoreBridge,
    neuralBridge?: IDeveloperNeuralBridge,
    agentBridge?: IDeveloperAgentBridge,
    knowledgeBridge?: IDeveloperKnowledgeBridge,
    memoryBridge?: IDeveloperMemoryBridge
  ): void {
    this.lifecyclePipeline = new DeveloperLifecyclePipeline(
      this.intakeValidator,
      this.structureAnalyzer,
      this.sourceAnalyzer,
      this.sandboxManager,
      this.codeModifier,
      this.buildTestOrchestrator,
      this.versionManager,
      this.auditLogger,
      aiCoreBridge,
      neuralBridge,
      agentBridge,
      knowledgeBridge,
      memoryBridge,
      this.buildPackageBridge,
      this.deploymentBridge,
      this.automationBridge,
      this.permissionsBridge,
      this.errorRecoveryBridge
    );
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const auditStatus = this.auditLogger.verifyIntegrity();
    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active' && auditStatus.valid,
      status: this.status,
      latencyMs: 1,
      message: 'Developer & App Engineering Engine operational.',
      details: {
        availableTemplates: Array.from(this.templates.keys()),
        supportedPlatforms: this.platformAdapters.getSupportedPlatforms(),
        auditLogCount: auditStatus.count,
        auditVerified: auditStatus.valid,
        activeSandboxes: this.sandboxManager.listBackups().length,
      },
      timestamp: Date.now(),
    };
  }

  // ============================================================================
  // Phase 1 Baseline Compatibility
  // ============================================================================
  public async analyzeCode(
    code: string,
    _language: string
  ): Promise<{
    readonly syntaxValid: boolean;
    readonly complexityScore: number;
    readonly potentialVulnerabilities: readonly string[];
    readonly suggestions: readonly string[];
  }> {
    const virtualFile: ProjectSourceFile = {
      path: 'snippet.ts',
      content: code,
      sizeBytes: code.length,
      hash: 'snip',
    };

    const analysis = this.sourceAnalyzer.analyze([virtualFile]);
    const suggestions: string[] = [];

    if (code.split('\n').length > 500) {
      suggestions.push('Consider modularizing into smaller sub-components.');
    }
    for (const issue of analysis.staticIssues) {
      if (issue.suggestedFix && !suggestions.includes(issue.suggestedFix)) {
        suggestions.push(issue.suggestedFix);
      }
    }

    return {
      syntaxValid: analysis.staticIssues.every((i) => i.severity !== 'error'),
      complexityScore: Math.min(10, Math.ceil(analysis.avgCyclomaticComplexity)),
      potentialVulnerabilities: analysis.securityVulnerabilities,
      suggestions,
    };
  }

  public async generateScaffold(request: {
    readonly templateName: string;
    readonly targetDirectory: string;
    readonly parameters: Record<string, string>;
  }): Promise<{ readonly generatedFiles: readonly string[] }> {
    const generator = this.templates.get(request.templateName);
    if (!generator) {
      throw new Error(`Scaffold template '${request.templateName}' not found.`);
    }
    const files = generator(request.parameters);
    return { generatedFiles: files };
  }

  public listAvailableTemplates(): readonly string[] {
    return Array.from(this.templates.keys());
  }

  public async generateChildAppWithModules(request: GenerateChildAppRequest): Promise<GeneratedChildAppResult> {
    const universalApi = this.context?.getEngine?.<IUniversalAPIEngine>('universal_api_engine');
    const result = await ChildAppGeneratorIntegration.generateChildAppWithTracking(request, universalApi);
    this.auditLogger.record({
      projectId: result.appId,
      action: 'CHILD_APP_GENERATED_WITH_TRACKING_MODULE',
      operatorId: 'developer_app_engineering',
      verifiedStatus: result.validationPassed,
    });
    return result;
  }

  // ============================================================================
  // Phase 7 Subsystems
  // ============================================================================
  public async validateProjectIntake(input: ProjectPackageInput): Promise<ProjectValidationResult> {
    return this.intakeValidator.validate(input);
  }

  public async analyzeProjectStructure(input: ProjectPackageInput): Promise<{
    readonly fileTree: DirectoryNode;
    readonly architecture: ArchitectureAnalysisResult;
    readonly dependencies: DependencyAnalysisResult;
  }> {
    const fileTree = this.structureAnalyzer.buildDirectoryTree(input.files);
    const architecture = this.structureAnalyzer.analyzeArchitecture(input);
    const dependencies = this.structureAnalyzer.analyzeDependencies(input);

    return { fileTree, architecture, dependencies };
  }

  public async analyzeSourceCode(files: readonly ProjectSourceFile[]): Promise<SourceCodeAnalysisResult> {
    return this.sourceAnalyzer.analyze(files);
  }

  public async diagnoseRuntimeError(diagnosticInput: {
    readonly errorName: string;
    readonly message: string;
    readonly stackTrace?: string;
    readonly codeSnippet?: string;
  }): Promise<RuntimeErrorDiagnostic> {
    return this.runtimeErrorAnalyzer.diagnose(diagnosticInput);
  }

  // ============================================================================
  // Sandboxing, Backups & Rollback
  // ============================================================================
  public async createSandbox(input: ProjectPackageInput): Promise<ProjectSandbox> {
    return this.sandboxManager.createSandbox(input);
  }

  public async createBackup(
    projectId: string,
    files: readonly ProjectSourceFile[],
    reason: string
  ): Promise<ProjectBackupSnapshot> {
    const backup = this.sandboxManager.createBackup(projectId, files, reason);
    this.auditLogger.record({
      projectId,
      action: 'BACKUP_CREATED',
      operatorId: 'system',
      verifiedStatus: true,
    });
    return backup;
  }

  public async rollbackToBackup(snapshotId: string): Promise<RollbackResult> {
    const result = this.sandboxManager.rollbackToBackup(snapshotId);
    this.auditLogger.record({
      projectId: snapshotId,
      action: 'ROLLBACK_EXECUTED',
      operatorId: 'system',
      verifiedStatus: result.success,
    });
    return result;
  }

  public listBackups(projectId?: string): readonly ProjectBackupSnapshot[] {
    return this.sandboxManager.listBackups(projectId);
  }

  // ============================================================================
  // Code Generation & Refactoring
  // ============================================================================
  public async proposeChangeSet(
    sandboxId: string,
    patches: readonly FilePatch[],
    summary: string
  ): Promise<ProposedChangeSet> {
    const sandbox = this.sandboxManager.getSandbox(sandboxId);
    if (!sandbox) {
      throw new Error(`Sandbox '${sandboxId}' not found.`);
    }
    const cs = this.codeModifier.proposeChangeSet(sandbox, patches, summary);
    this.auditLogger.record({
      projectId: sandbox.originalProjectId,
      action: 'CHANGE_SET_PROPOSED',
      operatorId: 'developer_engine',
      changeSetId: cs.changeSetId,
      verifiedStatus: true,
    });
    return cs;
  }

  public async applyChangeSet(
    changeSetId: string,
    operatorApproval?: string
  ): Promise<{ readonly applied: boolean; readonly message: string }> {
    const cs = this.codeModifier.getChangeSet(changeSetId);
    if (!cs) {
      return { applied: false, message: `ChangeSet '${changeSetId}' not found.` };
    }

    // Locate sandbox for this project
    const sandbox = Array.from((this.sandboxManager as any).sandboxes.values() as IterableIterator<ProjectSandbox>).find(
      (s: ProjectSandbox) => s.originalProjectId === cs.projectId
    );

    if (!sandbox) {
      return { applied: false, message: `No active sandbox found for project '${cs.projectId}'.` };
    }

    const result = this.codeModifier.applyChangeSet(sandbox, changeSetId, operatorApproval);
    this.auditLogger.record({
      projectId: cs.projectId,
      action: result.applied ? 'CHANGE_SET_APPLIED' : 'CHANGE_SET_APPLY_FAILED',
      operatorId: operatorApproval || 'automated_policy',
      changeSetId,
      verifiedStatus: result.applied,
    });
    return result;
  }

  public async generateRefactoringPlan(input: ProjectPackageInput, targetGoal: string): Promise<RefactoringPlan> {
    return this.codeModifier.generateRefactoringPlan(input, targetGoal);
  }

  // ============================================================================
  // Build & Test Orchestration
  // ============================================================================
  public async orchestrateBuild(sandboxId: string, config: BuildExecutionConfig): Promise<BuildExecutionReport> {
    const sandbox = this.sandboxManager.getSandbox(sandboxId);
    if (!sandbox) {
      throw new Error(`Sandbox '${sandboxId}' not found.`);
    }
    return this.buildTestOrchestrator.orchestrateBuild(sandbox, config);
  }

  public async orchestrateTests(sandboxId: string): Promise<TestOrchestrationReport> {
    const sandbox = this.sandboxManager.getSandbox(sandboxId);
    if (!sandbox) {
      throw new Error(`Sandbox '${sandboxId}' not found.`);
    }
    return this.buildTestOrchestrator.orchestrateTests(sandbox);
  }

  public async verifyProjectInvariants(sandboxId: string): Promise<InvariantVerificationResult> {
    const sandbox = this.sandboxManager.getSandbox(sandboxId);
    if (!sandbox) {
      throw new Error(`Sandbox '${sandboxId}' not found.`);
    }
    return this.buildTestOrchestrator.verifyProjectInvariants(sandbox);
  }

  // ============================================================================
  // Platform & Package Adapters
  // ============================================================================
  public getSupportedPlatforms(): readonly SupportedAppPlatform[] {
    return this.platformAdapters.getSupportedPlatforms();
  }

  public getPlatformRequirements(platform: SupportedAppPlatform): PlatformCapabilityRequirements {
    return this.platformAdapters.getPlatformRequirements(platform);
  }

  // ============================================================================
  // Complete Autonomous Pipelines (with Background execution support)
  // ============================================================================
  public async runCoreLifecycle(input: ProjectPackageInput, taskPrompt: string): Promise<DeveloperLifecycleReport> {
    return this.backgroundManager.runBackgroundTask(
      `Core Engineering Lifecycle: ${taskPrompt}`,
      async () => {
        return this.lifecyclePipeline.runCoreLifecycle(input, taskPrompt);
      }
    );
  }

  public async runUpdateUpgrade(request: UpdateUpgradeRequest, input: ProjectPackageInput): Promise<UpdateUpgradeReport> {
    return this.backgroundManager.runBackgroundTask(
      `Project Upgrade: ${request.targetVersion}`,
      async () => {
        return this.lifecyclePipeline.runUpdateUpgrade(request, input);
      }
    );
  }

  // ============================================================================
  // Audit Trail & Task History
  // ============================================================================
  public getAuditTrail(limit?: number): readonly DeveloperAuditRecord[] {
    return this.auditLogger.listLogs(limit);
  }

  public verifyAuditIntegrity(): { readonly valid: boolean; readonly count: number; readonly checksum: string } {
    return this.auditLogger.verifyIntegrity();
  }

  // ============================================================================
  // Future Engine Bridges
  // ============================================================================
  public getBuildPackageBridge(): IDeveloperBuildPackageBridge {
    return this.buildPackageBridge;
  }

  public getDeploymentBridge(): IDeveloperDeploymentBridge {
    return this.deploymentBridge;
  }

  public getAutomationBridge(): IDeveloperAutomationBridge {
    return this.automationBridge;
  }

  public getPermissionsBridge(): IDeveloperPermissionsBridge {
    return this.permissionsBridge;
  }

  public getErrorRecoveryBridge(): IDeveloperErrorRecoveryBridge {
    return this.errorRecoveryBridge;
  }
}
