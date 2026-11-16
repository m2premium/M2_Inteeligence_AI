/**
 * M2 Intelligence AI - Phase 18: Core Orchestrator Engine (Layer 21)
 * Integrates all completed M2 engines into one coherent execution system.
 * Enforces the 12-stage pipeline, circular dependency bounds, task lifecycle,
 * cryptographic provenance chains, and end-to-end integration test execution.
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type {
  ICoreOrchestrationEngine,
  OrchestrationRequest,
  OrchestrationResult,
  OrchestrationTask,
  OrchestrationDiagnostics,
  EndToEndTestMatrixReport,
  EngineConnectivityNode,
} from '../contracts/orchestration.js';

import { CircularDependencyGuard } from '../orchestration/CircularDependencyGuard.js';
import { ExecutionProvenanceTracker } from '../orchestration/ExecutionProvenanceTracker.js';
import { OfflineExecutionSyncQueue } from '../orchestration/OfflineExecutionSyncQueue.js';
import { PipelineStageCoordinator } from '../orchestration/PipelineStageCoordinator.js';
import { EndToEndTestMatrixRunner } from '../orchestration/EndToEndTestMatrixRunner.js';

export class CoreOrchestratorEngine implements ICoreOrchestrationEngine {
  public readonly metadata: EngineMetadata = {
    id: 'core_orchestrator',
    name: 'Core Integration & Orchestration Engine',
    layer: 21,
    tier: 'governance',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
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
      'automation_engine',
      'permissions_policy',
      'verification_testing',
      'error_recovery',
      'update_upgrade',
      'version_migration',
      'backup_restore_rollback',
      'multimodal_intelligence',
      'chat_ui_interface',
      'visualization_engine',
      'universal_api_engine',
    ],
    capabilities: [
      'unified_12_stage_pipeline',
      'circular_dependency_guard',
      'dynamic_multi_engine_routing',
      'tamper_evident_provenance_chain',
      'task_lifecycle_controls',
      'offline_sync_buffering',
      'end_to_end_test_matrix',
    ],
    description:
      'Universal central orchestrator integrating all 20 foundation layers into a unified, verified, self-healing execution pipeline.',
  };

  private status: EngineStatus = 'registered';
  private context?: EngineContext;

  private readonly tasks: Map<string, OrchestrationTask> = new Map();
  private readonly offlineQueue: OfflineExecutionSyncQueue = new OfflineExecutionSyncQueue();
  private readonly circularGuard: CircularDependencyGuard = new CircularDependencyGuard();
  private coordinator?: PipelineStageCoordinator;
  private testMatrixRunner?: EndToEndTestMatrixRunner;

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;
    this.coordinator = new PipelineStageCoordinator(context, this.offlineQueue);
    this.testMatrixRunner = new EndToEndTestMatrixRunner(context, this);
    this.status = 'active';
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const totalEngines = this.metadata.dependencies.length;
    let resolvedCount = 0;

    if (this.context) {
      for (const depId of this.metadata.dependencies) {
        if (this.context.getEngine(depId)) {
          resolvedCount++;
        }
      }
    }

    const healthy = resolvedCount === totalEngines;

    return {
      engineId: this.metadata.id,
      healthy,
      status: this.status,
      latencyMs: 1,
      message: `Core Orchestrator active. Connected engines: ${resolvedCount}/${totalEngines}. Tasks: ${this.tasks.size}`,
      details: {
        activeTasks: this.tasks.size,
        offlineQueueLength: this.offlineQueue.getQueueLength(),
        connectedEnginesCount: resolvedCount,
      },
      timestamp: Date.now(),
    };
  }

  /**
   * Primary entry point: Executes an orchestrated request across the 12-stage pipeline.
   */
  public async orchestrate(request: OrchestrationRequest): Promise<OrchestrationResult> {
    if (!this.coordinator) {
      throw new Error('[CoreOrchestratorEngine] Engine not initialized.');
    }

    const taskId = request.id || `task-orch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const provenanceTracker = new ExecutionProvenanceTracker();

    const task: OrchestrationTask = {
      id: taskId,
      request,
      status: 'running',
      currentStage: 'INPUT_INTAKE',
      stagesExecuted: [],
      startTime: Date.now(),
    };

    this.tasks.set(taskId, task);

    // Guard recursion loop
    const guard = this.circularGuard.pushExecution('core_orchestrator', 'orchestrate', taskId);
    try {
      const result = await this.coordinator.executePipeline(task, provenanceTracker, request.abortSignal);
      return result;
    } finally {
      guard.release();
    }
  }

  public async pauseTask(taskId: string): Promise<boolean> {
    const task = this.tasks.get(taskId);
    if (task && task.status === 'running') {
      task.status = 'paused';
      return true;
    }
    return false;
  }

  public async resumeTask(taskId: string): Promise<boolean> {
    const task = this.tasks.get(taskId);
    if (task && task.status === 'paused') {
      task.status = 'running';
      // Re-trigger execution
      if (this.coordinator) {
        const tracker = new ExecutionProvenanceTracker();
        this.coordinator.executePipeline(task, tracker).catch((err) => {
          console.error('[CoreOrchestratorEngine] Error resuming task:', err);
        });
      }
      return true;
    }
    return false;
  }

  public async cancelTask(taskId: string, reason?: string): Promise<boolean> {
    const task = this.tasks.get(taskId);
    if (task && (task.status === 'running' || task.status === 'paused')) {
      task.status = 'cancelled';
      task.error = reason || 'Cancelled by user';
      task.endTime = Date.now();
      return true;
    }
    return false;
  }

  public async retryTask(taskId: string): Promise<OrchestrationResult> {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Task '${taskId}' not found.`);
    }

    return this.orchestrate(task.request);
  }

  public getTask(taskId: string): OrchestrationTask | undefined {
    return this.tasks.get(taskId);
  }

  public listTasks(): readonly OrchestrationTask[] {
    return Array.from(this.tasks.values()).sort((a, b) => b.startTime - a.startTime);
  }

  public async runDiagnostics(): Promise<OrchestrationDiagnostics> {
    const connectivityGraph: EngineConnectivityNode[] = [];
    const dependencyNodes: { id: string; dependencies: readonly string[] }[] = [];

    if (this.context) {
      for (const depId of this.metadata.dependencies) {
        const eng = this.context.getEngine(depId);
        const meta = eng?.metadata;
        const deps = meta?.dependencies || [];

        dependencyNodes.push({ id: depId, dependencies: deps });

        connectivityGraph.push({
          id: depId,
          name: meta?.name || depId,
          layer: meta?.layer || 0,
          status: eng?.getStatus() || 'missing',
          healthy: eng?.getStatus() === 'active',
          directDependencies: deps,
          activeConnections: ['core_orchestrator', ...deps],
          circularRisk: false,
        });
      }
    }

    // Check for circular dependency cycles
    const cycles = this.circularGuard.detectCycles(dependencyNodes);

    return {
      timestamp: Date.now(),
      totalRegisteredEngines: connectivityGraph.length,
      allEnginesHealthy: connectivityGraph.every((c) => c.healthy),
      connectivityGraph,
      circularDependenciesDetected: cycles,
      activeTasksCount: Array.from(this.tasks.values()).filter((t) => t.status === 'running').length,
      offlineQueueSize: this.offlineQueue.getQueueLength(),
      circuitBreakersTripped: [],
    };
  }

  public async runEndToEndTestMatrix(): Promise<EndToEndTestMatrixReport> {
    if (!this.testMatrixRunner) {
      throw new Error('[CoreOrchestratorEngine] Test matrix runner not initialized.');
    }
    return this.testMatrixRunner.runAllTests();
  }

  public async flushOfflineQueue(): Promise<{ readonly succeeded: number; readonly failed: number }> {
    return this.offlineQueue.flush();
  }
}
