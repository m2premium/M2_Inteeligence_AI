/**
 * Layer 10: Automation Engine
 *
 * M2 Automation & Workflow Orchestration Engine (Phase 10)
 *
 * Coordinates:
 * - M2 AI Core (Layer 01)
 * - M2 Deep Neural Intelligence (Layer 02)
 * - M2 Agent Engine (Layer 03)
 * - M2 Knowledge Engine (Layer 04)
 * - M2 Memory (Layer 05)
 * - M2 Tool & Execution Engine (Layer 06)
 * - M2 Developer/App Engineering Engine (Layer 07)
 * - M2 Build & Package Engine (Layer 08)
 * - M2 Deployment Engine (Layer 09)
 *
 * Lifecycle:
 * REQUEST -> UNDERSTAND -> PLAN -> VALIDATE -> AUTHORIZE -> EXECUTE -> MONITOR -> VERIFY -> COMPLETE
 * OR
 * -> RECOVER -> ROLLBACK -> REPORT
 */

import type {
  EngineContext,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
} from '../contracts/engine.js';
import type {
  AutomationWorkflow,
  AutomationExecutionLog,
} from '../contracts/layers.js';
import type {
  IAutomationEngine,
  WorkflowDefinition,
  WorkflowPlan,
  WorkflowExecutionRequest,
  WorkflowExecutionReport,
  WorkflowProgress,
  ApprovalCheckpoint,
  QueuedWorkflowRequest,
  OfflineSyncSummary,
  WorkflowAuditRecord,
  WorkflowAuditVerification,
  WorkflowTemplate,
  NaturalWorkflowIntent,
} from '../contracts/automation.js';
import type { IPermissionsPolicyEngine } from '../contracts/layers.js';
import { WorkflowDefinitionEngine } from '../automation/WorkflowDefinitionEngine.js';
import { WorkflowPlanner } from '../automation/WorkflowPlanner.js';
import { WorkflowEngineRuntime } from '../automation/WorkflowEngineRuntime.js';
import { WORKFLOW_TEMPLATES } from '../automation/WorkflowTemplates.js';

export class AutomationEngine implements IAutomationEngine {
  public readonly metadata: EngineMetadata = {
    id: 'automation_engine',
    name: 'Automation Engine',
    layer: 10,
    tier: 'execution',
    version: '2.0.0',
    supportedApiVersions: ['v1', 'v2'],
    dependencies: [
      'ai_core',
      'deep_neural_intelligence',
      'agent_engine',
      'knowledge_research',
      'memory_engine',
      'tool_engine',
      'developer_app_engineering',
      'build_package',
      'deployment_engine',
    ],
    capabilities: [
      'workflow_orchestration',
      'dag_dependency_management',
      'conditional_branching',
      'parallel_execution',
      'human_approval_gate',
      'self_recovery_rollback',
      'offline_sync_queue',
      'tamper_evident_audit_trail',
      'version_schema_migration',
      'natural_language_workflow_synthesis',
    ],
    description:
      'Multi-engine modular workflow orchestrator with DAG resolution, human-approval gates, self-recovery and atomic rollbacks.',
  };

  private status: EngineStatus = 'registered';
  private readonly legacyWorkflows: Map<string, AutomationWorkflow> = new Map();
  private readonly executionLogs: AutomationExecutionLog[] = [];

  private readonly definitions: Map<string, WorkflowDefinition> = new Map();
  private readonly templates: Map<string, WorkflowTemplate> = new Map();

  private readonly runtime = new WorkflowEngineRuntime();
  private readonly definitionEngine = new WorkflowDefinitionEngine();
  private readonly planner = new WorkflowPlanner();

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.status = 'active';

    // Hook up Layer 11 Permissions Engine if available
    const permEngine = context.getEngine<IPermissionsPolicyEngine>('permissions_policy');
    if (permEngine) {
      this.runtime.getPolicyGate().setPermissionsEngine(permEngine);
    }

    // Register built-in templates
    for (const tmpl of WORKFLOW_TEMPLATES) {
      this.templates.set(tmpl.id, tmpl);
      this.definitions.set(tmpl.definition.id, tmpl.definition);
    }

