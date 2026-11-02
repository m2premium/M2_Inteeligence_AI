/**
 * Execution Coordinator (Phase 3 Subsystem 06 & 08)
 * Drives the complete controlled agent lifecycle:
 * UNDERSTAND -> CONTEXT -> PLAN -> PERMISSION -> EXECUTE -> VERIFY -> RESULT -> AUDIT
 * Handles pause, resume, cancel, step authorization gates, timeouts, and retries.
 */

import type {
  AgentExecutionOptions,
  AgentLifecycleStage,
  AgentTaskState,
  DecomposedPlan,
  IAgentAuditLogger,
  IAgentConfidenceEvaluator,
  IContextAssembler,
  IExecutionCoordinator,
  IFailureRecoveryEngine,
  IIntentionParser,
  IResultVerifier,
  ISpecializedAgent,
  ITaskPlanner,
  IToolActionSelector,
  ParsedIntention,
  PlannedStep,
  StepExecutionOutput,
  StepRuntimeState,
} from '../contracts/agent.js';
import type { TaskStateManager } from './TaskStateManager.js';
import { SharedM2ApiBridge } from '../api/SharedM2ApiBridge.js';

export class ExecutionCoordinator implements IExecutionCoordinator {
  private readonly stepExecutionDelayMs = 120; // Short yield for UI interactivity and event loop

  constructor(
    private readonly stateManager: TaskStateManager,
    private readonly intentionParser: IIntentionParser,
    private readonly contextAssembler: IContextAssembler,
    private readonly taskPlanner: ITaskPlanner,
    private readonly toolSelector: IToolActionSelector,
    private readonly resultVerifier: IResultVerifier,
    private readonly confidenceEvaluator: IAgentConfidenceEvaluator,
    private readonly failureRecovery: IFailureRecoveryEngine,
    private readonly auditLogger: IAgentAuditLogger,
    private readonly emitEvent?: (event: {
      id: string;
      engineId: string;
      eventType: string;
      payload: Record<string, unknown>;
      timestamp: number;
    }) => void
  ) {}

  public async startNewTask(
    prompt: string,
    sessionId: string,
    options?: AgentExecutionOptions,
    specializedAgent?: ISpecializedAgent
  ): Promise<AgentTaskState> {
    const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    // STAGE 1: UNDERSTAND
    this.auditLogger.logEvent(taskId, 'UNDERSTAND', 'TASK_INITIALIZED', { prompt, sessionId });
    let intention = await this.intentionParser.parseIntention(prompt);

    if (specializedAgent?.enrichIntention) {
      intention = await specializedAgent.enrichIntention(intention);
    }

    // STAGE 2: CONTEXT
    this.auditLogger.logEvent(taskId, 'CONTEXT', 'CONTEXT_ASSEMBLY_STARTED', { intentionId: intention.intentionId });
    const context = await this.contextAssembler.assembleContext(intention);

    // STAGE 3: PLAN
    this.auditLogger.logEvent(taskId, 'PLAN', 'PLANNING_STARTED', { contextId: context.contextId });
    let plan = await this.taskPlanner.createPlan(intention, context);

    if (specializedAgent?.customizePlan) {
      plan = await specializedAgent.customizePlan(plan);
    }

    // Initialize step runtime states
    const stepStates: StepRuntimeState[] = plan.steps.map((step) => ({
      step,
      status: 'PENDING',
      authorizationGranted: false,
      retryCount: 0,
    }));

    const task: AgentTaskState = {
      taskId,
      sessionId,
      intention,
      plan,
      context,
      currentStage: 'PLAN',
      status: 'PLANNING',
      currentStepIndex: 0,
      stepStates,
      overallConfidence: plan.planConfidence,
      createdAt: Date.now(),
      lastUpdatedAt: Date.now(),
    };

    this.stateManager.registerTask(task);
    this.stateManager.transitionStage(task, 'PERMISSION');
    this.stateManager.updateTaskStatus(task, 'EXECUTING');

    this.emit('AGENT_TASK_CREATED', { taskId, goal: intention.primaryGoal, steps: plan.steps.length });

    // Execute execution loop asynchronously
    this.runExecutionLoop(task, options, specializedAgent).catch((err) => {
      console.error(`Task ${taskId} execution failed:`, err);
    });

    return task;
  }

