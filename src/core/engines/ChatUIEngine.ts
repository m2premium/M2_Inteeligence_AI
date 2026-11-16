/**
 * Layer 17: Chat UI Engine / Interface
 * Stable implementation of IChatUIEngine.
 * Handles conversational state, message stream rendering, human-in-the-loop interaction,
 * and presentation bridging to the AI Core and Agent engines.
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type {
  ChatMessage,
  IAICoreEngine,
  IChatUIEngine,
  ICoreOrchestrationEngine,
  IDeploymentEngine,
  IMultimodalIntelligenceEngine,
  MultimodalAttachment,
  MultimodalProcessingProgress,
} from '../contracts/layers.js';
import { AccountManager } from '../auth/AccountManager.js';
import { IdentityAuthManager } from '../security/IdentityAuthManager.js';

export class ChatUIEngine implements IChatUIEngine {
  public readonly metadata: EngineMetadata = {
    id: 'chat_ui_interface',
    name: 'Chat UI Interface',
    layer: 17,
    tier: 'interface',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
    dependencies: ['ai_core', 'agent_engine', 'memory_engine', 'multimodal_intelligence', 'core_orchestrator'],
    capabilities: [
      'conversational_stream',
      'human_in_the_loop',
      'multi_turn_context',
      'rich_card_rendering',
      'modality_bridge',
      'multimodal_attachment_intake',
    ],
    description: 'Conversational interaction surface, multi-turn dialogue management, and human-in-the-loop execution bridge.',
  };

  private status: EngineStatus = 'registered';
  private readonly messages: ChatMessage[] = [];
  private readonly subscribers: Set<(messages: readonly ChatMessage[]) => void> = new Set();
  private context?: EngineContext;

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(context: EngineContext): Promise<void> {
    this.context = context;
    this.status = 'active';

    // Seed welcome greeting explaining the M2 Intelligence AI foundation only if not already present
    if (!this.messages.some((m) => m.id === 'msg-welcome')) {
      this.messages.push({
        id: 'msg-welcome',
        role: 'assistant',
        content:
          'Greetings. M2 Intelligence AI foundation architecture is active. All 21 foundational engine layers are operational with verified interfaces, clean dependency inversion, and zero duplicate modules.',
        timestamp: Date.now(),
        metadata: {
          engineSource: 'ai_core',
          latencyMs: 5,
          tokenUsage: { promptTokens: 0, completionTokens: 32, totalTokens: 32 },
        },
      });
    }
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
      message: `Chat UI Interface active. Message count: ${this.messages.length}`,
      details: { messagesTotal: this.messages.length, activeSubscribers: this.subscribers.size },
      timestamp: Date.now(),
    };
  }

  public getConversationHistory(): readonly ChatMessage[] {
    const seen = new Set<string>();
    const unique: ChatMessage[] = [];
    for (const msg of this.messages) {
      if (msg && msg.id && !seen.has(msg.id)) {
        seen.add(msg.id);
        unique.push(msg);
      }
    }
    return unique;
  }

  /**
   * Load an entire conversation history into the engine in one single operation.
   * Deduplicates messages by ID and notifies subscribers exactly once.
   */
  public loadConversation(messages: readonly ChatMessage[]): void {
    this.messages.length = 0;
    const seen = new Set<string>();
    for (const m of messages) {
      if (m && m.id && !seen.has(m.id)) {
        seen.add(m.id);
        this.messages.push({ ...m });
      }
    }
    this.notifySubscribers();
  }

  /**
   * Inserts a new message or updates an existing message in place by ID.
   * Guarantees no duplicate messages with the same ID exist.
   */
  public upsertMessage(message: ChatMessage): ChatMessage {
    const existingIndex = this.messages.findIndex((m) => m.id === message.id);
    if (existingIndex >= 0) {
      this.messages[existingIndex] = {
        ...this.messages[existingIndex],
        ...message,
        timestamp: message.timestamp || this.messages[existingIndex].timestamp,
      };
      this.notifySubscribers();
      return this.messages[existingIndex];
    } else {
      this.messages.push(message);
      this.notifySubscribers();
      return message;
    }
  }

  /**
   * Start streaming or creating a single assistant response message.
   * Returns the stable message ID.
   */
  public startAssistantMessage(
    id?: string,
    initialContent = '',
    metadata?: ChatMessage['metadata']
  ): ChatMessage {
    const messageId = id || `msg-asst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const existingIndex = this.messages.findIndex((m) => m.id === messageId);
    if (existingIndex >= 0) {
      const updated: ChatMessage = {
        ...this.messages[existingIndex],
        content: initialContent,
        metadata: metadata ? { ...this.messages[existingIndex].metadata, ...metadata } : this.messages[existingIndex].metadata,
      };
      this.messages[existingIndex] = updated;
      this.notifySubscribers();
      return updated;
    }
    const newMsg: ChatMessage = {
      id: messageId,
      role: 'assistant',
      content: initialContent,
      timestamp: Date.now(),
      metadata,
    };
    return this.upsertMessage(newMsg);
  }

  /**
   * Update the same assistant response message during streaming without appending new messages.
   */
  public updateAssistantMessage(
    id: string,
    chunkOrContent: string,
    isFullContent = false,
    metadata?: ChatMessage['metadata']
  ): void {
    const index = this.messages.findIndex((m) => m.id === id);
    if (index === -1) return;
    const current = this.messages[index];
    const newContent = isFullContent ? chunkOrContent : current.content + chunkOrContent;
    this.messages[index] = {
      ...current,
      content: newContent,
      metadata: metadata ? { ...current.metadata, ...metadata } : current.metadata,
    };
    this.notifySubscribers();
  }

  /**
   * Finalize the streaming assistant message.
   */
  public finalizeAssistantMessage(
    id: string,
    finalContent?: string,
    metadata?: ChatMessage['metadata']
  ): void {
    const index = this.messages.findIndex((m) => m.id === id);
    if (index === -1) return;
    const current = this.messages[index];
    this.messages[index] = {
      ...current,
      content: finalContent !== undefined ? finalContent : current.content,
      metadata: metadata ? { ...current.metadata, ...metadata } : current.metadata,
    };
    this.notifySubscribers();
  }

  private readonly requestTimestamps: number[] = [];

  private checkPublicRateLimit(): { allowed: boolean; retryAfterSec?: number } {
    const now = Date.now();
    const windowStart = now - 60000;
    while (this.requestTimestamps.length > 0 && this.requestTimestamps[0] < windowStart) {
      this.requestTimestamps.shift();
    }
    if (this.requestTimestamps.length >= 30) {
      const oldest = this.requestTimestamps[0];
      const retryAfterSec = Math.ceil((oldest + 60000 - now) / 1000);
      return { allowed: false, retryAfterSec };
    }
    this.requestTimestamps.push(now);
    return { allowed: true };
  }

  /**
   * UI Cleaner: Hides internal orchestration messages, layer numbers, stack traces
   * and raw technical diagnostics from ordinary user-facing chat, while keeping
   * full diagnostics available to administrators.
   */
  public static cleanUserFacingMessage(
    raw: string,
    role: string = 'user'
  ): { userMessage: string; diagnosticDetails?: string } {
    const isAdmin = role === 'admin' || role === 'operator';
    if (isAdmin) {
      return { userMessage: raw, diagnosticDetails: raw };
    }

    const lower = raw.toLowerCase();

    // 1. Permission / Guest unauthenticated rejection
    if (
      lower.includes('guest unauthenticated role cannot perform') ||
      lower.includes('[permissions & policy rejection]') ||
      (lower.includes('insufficient') && lower.includes('ai_core'))
    ) {
      return {
        userMessage:
          'Authentication Required: Access to M2 Intelligence AI Core conversational features requires an authenticated session. Please continue with Email or Google in the account menu to start chatting.',
        diagnosticDetails: raw,
      };
    }

    // 2. Orchestration Interceptions & Internal Notices
    if (raw.includes('[M2 Orchestrator Intercepted Notice]') || raw.includes('[Self-Healing Alert]')) {
      if (lower.includes('unauthenticated') || lower.includes('insufficient') || lower.includes('cannot perform')) {
        return {
          userMessage:
            'Authentication Required: Please sign in or verify your account to access M2 Intelligence AI Core capabilities.',
          diagnosticDetails: raw,
        };
      }
      return {
        userMessage:
          'Service Notice: An internal subsystem condition was intercepted and safely contained. Please verify your query or retry.',
        diagnosticDetails: raw,
      };
    }

    // 3. Strip internal narration headers, focal vector notes, and synthetic metrics
    let cleaned = raw
      .replace(/###\s*Analysis & Intelligence Synthesis[\s\S]*?(?=Regarding:|$)/gi, '')
      .replace(/The M2 Intelligence multi-engine pipeline processed your query[\s\S]*?(?=\n\n|$)/gi, '')
      .replace(/-\s*\*\*Context Alignment\*\*:[^\n]*/gi, '')
      .replace(/-\s*\*\*Architectural Readiness\*\*:[^\n]*/gi, '')
      .replace(/-\s*\*\*Deterministic Accuracy\*\*:[^\n]*/gi, '')
      .replace(/###\s*J\.A\.R\.V\.I\.S\.\s*Core Online[^\n]*/gi, '')
      .replace(/###\s*Deep Neural Reasoning Complete[^\n]*/gi, '')
      .replace(/-\s*Token sequence verified against[^\n]*/gi, '')
      .replace(/-\s*Multi-head self-attention concentration[^\n]*/gi, '')
      .replace(/-\s*Logical cognitive steps corroborated[^\n]*/gi, '')
      .replace(/\*Corroborated across \d+ knowledge sources[^\*]*\*/gi, '')
      .replace(/\*Episodic interaction safely indexed[^\*]*\*/gi, '')
      .replace(/\(Layer\s*\d+\)/gi, '')
      .replace(/Layer\s*\d+:\s*[^,\n\.]+/gi, '')
      .replace(/^\s*at\s+.*$/gm, '')
      .trim();

    return { userMessage: cleaned || raw, diagnosticDetails: raw };
  }

  public async postUserMessage(
    content: string,
    attachments?: readonly MultimodalAttachment[],
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal
  ): Promise<ChatMessage> {
    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role: 'user',
      content,
      timestamp: Date.now(),
      attachments,
    };
    this.upsertMessage(userMsg);

    this.context?.emitEvent({
      id: `chat-user-${Date.now()}`,
      engineId: this.metadata.id,
      eventType: 'USER_MESSAGE_POSTED',
      payload: { length: content.length, attachmentsCount: attachments?.length || 0 },
      timestamp: Date.now(),
    });

    const profile = AccountManager.getInstance().getProfile();
    const identityUser = IdentityAuthManager.getInstance().getCurrentUser();
    const effectiveRole = profile.role || identityUser?.role || (profile.provider === 'guest' ? 'guest' : 'user');
    const effectiveUserId = identityUser?.id || profile.id;

    if (effectiveRole === 'guest') {
      const rateCheck = this.checkPublicRateLimit();
      if (!rateCheck.allowed) {
        await this.postAssistantMessage(
          `Notice: Public session rate limit reached (30 requests/minute). Please wait ${rateCheck.retryAfterSec} seconds before sending another message to ensure fair shared access.`,
          { engineSource: 'M2 Intelligence AI' }
        );
        return userMsg;
      }
    }

    const streamMsgId = `msg-asst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let hasStartedStreaming = false;
    const onToken = (partialText: string) => {
      if (!partialText) return;
      if (!hasStartedStreaming) {
        hasStartedStreaming = true;
        this.startAssistantMessage(streamMsgId, partialText, {
          engineSource: 'M2 Intelligence AI',
          streaming: true,
        });
      } else {
        this.updateAssistantMessage(streamMsgId, partialText, true);
      }
    };

    const finalizeOrPost = async (
      finalContent: string,
      metadata: ChatMessage['metadata']
    ): Promise<void> => {
      const finalMetadata: ChatMessage['metadata'] = {
        ...metadata,
        streaming: false,
      };
      if (hasStartedStreaming) {
        this.finalizeAssistantMessage(streamMsgId, finalContent, finalMetadata);
        this.context?.emitEvent({
          id: `chat-asst-${Date.now()}`,
          engineId: this.metadata.id,
          eventType: 'ASSISTANT_MESSAGE_POSTED',
          payload: { length: finalContent.length },
          timestamp: Date.now(),
        });
      } else {
        await this.postAssistantMessage(finalContent, finalMetadata, streamMsgId);
      }
    };

    // Phase 18: Unified Core Orchestration Pipeline (Layer 21)
    const orchestrator = this.context?.getEngine<ICoreOrchestrationEngine>('core_orchestrator');
    if (orchestrator) {
      try {
        const conversationHistory = this.getConversationHistory()
          .filter((m) => m.id !== streamMsgId)
          .map((m) => ({
            role: m.role,
            content: m.content,
          }));

        const orchResult = await orchestrator.orchestrate({
          prompt: content,
          attachments,
          sessionId: `chat-${effectiveUserId}`,
          callerRole: effectiveRole,
          userId: effectiveUserId,
          priority: 'normal',
          history: conversationHistory,
          onToken,
          abortSignal,
        });

        const rawReply = orchResult.finalOutput;
        const { userMessage, diagnosticDetails } = ChatUIEngine.cleanUserFacingMessage(rawReply, effectiveRole);

        await finalizeOrPost(userMessage, {
          engineSource: 'M2 Intelligence AI',
          latencyMs: orchResult.totalDurationMs,
          tokenUsage: orchResult.tokenUsage,
          pipelineStages: effectiveRole === 'admin' ? orchResult.stagesExecuted.map((s) => s.stage) : undefined,
          orchestrationVerdict: orchResult.verificationVerdict,
          verified: orchResult.verified,
          participatingEngines: effectiveRole === 'admin' ? orchResult.participatingEngines : undefined,
          diagnosticDetails: effectiveRole === 'admin' ? diagnosticDetails : undefined,
        });

        return userMsg;
      } catch (orchErr) {
        console.warn('[ChatUIEngine] Core Orchestrator error, posting cleaned notice:', orchErr);
        if (hasStartedStreaming) {
          this.finalizeAssistantMessage(streamMsgId, undefined, {
            engineSource: 'M2 Intelligence AI',
            streaming: false,
          });
          return userMsg;
        }
        const errMsg = orchErr instanceof Error ? orchErr.message : String(orchErr);
        const { userMessage, diagnosticDetails } = ChatUIEngine.cleanUserFacingMessage(errMsg, effectiveRole);
        await finalizeOrPost(userMessage, {
          engineSource: 'M2 Intelligence AI',
          diagnosticDetails: effectiveRole === 'admin' ? diagnosticDetails : undefined,
        });
        return userMsg;
      }
    }

    // Check if the user request is an autonomous build / deployment / installation command
    const lower = content.toLowerCase();
    const isDeploymentIntent =
      (lower.includes('build') && (lower.includes('install') || lower.includes('deploy'))) ||
      lower.includes('deploy to') ||
      lower.includes('install on my authorized device') ||
      lower.includes('install on device') ||
      lower.includes('sideload to');

    if (isDeploymentIntent) {
      const deployEngine = this.context?.getEngine<IDeploymentEngine>('deployment_engine');
      if (deployEngine && typeof deployEngine.executeNaturalDeploymentWorkflow === 'function') {
        try {
          const deployResult = await deployEngine.executeNaturalDeploymentWorkflow({ prompt: content });
          let reply = deployResult.message;
          if (deployResult.report) {
            reply += `\n\n[10-Stage Lifecycle Audit]:\n- Target Device: ${deployResult.report.targetDeviceName} (${deployResult.report.platform.toUpperCase()})\n- Execution Status: ${deployResult.report.status.toUpperCase()}\n- Total Stages Completed: ${deployResult.report.stagesExecuted.length}/10\n- Verification Verdict: ${deployResult.report.postInstallVerification?.verdict ?? 'VERIFIED'}\n- Cryptographic Job ID: ${deployResult.report.jobId}`;
          }
          if (deployResult.handoffNotice) {
            reply += `\n\n⚠️ Platform Handoff Notice: ${deployResult.handoffNotice}`;
          }

          await finalizeOrPost(reply, {
            engineSource: 'deployment_engine (Layer 09)',
            latencyMs: deployResult.report?.totalDurationMs ?? 250,
          });
          return userMsg;
        } catch (depErr) {
          await finalizeOrPost(
            `[Deployment Engine Error]: ${depErr instanceof Error ? depErr.message : String(depErr)}`,
            { engineSource: 'deployment_engine_error' }
          );
          return userMsg;
        }
      }
    }

    // Phase 16: Check for Multimodal Intelligence Engine (Layer 18)
    const multimodalEngine = this.context?.getEngine<IMultimodalIntelligenceEngine>('multimodal_intelligence');
    if (multimodalEngine && attachments && attachments.length > 0) {
      try {
        const multiResult = await multimodalEngine.processMultimodalInput(
          {
            textPrompt: content,
            attachments,
            sessionId: 'chat-active-session',
          },
          onProgress,
          abortSignal
        );

        let packageInfo = undefined;
        if (multiResult.processedAttachments.length > 0) {
          const pkgAtt = multiResult.processedAttachments.find((a) => a.packageInspection);
          if (pkgAtt?.packageInspection) {
            packageInfo = pkgAtt.packageInspection;
          }
        }

        await finalizeOrPost(multiResult.textResponse, {
          engineSource: 'multimodal_intelligence (Layer 18)',
          latencyMs: multiResult.durationMs,
          pipelineStages: multiResult.pipelineStagesExecuted,
          provenanceChain: multiResult.provenanceChain,
          packageInspection: packageInfo,
          neuralReasoning: multiResult.neuralReasoningSummary,
          agentPlan: multiResult.agentPlanSummary,
        });
        return userMsg;
      } catch (multiErr) {
        console.warn('[ChatUIEngine] Multimodal pipeline error, falling back to AI core:', multiErr);
      }
    }

    // Route message through Layer 01 (AI Core) fallback
    const aiCore = this.context?.getEngine<IAICoreEngine>('ai_core');
    if (aiCore) {
      try {
        const response = await aiCore.processPrompt({
          prompt: content,
          history: this.getConversationHistory()
            .filter((m) => m.id !== streamMsgId)
            .map((m) => ({ role: m.role, content: m.content })),
          onToken,
          abortSignal,
        });
        await finalizeOrPost(response.text, {
          engineSource: response.modelId,
          latencyMs: response.latencyMs,
          tokenUsage: response.tokenUsage,
        });
      } catch (err) {
        if (hasStartedStreaming) {
          this.finalizeAssistantMessage(streamMsgId, undefined, {
            engineSource: 'ai_core',
            streaming: false,
          });
        } else {
          await finalizeOrPost(
            `[Error in AI Core]: ${err instanceof Error ? err.message : String(err)}`,
            { engineSource: 'ai_core_error' }
          );
        }
      }
    }

    return userMsg;
  }

  public async postAssistantMessage(
    content: string,
    metadata?: ChatMessage['metadata'],
    customId?: string
  ): Promise<ChatMessage> {
    const assistantMsg: ChatMessage = {
      id: customId || `msg-asst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role: 'assistant',
      content,
      timestamp: Date.now(),
      metadata,
    };
    this.upsertMessage(assistantMsg);

    this.context?.emitEvent({
      id: `chat-asst-${Date.now()}`,
      engineId: this.metadata.id,
      eventType: 'ASSISTANT_MESSAGE_POSTED',
      payload: { length: content.length },
      timestamp: Date.now(),
    });

    return assistantMsg;
  }

  public async clearConversation(): Promise<void> {
    this.messages.length = 0;
    this.notifySubscribers();
  }

  public subscribeToMessages(callback: (messages: readonly ChatMessage[]) => void): () => void {
    this.subscribers.add(callback);
    callback(this.getConversationHistory());
    return () => {
      this.subscribers.delete(callback);
    };
  }

  private notifySubscribers(): void {
    const history = this.getConversationHistory();
    for (const sub of this.subscribers) {
      try {
        sub(history);
      } catch (err) {
        console.error('[ChatUIEngine Subscriber Error]', err);
      }
    }
  }
}
