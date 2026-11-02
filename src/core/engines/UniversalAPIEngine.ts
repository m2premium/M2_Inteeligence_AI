/**
 * M2 Intelligence AI - Phase 17: Universal API Integration Engine (Layer 20)
 * Scalable, provider-agnostic integration orchestrator supporting REST, GraphQL, and WebSockets.
 * Enforces security invariant checks, masked credential vault, multi-criteria capability selection,
 * token-bucket rate limiting, circuit breaker failover, offline queuing, and cryptographic audit logs.
 */

import type {
  EngineContext,
  EngineHealthReport,
  EngineMetadata,
  EngineStatus,
} from '../contracts/engine.js';
import type {
  ApiCategory,
  ApiHealthStatus,
  ApiInvocationRequest,
  ApiInvocationResponse,
  ApiProviderMetadata,
  ApiSelectionCriteria,
  ApiSelectionResult,
  IUniversalAPIEngine,
  QueuedOfflineApiRequest,
  SecureCredentialRef,
  ApiAuditRecord,
} from '../contracts/api_integration.js';
import type {
  IPermissionsPolicyEngine,
  IDeepNeuralIntelligenceEngine,
  IAgentEngine,
  IKnowledgeResearchEngine,
  IMemoryEngine,
  IAutomationEngine,
  IErrorRecoveryEngine,
} from '../contracts/layers.js';

import { CredentialVault } from '../api/CredentialVault.js';
import { ApiRegistryStore } from '../api/ApiRegistryStore.js';
import { ProtocolAdapters } from '../api/ProtocolAdapters.js';
import { IntelligentApiSelector } from '../api/IntelligentApiSelector.js';
import { ReliabilityAndRateLimiter } from '../api/ReliabilityAndRateLimiter.js';
import { ApiAuditLogger } from '../api/ApiAuditLogger.js';

export class UniversalAPIEngine implements IUniversalAPIEngine {
  public readonly metadata: EngineMetadata = {
    id: 'universal_api_engine',
    name: 'Universal API Integration Engine',
    layer: 20,
    tier: 'execution',
    version: '1.0.0',
    supportedApiVersions: ['v1'],
    dependencies: ['permissions_policy'],
    capabilities: [
      'provider_agnostic_registry',
      'multi_protocol_dispatch',
      'intelligent_capability_matching',
      'zero_leakage_credential_vault',
      'token_bucket_rate_limiting',
      'circuit_breaker_failover',
      'offline_queue_synchronization',
      'tamper_evident_audit_trail',
    ],
    description: 'Provider-agnostic API registry and adapter architecture with security isolation and rate limiting.',
  };

  private status: EngineStatus = 'registered';
  private readonly credentialVault = new CredentialVault();
  private readonly registry = new ApiRegistryStore();
  private readonly adapters = new ProtocolAdapters();
  private selector = new IntelligentApiSelector();
  private readonly reliability = new ReliabilityAndRateLimiter();
  private readonly auditLogger = new ApiAuditLogger();

  // Connected Bridges
  private permissionsEngine?: IPermissionsPolicyEngine;
  private neuralEngine?: IDeepNeuralIntelligenceEngine;
  private agentEngine?: IAgentEngine;
  private knowledgeEngine?: IKnowledgeResearchEngine;
  private memoryEngine?: IMemoryEngine;
  private automationEngine?: IAutomationEngine;
  private errorRecoveryEngine?: IErrorRecoveryEngine;

  public async initialize(context?: EngineContext): Promise<void> {
    this.status = 'initializing';
    if (context) {
      this.permissionsEngine = context.getEngine<IPermissionsPolicyEngine>('permissions_policy');
      this.neuralEngine = context.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
      this.agentEngine = context.getEngine<IAgentEngine>('agent_engine');
      this.knowledgeEngine = context.getEngine<IKnowledgeResearchEngine>('knowledge_research');
      this.memoryEngine = context.getEngine<IMemoryEngine>('memory_engine');
      this.automationEngine = context.getEngine<IAutomationEngine>('automation_engine');
      this.errorRecoveryEngine = context.getEngine<IErrorRecoveryEngine>('error_recovery');

      if (this.neuralEngine) {
        this.selector = new IntelligentApiSelector(this.neuralEngine);
      }
    }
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
      latencyMs: 1.5,
      message: 'Universal API Integration Engine is operational.',
      details: {
        layer: 20,
        registeredProvidersCount: this.registry.count(),
        cacheEntries: this.reliability.getCacheSize(),
        offlineQueueDepth: this.reliability.getOfflineQueue().length,
        auditTrailLength: this.auditLogger.getRecords().length,
      },
      timestamp: Date.now(),
    };
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public setBridges(bridges: {
    permissionsEngine?: IPermissionsPolicyEngine;
    neuralEngine?: IDeepNeuralIntelligenceEngine;
    agentEngine?: IAgentEngine;
    knowledgeEngine?: IKnowledgeResearchEngine;
    memoryEngine?: IMemoryEngine;
    automationEngine?: IAutomationEngine;
    errorRecoveryEngine?: IErrorRecoveryEngine;
  }): void {
    this.permissionsEngine = bridges.permissionsEngine;
    this.neuralEngine = bridges.neuralEngine;
    this.agentEngine = bridges.agentEngine;
    this.knowledgeEngine = bridges.knowledgeEngine;
    this.memoryEngine = bridges.memoryEngine;
    this.automationEngine = bridges.automationEngine;
    this.errorRecoveryEngine = bridges.errorRecoveryEngine;

    if (bridges.neuralEngine) {
      this.selector = new IntelligentApiSelector(bridges.neuralEngine);
    }
  }

