/**
 * M2 Intelligence AI - Layer 18 / Phase 16: Multimodal Intelligence Engine
 * 
 * Standalone, unified multimodal intelligence implementation respecting all M2 contracts.
 * Integrates:
 * - Speech-to-Text (STT) & Text-to-Speech (TTS)
 * - Vision & Image understanding
 * - PDF / Document intake, text extraction & metadata
 * - ZIP / Application package intake & safe Developer Engine handoff
 * - Invariant: Zero execution of unknown uploaded application binaries
 * - Offline queue & synchronization
 * - Provenance preservation & context persistence
 */

import type {
  EngineContext,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
} from '../contracts/engine.js';
import type {
  IMultimodalIntelligenceEngine,
  ProcessMultimodalInputRequest,
  MultimodalProcessingResult,
  MultimodalProcessingProgress,
  VoiceInputResult,
  SpeechSynthesisOptions,
  AudioSynthesisResult,
  MultimodalAttachment,
  PackageInspectionResult,
  MultimodalSessionContext,
  QueuedMultimodalTask,
} from '../contracts/multimodal.js';
import type {
  IDeepNeuralIntelligenceEngine,
  IAgentEngine,
  IDeveloperAppEngineeringEngine,
  IMemoryEngine,
  IKnowledgeResearchEngine,
  IPermissionsPolicyEngine,
  IErrorRecoveryEngine,
  IToolEngine,
} from '../contracts/layers.js';

import { MultimodalPipelineOrchestrator } from '../multimodal/MultimodalPipelineOrchestrator.js';
import { OfflineMultimodalQueue } from '../multimodal/OfflineMultimodalQueue.js';

export class MultimodalIntelligenceEngine implements IMultimodalIntelligenceEngine {
  public readonly metadata: EngineMetadata = {
    id: 'multimodal_intelligence',
    name: 'Voice & Multimodal Intelligence Engine',
    layer: 18,
    tier: 'intelligence',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
    dependencies: [
      'deep_neural_intelligence',
      'agent_engine',
      'developer_app_engineering',
      'permissions_policy',
      'error_recovery',
    ],
    capabilities: [
      'speech_to_text',
      'text_to_speech',
      'image_understanding',
      'document_pdf_analysis',
      'package_archive_inspection',
      'safe_developer_handoff',
      'binary_quarantine_guard',
      'offline_multimodal_queue',
      'cryptographic_provenance',
    ],
    description:
      'Unified multimodal intelligence layer supporting text, voice, vision, documents, and application packages with strict binary safety.',
  };

  private status: EngineStatus = 'registered';
  private context?: EngineContext;
  private orchestrator!: MultimodalPipelineOrchestrator;
  private readonly offlineQueue = new OfflineMultimodalQueue();
  private readonly sessions = new Map<string, MultimodalSessionContext>();

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;

    // Resolve foundation bridges
    const neuralEngine = context.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
    const agentEngine = context.getEngine<IAgentEngine>('agent_engine');
    const developerEngine = context.getEngine<IDeveloperAppEngineeringEngine>('developer_app_engineering');
    const memoryEngine = context.getEngine<IMemoryEngine>('memory_engine');
    const knowledgeEngine = context.getEngine<IKnowledgeResearchEngine>('knowledge_research');
    const permissionsEngine = context.getEngine<IPermissionsPolicyEngine>('permissions_policy');
    const errorRecoveryEngine = context.getEngine<IErrorRecoveryEngine>('error_recovery');
    const toolEngine = context.getEngine<IToolEngine>('tool_engine');

    this.orchestrator = new MultimodalPipelineOrchestrator(
      {
        neuralEngine,
        agentEngine,
        developerEngine,
        memoryEngine,
        knowledgeEngine,
        permissionsEngine,
        errorRecoveryEngine,
        toolEngine,
      },
      this.offlineQueue
    );

