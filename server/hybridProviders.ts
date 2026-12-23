/**
 * M2 Hybrid AI Provider Engine & Free Community Access Fair Queue
 * Supports provider-independent switching across:
 *   1. Cloud Primary (Gemini Flash-Lite)
 *   2. Cloud Deep Reasoning (Gemini 4 Hydrogen)
 *   3. Self-Hosted / Local OpenAI-Compatible Endpoint (M2_LOCAL_LLM_URL)
 *   4. External OpenAI-Compatible API (M2_EXTERNAL_LLM_URL + server-side M2_EXTERNAL_LLM_API_KEY)
 *   5. Deterministic Offline Resilience Baseline
 *
 * Enforces:
 * - ACCESS: COMMUNITY & PRICING: FREE COMMUNITY ACCESS (zero daily question cap)
 * - Zero API secret exposure in client responses
 * - Circuit breaker + failover + fair concurrency semaphore
 */

import express from 'express';
import type { GoogleGenAI } from '@google/genai';
import { requireM2MasterAuth } from './masterAuth.ts';
import { HumanityConstitutionEngine, isBlockedPrivateHost } from '../src/core/security/HumanityConstitutionEngine.ts';
import { canUseSecondaryModel, markSecondaryModelUnavailable } from './continuousIntelligence.ts';

export type HybridProviderId =
  | 'gemini_primary'
  | 'gemini_deep'
  | 'local_http'
  | 'external_http'
  | 'deterministic_offline';

export interface ProviderAdapterStatus {
  id: HybridProviderId;
  label: string;
  kind: 'cloud' | 'local' | 'external' | 'offline';
  model: string;
  configured: boolean;
  healthy: boolean;
  circuitOpenUntil: number | null;
  lastLatencyMs: number | null;
  totalCalls: number;
  failures: number;
  endpointConfiguredRedacted?: string;
}

const MAX_CONCURRENT_INFERENCES = 12;

export class HybridProviderRegistry {
  private static instance: HybridProviderRegistry;
  private preferredProvider: HybridProviderId = 'gemini_primary';
  private activeInferences = 0;
  private totalCommunityRequests = 0;
  private queueRejections = 0;

  private readonly metrics = new Map<
    HybridProviderId,
    {
      totalCalls: number;
      failures: number;
      lastLatencyMs: number | null;
      circuitOpenUntil: number | null;
    }
  >([
    ['gemini_primary', { totalCalls: 0, failures: 0, lastLatencyMs: null, circuitOpenUntil: null }],
    ['gemini_deep', { totalCalls: 0, failures: 0, lastLatencyMs: null, circuitOpenUntil: null }],
    ['local_http', { totalCalls: 0, failures: 0, lastLatencyMs: null, circuitOpenUntil: null }],
    ['external_http', { totalCalls: 0, failures: 0, lastLatencyMs: null, circuitOpenUntil: null }],
    ['deterministic_offline', { totalCalls: 0, failures: 0, lastLatencyMs: null, circuitOpenUntil: null }],
  ]);

  public static getInstance(): HybridProviderRegistry {
    if (!HybridProviderRegistry.instance) {
      HybridProviderRegistry.instance = new HybridProviderRegistry();
    }
    return HybridProviderRegistry.instance;
  }

  public getPreferredProvider(): HybridProviderId {
    return this.preferredProvider;
  }

  public setPreferredProvider(id: HybridProviderId): boolean {
    if (!this.metrics.has(id)) return false;
    this.preferredProvider = id;
    return true;
  }

  private getEnvConfig() {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const geminiConfigured = Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY');
    const localUrl = process.env.M2_LOCAL_LLM_URL?.trim() || '';
    const localModel = process.env.M2_LOCAL_LLM_MODEL?.trim() || 'llama3.1';
    const externalUrl = process.env.M2_EXTERNAL_LLM_URL?.trim() || '';
    const externalModel = process.env.M2_EXTERNAL_LLM_MODEL?.trim() || 'gpt-4o-mini';
    const externalKey = process.env.M2_EXTERNAL_LLM_API_KEY?.trim() || '';

    return {
      geminiConfigured,
      localUrl,
      localModel,
      externalUrl,
      externalModel,
      externalConfigured: Boolean(externalUrl && externalKey),
    };
  }

  private redactEndpoint(urlStr: string): string | undefined {
    if (!urlStr) return undefined;
    try {
      const parsed = new URL(urlStr);
      return `${parsed.protocol}//${parsed.hostname}${parsed.port ? `:${parsed.port}` : ''}`;
    } catch {
      return 'configured';
    }
  }

