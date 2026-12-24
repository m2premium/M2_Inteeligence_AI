/**
 * M2 Intelligence AI - Google Gemini Model Adapter
 * Implements IModelAdapter for production Gemini models via the server-side proxy.
 * Maintains clean error boundaries and never silently substitutes mock answers when the provider fails.
 */

import type {
  AdapterConfigValidation,
  AgentToolStepTrace,
  GroundingSource,
  IModelAdapter,
  InferenceRequest,
  ModelAdapterMetadata,
  ModelAdapterResponse,
  ReasoningEngineProfile,
} from '../contracts/neural.js';
import { LocalNeuralSynthesizer } from '../neural/LocalNeuralSynthesizer.js';
import { SettingsManager } from '../settings/SettingsManager.js';
import { AccountManager } from '../auth/AccountManager.js';

export class AIProviderError extends Error {
  public readonly isAIProviderError = true;
  public readonly code: string;
  public readonly statusCode: number;
  public readonly retryable: boolean;
  public readonly partialText?: string;
  public readonly partialThought?: string;
  public readonly partialSources?: readonly GroundingSource[];
  public readonly modelId?: string;

  constructor(
    message: string,
    options: {
      code?: string;
      statusCode?: number;
      retryable?: boolean;
      partialText?: string;
      partialThought?: string;
      partialSources?: readonly GroundingSource[];
      modelId?: string;
    } = {}
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.code = options.code || 'AI_PROVIDER_ERROR';
    this.statusCode = options.statusCode || 502;
    this.retryable = options.retryable ?? true;
    this.partialText = options.partialText;
    this.partialThought = options.partialThought;
    this.partialSources = options.partialSources;
    this.modelId = options.modelId;
  }
}

export class GeminiModelAdapter implements IModelAdapter {
  public readonly metadata: ModelAdapterMetadata = {
    id: 'gemini-4-hydrogen',
    name: 'Google Gemini 4 Hydrogen',
    provider: 'google-gemini',
    version: '2.0.0',
    contextWindow: 1048576,
    isOfflineCapable: false,
    supportedModalities: ['text', 'code'],
    requiresApiKey: true,
    description:
      'Production multimodal frontier model provider adapted into M2 Intelligence AI Core architecture.',
  };

  private apiKey?: string;
  private apiBaseUrlOverride?: string;

  constructor(apiKey?: string, apiBaseUrlOverride?: string) {
    this.apiKey =
      apiKey ||
      (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : undefined);
    this.apiBaseUrlOverride = apiBaseUrlOverride;
  }

  public setApiKey(key: string): void {
    this.apiKey = key;
  }

  public setApiBaseUrl(baseUrl?: string): void {
    this.apiBaseUrlOverride = baseUrl;
  }

  private getApiBaseUrl(): string {
    if (this.apiBaseUrlOverride !== undefined) {
      return this.apiBaseUrlOverride.replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined') {
      return '';
    }
    if (typeof process !== 'undefined' && process.env?.M2_API_BASE_URL) {
      return process.env.M2_API_BASE_URL.replace(/\/+$/, '');
    }
    return 'http://127.0.0.1:3000';
  }