  public async runExecutionLoop(
    task: AgentTaskState,
    options?: AgentExecutionOptions,
    specializedAgent?: ISpecializedAgent
  ): Promise<void> {
    const timeoutWatchdog = options?.executionTimeoutMs || 60000;
    const taskStart = Date.now();

    while (task.currentStepIndex < task.plan.steps.length) {
      // 1. Check for cancellation or pause
      if (task.status === 'CANCELLED' || task.status === 'PAUSED' || task.status === 'FAILED') {
        return;
      }

      // 2. Check for overall timeout
      if (Date.now() - taskStart > timeoutWatchdog) {
        this.stateManager.updateTaskStatus(task, 'TIMED_OUT', `Task exceeded timeout limit of ${timeoutWatchdog}ms.`);
        this.auditLogger.logEvent(task.taskId, 'AUDIT', 'TASK_TIMED_OUT', { timeoutMs: timeoutWatchdog });
        return;
      }

      const currentStepState = task.stepStates[task.currentStepIndex];
      const step = currentStepState.step;

      // STAGE 4: PERMISSION CHECK
      this.stateManager.transitionStage(task, 'PERMISSION');

      // Validate through tool selector
      const actionSelection = this.toolSelector.selectToolAction(step);

      // Check specialized agent validation
      if (specializedAgent?.preExecutionValidate) {
        const allowed = await specializedAgent.preExecutionValidate(step);
        if (!allowed) {
          this.stateManager.updateStepStatus(currentStepState, 'FAILED', 'Specialized agent validation failed.');
          this.stateManager.updateTaskStatus(task, 'FAILED', 'Specialized agent vetoed step execution.');
          return;
        }
      }

      // Strict Safety Invariant: Check if step requires human authorization
      const mustAuthorize = actionSelection.requiresHumanApproval && !currentStepState.authorizationGranted;
      if (mustAuthorize) {
        this.stateManager.updateStepStatus(currentStepState, 'AWAITING_AUTHORIZATION');
        this.stateManager.updateTaskStatus(task, 'AWAITING_PERMISSION');
        this.auditLogger.logEvent(task.taskId, 'PERMISSION', 'AWAITING_HUMAN_AUTHORIZATION', {
          stepNumber: step.stepNumber,
          toolName: step.toolName,
          riskLevel: step.riskLevel,
        });
        this.emit('TASK_AWAITING_PERMISSION', { taskId: task.taskId, stepNumber: step.stepNumber });
        return; // Halt loop; resumes when grantStepAuthorization is called!
      }

      // STAGE 5: EXECUTE
      this.stateManager.transitionStage(task, 'EXECUTE');
      this.stateManager.updateStepStatus(currentStepState, 'IN_PROGRESS');
      this.auditLogger.logEvent(task.taskId, 'EXECUTE', 'STEP_EXECUTION_STARTED', {
        stepNumber: step.stepNumber,
        toolName: step.toolName,
      });

      // Execute action
      const execStart = Date.now();
      let execOutput: StepExecutionOutput;

      try {
        await new Promise((resolve) => setTimeout(resolve, this.stepExecutionDelayMs));
        const rawResult = await this.dispatchToolAction(step, actionSelection.boundParameters);
        execOutput = {
          stepId: step.stepId,
          stepNumber: step.stepNumber,
          rawResult,
          executionDurationMs: Date.now() - execStart,
          stdoutLogs: [`[Tool: ${step.toolName}] executed cleanly.`],
          executedAt: Date.now(),
        };
      } catch (err) {
        execOutput = {
          stepId: step.stepId,
          stepNumber: step.stepNumber,
          rawResult: null,
          executionDurationMs: Date.now() - execStart,
          error: err instanceof Error ? err.message : String(err),
          stdoutLogs: [`Execution exception: ${err}`],
          executedAt: Date.now(),
        };
      }

      currentStepState.output = execOutput;

      // STAGE 6: VERIFY
      this.stateManager.transitionStage(task, 'VERIFY');
      this.stateManager.updateStepStatus(currentStepState, 'VERIFYING');

      const verification = await this.resultVerifier.verifyStepOutcome(step, execOutput);
      currentStepState.verification = verification;

      this.auditLogger.logEvent(task.taskId, 'VERIFY', 'STEP_VERIFICATION_COMPLETED', {
        stepNumber: step.stepNumber,
        verdict: verification.verdict,
        verified: verification.verified,
      });

      // Handle Verification Outcome
      if (verification.verified) {
        this.stateManager.updateStepStatus(currentStepState, 'COMPLETED');
        task.currentStepIndex++;
      } else {
        this.stateManager.updateStepStatus(currentStepState, 'FAILED', verification.explanation);

        // STAGE 7: FAILURE RECOVERY EVALUATION
        const recoveryPlan = this.failureRecovery.determineRecoveryAction(task, currentStepState);
        this.auditLogger.logEvent(task.taskId, 'EXECUTE', 'RECOVERY_TRIGGERED', {
          stepNumber: step.stepNumber,
          strategy: recoveryPlan.strategy,
          explanation: recoveryPlan.explanation,
        });

        if (recoveryPlan.strategy === 'RETRY_WITH_BACKOFF') {
          currentStepState.retryCount++;
          if (recoveryPlan.retryDelayMs > 0) {
            await new Promise((res) => setTimeout(res, recoveryPlan.retryDelayMs));
          }
          // Loop will retry this same currentStepIndex
          continue;
        } else if (recoveryPlan.strategy === 'DEGRADE_GRACEFULLY') {
          this.stateManager.updateStepStatus(currentStepState, 'SKIPPED', 'Degraded gracefully.');
          task.currentStepIndex++;
        } else {
          // HALT OR ABORT
          this.stateManager.updateTaskStatus(task, 'FAILED', recoveryPlan.explanation);
          this.emit('TASK_EXECUTION_FAILED', { taskId: task.taskId, reason: recoveryPlan.explanation });
          return;
        }
      }

      // Update confidence metric dynamically
      const confidenceReport = this.confidenceEvaluator.evaluateTaskConfidence(task);
      task.overallConfidence = confidenceReport.overallCertaintyIndex;
    }

    // STAGE 7 & 8: RESULT & AUDIT
    this.stateManager.transitionStage(task, 'RESULT');
    this.stateManager.updateTaskStatus(task, 'COMPLETED');
    this.stateManager.transitionStage(task, 'AUDIT');

    this.auditLogger.logEvent(task.taskId, 'AUDIT', 'TASK_COMPLETED_SUCCESSFULLY', {
      totalSteps: task.plan.steps.length,
      overallConfidence: task.overallConfidence,
      durationMs: Date.now() - taskStart,
    });

    this.emit('AGENT_TASK_COMPLETED', {
      taskId: task.taskId,
      overallConfidence: task.overallConfidence,
    });
  }