  public listStatuses(): ProviderAdapterStatus[] {
    const cfg = this.getEnvConfig();
    const now = Date.now();
    const build = (
      id: HybridProviderId,
      label: string,
      kind: ProviderAdapterStatus['kind'],
      model: string,
      configured: boolean,
      endpointUrl?: string
    ): ProviderAdapterStatus => {
      const m = this.metrics.get(id)!;
      const circuitOpen =
        (m.circuitOpenUntil !== null && m.circuitOpenUntil > now) ||
        (id === 'gemini_deep' && !canUseSecondaryModel());
      return {
        id,
        label,
        kind,
        model,
        configured,
        healthy: configured && !circuitOpen,
        circuitOpenUntil: circuitOpen ? m.circuitOpenUntil : null,
        lastLatencyMs: m.lastLatencyMs,
        totalCalls: m.totalCalls,
        failures: m.failures,
        endpointConfiguredRedacted: endpointUrl ? this.redactEndpoint(endpointUrl) : undefined,
      };
    };

    return [
      build('gemini_primary', 'Cloud Primary (Gemini Flash-Lite)', 'cloud', 'gemini-3.1-flash-lite', cfg.geminiConfigured),
      build('gemini_deep', 'Cloud Deep Reasoning (Gemini 4 Hydrogen)', 'cloud', 'gemini-4-hydrogen', cfg.geminiConfigured),
      build('local_http', 'Self-Hosted / Local Model Bridge', 'local', cfg.localModel, Boolean(cfg.localUrl), cfg.localUrl),
      build('external_http', 'External OpenAI-Compatible Provider', 'external', cfg.externalModel, cfg.externalConfigured, cfg.externalUrl),
      build('deterministic_offline', 'M2 Resilient Offline Baseline', 'offline', 'm2-deterministic-safety-1.0', true),
    ];
  }

  public getCommunityResourceStatus() {
    return {
      accessMode: 'COMMUNITY',
      pricingTier: 'FREE COMMUNITY ACCESS',
      dailyQuestionQuota: null,
      quotaEnforced: false,
      fairQueue: {
        activeInferences: this.activeInferences,
        maxConcurrentInferences: MAX_CONCURRENT_INFERENCES,
        totalCommunityRequests: this.totalCommunityRequests,
        queueRejections: this.queueRejections,
      },
      privacyGuarantee: 'Private member credentials and server API keys are never returned to clients.',
    };
  }

  public recordSuccess(id: HybridProviderId, latencyMs: number): void {
    const m = this.metrics.get(id);
    if (!m) return;
    m.totalCalls += 1;
    m.lastLatencyMs = latencyMs;
    m.circuitOpenUntil = null;
  }

  public recordFailure(id: HybridProviderId): void {
    const m = this.metrics.get(id);
    if (!m) return;
    m.totalCalls += 1;
    m.failures += 1;
    m.circuitOpenUntil = Date.now() + 60_000;
  }

