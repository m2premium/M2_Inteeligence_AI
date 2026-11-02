/**
 * M2 Intelligence AI - Phase 17: Universal API Integration Engine Contracts
 * Provider-agnostic API registry, protocol adapters, discovery, failover, quota & security enforcement.
 */

import type { IEngine } from './engine.js';

export type ApiProtocol = 'REST' | 'GraphQL' | 'WebSocket' | 'Webhook';

export type ApiCategory =
  | 'ai_models'
  | 'search'
  | 'maps_geo'
  | 'finance'
  | 'weather'
  | 'cloud_infrastructure'
  | 'storage'
  | 'communication'
  | 'developer_build'
  | 'knowledge_science'
  | 'custom';

export type ApiAuthMethod =
  | 'bearer_token'
  | 'api_key_header'
  | 'api_key_query'
  | 'oauth2'
  | 'basic_auth'
  | 'none_public';

export type ApiHealthStatus =
  | 'healthy'
  | 'degraded'
  | 'unhealthy'
  | 'unknown'
  | 'rate_limited'
  | 'quota_exhausted';

export interface ApiRateLimit {
  readonly requestsPerMinute: number;
  readonly requestsPerDay: number;
  readonly currentMinuteUsed: number;
  readonly currentDayUsed: number;
  readonly resetEpochMs: number;
}

export interface ApiEndpointSpec {
  readonly id: string;
  readonly path: string;
  readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'QUERY' | 'MUTATION' | 'STREAM';
  readonly description: string;
  readonly parameters?: readonly {
    readonly name: string;
    readonly in: 'query' | 'header' | 'path' | 'body';
    readonly required: boolean;
    readonly type: string;
    readonly description?: string;
  }[];
  readonly timeoutMs?: number;
  readonly estimatedLatencyMs?: number;
  readonly isIdempotent?: boolean;
}

export interface ApiProviderMetadata {
  readonly id: string;
  readonly name: string;
  readonly category: ApiCategory;
  readonly description: string;
  readonly version: string;
  readonly protocol: ApiProtocol;
  readonly baseUrl: string;
  readonly authMethod: ApiAuthMethod;
  readonly hasCredentialsConfigured: boolean;
  readonly endpoints: readonly ApiEndpointSpec[];
  readonly capabilities: readonly string[];
  readonly limits: ApiRateLimit;
  readonly healthStatus: ApiHealthStatus;
  readonly latencyP95Ms: number;
  readonly reliabilityScore: number; // 0.0 to 1.0
  readonly isOfflineMockCapable: boolean;
  readonly isSystemDefault?: boolean;
  readonly fallbackProviderId?: string;
  readonly termsUrl?: string;
}

export interface SecureCredentialRef {
  readonly providerId: string;
  readonly keyMasked: string; // e.g. "sk-••••••••9f2a"
  readonly keyHash: string; // SHA-256 of the key for integrity check without storage in UI
  readonly createdAt: number;
  readonly expiresAt?: number;
}

export interface ApiInvocationRequest {
  readonly providerId: string;
  readonly endpointId: string;
  readonly method?: string;
  readonly pathParams?: Record<string, string>;
  readonly queryParams?: Record<string, string | number | boolean>;
  readonly headers?: Record<string, string>;
  readonly body?: unknown;
  readonly timeoutMs?: number;
  readonly retryAttempts?: number;
  readonly bypassCache?: boolean;
  readonly callerId?: string;
  readonly purpose?: string;
  readonly sandboxResponse?: boolean;
}

export interface ApiInvocationResponse<T = unknown> {
  readonly success: boolean;
  readonly providerId: string;
  readonly endpointId: string;
  readonly statusCode: number;
  readonly data: T;
  readonly headers?: Record<string, string>;
  readonly latencyMs: number;
  readonly fromCache: boolean;
  readonly rateLimitRemaining?: number;
  readonly timestamp: number;
  readonly provenanceId: string;
  readonly fallbackUsed?: boolean;
  readonly sandboxed?: boolean;
  readonly error?: string;
}

export interface ApiSelectionCriteria {
  readonly category?: ApiCategory;
  readonly requiredCapabilities: readonly string[];
  readonly maxAcceptableLatencyMs?: number;
  readonly minReliabilityScore?: number;
  readonly preferredProtocol?: ApiProtocol;
  readonly allowOfflineMock?: boolean;
  readonly allowFallback?: boolean;
  readonly intentQuery?: string;
}

export interface ApiSelectionResult {
  readonly selectedProvider: ApiProviderMetadata;
  readonly selectedEndpoint: ApiEndpointSpec;
  readonly confidenceScore: number;
  readonly selectionRationale: string;
  readonly alternativeProviders: readonly ApiProviderMetadata[];
  readonly reasoningLog: readonly string[];
}

export interface ApiAuditRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly providerId: string;
  readonly endpointId: string;
  readonly callerId: string;
  readonly success: boolean;
  readonly statusCode: number;
  readonly latencyMs: number;
  readonly cached: boolean;
  readonly policyApproved: boolean;
  readonly provenanceHash: string;
}

export interface QueuedOfflineApiRequest {
  readonly id: string;
  readonly request: ApiInvocationRequest;
  readonly queuedAt: number;
  readonly priority: 'high' | 'medium' | 'low';
  readonly retryCount: number;
  readonly status: 'pending' | 'processing' | 'completed' | 'failed';
  readonly lastError?: string;
}

export interface IUniversalAPIEngine extends IEngine {
  registerProvider(metadata: ApiProviderMetadata, secretKey?: string): Promise<boolean>;
  unregisterProvider(providerId: string): Promise<boolean>;
  getProvider(providerId: string): ApiProviderMetadata | undefined;
  listProviders(category?: ApiCategory): readonly ApiProviderMetadata[];
  setProviderCredentials(providerId: string, secretKey: string): Promise<boolean>;
  getMaskedCredentials(providerId: string): SecureCredentialRef | undefined;
  discoverAndSelectProvider(criteria: ApiSelectionCriteria): Promise<ApiSelectionResult>;
  invokeApi<T = unknown>(request: ApiInvocationRequest): Promise<ApiInvocationResponse<T>>;
  checkProviderHealth(providerId: string): Promise<ApiHealthStatus>;
  checkAllProvidersHealth(): Promise<Record<string, ApiHealthStatus>>;
  queueOfflineRequest(request: ApiInvocationRequest, priority?: 'high' | 'medium' | 'low'): Promise<string>;
  getQueuedRequests(): readonly QueuedOfflineApiRequest[];
  flushOfflineQueue(): Promise<{ processed: number; succeeded: number; failed: number }>;
  getAuditTrail(limit?: number): readonly ApiAuditRecord[];
  getApiCacheSize(): number;
  clearApiCache(): void;
}
