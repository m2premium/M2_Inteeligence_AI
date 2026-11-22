/**
 * M2 Intelligence AI - Google Gemini Model Adapter
 * Implements IModelAdapter for production Gemini models via the server-side proxy.
 * Maintains clean error boundaries and never silently substitutes mock answers when the provider fails.
 */

import type {
  AdapterConfigValidation,
  GroundingSource,
  IModelAdapter,
  InferenceRequest,
  ModelAdapterMetadata,
  ModelAdapterResponse,
} from '../contracts/neural.js';
import { LocalNeuralSynthesizer } from '../neural/LocalNeuralSynthesizer.js';
import { SettingsManager } from '../settings/SettingsManager.js';
import { AccountManager } from '../auth/AccountManager.js';

export class AIProviderError extends Error {
  public readonly isAIProviderError = true;
  public readonly code: string;
  public readonly statusCode: number;
  public readonly retryable: boolean;

  constructor(
    message: string,
    options: { code?: string; statusCode?: number; retryable?: boolean } = {}
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.code = options.code || 'AI_PROVIDER_ERROR';
    this.statusCode = options.statusCode || 502;
    this.retryable = options.retryable ?? true;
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
        const res = await fetch(`${this.getApiBaseUrl()}/api/ai/status`);
        if (res.ok) {
          const data = await res.json();
          return Boolean(data.operational || data.geminiLive);
        }
      } catch {
        return false;
      }
    }
    return false;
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

  public async executeInference(request: InferenceRequest): Promise<ModelAdapterResponse> {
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
    let timeoutId = setTimeout(() => controller.abort(), 50000);
    const resetClientIdleTimeout = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => controller.abort(), 45000);
    };
    const onExternalAbort = () => controller.abort();
    request.abortSignal?.addEventListener('abort', onExternalAbort, { once: true });

    const serializedAttachments = Array.isArray(request.attachments)
      ? request.attachments.map((att) => ({
          id: att.id,
          name: att.name,
          modality: att.modality,
          mimeType: att.mimeType,
          rawBase64: att.modality === 'image' ? att.rawBase64 : undefined,
          extractedText: att.extractedText,
        }))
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

    try {
      if (request.onToken || request.onStreamChunk) {
        const res = await fetch(`${baseUrl}/api/ai/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: request.prompt,
            history: request.history,
            systemInstruction: request.systemInstruction,
            attachments: serializedAttachments,
            voiceMode: request.voiceMode,
            thinkHarder: Boolean(request.thinkHarder),
            activePlugins,
            modelTier: effectiveModelTier,
            reasoningDepth: effectiveReasoningDepth,
            enableWebGrounding: effectiveWebGrounding,
            enableAdaptiveLearning: effectiveAdaptiveLearning,
            userEmail: effectiveUserEmail,
            assistantGender: activeSettings.assistantGender || 'female',
          }),
          signal: controller.signal,
        });

        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('text/event-stream') && res.body) {
          resetClientIdleTimeout();
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let fullThought = '';
          let fullText = '';
          let modelUsed = this.metadata.id;
          let collectedSources: GroundingSource[] = [];
          let tokenUsage = {
            promptTokens: Math.ceil(request.prompt.length / 4),
            completionTokens: 0,
            totalTokens: Math.ceil(request.prompt.length / 4),
          };

          const emitSmoothly = async (
            delta: string,
            onStep: (piece: string) => void
          ) => {
            // In browser UI, break large multi-word chunks into small bit-by-bit pieces without lagging behind SSE
            if (typeof window !== 'undefined' && delta.length > 18) {
              const tokens = delta.match(/\S+\s*/g) || [delta];
              const groupSize = Math.max(1, Math.ceil(tokens.length / 6));
              for (let i = 0; i < tokens.length; i += groupSize) {
                if (controller.signal.aborted) break;
                const piece = tokens.slice(i, i + groupSize).join('');
                onStep(piece);
                if (i + groupSize < tokens.length) {
                  await new Promise((r) => setTimeout(r, 12));
                }
              }
              return;
            }
            onStep(delta);
          };

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            resetClientIdleTimeout();
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith('data:')) continue;
              const jsonStr = trimmed.slice(5).trim();
              if (!jsonStr) continue;
              let evt: any;
              try {
                evt = JSON.parse(jsonStr);
              } catch {
                continue;
              }

              if (evt.error) {
                throw new AIProviderError(String(evt.error), {
                  code: evt.code || 'AI_STREAM_ERROR',
                  statusCode: 502,
                  retryable: evt.retryable ?? true,
                });
              }

              if (typeof evt.thoughtChunk === 'string' && evt.thoughtChunk.length > 0) {
                if (evt.modelId) modelUsed = evt.modelId;
                await emitSmoothly(evt.thoughtChunk, (piece) => {
                  fullThought += piece;
                  request.onStreamChunk?.({
                    thought: fullThought,
                    text: fullText,
                    isThinking: true,
                    modelId: modelUsed,
                  });
                });
              }

              if (typeof evt.chunk === 'string' && evt.chunk.length > 0) {
                if (evt.modelId) modelUsed = evt.modelId;
                await emitSmoothly(evt.chunk, (piece) => {
                  fullText += piece;
                  request.onStreamChunk?.({
                    thought: fullThought || undefined,
                    text: fullText,
                    isThinking: false,
                    modelId: modelUsed,
                  });
                  request.onToken?.(fullText);
                });
              }
              if (Array.isArray(evt.sources) && evt.sources.length > 0) {
                collectedSources = evt.sources.filter(
                  (s: any): s is GroundingSource => Boolean(s && typeof s.uri === 'string' && typeof s.title === 'string')
                );
                request.onStreamChunk?.({
                  thought: fullThought || undefined,
                  text: fullText,
                  isThinking: false,
                  modelId: modelUsed,
                  sources: collectedSources,
                });
              }

              if (evt.done) {
                if (evt.modelId) modelUsed = evt.modelId;
                if (evt.tokenUsage) tokenUsage = evt.tokenUsage;
              }
            }
          }

          clearTimeout(timeoutId);

          if (fullText.trim().length > 0) {
            return {
              text: fullText,
              thinkingContent: fullThought || undefined,
              sources: collectedSources.length > 0 ? collectedSources : undefined,
              modelId: modelUsed,
              tokenUsage,
              finishReason: 'stop',
              latencyMs: Date.now() - start,
              confidenceScore: 0.99,
              rawMetadata: { executedViaServerGeminiStream: true, sourcesCount: collectedSources.length },
            };
          }

          throw new AIProviderError('The AI provider returned an empty stream response.', {
            code: 'AI_EMPTY_RESPONSE',
            statusCode: 502,
            retryable: true,
          });
        }

        // Non-SSE JSON response from /api/ai/stream (likely error payload)
        let errPayload: any = null;
        try {
          errPayload = await res.json();
        } catch {
          errPayload = null;
        }
        clearTimeout(timeoutId);
        throw new AIProviderError(
          errPayload?.error || `AI service returned HTTP ${res.status}.`,
          {
            code: errPayload?.code || 'AI_HTTP_ERROR',
            statusCode: res.status || 502,
            retryable: errPayload?.retryable ?? res.status >= 500,
          }
        );
      }

      // Non-streaming path (/api/ai/generate)
      const res = await fetch(`${baseUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: request.prompt,
          history: request.history,
          systemInstruction: request.systemInstruction,
          attachments: serializedAttachments,
          voiceMode: request.voiceMode,
          thinkHarder: Boolean(request.thinkHarder),
          activePlugins,
          modelTier: effectiveModelTier,
          reasoningDepth: effectiveReasoningDepth,
          enableWebGrounding: effectiveWebGrounding,
          enableAdaptiveLearning: effectiveAdaptiveLearning,
          userEmail: effectiveUserEmail,
          assistantGender: activeSettings.assistantGender || 'female',
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (res.ok && data?.success && typeof data.text === 'string' && data.text.trim().length > 0) {
        const sources = Array.isArray(data.sources)
          ? data.sources.filter((s: any): s is GroundingSource => Boolean(s && typeof s.uri === 'string' && typeof s.title === 'string'))
          : undefined;
        return {
          text: data.text,
          sources: sources && sources.length > 0 ? sources : undefined,
          modelId: data.modelId || this.metadata.id,
          tokenUsage: data.tokenUsage || {
            promptTokens: Math.ceil(request.prompt.length / 4),
            completionTokens: Math.ceil(data.text.length / 4),
            totalTokens: Math.ceil((request.prompt.length + data.text.length) / 4),
          },
          finishReason: 'stop',
          latencyMs: Date.now() - start,
          confidenceScore: 0.99,
          rawMetadata: { executedViaServerGeminiProxy: true, sourcesCount: sources?.length || 0 },
        };
      }

      throw new AIProviderError(
        data?.error || `AI service returned HTTP ${res.status}.`,
        {
          code: data?.code || 'AI_HTTP_ERROR',
          statusCode: res.status || 502,
          retryable: data?.retryable ?? res.status >= 500,
        }
      );
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err instanceof AIProviderError || err?.isAIProviderError) {
        throw err;
      }
      if (request.abortSignal?.aborted) {
        throw new AIProviderError('Request was cancelled.', {
          code: 'AI_ABORTED',
          statusCode: 499,
          retryable: false,
        });
      }
      const isTimeout = err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('abort');
      throw new AIProviderError(
        isTimeout
          ? 'The AI provider took too long to respond. Please try again.'
          : 'Unable to connect to the AI provider. Please check your connection and retry.',
        {
          code: isTimeout ? 'AI_TIMEOUT' : 'AI_NETWORK_ERROR',
          statusCode: isTimeout ? 504 : 503,
          retryable: true,
        }
      );
    } finally {
      request.abortSignal?.removeEventListener('abort', onExternalAbort);
    }
  }
}
