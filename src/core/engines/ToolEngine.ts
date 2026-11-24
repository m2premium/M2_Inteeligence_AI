/**
 * Layer 06: Tool & Execution Engine (Phase 6)
 *
 * Implements the universal secure, modular execution architecture:
 * - Universal Tool Registry with rich capability metadata
 * - Standard Tool Adapter interface with independent post-execution verification
 * - Domain adapters: device, filesystem, web/search, database, code/dev, build, deployment, communication, automation
 * - Execution state manager, background queue, timeout, retry, cancellation
 * - Permissions & policy enforcement with user approval for high/critical actions
 * - Error classification, recovery hooks, audit logging, and offline detection
 * - Intelligent Core Flow: Request -> Understanding -> Neural Analysis -> Plan -> Selection -> Permission -> Execution -> Verification -> Result
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type {
  IBackgroundExecutionManager,
  IToolAdapter,
  IToolAgentBridge,
  IToolAuditLogger,
  IToolEngine,
  IToolMemoryBridge,
  IToolNeuralBridge,
  IToolPermissionsBridge,
  IUniversalToolRegistry,
  IntelligentExecutionReport,
  IntelligentToolRequest,
  ToolExecutionRecord,
} from '../contracts/tools.js';

import { UniversalToolRegistry } from '../tools/UniversalToolRegistry.js';
import { BackgroundExecutionManager } from '../tools/BackgroundExecutionManager.js';
import { ToolAuditLogger } from '../tools/ToolAuditLogger.js';
import { IntelligentToolPipeline } from '../tools/IntelligentToolPipeline.js';

// Domain Tool Adapters
import { DeviceDiagnosticsAdapter, SystemClockAdapter, VehicleCarControlAdapter } from '../tools/adapters/DeviceAdapters.js';
import { DocumentParserAdapter, FileReaderAdapter, FileWriterAdapter } from '../tools/adapters/FileDocumentAdapters.js';
import { UrlFetcherAdapter, WebSearchQueryAdapter } from '../tools/adapters/WebSearchAdapters.js';
import { KvStorageAdapter, SqlTableQueryAdapter } from '../tools/adapters/DatabaseStorageAdapters.js';
import { CodeComplexityAnalyzerAdapter, CodeSyntaxValidatorAdapter } from '../tools/adapters/CodeDevelopmentAdapters.js';
import { BundleSizeAnalyzerAdapter, PackageManifestInspectorAdapter } from '../tools/adapters/BuildPackageAdapters.js';
import { BlueGreenDeploymentTriggerAdapter, EnvironmentConfigValidatorAdapter } from '../tools/adapters/DeploymentAdapters.js';
import { PayloadSignerAdapter, WebhookDispatcherAdapter } from '../tools/adapters/CommunicationApiAdapters.js';
import { BatchOperationExecutorAdapter, SafeCalculatorAdapter } from '../tools/adapters/AutomationWorkflowAdapters.js';

// Engine types for bridges
import type { IDeepNeuralIntelligenceEngine, IPermissionsPolicyEngine } from '../contracts/layers.js';
import type { IMemoryEngine } from '../contracts/memory.js';
import { HumanityConstitutionEngine } from '../security/HumanityConstitutionEngine.js';
import { SupervisedAutonomyEngine } from '../security/SupervisedAutonomyEngine.js';

export class ToolEngine implements IToolEngine {
  public readonly metadata: EngineMetadata = {
    id: 'tool_engine',
    name: 'Tool & Execution Engine',
    layer: 6,
    tier: 'execution',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
    dependencies: ['permissions_policy', 'deep_neural_intelligence'],
    capabilities: [
      'universal_tool_registry',
      'schema_validation',
      'sandboxed_execution',
      'independent_verification',
      'audit_logging',
      'background_execution',
      'error_recovery',
      'offline_detection',
      'intelligent_core_flow',
    ],
    description: 'Universal modular execution engine with sandboxed adapters, background tasks, post-verification, and neural orchestration.',
  };

  private status: EngineStatus = 'registered';
  private context?: EngineContext;

  // Subsystems
  private readonly registry: UniversalToolRegistry;
  private readonly auditLogger: ToolAuditLogger;
  private readonly backgroundManager: BackgroundExecutionManager;
  private readonly intelligentPipeline: IntelligentToolPipeline;

  // Legacy tool wrapper store for Phase 1 compatibility
  private readonly legacyTools: Map<string, any> = new Map();

  constructor() {
    this.registry = new UniversalToolRegistry();
    this.auditLogger = new ToolAuditLogger();
    this.backgroundManager = new BackgroundExecutionManager(this.auditLogger);
    this.intelligentPipeline = new IntelligentToolPipeline(this.registry, this.backgroundManager);
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;
    this.status = 'active';

    // 1. Register Built-in Foundation Adapters across 10 Domains
    this.registry.registerAdapter(new SafeCalculatorAdapter());
    this.registry.registerAdapter(new SystemClockAdapter());
    this.registry.registerAdapter(new DeviceDiagnosticsAdapter());
    this.registry.registerAdapter(new VehicleCarControlAdapter());
    this.registry.registerAdapter(new FileReaderAdapter());
    this.registry.registerAdapter(new FileWriterAdapter());
    this.registry.registerAdapter(new DocumentParserAdapter());
    this.registry.registerAdapter(new WebSearchQueryAdapter());
    this.registry.registerAdapter(new UrlFetcherAdapter());
    this.registry.registerAdapter(new KvStorageAdapter());
    this.registry.registerAdapter(new SqlTableQueryAdapter());
    this.registry.registerAdapter(new CodeSyntaxValidatorAdapter());
    this.registry.registerAdapter(new CodeComplexityAnalyzerAdapter());
    this.registry.registerAdapter(new PackageManifestInspectorAdapter());
    this.registry.registerAdapter(new BundleSizeAnalyzerAdapter());
    this.registry.registerAdapter(new EnvironmentConfigValidatorAdapter());
    this.registry.registerAdapter(new BlueGreenDeploymentTriggerAdapter());
    this.registry.registerAdapter(new WebhookDispatcherAdapter());
    this.registry.registerAdapter(new PayloadSignerAdapter());
    this.registry.registerAdapter(new BatchOperationExecutorAdapter());

    // 2. Wire Sibling Engine Bridges
    const neuralEngine = context.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
    if (neuralEngine) {
      this.intelligentPipeline.setNeuralEngine(neuralEngine);
    }

    const permissionsEngine = context.getEngine<IPermissionsPolicyEngine>('permissions_policy');
    if (permissionsEngine) {
      this.intelligentPipeline.setPermissionsEngine(permissionsEngine);
      this.backgroundManager.setPermissionsEngine(permissionsEngine);
    }

    const memoryEngine = context.getEngine<IMemoryEngine>('memory_engine');
    if (memoryEngine) {
      this.intelligentPipeline.setMemoryEngine(memoryEngine);
    }

    // 3. Seed Legacy Compatibility Tools
    this.registerTool({
      name: 'system_clock',
      description: 'Returns the current ISO timestamp and local system time.',
      parameters: [],
      requiresAuthorization: false,
      execute: async () => ({
        timestamp: Date.now(),
        iso: new Date().toISOString(),
      }),
    });

    this.registerTool({
      name: 'calculate',
      description: 'Evaluates safe basic mathematical arithmetic expressions.',
      parameters: [
        { name: 'expression', type: 'string', description: 'Arithmetic expression', required: true },
      ],
      requiresAuthorization: false,
      execute: async (args) => {
        const adapter = this.registry.getAdapter('calculate');
        if (adapter) {
          const res = await adapter.execute(args, {
            executionId: `legacy-${Date.now()}`,
            callerId: 'legacy_invoke',
            isOnline: true,
          });
          return res.data;
        }
        return null;
      },
    });
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const adapterCount = this.registry.listAdapters().length;
    const taskCount = this.backgroundManager.listTasks().length;
    const auditStatus = this.auditLogger.verifyIntegrity();

    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active',
      status: this.status,
      latencyMs: 1,
      message: `Tool & Execution Engine operational with ${adapterCount} domain adapters and ${taskCount} executions tracked.`,
      details: {
        registeredAdapters: adapterCount,
        activeTasks: taskCount,
        auditLogsCount: auditStatus.count,
        auditChecksum: auditStatus.checksum,
        isOnline: this.isOnline(),
      },
      timestamp: Date.now(),
    };
  }

  // ============================================================================
  // Phase 1 Backward Compatibility
  // ============================================================================

  public registerTool(tool: {
    name: string;
    description: string;
    parameters: readonly { name: string; type: string; description: string; required: boolean }[];
    requiresAuthorization: boolean;
    execute: (args: Record<string, unknown>) => Promise<unknown>;
  }): void {
    this.legacyTools.set(tool.name, tool);
  }

  public getTools(): readonly {
    name: string;
    description: string;
    parameters: readonly { name: string; type: string; description: string; required: boolean }[];
    requiresAuthorization: boolean;
    execute: (args: Record<string, unknown>) => Promise<unknown>;
  }[] {
    return Array.from(this.legacyTools.values());
  }

  public async invokeTool(
    name: string,
    args: Record<string, unknown>
  ): Promise<{
    toolName: string;
    success: boolean;
    output: unknown;
    durationMs: number;
    error?: string;
  }> {
    const start = Date.now();
    const safety = HumanityConstitutionEngine.getInstance().evaluateToolExecution(name, args, 'user');
    if (!safety.allowed) {
      return {
        toolName: name,
        success: false,
        output: null,
        durationMs: Date.now() - start,
        error: safety.refusalMessage || `Tool '${name}' blocked by Humanity Constitution.`,
      };
    }

    SupervisedAutonomyEngine.getInstance().proposeAction({
      actionType: name === 'system_clock' || name === 'calculate' ? 'read_tool' : `tool_execute:${name}`,
      targetResource: name,
      requestedBy: 'tool_invoker',
      callerRole: 'user',
      previewSummary: `Invoke tool '${name}'`,
      autoExecuteLevel1: true,
    });

    // Check adapter registry first
    const adapter = this.registry.getAdapter(name);
    if (adapter) {
      const task = await this.backgroundManager.enqueueTask(adapter, args, 'legacy_invoker');
      return {
        toolName: name,
        success: task.status === 'completed',
        output: task.verifiedOutput || task.rawOutput || null,
        durationMs: Date.now() - start,
        error: task.error?.message,
      };
    }

    // Check legacy registry
    const legacy = this.legacyTools.get(name);
    if (!legacy) {
      return {
        toolName: name,
        success: false,
        output: null,
        durationMs: Date.now() - start,
        error: `Tool '${name}' not found in adapter or legacy registry.`,
      };
    }

    try {
      const output = await legacy.execute(args);
      return {
        toolName: name,
        success: true,
        output,
        durationMs: Date.now() - start,
      };
    } catch (err) {
      return {
        toolName: name,
        success: false,
        output: null,
        durationMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // ============================================================================
  // Phase 6 Advanced Subsystems Accessors
  // ============================================================================

  public getRegistry(): IUniversalToolRegistry {
    return this.registry;
  }

  public getBackgroundManager(): IBackgroundExecutionManager {
    return this.backgroundManager;
  }

  public getAuditLogger(): IToolAuditLogger {
    return this.auditLogger;
  }

  // ============================================================================
  // Phase 6 Intelligent Core Flow & Direct Invocation
  // ============================================================================

  public async executeIntelligent(request: IntelligentToolRequest): Promise<IntelligentExecutionReport> {
    return this.intelligentPipeline.executeIntelligent(request);
  }

  public async executeAdapter(
    toolId: string,
    params: Record<string, unknown>,
    callerId = 'direct_operator'
  ): Promise<ToolExecutionRecord> {
    const safety = HumanityConstitutionEngine.getInstance().evaluateToolExecution(toolId, params, 'operator');
    if (!safety.allowed) {
      throw new Error(safety.refusalMessage || `Adapter '${toolId}' blocked by Humanity Constitution.`);
    }
    const adapter = this.registry.getAdapter(toolId);
    if (!adapter) {
      throw new Error(`Tool adapter '${toolId}' is not registered in Universal Tool Registry.`);
    }
    return this.backgroundManager.enqueueTask(adapter, params, callerId);
  }

  // ============================================================================
  // Online / Offline Detection Control
  // ============================================================================

  public isOnline(): boolean {
    return this.backgroundManager.isOnline();
  }

  public setOnline(online: boolean): void {
    this.backgroundManager.setOnline(online);
    this.context?.emitEvent({
      id: `tool-net-${Date.now()}`,
      engineId: this.metadata.id,
      eventType: 'NETWORK_CONNECTIVITY_CHANGED',
      payload: { isOnline: online },
      timestamp: Date.now(),
    });
  }

  // ============================================================================
  // Engine Bridges
  // ============================================================================

  public getNeuralBridge(): IToolNeuralBridge {
    return {
      analyzeToolIntent: async (prompt: string, availableTools) => {
        const report = await this.intelligentPipeline.executeIntelligent({ userRequest: prompt });
        return {
          selectedToolName: report.plan.selectedToolId,
          confidence: report.plan.confidenceScore,
          extractedParameters: report.plan.parameters,
          rationale: report.plan.rationale,
        };
      },
    };
  }

  public getAgentBridge(): IToolAgentBridge {
    return {
      dispatchAgentStep: async (toolName: string, args: Record<string, unknown>) => {
        const adapter = this.registry.getAdapter(toolName);
        if (!adapter) {
          return { success: false, result: null, verified: false };
        }
        const record = await this.backgroundManager.enqueueTask(adapter, args, 'agent_engine_layer03');
        return {
          success: record.status === 'completed',
          result: record.verifiedOutput || record.rawOutput,
          verified: record.verification?.verified ?? false,
        };
      },
    };
  }

  public getMemoryBridge(): IToolMemoryBridge {
    return {
      recordExecutionOutcome: (toolName: string, success: boolean, durationMs: number, verified: boolean) => {
        this.context?.emitEvent({
          id: `tool-mem-${Date.now()}`,
          engineId: this.metadata.id,
          eventType: 'TOOL_EXECUTION_MEMORY_LOGGED',
          payload: { toolName, success, durationMs, verified },
          timestamp: Date.now(),
        });
      },
    };
  }

  public getPermissionsBridge(): IToolPermissionsBridge {
    return {
      checkToolPermission: (tool, callerId, context) => {
        const permissionsEngine = this.context?.getEngine<IPermissionsPolicyEngine>('permissions_policy');
        if (!permissionsEngine) {
          return {
            permitted: true,
            reason: 'Permissions policy engine not attached; default permit.',
            requiredUserApproval: tool.riskLevel === 'critical' || tool.riskLevel === 'high',
          };
        }
        const res = permissionsEngine.evaluate('tool:execute', tool.id, {
          riskLevel: tool.riskLevel,
          callerId,
          ...context,
        });
        return {
          permitted: res.permitted,
          reason: res.reason,
          requiredUserApproval: tool.riskLevel === 'critical' || tool.riskLevel === 'high',
          policyRuleId: res.matchedRuleId,
        };
      },
    };
  }
}