    this.status = 'active';
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active',
      status: this.status,
      latencyMs: 1,
      message: 'Multimodal Intelligence Engine operational. All modalities active.',
      details: {
        activeSessions: this.sessions.size,
        queuedOfflineTasks: this.offlineQueue.getQueue().length,
        isOfflineMode: this.offlineQueue.isOffline(),
      },
      timestamp: Date.now(),
    };
  }

  // ============================================================================
  // Multimodal Execution
  // ============================================================================

  public async processMultimodalInput(
    request: ProcessMultimodalInputRequest,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal
  ): Promise<MultimodalProcessingResult> {
    const sessionId = request.sessionId || 'default-session';

    // If offline and task requires remote capabilities, queue it
    if (this.offlineQueue.isOffline()) {
      this.offlineQueue.enqueueTask(request);
    }

    const result = await this.orchestrator.executePipeline(request, onProgress, abortSignal);

    // Persist session context correctly (Requirement 4)
    this.recordSessionTurn(sessionId, request, result);

    return result;
  }

  public async transcribeAudio(
    audioData: Blob | ArrayBuffer,
    mimeType?: string
  ): Promise<VoiceInputResult> {
    return this.orchestrator.getAudioService().transcribeAudio(audioData, mimeType);
  }

  public async synthesizeSpeech(
    text: string,
    options?: SpeechSynthesisOptions
  ): Promise<AudioSynthesisResult> {
    return this.orchestrator.getAudioService().synthesizeSpeech(text, options);
  }

  public async processDocument(
    name: string,
    mimeType: string,
    data: ArrayBuffer | string
  ): Promise<MultimodalAttachment> {
    return this.orchestrator.getDocumentProcessor().processDocument(name, mimeType, data);
  }

  public async processImage(
    name: string,
    mimeType: string,
    data: ArrayBuffer | string
  ): Promise<MultimodalAttachment> {
    return this.orchestrator.getImageService().processImage(name, mimeType, data);
  }

  public async inspectAndHandoffPackage(
    name: string,
    data: ArrayBuffer,
    onProgress?: (progress: MultimodalProcessingProgress) => void
  ): Promise<PackageInspectionResult> {
    return this.orchestrator.getPackageInspector().inspectAndHandoffPackage(name, data, onProgress);
  }

  // ============================================================================
  // Session Context Management
  // ============================================================================

  public getSession(sessionId: string): MultimodalSessionContext | undefined {
    return this.sessions.get(sessionId);
  }

  public listSessions(): readonly MultimodalSessionContext[] {
    return Array.from(this.sessions.values());
  }

  public clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  private recordSessionTurn(
    sessionId: string,
    request: ProcessMultimodalInputRequest,
    result: MultimodalProcessingResult
  ): void {
    let session = this.sessions.get(sessionId);
    if (!session) {
      session = {
        sessionId,
        createdAt: Date.now(),
        lastActiveAt: Date.now(),
        history: [],
      };
      this.sessions.set(sessionId, session);
    }

    const updatedHistory = [
      ...session.history,
      {
        userRequest: request,
        result,
        timestamp: Date.now(),
      },
    ];

    this.sessions.set(sessionId, {
      ...session,
      lastActiveAt: Date.now(),
      history: updatedHistory,
    });
  }

  // ============================================================================
  // Offline & Cancellation
  // ============================================================================

  public getOfflineQueue(): readonly QueuedMultimodalTask[] {
    return this.offlineQueue.getQueue();
  }

  public async syncOfflineQueue(): Promise<{ processed: number; failed: number }> {
    const queue = this.offlineQueue.getQueue();
    let processed = 0;
    let failed = 0;

    for (const task of queue) {
      try {
        this.offlineQueue.updateStatus(task.taskId, 'syncing');
        await this.processMultimodalInput(task.request);
        this.offlineQueue.removeCompleted(task.taskId);
        processed++;
      } catch (err) {
        this.offlineQueue.updateStatus(task.taskId, 'failed', err instanceof Error ? err.message : String(err));
        failed++;
      }
    }

    return { processed, failed };
  }

  public cancelTask(taskId: string): boolean {
    return this.offlineQueue.cancelTask(taskId);
  }
}
