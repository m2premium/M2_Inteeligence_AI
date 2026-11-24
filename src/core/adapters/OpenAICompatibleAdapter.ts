/**
 * M2 Intelligence AI — Hybrid Local / External OpenAI-Compatible Provider Adapter
 * Implements IModelAdapter in provider-independent fashion and delegates
 * outbound calls strictly through server-side proxy (/api/providers/infer)
 * so external API keys and private endpoint credentials never reach the client.
 */

import type {
  AdapterConfigValidation,
  IModelAdapter,
  InferenceRequest,
  ModelAdapterMetadata,
  ModelAdapterResponse,
} from '../contracts/neural.js';

export class OpenAICompatibleAdapter implements IModelAdapter {
  public readonly metadata: ModelAdapterMetadata;

  constructor(options?: {
    id?: string;
    name?: string;
    provider?: ModelAdapterMetadata['provider'];
    description?: string;
  }) {
    this.metadata = {
      id: options?.id || 'hybrid-openai-compatible',
      name: options?.name || 'Hybrid Local / External LLM Bridge',
      provider: options?.provider || 'openai-compatible',
      version: '1.0.0',
      contextWindow: 131072,
      isOfflineCapable: true,
      supportedModalities: ['text', 'code'],
      requiresApiKey: false,
      description:
        options?.description ||
        'Routes via server-side Hybrid Provider Gateway (local Ollama/vLLM or external OpenAI-compatible HTTP endpoint) with zero client secret exposure.',
    };
  }

  public async isAvailable(): Promise<boolean> {
    if (typeof fetch !== 'function') return false;
    try {
      const res = await fetch('/api/providers/status');
      if (!res.ok) return false;
      const data = await res.json();
      return Boolean(
        data.providers?.some(
          (p: { id?: string; configured?: boolean; healthy?: boolean }) =>
            (p.id === 'local_http' || p.id === 'external_http') && (p.configured || p.healthy)
        )
      );
    } catch {
      return false;
    }
  }

  public validateConfiguration(): AdapterConfigValidation {
    return {
      valid: true,
      missingSecrets: [],
      warnings: [],
      isReadyForInference: true,
    };
  }

  public async executeInference(request: InferenceRequest): Promise<ModelAdapterResponse> {
    const start = Date.now();
    const res = await fetch('/api/providers/infer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: request.prompt,
        history: request.history,
        systemInstruction: request.systemInstruction,
        preferredProvider: this.metadata.id === 'local-http-llm' ? 'local_http' : 'auto',
      }),
      signal: request.abortSignal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || `Hybrid provider inference failed (HTTP ${res.status}).`);
    }

    const text = String(data.text || '');
    request.onToken?.(text);

    return {
      text,
      modelId: String(data.modelId || this.metadata.id),
      tokenUsage: data.tokenUsage || {
        promptTokens: Math.ceil(request.prompt.length / 4),
        completionTokens: Math.ceil(text.length / 4),
        totalTokens: Math.ceil((request.prompt.length + text.length) / 4),
      },
      finishReason: 'stop',
      latencyMs: Date.now() - start,
      confidenceScore: 0.94,
      rawMetadata: { providerId: data.providerId },
    };
  }
}