  public async isAvailable(): Promise<boolean> {
    if (typeof this.apiKey === 'string' && this.apiKey.trim().length > 0) {
      return true;
    }
    if (typeof fetch === 'function') {
      try {
        const res = await fetch(`${this.getApiBaseUrl()}/api/ai/status`, {
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Cache-Control': 'no-store',
          },
        });
        if (res.ok && !(res.headers.get('content-type') || '').toLowerCase().includes('text/html')) {
          const data = await res.json();
          return Boolean(data.operational || data.geminiLive);
        }
      } catch {
        return false;
      }
    }
    return false;
  }

  private isHtmlProxyResponse(res: Response, bodyText: string): boolean {
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/xhtml+xml')) {
      return true;
    }
    return /^\s*(?:<!doctype\s+html|<html\b|<head\b|<body\b)/i.test(bodyText || '');
  }

  private async warmupPreviewProxySession(baseUrl: string, signal?: AbortSignal): Promise<void> {
    try {
      await fetch(`${baseUrl}/api/ai/status?warmup=${Date.now()}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'Cache-Control': 'no-store',
          'X-Requested-With': 'XMLHttpRequest',
        },
        signal,
      });
    } catch {
      // Best-effort cookie/proxy warmup before fallback retry
    }
  }

  public validateConfiguration(): AdapterConfigValidation {
    const hasClientKey = Boolean(this.apiKey && this.apiKey.trim().length > 0);
    return {
      valid: true,
      missingSecrets: hasClientKey ? [] : [],
      warnings: hasClientKey
        ? []
        : ['Remote Gemini inference uses server-side GEMINI_API_KEY proxy configuration.'],
      isReadyForInference: true,
    };
  }

  private async waitAbortAware(ms: number, signal?: AbortSignal): Promise<void> {
    if (ms <= 0 || signal?.aborted) return;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new AIProviderError('Request was cancelled.', {
          code: 'AI_ABORTED',
          statusCode: 499,
          retryable: false,
        }));
      };
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  public async executeInference(request: InferenceRequest): Promise<ModelAdapterResponse> {
    const MAX_RECOVERABLE_RETRIES = 2;
    const NON_RETRYABLE_CODES = new Set([
      'AI_ABORTED',
      'AI_AUTH_ERROR',
      'AI_INVALID_REQUEST',
      'AI_NOT_CONFIGURED',
      'AI_NETWORK_UNAVAILABLE',
    ]);

    let lastError: unknown = null;

    for (let attempt = 0; attempt <= MAX_RECOVERABLE_RETRIES; attempt++) {
      if (request.abortSignal?.aborted) {
        throw new AIProviderError('Request was cancelled.', {
          code: 'AI_ABORTED',
          statusCode: 499,
          retryable: false,
        });
      }

      try {
        return await this.executeSingleAttempt(request);
      } catch (err: any) {
        lastError = err;
        const aiErr = err instanceof AIProviderError || err?.isAIProviderError ? err : null;
        const hasPartial = typeof aiErr?.partialText === 'string' && aiErr.partialText.trim().length > 0;
        const retryable = aiErr ? aiErr.retryable : true;
        const code = aiErr?.code || 'AI_PROVIDER_ERROR';

        if (
          request.abortSignal?.aborted ||
          hasPartial ||
          !retryable ||
          NON_RETRYABLE_CODES.has(code) ||
          attempt >= MAX_RECOVERABLE_RETRIES
        ) {
          throw err;
        }

        const baseDelay = code === 'AI_RATE_LIMITED' ? 800 : 400;
        const jitter = Math.floor(Math.random() * 150);
        const backoffMs = Math.min(2000, baseDelay * Math.pow(2, attempt) + jitter);
        await this.waitAbortAware(backoffMs, request.abortSignal);
      }
    }

    throw lastError;
  }

  private async executeSingleAttempt(request: InferenceRequest): Promise<ModelAdapterResponse> {
    const start = Date.now();
    const isExplicitlyOffline =
      typeof navigator !== 'undefined' && navigator.onLine === false;

    // Only execute local deterministic synthesis when browser is genuinely offline
    if (isExplicitlyOffline) {
      const offlineText = LocalNeuralSynthesizer.synthesize(request.prompt, request.history);
      if (request.onToken) {
        request.onToken(offlineText);
      }
      return {
        text: offlineText,
        modelId: 'm2-deterministic-local-v1',
        tokenUsage: {
          promptTokens: Math.ceil(request.prompt.length / 4),
          completionTokens: Math.ceil(offlineText.length / 4),
          totalTokens: Math.ceil((request.prompt.length + offlineText.length) / 4),
        },
        finishReason: 'stop',
        latencyMs: Math.max(1, Date.now() - start),
        confidenceScore: 0.9,
        rawMetadata: { executedOffline: true },
      };
    }

    if (typeof fetch !== 'function') {
      throw new AIProviderError('Network fetch API is unavailable to reach the AI provider.', {
        code: 'AI_NETWORK_UNAVAILABLE',
        statusCode: 503,
        retryable: false,
      });
    }

    const baseUrl = this.getApiBaseUrl();
    const controller = new AbortController();
    let timeoutId = setTimeout(() => controller.abort(), 95000);
    const resetClientIdleTimeout = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => controller.abort(), 65000);
    };
    const onExternalAbort = () => controller.abort();
    request.abortSignal?.addEventListener('abort', onExternalAbort, { once: true });

    const serializedAttachments = Array.isArray(request.attachments)
      ? request.attachments.map((att) => {
          const shouldSendBinary =
            att.modality === 'image' ||
            att.modality === 'voice_audio' ||
            att.modality === 'video' ||
            (att.modality === 'document' && att.mimeType === 'application/pdf');
          const hasBinary = shouldSendBinary && typeof att.rawBase64 === 'string' && att.rawBase64.length > 0;
          return {
            id: att.id,
            name: att.name,
            modality: att.modality,
            mimeType: att.mimeType,
            rawBase64: hasBinary ? att.rawBase64 : undefined,
            extractedText: hasBinary && att.extractedText
              ? att.extractedText.slice(0, 1500)
              : att.extractedText,
          };
        })
      : undefined;

    const activeSettings = SettingsManager.getInstance().getSettings();
    const activeProfile = AccountManager.getInstance().getProfile();
    const activePlugins = Array.isArray(request.activePlugins) ? request.activePlugins : undefined;
    const pluginWebGrounding = activePlugins ? activePlugins.includes('web_search') : undefined;
    const effectiveModelTier = request.thinkHarder
      ? 'deep_reasoning'
      : (request.modelTier ?? activeSettings.aiModelTier);
    const effectiveReasoningDepth = request.thinkHarder
      ? 'comprehensive'
      : (request.reasoningDepth ?? activeSettings.reasoningDepth);
    const effectiveWebGrounding =
      pluginWebGrounding !== undefined
        ? pluginWebGrounding
        : (request.enableWebGrounding ?? activeSettings.enableLiveWebGrounding);
    const effectiveAdaptiveLearning = request.enableAdaptiveLearning ?? activeSettings.continuousAdaptiveLearning;
    const effectiveUserEmail = request.userEmail ?? activeProfile.email;

    let fullThought = '';
    let fullText = '';
    let modelUsed = this.metadata.id;
    let collectedSources: GroundingSource[] = [];
    let collectedToolSteps: AgentToolStepTrace[] = [];
    let collectedReasoningProfile: ReasoningEngineProfile | undefined = undefined;

    const upsertToolStep = (step: AgentToolStepTrace) => {
      const idx = collectedToolSteps.findIndex((s) => s.id === step.id);
      if (idx >= 0) {
        collectedToolSteps = collectedToolSteps.map((s, i) => (i === idx ? step : s));
      } else {
        collectedToolSteps = [...collectedToolSteps, step];
      }
    };

    try {
      const enableAgenticTools =
        request.enableAgenticTools !== undefined
          ? request.enableAgenticTools
          : activePlugins
          ? activePlugins.includes('agentic_tools') ||
            activePlugins.includes('reasoning_engine') ||
            activePlugins.includes('build_compiler') ||
            activePlugins.includes('debugger_autofix')
          : true;
      const effectiveThinkHarder =
        Boolean(request.thinkHarder) || Boolean(activePlugins?.includes('reasoning_engine'));
      const requestPayload = {
        prompt: request.prompt,
        history: request.history,
        sharedChatMemory: request.sharedChatMemory,
        systemInstruction: request.systemInstruction,
        attachments: serializedAttachments,
        voiceMode: request.voiceMode,
        thinkHarder: effectiveThinkHarder,
        activePlugins,
        modelTier: effectiveModelTier,
        reasoningDepth: effectiveReasoningDepth,
        enableWebGrounding: effectiveWebGrounding,
        enableAdaptiveLearning: effectiveAdaptiveLearning,
        enableAgenticTools,
        userEmail: effectiveUserEmail,
        assistantGender: activeSettings.assistantGender || 'female',
      };

      let shouldFallbackToGenerate = false;
      let sawProxyHtmlResponse = false;
      let streamTimeoutFallbackPayload = false;
      let deferredStreamError: AIProviderError | null = null;
      let tokenUsage = {
        promptTokens: Math.ceil(request.prompt.length / 4),
        completionTokens: 0,
        totalTokens: Math.ceil(request.prompt.length / 4),
      };

      if (request.onToken || request.onStreamChunk) {
        const res = await fetch(`${baseUrl}/api/ai/stream`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream, application/json',
            'Cache-Control': 'no-store',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify(requestPayload),
          signal: controller.signal,
        });

        const processSseEventLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) return;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === '[DONE]') return;
          let evt: any;
          try {
            evt = JSON.parse(jsonStr);
          } catch {
            return;
          }

          if (evt.error) {
            const sseErr = new AIProviderError(String(evt.error), {
              code: evt.code || 'AI_STREAM_ERROR',
              statusCode: 502,
              retryable: evt.retryable ?? true,
            });
            const isRecoverablePreText =
              fullText.trim().length === 0 &&
              (sseErr.code === 'AI_TIMEOUT' ||
                sseErr.code === 'AI_PROVIDER_BUSY' ||
                sseErr.code === 'AI_RATE_LIMITED' ||
                sseErr.code === 'AI_EMPTY_RESPONSE');
            if (isRecoverablePreText) {
              deferredStreamError = sseErr;
              if (sseErr.code === 'AI_TIMEOUT') {
                streamTimeoutFallbackPayload = true;
              }
              return;
            }
            throw sseErr;
          }

          if (evt.reasoningProfile && typeof evt.reasoningProfile === 'object') {
            collectedReasoningProfile = evt.reasoningProfile as ReasoningEngineProfile;
          }

          if (evt.status === 'thinking' || evt.status === 'reasoning_engine_active' || evt.status === 'agentic_planning') {
            if (evt.modelId) modelUsed = evt.modelId;
            if (collectedReasoningProfile) {
              request.onStreamChunk?.({
                thought: fullThought || undefined,
                text: fullText,
                isThinking: true,
                modelId: modelUsed,
                toolSteps: collectedToolSteps.length > 0 ? collectedToolSteps : undefined,
                reasoningProfile: collectedReasoningProfile,
              });
            }
            return;
          }

          if (evt.toolStep && typeof evt.toolStep === 'object' && typeof evt.toolStep.toolName === 'string') {
            if (evt.modelId) modelUsed = evt.modelId;
            upsertToolStep(evt.toolStep as AgentToolStepTrace);
            request.onStreamChunk?.({
              thought: fullThought || undefined,
              text: fullText,
              isThinking: true,
              modelId: modelUsed,
              sources: collectedSources.length > 0 ? collectedSources : undefined,
              toolSteps: collectedToolSteps,
              reasoningProfile: collectedReasoningProfile,
            });
            return;
          }

          if (typeof evt.thoughtChunk === 'string' && evt.thoughtChunk.length > 0) {
            if (evt.modelId) modelUsed = evt.modelId;
            fullThought += evt.thoughtChunk;
            request.onStreamChunk?.({
              thought: fullThought,
              text: fullText,
              isThinking: true,
              modelId: modelUsed,
              toolSteps: collectedToolSteps.length > 0 ? collectedToolSteps : undefined,
              reasoningProfile: collectedReasoningProfile,
            });
          }

          if (typeof evt.chunk === 'string' && evt.chunk.length > 0) {
            if (evt.modelId) modelUsed = evt.modelId;
            fullText += evt.chunk;
            if (request.onStreamChunk) {
              request.onStreamChunk({
                thought: fullThought || undefined,
                text: fullText,
                isThinking: false,
                modelId: modelUsed,
                toolSteps: collectedToolSteps.length > 0 ? collectedToolSteps : undefined,
                reasoningProfile: collectedReasoningProfile,
              });
            } else {
              request.onToken?.(fullText);
            }
          }

          if (Array.isArray(evt.sources) && evt.sources.length > 0) {
            collectedSources = evt.sources.filter(
              (s: any): s is GroundingSource =>
                Boolean(s && typeof s.uri === 'string' && typeof s.title === 'string')
            );
            request.onStreamChunk?.({
              thought: fullThought || undefined,
              text: fullText,
              isThinking: false,
              modelId: modelUsed,
              sources: collectedSources,
              toolSteps: collectedToolSteps.length > 0 ? collectedToolSteps : undefined,
              reasoningProfile: collectedReasoningProfile,
            });
          }

          if (evt.done) {
            if (evt.modelId) modelUsed = evt.modelId;
            if (evt.tokenUsage) tokenUsage = evt.tokenUsage;
            if (Array.isArray(evt.toolSteps)) {
              for (const step of evt.toolSteps) {
                if (step && typeof step.toolName === 'string') {
                  upsertToolStep(step as AgentToolStepTrace);
                }
              }
            }
            if (evt.reasoningProfile && typeof evt.reasoningProfile === 'object') {
              collectedReasoningProfile = evt.reasoningProfile as ReasoningEngineProfile;
            }
          }
        };

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && contentType.includes('text/event-stream') && res.body) {
          resetClientIdleTimeout();
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            resetClientIdleTimeout();
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              processSseEventLine(line);
            }
          }

          if (buffer.trim()) {
            processSseEventLine(buffer);
          }

          if (fullText.trim().length > 0) {
            clearTimeout(timeoutId);
            return {
              text: fullText,
              thinkingContent: fullThought || undefined,
              sources: collectedSources.length > 0 ? collectedSources : undefined,
              toolSteps: collectedToolSteps.length > 0 ? collectedToolSteps : undefined,
              reasoningProfile: collectedReasoningProfile,
              modelId: modelUsed,
              tokenUsage,
              finishReason: 'stop',
              latencyMs: Date.now() - start,
              confidenceScore: 0.99,
              rawMetadata: { executedViaServerGeminiStream: true, sourcesCount: collectedSources.length },
            };
          }

          // Stream closed before emitting text chunks — fall back cleanly to /api/ai/generate
          shouldFallbackToGenerate = true;
          resetClientIdleTimeout();
        } else {

        // Non-SSE response from /api/ai/stream: handle header-rewritten SSE, JSON payload, or HTTP 200 proxy HTML -> /api/ai/generate fallback
        const rawStreamBody = await res.text().catch(() => '');

        if (res.ok && /(?:^|\n)data:\s*\{/.test(rawStreamBody)) {
          for (const line of rawStreamBody.split('\n')) {
            await processSseEventLine(line);
          }
          clearTimeout(timeoutId);
          if (fullText.trim().length > 0) {
            return {
              text: fullText,
              thinkingContent: fullThought || undefined,
              sources: collectedSources.length > 0 ? collectedSources : undefined,
              toolSteps: collectedToolSteps.length > 0 ? collectedToolSteps : undefined,
              reasoningProfile: collectedReasoningProfile,
              modelId: modelUsed,
              tokenUsage,
              finishReason: 'stop',
              latencyMs: Date.now() - start,
              confidenceScore: 0.99,
              rawMetadata: { executedViaBufferedSseStream: true, sourcesCount: collectedSources.length },
            };
          }
        }

        let errPayload: any = null;
        try {
          errPayload = rawStreamBody ? JSON.parse(rawStreamBody) : null;
        } catch {
          errPayload = null;
        }

        if (res.ok && errPayload?.success && typeof errPayload.text === 'string' && errPayload.text.trim().length > 0) {
          clearTimeout(timeoutId);
          const sources = Array.isArray(errPayload.sources)
            ? errPayload.sources.filter(
                (s: any): s is GroundingSource =>
                  Boolean(s && typeof s.uri === 'string' && typeof s.title === 'string')
              )
            : [];
          request.onStreamChunk?.({
            text: errPayload.text,
            isThinking: false,
            modelId: errPayload.modelId || this.metadata.id,
            sources: sources.length > 0 ? sources : undefined,
          });
          request.onToken?.(errPayload.text);
          return {
            text: errPayload.text,
            sources: sources.length > 0 ? sources : undefined,
            modelId: errPayload.modelId || this.metadata.id,
            tokenUsage: errPayload.tokenUsage || {
              promptTokens: Math.ceil(request.prompt.length / 4),
              completionTokens: Math.ceil(errPayload.text.length / 4),
              totalTokens: Math.ceil((request.prompt.length + errPayload.text.length) / 4),
            },
            finishReason: 'stop',
            latencyMs: Date.now() - start,
            confidenceScore: 0.99,
            rawMetadata: { executedViaStreamJsonCompat: true },
          };
        }

        const streamReturnedHtml = this.isHtmlProxyResponse(res, rawStreamBody) || res.redirected;
        if (streamReturnedHtml) {
          sawProxyHtmlResponse = true;
        }

        if ((res.ok && !errPayload?.error) || streamReturnedHtml) {
          // Reverse proxy returned unexpected HTTP 200 HTML/empty/non-SSE body — fall back cleanly to /api/ai/generate
          shouldFallbackToGenerate = true;
          resetClientIdleTimeout();
        } else {
          clearTimeout(timeoutId);
          throw new AIProviderError(
            errPayload?.error ||
              `AI streaming service returned HTTP ${res.status}${res.statusText ? ` (${res.statusText})` : ''}.`,
            {
              code: errPayload?.code || 'AI_HTTP_ERROR',
              statusCode: res.status || 502,
              retryable: errPayload?.retryable ?? (res.status >= 500 || res.status === 200),
            }
          );
        }
        }
      }

      if (sawProxyHtmlResponse) {
        await this.warmupPreviewProxySession(baseUrl, controller.signal);
      } else if (deferredStreamError?.code === 'AI_PROVIDER_BUSY') {
        await new Promise((r) => setTimeout(r, 1200));
      }

      const callGenerateEndpoint = () =>
        fetch(`${baseUrl}/api/ai/generate`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'Cache-Control': 'no-store',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify(
            streamTimeoutFallbackPayload
              ? {
                  ...requestPayload,
                  thinkHarder: false,
                  modelTier: 'fast_flash',
                  reasoningDepth: 'balanced',
                }
              : requestPayload
          ),
          signal: controller.signal,
        });

      // Non-streaming path (/api/ai/generate) — also used as clean fallback when SSE is altered by a proxy
      let res = await callGenerateEndpoint();
      let rawGenText = await res.text().catch(() => '');

      if (this.isHtmlProxyResponse(res, rawGenText) || res.redirected) {
        // One-shot session warmup + retry in case the preview proxy refreshed its auth cookie on GET
        await this.warmupPreviewProxySession(baseUrl, controller.signal);
        resetClientIdleTimeout();
        res = await callGenerateEndpoint();
        rawGenText = await res.text().catch(() => '');
      }

      clearTimeout(timeoutId);

      let data: any = null;
      try {
        data = rawGenText ? JSON.parse(rawGenText) : null;
      } catch {
        data = null;
      }

      if (res.ok && data?.success && typeof data.text === 'string' && data.text.trim().length > 0) {
        const sources = Array.isArray(data.sources)
          ? data.sources.filter(
              (s: any): s is GroundingSource =>
                Boolean(s && typeof s.uri === 'string' && typeof s.title === 'string')
            )
          : undefined;
        const toolSteps = Array.isArray(data.toolSteps)
          ? (data.toolSteps as AgentToolStepTrace[])
          : undefined;
        const reasoningProfile =
          data.reasoningProfile && typeof data.reasoningProfile === 'object'
            ? (data.reasoningProfile as ReasoningEngineProfile)
            : undefined;
        if (shouldFallbackToGenerate) {
          request.onStreamChunk?.({
            thought: typeof data.thinkingContent === 'string' ? data.thinkingContent : undefined,
            text: data.text,
            isThinking: false,
            modelId: data.modelId || this.metadata.id,
            sources: sources && sources.length > 0 ? sources : undefined,
            toolSteps: toolSteps && toolSteps.length > 0 ? toolSteps : undefined,
            reasoningProfile,
          });
          request.onToken?.(data.text);
        }
        return {
          text: data.text,
          thinkingContent: typeof data.thinkingContent === 'string' ? data.thinkingContent : undefined,
          sources: sources && sources.length > 0 ? sources : undefined,
          toolSteps: toolSteps && toolSteps.length > 0 ? toolSteps : undefined,
          reasoningProfile,
          modelId: data.modelId || this.metadata.id,
          tokenUsage: data.tokenUsage || {
            promptTokens: Math.ceil(request.prompt.length / 4),
            completionTokens: Math.ceil(data.text.length / 4),
            totalTokens: Math.ceil((request.prompt.length + data.text.length) / 4),
          },
          finishReason: 'stop',
          latencyMs: Date.now() - start,
          confidenceScore: 0.99,
          rawMetadata: {
            executedViaServerGeminiProxy: true,
            recoveredFromNonSseHttp200: shouldFallbackToGenerate,
            sourcesCount: sources?.length || 0,
          },
        };
      }

      const looksLikeHtmlProxyResponse = this.isHtmlProxyResponse(res, rawGenText) || res.redirected;
      const isGoogleAuthRedirectHtml = /accounts\.google\.|signin|ServiceLogin/i.test(rawGenText);

      if (deferredStreamError) {
        throw deferredStreamError;
      }

      throw new AIProviderError(
        data?.error ||
          (looksLikeHtmlProxyResponse
            ? isGoogleAuthRedirectHtml
              ? 'Your AI Studio preview session needs to be refreshed. Reload the page once and tap Retry.'
              : 'The preview proxy returned an HTML page instead of an AI response. If you opened the Shared Preview link, open the active Development App preview or refresh the page and retry.'
            : res.ok
            ? 'The AI service returned an incomplete HTTP 200 response without answer text. Please retry.'
            : `AI service returned HTTP ${res.status}${res.statusText ? ` (${res.statusText})` : ''}.`),
        {
          code: data?.code || (looksLikeHtmlProxyResponse ? 'AI_PROXY_HTML_RESPONSE' : 'AI_HTTP_ERROR'),
          statusCode: res.status || 502,
          retryable: data?.retryable ?? (res.status >= 500 || res.status === 200),
        }
      );
    } catch (err: any) {
      clearTimeout(timeoutId);
      const partialSnapshot =
        fullText.trim().length > 0
          ? {
              partialText: fullText,
              partialThought: fullThought || undefined,
              partialSources: collectedSources.length > 0 ? collectedSources : undefined,
              modelId: modelUsed,
            }
          : {};

      if (err instanceof AIProviderError || err?.isAIProviderError) {
        if (partialSnapshot.partialText && !err.partialText) {
          throw new AIProviderError(err.message, {
            code: err.code,
            statusCode: err.statusCode,
            retryable: false,
            ...partialSnapshot,
          });
        }
        throw err;
      }
      if (request.abortSignal?.aborted) {
        throw new AIProviderError('Request was cancelled.', {
          code: 'AI_ABORTED',
          statusCode: 499,
          retryable: false,
          ...partialSnapshot,
        });
      }
      const isTimeout = err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('abort');
      throw new AIProviderError(
        partialSnapshot.partialText
          ? isTimeout
            ? 'The response stream timed out before finishing.'
            : 'The connection was interrupted while streaming the response.'
          : isTimeout
          ? 'The AI provider took too long to respond. Please try again.'
          : 'Unable to connect to the AI provider. Please check your connection and retry.',
        {
          code: isTimeout ? 'AI_TIMEOUT' : 'AI_NETWORK_ERROR',
          statusCode: isTimeout ? 504 : 503,
          retryable: !partialSnapshot.partialText,
          ...partialSnapshot,
        }
      );
    } finally {
      request.abortSignal?.removeEventListener('abort', onExternalAbort);
    }
  }
}