  public async registerProvider(metadata: ApiProviderMetadata, secretKey?: string): Promise<boolean> {
    this.enforcePolicy('register', `api:provider:${metadata.id}`);

    this.registry.register(metadata);
    if (secretKey) {
      await this.credentialVault.setCredential(metadata.id, secretKey);
    }
    return true;
  }

  public async unregisterProvider(providerId: string): Promise<boolean> {
    this.enforcePolicy('unregister', `api:provider:${providerId}`);
    this.credentialVault.removeCredential(providerId);
    return this.registry.unregister(providerId);
  }

  public getProvider(providerId: string): ApiProviderMetadata | undefined {
    return this.registry.get(providerId);
  }

  public listProviders(category?: ApiCategory): readonly ApiProviderMetadata[] {
    return this.registry.list(category);
  }

  public async setProviderCredentials(providerId: string, secretKey: string): Promise<boolean> {
    this.enforcePolicy('manage_credentials', `api:credentials:${providerId}`);
    return this.credentialVault.setCredential(providerId, secretKey);
  }

  public getMaskedCredentials(providerId: string): SecureCredentialRef | undefined {
    return this.credentialVault.getMaskedRef(providerId);
  }

  public async discoverAndSelectProvider(criteria: ApiSelectionCriteria): Promise<ApiSelectionResult> {
    const allProviders = this.registry.list(criteria.category);
    return this.selector.select(allProviders, criteria);
  }

  public async invokeApi<T = unknown>(request: ApiInvocationRequest): Promise<ApiInvocationResponse<T>> {
    // 1. Policy & Permissions check
    this.enforcePolicy('invoke', `api:call:${request.providerId}:${request.endpointId}`);

    const provider = this.registry.get(request.providerId);
    if (!provider) {
      throw new Error(`API provider '${request.providerId}' is not registered in the system.`);
    }

    // SSRF and Network Security Evaluation
    const netGuard = (this.permissionsEngine as any)?.getNetworkSecurityGuard?.();
    if (netGuard && provider.baseUrl && !provider.baseUrl.startsWith('internal://')) {
      const netEval = netGuard.evaluateTargetUrl(provider.baseUrl);
      if (!netEval.allowed) {
        throw new Error(`[Network Security / SSRF Gate]: Request to '${provider.baseUrl}' blocked: ${netEval.reason}`);
      }
    }

    // Data Privacy Transmission Gate
    const privGuard = (this.permissionsEngine as any)?.getDataPrivacyGuard?.();
    if (privGuard && request.body && typeof request.body === 'object') {
      const payloadStr = JSON.stringify(request.body);
      const privCheck = privGuard.verifyExternalTransmission(payloadStr, provider.baseUrl, false);
      if (!privCheck.permitted) {
        throw new Error(`[Data Privacy Gate]: ${privCheck.reason}`);
      }
    }

    const endpoint = provider.endpoints.find((e) => e.id === request.endpointId) || provider.endpoints[0];
    if (!endpoint) {
      throw new Error(`Endpoint '${request.endpointId}' not found on provider '${request.providerId}'.`);
    }

    // 2. Check offline status
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (isOffline && !provider.isOfflineMockCapable && !provider.baseUrl.startsWith('internal://')) {
      const queueId = this.reliability.enqueueOffline(request, 'medium');
      throw new Error(`Device is currently offline. Operation queued under ID: ${queueId}. Will execute upon reconnection.`);
    }

    // 3. Check Circuit Breaker
    const breaker = this.reliability.checkCircuitBreaker(provider.id);
    if (breaker.isOpen) {
      if (provider.fallbackProviderId) {
        const fallback = this.registry.get(provider.fallbackProviderId);
        if (fallback) {
          const fallbackReq = { ...request, providerId: fallback.id, endpointId: fallback.endpoints[0]?.id || 'default' };
          return this.invokeApi<T>(fallbackReq);
        }
      }
      throw new Error(breaker.reason || 'Circuit breaker is open due to repeated provider failures.');
    }

    // 4. Check Cache
    const cached = this.reliability.getCachedResponse(request);
    if (cached) {
      await this.auditLogger.record({
        providerId: provider.id,
        endpointId: endpoint.id,
        callerId: request.callerId || 'system',
        success: true,
        statusCode: 200,
        latencyMs: 1,
        cached: true,
        policyApproved: true,
      });
      return cached as ApiInvocationResponse<T>;
    }

    // 5. Check Rate Limit
    const rateCheck = this.reliability.checkAndConsumeRateLimit(
      provider.id,
      provider.limits.requestsPerMinute,
      provider.limits.requestsPerDay
    );
    if (!rateCheck.allowed) {
      this.registry.updateHealth(provider.id, 'rate_limited');
      throw new Error(`Rate limit exceeded for provider '${provider.id}'. Retry after ${Math.ceil((rateCheck.retryAfterMs || 1000) / 1000)} seconds.`);
    }

    // 6. Execute Request via Protocol Adapter
    const secret = this.credentialVault.getSecret(provider.id);
    let response: ApiInvocationResponse;

    try {
      response = await this.adapters.execute(provider, endpoint, request, secret);
    } catch (err) {
      this.reliability.recordFailure(provider.id);
      this.recordError(err, 'API_INVOCATION_FAILED');

      // Attempt automatic failover if available
      if (provider.fallbackProviderId) {
        const fallback = this.registry.get(provider.fallbackProviderId);
        if (fallback) {
          return this.invokeApi<T>({
            ...request,
            providerId: fallback.id,
            endpointId: fallback.endpoints[0]?.id || 'default',
          });
        }
      }
      throw err;
    }

    // 7. Success handling & caching
    if (response.success) {
      this.reliability.recordSuccess(provider.id);
      this.reliability.setCachedResponse(request, response);

      // Memory integration with provenance if authorized
      if (this.memoryEngine && request.purpose) {
        try {
          await this.memoryEngine.store(
            `api-provenance-${response.provenanceId}`,
            `API Data from ${provider.name}: ${JSON.stringify(response.data).slice(0, 150)}`,
            'short_term',
            0.85
          );
        } catch {
          // Non-blocking memory notice
        }
      }
    } else {
      this.reliability.recordFailure(provider.id);
    }

    // 8. Cryptographic Audit Record
    await this.auditLogger.record({
      providerId: provider.id,
      endpointId: endpoint.id,
      callerId: request.callerId || 'system',
      success: response.success,
      statusCode: response.statusCode,
      latencyMs: response.latencyMs,
      cached: false,
      policyApproved: true,
    });

    return response as ApiInvocationResponse<T>;
  }

