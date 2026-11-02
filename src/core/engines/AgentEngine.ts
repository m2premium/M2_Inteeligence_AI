/**
 * Layer 03: Agent Engine (Phase 3 Production Implementation)
 * Orchestrates the complete controlled agent lifecycle:
 * UNDERSTAND -> CONTEXT -> PLAN -> PERMISSION -> EXECUTE -> VERIFY -> RESULT -> AUDIT
 * Uses Phase 2 AI Core (Layer 01) and Deep Neural Intelligence (Layer 02).
 */

import type {
  EngineContext,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
} from '../contracts/engine.js';
import type {
  AgentExecutionOptions,
  AgentGoal,
  AgentPlan,
  AgentStep,
  AgentTaskState,
  IAgentAuditLogger,
  IAgentConfidenceEvaluator,
  IAgentEngine,
  IAgentMemoryHandoff,
  IAgentSessionManager,
  IContextAssembler,
  IFailureRecoveryEngine,
  IIntentionParser,
  IResultVerifier,
  ISpecializedAgent,
  ITaskPlanner,
  ITaskProgressTracker,
  IToolActionSelector,
} from '../contracts/layers.js';
import type {
  IAICoreEngine,
  IDeepNeuralIntelligenceEngine,
} from '../contracts/layers.js';

import {
  AgentAuditLogger,
  AgentConfidenceEvaluator,
  AgentMemoryHandoff,
  AgentSessionManager,
  CodeEngineeringSpecializedAgent,
  ContextAssembler,
  ExecutionCoordinator,
  FailureRecoveryEngine,
  IntentionParser,
  ResearcherSpecializedAgent,
  ResultVerifier,
  SecurityGovernanceSpecializedAgent,
  TaskPlanner,
  TaskProgressTracker,
  TaskStateManager,
  ToolActionSelector,
} from '../agent/index.js';

export class AgentEngine implements IAgentEngine {
  public readonly metadata: EngineMetadata = {
    id: 'agent_engine',
    name: 'Agent Engine',
    layer: 3,
    tier: 'intelligence',
    version: '1.1.0',
    supportedApiVersions: ['v1', 'v2'],
    dependencies: ['ai_core', 'deep_neural_intelligence'],
    capabilities: [
      'goal_planning',
      'react_loop',
      'step_execution',
      'plan_audit',
      'controlled_lifecycle',
      'permission_gate',
      'cryptographic_audit',
      'specialized_agents',
      'failure_recovery',
      'confidence_uncertainty',
    ],
    description:
      'Controlled multi-step agent lifecycle execution (UNDERSTAND->CONTEXT->PLAN->PERMISSION->EXECUTE->VERIFY->RESULT->AUDIT), safety gating, and specialized agent extensions.',
  };

  private status: EngineStatus = 'registered';
  private context?: EngineContext;

  // Phase 1 Legacy Plans Map
  private readonly plans: Map<string, AgentPlan> = new Map();

  // Phase 3 Subsystem Instances
  private intentionParser!: IntentionParser;
  private contextAssembler!: ContextAssembler;
  private taskPlanner!: TaskPlanner;
  private stateManager!: TaskStateManager;
  private toolSelector!: ToolActionSelector;
  private resultVerifier!: ResultVerifier;
  private progressTracker!: TaskProgressTracker;
  private confidenceEvaluator!: AgentConfidenceEvaluator;
  private sessionManager!: AgentSessionManager;
  private memoryHandoff!: AgentMemoryHandoff;
  private failureRecovery!: FailureRecoveryEngine;
  private auditLogger!: AgentAuditLogger;
  private executionCoordinator!: ExecutionCoordinator;
  private readonly specializedAgents: Map<string, ISpecializedAgent> = new Map();