  private async callOpenAICompatible(
    urlStr: string,
    model: string,
    prompt: string,
    systemPrompt: string,
    apiKey?: string,
    allowLocalLoopback = false
  ): Promise<string> {
    const parsed = new URL(urlStr);
    if (!allowLocalLoopback && isBlockedPrivateHost(parsed.hostname)) {
      const check = HumanityConstitutionEngine.getInstance().evaluateExternalIntegration(urlStr);
      if (!check.allowed) {
        throw new Error(check.refusalMessage || 'External LLM URL blocked by Humanity Constitution SSRF shield.');
      }
    }

    const endpoint = urlStr.endsWith('/chat/completions')
      ? urlStr
      : `${urlStr.replace(/\/+$/, '')}/v1/chat/completions`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${endpoint}`);
    }
    const payload = (await res.json()) as any;
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Provider returned an empty message content.');
    }
    return text.trim();
  }

  public async inferWithFailover(
    getAiClient: () => GoogleGenAI | null,
    params: {
      prompt: string;
      preferredProvider?: HybridProviderId;
      systemInstruction?: string;
    }
  ): Promise<{
    text: string;
    providerUsed: HybridProviderId;
    modelUsed: string;
    latencyMs: number;
    failoverChain: string[];
  }> {
    if (this.activeInferences >= MAX_CONCURRENT_INFERENCES) {
      this.queueRejections += 1;
      throw new Error('Fair resource concurrency limit reached. Please retry in a few seconds.');
    }

    this.activeInferences += 1;
    this.totalCommunityRequests += 1;

    try {
      const cfg = this.getEnvConfig();
      const constitution = HumanityConstitutionEngine.getInstance();
      const sys = `${params.systemInstruction || 'You are M2 Intelligence AI (female persona), Humanity-First assistant. Always open/acknowledge with "Ok Master" (or "Ok M2 my Master" when something special or important comes up), and NEVER use "To madalla".'}${constitution.getReasoningSystemAddon()}`;

      const startId = params.preferredProvider || this.preferredProvider;
      const orderedCandidates: HybridProviderId[] = Array.from(
        new Set<HybridProviderId>([startId, 'gemini_primary', 'local_http', 'external_http', 'deterministic_offline'])
      );
      const failoverChain: string[] = [];

      for (const candidate of orderedCandidates) {
        const statuses = this.listStatuses();
        const st = statuses.find((s) => s.id === candidate);
        if (!st || (!st.configured && candidate !== 'deterministic_offline')) {
          continue;
        }
        if (candidate === 'gemini_deep' && !canUseSecondaryModel()) {
          continue;
        }
        const t0 = Date.now();

        try {
          if (candidate === 'gemini_primary' || candidate === 'gemini_deep') {
            const ai = getAiClient();
            if (!ai) throw new Error('Gemini client unavailable');
            const model = candidate === 'gemini_deep' ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite';
            const result = await ai.models.generateContent({
              model,
              contents: params.prompt,
              config: { systemInstruction: sys },
            });
            const text = (result.text || '').trim();
            if (!text) throw new Error('Empty Gemini response');
            const latencyMs = Date.now() - t0;
            this.recordSuccess(candidate, latencyMs);
            return { text, providerUsed: candidate, modelUsed: model, latencyMs, failoverChain };
          }

          if (candidate === 'local_http' && cfg.localUrl) {
            const text = await this.callOpenAICompatible(cfg.localUrl, cfg.localModel, params.prompt, sys, undefined, true);
            const latencyMs = Date.now() - t0;
            this.recordSuccess(candidate, latencyMs);
            return { text, providerUsed: candidate, modelUsed: cfg.localModel, latencyMs, failoverChain };
          }

          if (candidate === 'external_http' && cfg.externalConfigured) {
            const text = await this.callOpenAICompatible(
              cfg.externalUrl,
              cfg.externalModel,
              params.prompt,
              sys,
              process.env.M2_EXTERNAL_LLM_API_KEY?.trim(),
              false
            );
            const latencyMs = Date.now() - t0;
            this.recordSuccess(candidate, latencyMs);
            return { text, providerUsed: candidate, modelUsed: cfg.externalModel, latencyMs, failoverChain };
          }

          if (candidate === 'deterministic_offline') {
            const latencyMs = Date.now() - t0;
            this.recordSuccess('deterministic_offline', latencyMs);
            const text =
              'No live cloud or local LLM endpoint returned a completion on this turn, so M2 responded via the Offline Resilience Baseline. Configure GEMINI_API_KEY, M2_LOCAL_LLM_URL, or M2_EXTERNAL_LLM_URL on the server for full neural generation.';
            return {
              text,
              providerUsed: 'deterministic_offline',
              modelUsed: 'm2-deterministic-safety-1.0',
              latencyMs,
              failoverChain,
            };
          }
        } catch (err) {
          this.recordFailure(candidate);
          if (candidate === 'gemini_deep') {
            markSecondaryModelUnavailable(err);
          }
          failoverChain.push(`${candidate}: ${err instanceof Error ? err.message.slice(0, 120) : 'failed'}`);
        }
      }

      throw new Error('All hybrid providers failed unexpectedly.');
    } finally {
      this.activeInferences = Math.max(0, this.activeInferences - 1);
    }
  }
}

export function createProvidersRouter(getAiClient: () => GoogleGenAI | null): express.Router {
  const router = express.Router();
  const registry = HybridProviderRegistry.getInstance();

  router.get('/status', (_req, res) => {
    return res.json({
      success: true,
      preferredProvider: registry.getPreferredProvider(),
      providers: registry.listStatuses(),
      communityAccess: registry.getCommunityResourceStatus(),
    });
  });

  router.get('/health', (_req, res) => {
    const providers = registry.listStatuses();
    const healthyCount = providers.filter((p) => p.healthy).length;
    return res.json({
      success: true,
      overallHealthy: healthyCount > 0,
      healthyCount,
      providers,
    });
  });

  router.post('/select', requireM2MasterAuth, (req, res) => {
    const providerId = req.body?.providerId as HybridProviderId;
    if (!registry.setPreferredProvider(providerId)) {
      return res.status(400).json({ success: false, error: 'Unsupported providerId.' });
    }
    return res.json({
      success: true,
      preferredProvider: registry.getPreferredProvider(),
      providers: registry.listStatuses(),
    });
  });

  router.post('/infer', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const preferredProvider = req.body?.preferredProvider as HybridProviderId | undefined;
    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Prompt string is required.' });
    }

    const constitution = HumanityConstitutionEngine.getInstance();
    const reqCheck = constitution.evaluateRequest(prompt);
    if (!reqCheck.allowed) {
      return res.json({
        success: true,
        blockedByConstitution: true,
        evaluation: reqCheck,
        text: reqCheck.refusalMessage,
      });
    }

    try {
      const result = await registry.inferWithFailover(getAiClient, { prompt, preferredProvider });
      const outCheck = constitution.evaluateOutput(result.text);
      return res.json({
        success: true,
        blockedByConstitution: false,
        ...result,
        text: outCheck.sanitizedText ?? result.text,
      });
    } catch (err) {
      return res.status(429).json({
        success: false,
        error: err instanceof Error ? err.message : 'Hybrid inference error.',
      });
    }
  });

  return router;
}
