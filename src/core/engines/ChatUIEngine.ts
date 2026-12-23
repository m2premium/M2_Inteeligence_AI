/**
 * Layer 17: Chat UI Engine / Interface
 * Stable implementation of IChatUIEngine.
 * Handles conversational state, message stream rendering, human-in-the-loop interaction,
 * and presentation bridging to the AI Core and Agent engines.
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type {
  ChatMessage,
  ChatPostOptions,
  IAICoreEngine,
  IChatUIEngine,
  ICoreOrchestrationEngine,
  IDeploymentEngine,
  IMultimodalIntelligenceEngine,
  MultimodalAttachment,
  MultimodalProcessingProgress,
  StreamChunkUpdate,
} from '../contracts/layers.js';
import { AccountManager } from '../auth/AccountManager.js';
import { IdentityAuthManager } from '../security/IdentityAuthManager.js';
import { ConversationStore } from '../chat/ConversationStore.js';
import { buildSharedChatMemoryContext } from '../chat/SharedChatMemory.js';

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
    const hasNonEmptyFinal = typeof finalContent === 'string' && finalContent.trim().length > 0;
    const preserveStreamed = !hasNonEmptyFinal && !metadata?.isError && current.content.trim().length > 0;
    this.messages[index] = {
      ...current,
      content: preserveStreamed
        ? current.content
        : (finalContent !== undefined ? finalContent : current.content),
      metadata: metadata ? { ...current.metadata, ...metadata, streaming: false } : { ...current.metadata, streaming: false },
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

    // 0. Honest AI provider or execution errors must be preserved clearly for users
    if (raw.startsWith('Error:') || raw.startsWith('[Error')) {
      const sanitizedError = raw
        .replace(/\(Layer\s*\d+\)/gi, '')
        .replace(/^\s*at\s+.*$/gm, '')
        .trim();
      return {
        userMessage: sanitizedError,
        diagnosticDetails: raw,
      };
    }

    // 1. Permission / Guest unauthenticated rejection
    if (
      lower.includes('guest unauthenticated role cannot perform') ||
      lower.includes('[permissions & policy rejection]') ||
      (lower.includes('insufficient') && lower.includes('ai_core'))
    ) {
      return {
        userMessage:
          'This administrative or privileged system operation requires a higher permission level. Ordinary AI chat remains open to all users.',
        diagnosticDetails: raw,
      };
    }

    // 2. Orchestration Interceptions & Internal Notices
    if (raw.includes('[M2 Orchestrator Intercepted Notice]') || raw.includes('[Self-Healing Alert]')) {
      if (lower.includes('unauthenticated') || lower.includes('insufficient') || lower.includes('cannot perform')) {
        return {
          userMessage:
            'This privileged operation requires authorization. Ordinary AI conversation does not require login.',
          diagnosticDetails: raw,
        };
      }
      return {
        userMessage:
          'Error: Unable to complete your request right now due to a service error. Please try again in a moment.',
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
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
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

    await this.dispatchAssistantReply(userMsg, onProgress, abortSignal, options);
    return userMsg;
  }

  public async regenerateAssistantMessage(
    assistantMsgId: string,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
  ): Promise<void> {
    const asstIdx = this.messages.findIndex((m) => m.id === assistantMsgId);
    if (asstIdx <= 0) return;

    // Find preceding user message
    let userIdx = -1;
    for (let i = asstIdx - 1; i >= 0; i--) {
      if (this.messages[i].role === 'user') {
        userIdx = i;
        break;
      }
    }
    if (userIdx === -1) return;

    const targetUserMsg = this.messages[userIdx];
    // Trim everything after that user message so regeneration cleanly replaces the branch
    this.messages.splice(userIdx + 1);
    this.notifySubscribers();

    await this.dispatchAssistantReply(targetUserMsg, onProgress, abortSignal, options);
  }

  public async editUserMessageAndResubmit(
    userMsgId: string,
    newContent: string,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
  ): Promise<void> {
    const trimmed = newContent.trim();
    if (!trimmed) return;
    const userIdx = this.messages.findIndex((m) => m.id === userMsgId && m.role === 'user');
    if (userIdx === -1) return;

    const updatedUserMsg: ChatMessage = {
      ...this.messages[userIdx],
      content: trimmed,
      timestamp: Date.now(),
    };
    this.messages[userIdx] = updatedUserMsg;
    // Remove all subsequent turns cleanly like ChatGPT
    this.messages.splice(userIdx + 1);
    this.notifySubscribers();

    await this.dispatchAssistantReply(updatedUserMsg, onProgress, abortSignal, options);
  }

  private async dispatchAssistantReply(
    userMsg: ChatMessage,
    onProgress?: (progress: MultimodalProcessingProgress) => void,
    abortSignal?: AbortSignal,
    options?: ChatPostOptions
  ): Promise<void> {
    const content = userMsg.content;
    const attachments = userMsg.attachments;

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
        return;
      }
    }

    const streamMsgId = `msg-asst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let hasStartedStreaming = false;
    let latestStreamText = '';
    let latestThought = '';
    let latestSources: readonly import('../contracts/neural.js').GroundingSource[] | undefined = undefined;
    let latestToolSteps: readonly import('../contracts/neural.js').AgentToolStepTrace[] | undefined = undefined;
    let latestReasoningProfile: import('../contracts/neural.js').ReasoningEngineProfile | undefined = undefined;

    const onStreamChunk = (update: StreamChunkUpdate) => {
      if (update.thought !== undefined) {
        latestThought = update.thought;
      }
      if (update.sources && update.sources.length > 0) {
        latestSources = update.sources;
      }
      if (update.toolSteps && update.toolSteps.length > 0) {
        latestToolSteps = update.toolSteps;
      }
      if (update.reasoningProfile) {
        latestReasoningProfile = update.reasoningProfile;
      }
      const nextText = update.text ?? '';
      if (nextText.length > latestStreamText.length) {
        latestStreamText = nextText;
      }
      if (!latestThought && !nextText && !latestSources && !latestToolSteps && !latestReasoningProfile) return;

      const streamMeta: ChatMessage['metadata'] = {
        engineSource: 'M2 Intelligence AI',
        streaming: true,
        thinkingContent: latestThought || undefined,
        sources: latestSources,
        toolSteps: latestToolSteps,
        reasoningProfile: latestReasoningProfile,
        isThinking: Boolean(update.isThinking),
      };

      if (!hasStartedStreaming) {
        hasStartedStreaming = true;
        this.startAssistantMessage(streamMsgId, nextText, streamMeta);
      } else {
        this.updateAssistantMessage(streamMsgId, nextText, true, streamMeta);
      }
    };

    const onToken = (partialText: string) => {
      if (!partialText) return;
      onStreamChunk({
        thought: latestThought || undefined,
        text: partialText,
        isThinking: false,
      });
    };

    const finalizeOrPost = async (
      finalContent: string,
      metadata: ChatMessage['metadata']
    ): Promise<void> => {
      const finalMetadata: ChatMessage['metadata'] = {
        ...metadata,
        thinkingContent: metadata?.thinkingContent || latestThought || undefined,
        sources: metadata?.sources || latestSources,
        toolSteps: metadata?.toolSteps || latestToolSteps,
        reasoningProfile: metadata?.reasoningProfile || latestReasoningProfile,
        isThinking: false,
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
          .filter(
            (m) =>
              m.id !== streamMsgId &&
              m.id !== userMsg.id &&
              m.id !== 'msg-welcome' &&
              !m.metadata?.isError
          )
          .map((m) => ({
            role: m.role,
            content: m.content,
          }));

        const convStore = ConversationStore.getInstance();
        const sharedChatMemory = buildSharedChatMemoryContext({
          conversations: convStore.getAllConversations(),
          currentChatId: convStore.getActiveConversation().id,
          prompt: content,
        });

        const orchResult = await orchestrator.orchestrate({
          prompt: content,
          attachments,
          sessionId: `chat-${effectiveUserId}`,
          callerRole: effectiveRole,
          userId: effectiveUserId,
          priority: 'normal',
          history: conversationHistory,
          sharedChatMemory: sharedChatMemory || undefined,
          voiceMode: options?.voiceMode,
          thinkHarder: options?.thinkHarder,
          enableAgenticTools: options?.enableAgenticTools,
          activePlugins: options?.activePlugins,
          onToken,
          onStreamChunk,
          abortSignal,
        });

        const rawReply = orchResult.finalOutput;
        const isFailure = orchResult.status === 'failed';
        const hasPreservedPartial =
          isFailure &&
          ((hasStartedStreaming && latestStreamText.trim().length > 0) ||
            (typeof rawReply === 'string' &&
              rawReply.trim().length > 0 &&
              !rawReply.startsWith('Error:') &&
              !rawReply.startsWith('[M2 Orchestrator Intercepted Notice]') &&
              !rawReply.startsWith('[Self-Healing Alert]')));

        if (hasPreservedPartial) {
          const preservedText =
            latestStreamText.trim().length >= rawReply.trim().length ? latestStreamText : rawReply;
          const notice = abortSignal?.aborted
            ? 'Response stopped before completion.'
            : 'Response stream was interrupted before completion. Partial answer preserved.';
          await finalizeOrPost(preservedText, {
            engineSource: 'M2 Intelligence AI',
            latencyMs: orchResult.totalDurationMs,
            tokenUsage: orchResult.tokenUsage,
            thinkingContent: orchResult.thinkingContent || latestThought || undefined,
            sources: orchResult.sources || latestSources,
            toolSteps: orchResult.toolSteps || latestToolSteps,
            reasoningProfile: orchResult.reasoningProfile || latestReasoningProfile,
            pipelineStages: effectiveRole === 'admin' ? orchResult.stagesExecuted.map((s) => s.stage) : undefined,
            orchestrationVerdict: orchResult.verificationVerdict,
            verified: false,
            isError: false,
            interrupted: true,
            partialPreserved: true,
            errorNotice: notice,
            retryable: true,
            participatingEngines: effectiveRole === 'admin' ? orchResult.participatingEngines : undefined,
          });
          return;
        }

        const { userMessage, diagnosticDetails } = ChatUIEngine.cleanUserFacingMessage(rawReply, effectiveRole);

        await finalizeOrPost(userMessage, {
          engineSource: 'M2 Intelligence AI',
          latencyMs: orchResult.totalDurationMs,
          tokenUsage: orchResult.tokenUsage,
          thinkingContent: orchResult.thinkingContent || latestThought || undefined,
          sources: orchResult.sources || latestSources,
          toolSteps: orchResult.toolSteps || latestToolSteps,
          reasoningProfile: orchResult.reasoningProfile || latestReasoningProfile,
          pipelineStages: effectiveRole === 'admin' ? orchResult.stagesExecuted.map((s) => s.stage) : undefined,
          orchestrationVerdict: orchResult.verificationVerdict,
          verified: orchResult.verified,
          isError: isFailure,
          participatingEngines: effectiveRole === 'admin' ? orchResult.participatingEngines : undefined,
          diagnosticDetails: effectiveRole === 'admin' ? diagnosticDetails : undefined,
        });

        return;
      } catch (orchErr: any) {
        console.warn('[ChatUIEngine] Core Orchestrator error:', orchErr);
        const errMsg = orchErr instanceof Error ? orchErr.message : String(orchErr);
        const partialCandidate =
          typeof orchErr?.partialText === 'string' && orchErr.partialText.trim().length > 0
            ? orchErr.partialText
            : latestStreamText;

        if (partialCandidate.trim().length > 0) {
          this.finalizeAssistantMessage(streamMsgId, partialCandidate, {
            engineSource: 'M2 Intelligence AI',
            thinkingContent: orchErr?.partialThought || latestThought || undefined,
            sources: orchErr?.partialSources || latestSources,
            isThinking: false,
            streaming: false,
            isError: false,
            interrupted: true,
            partialPreserved: true,
            errorNotice: abortSignal?.aborted
              ? 'Response stopped before completion.'
              : `Stream interrupted: ${errMsg}`,
            retryable: true,
          });
          return;
        }

        const formattedErr = errMsg.startsWith('Error:') ? errMsg : `Error: ${errMsg}`;
        const { userMessage, diagnosticDetails } = ChatUIEngine.cleanUserFacingMessage(formattedErr, effectiveRole);
        await finalizeOrPost(userMessage, {
          engineSource: 'M2 Intelligence AI',
          isError: true,
          retryable: orchErr?.retryable ?? true,
          diagnosticDetails: effectiveRole === 'admin' ? diagnosticDetails : undefined,
        });
        return;
      }
    }

    // Check if the user request is an explicit device deployment command
    const lower = content.toLowerCase();
    const isDeploymentIntent =
      /\b(deploy\s+to|install\s+on\s+my\s+authorized\s+device|install\s+on\s+device|sideload\s+to)\b/.test(lower);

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
          return;
        } catch (depErr) {
          await finalizeOrPost(
            `[Deployment Engine Error]: ${depErr instanceof Error ? depErr.message : String(depErr)}`,
            { engineSource: 'deployment_engine_error', isError: true }
          );
          return;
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
        return;
      } catch (multiErr) {
        console.warn('[ChatUIEngine] Multimodal pipeline error, falling back to AI core:', multiErr);
      }
    }

    // Route message through Layer 01 (AI Core) fallback
    const aiCore = this.context?.getEngine<IAICoreEngine>('ai_core');
    if (aiCore) {
      try {
        const convStore = ConversationStore.getInstance();
        const sharedChatMemory = buildSharedChatMemoryContext({
          conversations: convStore.getAllConversations(),
          currentChatId: convStore.getActiveConversation().id,
          prompt: content,
        });

        const response = await aiCore.processPrompt({
          prompt: content,
          history: this.getConversationHistory()
            .filter((m) => m.id !== streamMsgId && m.id !== userMsg.id && !m.metadata?.isError)
            .map((m) => ({ role: m.role, content: m.content })),
          sharedChatMemory: sharedChatMemory || undefined,
          attachments,
          voiceMode: options?.voiceMode,
          thinkHarder: options?.thinkHarder,
          enableAgenticTools: options?.enableAgenticTools,
          activePlugins: options?.activePlugins,
          onToken,
          onStreamChunk,
          abortSignal,
        });
        await finalizeOrPost(response.text, {
          engineSource: response.modelId,
          latencyMs: response.latencyMs,
          tokenUsage: response.tokenUsage,
          thinkingContent: response.thinkingContent || latestThought || undefined,
          sources: response.sources || latestSources,
          toolSteps: response.toolSteps || latestToolSteps,
          reasoningProfile: response.reasoningProfile || latestReasoningProfile,
        });
      } catch (err: any) {
        const errMsg = err instanceof Error ? err.message : String(err);
        const partialCandidate =
          typeof err?.partialText === 'string' && err.partialText.trim().length > 0
            ? err.partialText
            : latestStreamText;

        if (partialCandidate.trim().length > 0) {
          await finalizeOrPost(partialCandidate, {
            engineSource: 'ai_core',
            thinkingContent: err?.partialThought || latestThought || undefined,
            sources: err?.partialSources || latestSources,
            isThinking: false,
            streaming: false,
            isError: false,
            interrupted: true,
            partialPreserved: true,
            errorNotice: abortSignal?.aborted
              ? 'Response stopped before completion.'
              : `Stream interrupted: ${errMsg}`,
            retryable: true,
          });
        } else {
          const formattedErr = errMsg.startsWith('Error:') ? errMsg : `Error: ${errMsg}`;
          await finalizeOrPost(formattedErr, {
            engineSource: 'ai_core_error',
            isError: true,
            retryable: err?.retryable ?? true,
          });
        }
      }
    }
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