  public async checkProviderHealth(providerId: string): Promise<ApiHealthStatus> {
    const provider = this.registry.get(providerId);
    if (!provider) return 'unknown';

    const breaker = this.reliability.checkCircuitBreaker(provider.id);
    if (breaker.isOpen) return 'degraded';

    try {
      const pingEndpoint = provider.endpoints[0];
      if (pingEndpoint) {
        const res = await this.invokeApi({
          providerId: provider.id,
          endpointId: pingEndpoint.id,
          timeoutMs: 4000,
          sandboxResponse: true,
        });
        const status = res.success ? 'healthy' : 'degraded';
        this.registry.updateHealth(providerId, status);
        return status;
      }
      return 'healthy';
    } catch {
      this.registry.updateHealth(providerId, 'unhealthy');
      return 'unhealthy';
    }
  }

  public async checkAllProvidersHealth(): Promise<Record<string, ApiHealthStatus>> {
    const results: Record<string, ApiHealthStatus> = {};
    const providers = this.registry.list();
    for (const p of providers) {
      results[p.id] = await this.checkProviderHealth(p.id);
    }
    return results;
  }

  public async queueOfflineRequest(
    request: ApiInvocationRequest,
    priority: 'high' | 'medium' | 'low' = 'medium'
  ): Promise<string> {
    return this.reliability.enqueueOffline(request, priority);
  }

  public getQueuedRequests(): readonly QueuedOfflineApiRequest[] {
    return this.reliability.getOfflineQueue();
  }

  public async flushOfflineQueue(): Promise<{ processed: number; succeeded: number; failed: number }> {
    const queued = this.reliability.getOfflineQueue();
    let processed = 0;
    let succeeded = 0;
    let failed = 0;

    for (const item of queued) {
      processed++;
      try {
        await this.invokeApi(item.request);
        this.reliability.removeQueuedItem(item.id);
        succeeded++;
      } catch {
        failed++;
      }
    }

    return { processed, succeeded, failed };
  }

  public getAuditTrail(limit = 100): readonly ApiAuditRecord[] {
    return this.auditLogger.getRecords(limit);
  }

  public getApiCacheSize(): number {
    return this.reliability.getCacheSize();
  }

  public clearApiCache(): void {
    this.reliability.clearCache();
  }

  private enforcePolicy(action: string, resource: string): void {
    if (this.permissionsEngine) {
      try {
        const auth = this.permissionsEngine.evaluate(action, resource);
        if (auth && !auth.permitted) {
          throw new Error(`API action '${action}' on '${resource}' blocked by policy: ${auth.reason || 'Permission denied'}`);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('blocked by policy')) {
          throw err;
        }
      }
    }
  }

  private recordError(err: unknown, errorType: string): void {
    if (this.errorRecoveryEngine) {
      try {
        const errorObj = err instanceof Error ? err : new Error(String(err));
        this.errorRecoveryEngine.recordError('universal_api_engine', errorObj, 'transient');
      } catch {
        // Ignore internal recovery errors
      }
    }
  }
}