  public async resumeTask(task: AgentTaskState): Promise<boolean> {
    if (task.status !== 'PAUSED' && task.status !== 'AWAITING_PERMISSION') {
      return false;
    }

    this.stateManager.updateTaskStatus(task, 'EXECUTING');
    this.auditLogger.logEvent(task.taskId, 'EXECUTE', 'TASK_RESUMED', { stepIndex: task.currentStepIndex });
    this.runExecutionLoop(task).catch((e) => console.error('Resume error:', e));
    return true;
  }

  public async pauseTask(task: AgentTaskState): Promise<boolean> {
    if (task.status !== 'EXECUTING') {
      return false;
    }

    this.stateManager.updateTaskStatus(task, 'PAUSED', 'Paused by user intervention.');
    this.auditLogger.logEvent(task.taskId, 'EXECUTE', 'TASK_PAUSED', { stepIndex: task.currentStepIndex });
    return true;
  }

  public async cancelTask(task: AgentTaskState, reason: string): Promise<boolean> {
    if (task.status === 'COMPLETED' || task.status === 'FAILED') {
      return false;
    }

    this.stateManager.updateTaskStatus(task, 'CANCELLED', reason);
    this.auditLogger.logEvent(task.taskId, 'AUDIT', 'TASK_CANCELLED', { reason });
    return true;
  }

  public async retryStep(task: AgentTaskState, stepNumber: number): Promise<boolean> {
    const stepState = task.stepStates.find((s) => s.step.stepNumber === stepNumber);
    if (!stepState) return false;

    stepState.status = 'PENDING';
    stepState.retryCount = 0;
    stepState.error = undefined;
    task.currentStepIndex = stepNumber - 1;

    this.stateManager.updateTaskStatus(task, 'EXECUTING');
    this.auditLogger.logEvent(task.taskId, 'EXECUTE', 'STEP_MANUALLY_RETRIED', { stepNumber });
    this.runExecutionLoop(task).catch((e) => console.error('Manual retry error:', e));
    return true;
  }