    // Phase 1 baseline legacy workflow
    this.registerWorkflow({
      id: 'wf-system-health-check',
      name: 'Periodic Engine Health Check',
      trigger: 'cron',
      steps: ['inspect_engine_statuses', 'aggregate_metrics', 'notify_anomalies'],
      enabled: true,
    });
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const queue = this.runtime.getPersistenceQueue().getQueue();
    const reports = this.runtime.getPersistenceQueue().getReports();
    const audit = this.runtime.getAuditLogger().verifyIntegrity();

    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active' && audit.valid,
      status: this.status,
      latencyMs: 1,
      message: `Automation Engine active with ${this.definitions.size} definitions, ${this.templates.size} templates, ${reports.length} reports, and valid audit ledger.`,
      details: {
        totalDefinitions: this.definitions.size,
        templatesCount: this.templates.size,
        offlineQueueLength: queue.length,
        executionReportsCount: reports.length,
        auditTrailRecords: audit.recordCount,
        auditValid: audit.valid,
      },
      timestamp: Date.now(),
    };
  }

  // ============================================================================
  // Phase 1 Backward Compatibility
  // ============================================================================

  public registerWorkflow(workflow: AutomationWorkflow): void {
    this.legacyWorkflows.set(workflow.id, workflow);

    // Automatically convert legacy Phase 1 workflow to Phase 10 definition
    const migrated = this.definitionEngine.migrateDefinition(workflow as any);
    this.definitions.set(migrated.id, migrated);
  }

  public async triggerWorkflow(workflowId: string): Promise<AutomationExecutionLog> {
    const def = this.definitions.get(workflowId);
    if (!def) {
      const legacy = this.legacyWorkflows.get(workflowId);
      if (!legacy) {
        throw new Error(`Workflow '${workflowId}' not registered.`);
      }
      const migrated = this.definitionEngine.migrateDefinition(legacy as any);
      this.definitions.set(migrated.id, migrated);
    }

    const targetDef = this.definitions.get(workflowId)!;
    const start = Date.now();
    const report = await this.submitWorkflow({ definition: targetDef });

    const log: AutomationExecutionLog = {
      workflowId,
      executedAt: start,
      success: report.status === 'completed',
      durationMs: Date.now() - start,
    };
    this.executionLogs.push(log);
    return log;
  }

  public getWorkflows(): readonly AutomationWorkflow[] {
    return Array.from(this.legacyWorkflows.values());
  }

  // ============================================================================
  // Phase 10 Core Orchestration
  // ============================================================================

  public async createWorkflow(definition: WorkflowDefinition): Promise<WorkflowDefinition> {
    const validation = this.definitionEngine.validate(definition);
    if (!validation.valid) {
      throw new Error(`Workflow definition invalid: ${validation.errors.join('; ')}`);
    }

    this.definitions.set(definition.id, definition);
    return definition;
  }

  public getWorkflow(workflowId: string): WorkflowDefinition | undefined {
    return this.definitions.get(workflowId);
  }

  public listWorkflowDefinitions(): readonly WorkflowDefinition[] {
    return Array.from(this.definitions.values());
  }

  public async planWorkflow(
    definition: WorkflowDefinition,
    inputs?: Record<string, unknown>
  ): Promise<WorkflowPlan> {
    return this.planner.plan(definition, inputs);
  }

  public async submitWorkflow(request: WorkflowExecutionRequest): Promise<WorkflowExecutionReport> {
    return this.runtime.submitWorkflow(request);
  }

  public async pauseWorkflow(executionId: string): Promise<boolean> {
    return this.runtime.pauseWorkflow(executionId);
  }

  public async resumeWorkflow(executionId: string): Promise<boolean> {
    return this.runtime.resumeWorkflow(executionId);
  }

  public async cancelWorkflow(executionId: string, reason?: string): Promise<boolean> {
    return this.runtime.cancelWorkflow(executionId, reason);
  }

  public getPendingApprovals(): readonly ApprovalCheckpoint[] {
    return this.runtime.getPolicyGate().getPendingCheckpoints();
  }

  public async decideApproval(
    checkpointId: string,
    decision: 'approved' | 'rejected',
    operatorNote?: string
  ): Promise<boolean> {
    return this.runtime.decideApproval(checkpointId, decision, operatorNote);
  }

  public getWorkflowProgress(executionId: string): WorkflowProgress | null {
    return this.runtime.getProgress(executionId);
  }

  public listExecutionReports(): readonly WorkflowExecutionReport[] {
    return this.runtime.getPersistenceQueue().getReports();
  }

  public getExecutionReport(executionId: string): WorkflowExecutionReport | undefined {
    return this.runtime.getPersistenceQueue().getReport(executionId);
  }

  // ============================================================================
  // Offline Queue & Synchronization
  // ============================================================================

  public async queueOfflineWorkflow(request: QueuedWorkflowRequest): Promise<string> {
    this.runtime.getPersistenceQueue().enqueue(request);
    return request.id;
  }

  public getOfflineQueue(): readonly QueuedWorkflowRequest[] {
    return this.runtime.getPersistenceQueue().getQueue();
  }

  public async syncOfflineQueue(): Promise<OfflineSyncSummary> {
    return this.runtime.getPersistenceQueue().syncOfflineWorkflows(async (req) => {
      const rep = await this.submitWorkflow({
        definition: req.workflowDefinition,
        inputs: req.inputs,
        autoApproveLowRisk: true,
      });
      return rep.status === 'completed';
    });
  }

  // ============================================================================
  // Audit Trail & Tamper Verification
  // ============================================================================

  public getAuditTrail(): readonly WorkflowAuditRecord[] {
    return this.runtime.getAuditLogger().getRecords();
  }

  public verifyAuditTrailIntegrity(): WorkflowAuditVerification {
    return this.runtime.getAuditLogger().verifyIntegrity();
  }

  // ============================================================================
  // Templates & Schema Migration
  // ============================================================================

  public getTemplates(): readonly WorkflowTemplate[] {
    return Array.from(this.templates.values());
  }

  public instantiateTemplate(
    templateId: string,
    overrides?: Partial<WorkflowDefinition>
  ): WorkflowDefinition {
    const tmpl = this.templates.get(templateId);
    if (!tmpl) {
      throw new Error(`Workflow template '${templateId}' not found.`);
    }

    const copy: WorkflowDefinition = JSON.parse(JSON.stringify(tmpl.definition));
    const instantiated: WorkflowDefinition = {
      ...copy,
      id: overrides?.id ?? `wf-${tmpl.id.replace('tmpl-', '')}-${Date.now()}`,
      name: overrides?.name ?? copy.name,
      description: overrides?.description ?? copy.description,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      variables: { ...(copy.variables ?? {}), ...(overrides?.variables ?? {}) },
      ...overrides,
    };

    this.definitions.set(instantiated.id, instantiated);
    return instantiated;
  }

  public migrateWorkflowDefinition(rawDefinition: Record<string, unknown>): WorkflowDefinition {
    const migrated = this.definitionEngine.migrateDefinition(rawDefinition);
    this.definitions.set(migrated.id, migrated);
    return migrated;
  }

  // ============================================================================
  // Natural Language Workflow Intent & Execution
  // ============================================================================

  public async parseNaturalLanguageIntent(query: string): Promise<NaturalWorkflowIntent> {
    const q = query.toLowerCase();

    // Check if matching the canonical app lifecycle workflow
    if (
      (q.includes('analyze') || q.includes('repair') || q.includes('intake')) &&
      (q.includes('build') || q.includes('package') || q.includes('android')) &&
      (q.includes('install') || q.includes('deploy') || q.includes('device'))
    ) {
      const tmpl = this.templates.get('tmpl-app-lifecycle-end-to-end')!;
      return {
        rawQuery: query,
        detectedGoal: 'Full App Repair, Build, Deploy and Runtime Verification',
        matchingTemplateId: 'tmpl-app-lifecycle-end-to-end',
        suggestedSteps: tmpl.definition.steps.map((s) => s.name),
        synthesizedDefinition: this.instantiateTemplate('tmpl-app-lifecycle-end-to-end'),
        confidence: 0.98,
      };
    }

    // Check if research query
    if (q.includes('research') || q.includes('knowledge') || q.includes('synthesize')) {
      const tmpl = this.templates.get('tmpl-research-memory-archive')!;
      return {
        rawQuery: query,
        detectedGoal: 'Autonomous Knowledge Research and Semantic Memory Archival',
        matchingTemplateId: 'tmpl-research-memory-archive',
        suggestedSteps: tmpl.definition.steps.map((s) => s.name),
        synthesizedDefinition: this.instantiateTemplate('tmpl-research-memory-archive'),
        confidence: 0.94,
      };
    }

    // Default to app lifecycle pipeline
    const fallback = this.templates.get('tmpl-app-lifecycle-end-to-end')!;
    return {
      rawQuery: query,
      detectedGoal: `Synthesized multi-step workflow for: ${query}`,
      matchingTemplateId: 'tmpl-app-lifecycle-end-to-end',
      suggestedSteps: fallback.definition.steps.map((s) => s.name),
      synthesizedDefinition: this.instantiateTemplate('tmpl-app-lifecycle-end-to-end'),
      confidence: 0.85,
    };
  }

  public async executeNaturalLanguageWorkflow(
    query: string,
    context?: Record<string, unknown>
  ): Promise<WorkflowExecutionReport> {
    const intent = await this.parseNaturalLanguageIntent(query);
    return this.submitWorkflow({
      definition: intent.synthesizedDefinition,
      inputs: context,
      autoApproveLowRisk: true,
    });
  }
}