  constructor() {
    this.initializeSubsystems();
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;
    // Re-initialize subsystems with runtime context access
    this.initializeSubsystems();
    this.status = 'active';
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const tasks = this.stateManager.listTasks();
    const activeTasks = tasks.filter(
      (t) => t.status === 'EXECUTING' || t.status === 'AWAITING_PERMISSION'
    );

    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active',
      status: this.status,
      latencyMs: 1,
      message: `Agent Engine active. Tracked tasks: ${tasks.length} (Active: ${activeTasks.length}). Specialized agents: ${this.specializedAgents.size}.`,
      details: {
        totalTasks: tasks.length,
        activeTasks: activeTasks.length,
        legacyPlans: this.plans.size,
        sessionsCount: this.sessionManager.listSessions().length,
        specializedAgentsCount: this.specializedAgents.size,
      },
      timestamp: Date.now(),
    };
  }

  // ============================================================================
  // Phase 3 Controlled Lifecycle API
  // ============================================================================

  public async submitTask(
    prompt: string,
    options?: AgentExecutionOptions
  ): Promise<AgentTaskState> {
    const activeSession = this.sessionManager.listSessions()[0] || this.sessionManager.createSession();
    const specialized = options?.specializedAgentRole
      ? this.specializedAgents.get(options.specializedAgentRole)
      : undefined;

    const task = await this.executionCoordinator.startNewTask(
      prompt,
      activeSession.sessionId,
      options,
      specialized
    );

    this.sessionManager.attachTaskToSession(activeSession.sessionId, task.taskId);

    // Synchronize to Phase 1 plan map for full backward compatibility
    this.syncToLegacyPlan(task);

    return task;
  }

  public getTask(taskId: string): AgentTaskState | undefined {
    return this.stateManager.getTask(taskId);
  }

  public listTasks(): readonly AgentTaskState[] {
    return this.stateManager.listTasks();
  }

  public async pauseTask(taskId: string): Promise<boolean> {
    const task = this.stateManager.getTask(taskId);
    if (!task) return false;
    return this.executionCoordinator.pauseTask(task);
  }

  public async resumeTask(taskId: string): Promise<boolean> {
    const task = this.stateManager.getTask(taskId);
    if (!task) return false;
    return this.executionCoordinator.resumeTask(task);
  }

  public async cancelTask(taskId: string, reason: string = 'User requested cancellation'): Promise<boolean> {
    const task = this.stateManager.getTask(taskId);
    if (!task) return false;
    return this.executionCoordinator.cancelTask(task, reason);
  }

  public async retryStep(taskId: string, stepNumber: number): Promise<boolean> {
    const task = this.stateManager.getTask(taskId);
    if (!task) return false;
    return this.executionCoordinator.retryStep(task, stepNumber);
  }

  public async authorizeStep(
    taskId: string,
    stepNumber: number,
    authorizationToken: string = `AUTH-PERM-${Date.now()}`
  ): Promise<boolean> {
    const task = this.stateManager.getTask(taskId);
    if (!task) return false;
    return this.executionCoordinator.grantStepAuthorization(task, stepNumber, authorizationToken);
  }

  // ============================================================================
  // Subsystem Accessors
  // ============================================================================

  public getIntentionParser(): IIntentionParser {
    return this.intentionParser;
  }

  public getContextAssembler(): IContextAssembler {
    return this.contextAssembler;
  }

  public getTaskPlanner(): ITaskPlanner {
    return this.taskPlanner;
  }

  public getToolActionSelector(): IToolActionSelector {
    return this.toolSelector;
  }

  public getResultVerifier(): IResultVerifier {
    return this.resultVerifier;
  }

  public getConfidenceEvaluator(): IAgentConfidenceEvaluator {
    return this.confidenceEvaluator;
  }

  public getSessionManager(): IAgentSessionManager {
    return this.sessionManager;
  }

  public getMemoryHandoff(): IAgentMemoryHandoff {
    return this.memoryHandoff;
  }

  public getFailureRecoveryEngine(): IFailureRecoveryEngine {
    return this.failureRecovery;
  }

  public getAuditLogger(): IAgentAuditLogger {
    return this.auditLogger;
  }

  public getProgressTracker(): ITaskProgressTracker {
    return this.progressTracker;
  }

  public registerSpecializedAgent(agent: ISpecializedAgent): void {
    this.specializedAgents.set(agent.metadata.agentRole, agent);
  }

  public listSpecializedAgents(): readonly ISpecializedAgent[] {
    return Array.from(this.specializedAgents.values());
  }

  // ============================================================================
  // Phase 1 Backward-Compatible Methods
  // ============================================================================

  public createGoal(title: string, description: string, maxSteps: number = 5): AgentGoal {
    return {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      description,
      maxSteps,
    };
  }

  public async executePlan(goal: AgentGoal): Promise<AgentPlan> {
    const task = await this.submitTask(`${goal.title}. ${goal.description}`, {
      maxSteps: goal.maxSteps,
    });

    const steps: AgentStep[] = task.plan.steps.map((s, idx) => ({
      stepNumber: s.stepNumber,
      thought: s.description,
      action: s.toolName,
      observation: s.expectedOutcome,
      status: task.stepStates[idx]?.status === 'COMPLETED' ? 'completed' : 'pending',
    }));

    const plan: AgentPlan = {
      goalId: goal.id,
      steps,
      status: task.status === 'COMPLETED' ? 'completed' : 'executing',
      result: `Controlled lifecycle task ${task.taskId} successfully initiated for "${goal.title}".`,
    };

    this.plans.set(goal.id, plan);
    return plan;
  }

  public getActivePlans(): readonly AgentPlan[] {
    return Array.from(this.plans.values());
  }

  public async abortPlan(goalId: string): Promise<boolean> {
    const plan = this.plans.get(goalId);
    if (!plan) return false;
    this.plans.set(goalId, {
      ...plan,
      status: 'failed',
      result: 'Plan aborted by user or supervisor.',
    });
    return true;
  }

  // ============================================================================
  // Internal Subsystem Bootstrapping
  // ============================================================================

  private initializeSubsystems(): void {
    const getAICore = (): IAICoreEngine | undefined =>
      this.context?.getEngine<IAICoreEngine>('ai_core');

    const getNeural = (): IDeepNeuralIntelligenceEngine | undefined =>
      this.context?.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');

    this.intentionParser = new IntentionParser(getAICore, getNeural);
    this.contextAssembler = new ContextAssembler(getNeural);
    this.taskPlanner = new TaskPlanner();
    this.stateManager = new TaskStateManager();
    this.toolSelector = new ToolActionSelector();
    this.resultVerifier = new ResultVerifier();
    this.progressTracker = new TaskProgressTracker();
    this.confidenceEvaluator = new AgentConfidenceEvaluator();
    this.sessionManager = new AgentSessionManager();
    this.memoryHandoff = new AgentMemoryHandoff();
    this.failureRecovery = new FailureRecoveryEngine();
    this.auditLogger = new AgentAuditLogger();

    this.executionCoordinator = new ExecutionCoordinator(
      this.stateManager,
      this.intentionParser,
      this.contextAssembler,
      this.taskPlanner,
      this.toolSelector,
      this.resultVerifier,
      this.confidenceEvaluator,
      this.failureRecovery,
      this.auditLogger,
      (event) => this.context?.emitEvent(event)
    );

    // Seed default specialized agents
    if (this.specializedAgents.size === 0) {
      this.registerSpecializedAgent(new ResearcherSpecializedAgent());
      this.registerSpecializedAgent(new CodeEngineeringSpecializedAgent());
      this.registerSpecializedAgent(new SecurityGovernanceSpecializedAgent());
    }
  }

  private syncToLegacyPlan(task: AgentTaskState): void {
    const steps: AgentStep[] = task.plan.steps.map((s, idx) => ({
      stepNumber: s.stepNumber,
      thought: s.description,
      action: s.toolName,
      observation: s.expectedOutcome,
      status: task.stepStates[idx]?.status === 'COMPLETED' ? 'completed' : 'pending',
    }));

    const plan: AgentPlan = {
      goalId: task.taskId,
      steps,
      status: task.status === 'COMPLETED' ? 'completed' : 'executing',
      result: `Controlled lifecycle task "${task.intention.primaryGoal}" active in stage ${task.currentStage}.`,
    };

    this.plans.set(task.taskId, plan);
  }
}