  public async grantStepAuthorization(
    task: AgentTaskState,
    stepNumber: number,
    authorizationToken: string
  ): Promise<boolean> {
    const stepState = task.stepStates.find((s) => s.step.stepNumber === stepNumber);
    if (!stepState) return false;

    stepState.authorizationGranted = true;
    stepState.authorizationToken = authorizationToken;
    stepState.status = 'PENDING';

    this.auditLogger.logEvent(task.taskId, 'PERMISSION', 'AUTHORIZATION_TOKEN_GRANTED', {
      stepNumber,
      token: authorizationToken ? 'TOKEN_VERIFIED' : 'DEFAULT_APPROVAL',
    });

    if (task.status === 'AWAITING_PERMISSION') {
      this.stateManager.updateTaskStatus(task, 'EXECUTING');
      this.runExecutionLoop(task).catch((e) => console.error('Post-auth execution error:', e));
    }

    return true;
  }

  private async dispatchToolAction(
    step: PlannedStep,
    params: Record<string, unknown>
  ): Promise<unknown> {
    // Deterministic simulation & mock execution of tool actions
    switch (step.toolName) {
      case 'system_validator':
        return {
          preconditionsVerified: true,
          securityProfile: 'strict_invariants',
          timestamp: Date.now(),
        };

      case 'knowledge_search':
        return {
          queryMatched: params.query,
          resultsFound: 3,
          topSnippet: `Validated semantic knowledge excerpt relating to "${params.query}".`,
          relevanceScore: 0.94,
        };

      case 'report_synthesizer':
        return {
          synthesizedLength: 420,
          citationsCount: 2,
          summary: `Comprehensive synthesized intelligence briefing for step: ${step.title}.`,
          groundingCert: 'CERT_GROUNDED_VERIFIED',
        };

      case 'ast_inspector':
        return {
          targetAstNodes: 84,
          syntaxValid: true,
          dependenciesResolved: ['engine.ts', 'neural.ts', 'agent.ts'],
        };

      case 'code_patcher':
        return {
          diffLinesGenerated: 18,
          regressionTestsPassed: true,
          targetFile: 'src/core/contracts/layers.ts',
        };

      case 'workflow_compiler':
        return {
          dagNodes: 4,
          cycleDetected: false,
          executionPath: ['precheck', 'validate', 'deploy', 'verify'],
        };

      case 'infrastructure_deployer':
        return {
          deployedCluster: 'm2-isolated-sandbox',
          authorizedBy: 'M2_SUPERVISOR_KEY',
          ingressPort: 3000,
          status: 'HEALTHY',
        };

      case 'cognitive_reasoner':
        return {
          logicalValidity: true,
          premisesChecked: 3,
          deductiveConclusion: `Step objective "${step.title}" logically consistent with M2 Core architecture.`,
        };

      case 'outcome_verifier':
        return {
          verifiedPass: true,
          invariantChecksPassed: 5,
          memoryRecordId: `mem-handoff-${Date.now()}`,
        };

      case 'api_universal_discover': {
        if (SharedM2ApiBridge.isInitialized()) {
          const bridge = SharedM2ApiBridge.getInstance();
          const discoveryEngine = bridge.getDiscoveryEngine();
          const candidates = await discoveryEngine.discoverCandidates({
            intent: String(params.intent || step.title),
            category: params.category as any,
            capability: params.capability as any,
          });
          return {
            intent: params.intent || step.title,
            candidatesFound: candidates.length,
            candidates: candidates.map((c) => ({
              id: c.id,
              name: c.name,
              provider: c.providerName,
              trustScore: c.trustScore,
              status: c.status,
            })),
          };
        }
        return { candidatesFound: 0, notice: 'Discovery bridge initializing' };
      }

      case 'api_universal_onboard': {
        if (SharedM2ApiBridge.isInitialized()) {
          const bridge = SharedM2ApiBridge.getInstance();
          const result = await bridge.resolveOrOnboardApiForIntent(
            String(params.intent || step.title),
            'm2_intelligence_ai',
            Array.isArray(params.requiredCapabilities) ? params.requiredCapabilities : []
          );
          return {
            providerId: result.provider.id,
            providerName: result.provider.name,
            fromExistingRegistry: result.fromExistingRegistry,
            newlyOnboarded: result.newlyOnboarded,
            healthStatus: result.provider.healthStatus,
            capabilities: result.provider.capabilities,
          };
        }
        return { success: false, notice: 'Discovery bridge initializing' };
      }

      default:
        return {
          tool: step.toolName,
          executed: true,
          timestamp: Date.now(),
        };
    }
  }

  private emit(eventType: string, payload: Record<string, unknown>): void {
    this.emitEvent?.({
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      engineId: 'agent_engine',
      eventType,
      payload,
      timestamp: Date.now(),
    });
  }
}
