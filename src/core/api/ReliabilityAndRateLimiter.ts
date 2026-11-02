/**
 * M2 Intelligence AI - Phase 17: Reliability, Rate Limiter & Offline Queue
 * Enforces provider rate limits, caches idempotent queries, manages circuit breaker states,
 * and queues offline requests for safe automatic replay upon reconnection.
 */

import type {
  ApiInvocationRequest,
  ApiInvocationResponse,
  QueuedOfflineApiRequest,
} from '../contracts/api_integration.js';

interface CacheEntry {
  readonly response: ApiInvocationResponse;
  readonly expiresAt: number;
}

export class ReliabilityAndRateLimiter {
  private readonly rateLimitBuckets: Map<string, { minuteCount: number; minuteReset: number; dayCount: number; dayReset: number }> = new Map();
  private readonly cacheStore: Map<string, CacheEntry> = new Map();
  private readonly circuitBreakers: Map<string, { failures: number; state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'; nextAttemptMs: number }> = new Map();
  private readonly offlineQueue: QueuedOfflineApiRequest[] = [];

  // Rate Limiting
  public checkAndConsumeRateLimit(providerId: string, limitRpm = 60, limitRpd = 10000): { allowed: boolean; retryAfterMs?: number } {
    const now = Date.now();
    let bucket = this.rateLimitBuckets.get(providerId);

    if (!bucket) {
      bucket = { minuteCount: 0, minuteReset: now + 60000, dayCount: 0, dayReset: now + 86400000 };
      this.rateLimitBuckets.set(providerId, bucket);
    }

    // Reset minute bucket if expired
    if (now >= bucket.minuteReset) {
      bucket.minuteCount = 0;
      bucket.minuteReset = now + 60000;
    }

    // Reset day bucket if expired
    if (now >= bucket.dayReset) {
      bucket.dayCount = 0;
      bucket.dayReset = now + 86400000;
    }

    if (bucket.minuteCount >= limitRpm) {
      return { allowed: false, retryAfterMs: bucket.minuteReset - now };
    }

    if (bucket.dayCount >= limitRpd) {
      return { allowed: false, retryAfterMs: bucket.dayReset - now };
    }

    bucket.minuteCount++;
    bucket.dayCount++;
    return { allowed: true };
  }

  // Caching
  public getCachedResponse(request: ApiInvocationRequest): ApiInvocationResponse | undefined {
    if (request.bypassCache) return undefined;
    const cacheKey = this.computeCacheKey(request);
    const entry = this.cacheStore.get(cacheKey);

    if (entry) {
      if (Date.now() < entry.expiresAt) {
        return { ...entry.response, fromCache: true };
      }
      this.cacheStore.delete(cacheKey);
    }
    return undefined;
  }

  public setCachedResponse(request: ApiInvocationRequest, response: ApiInvocationResponse, ttlMs = 120000): void {
    if (response.success && !request.bypassCache) {
      const cacheKey = this.computeCacheKey(request);
      this.cacheStore.set(cacheKey, {
        response,
        expiresAt: Date.now() + ttlMs,
      });
    }
  }

  public getCacheSize(): number {
    return this.cacheStore.size;
  }

  public clearCache(): void {
    this.cacheStore.clear();
  }

  // Circuit Breaker
  public checkCircuitBreaker(providerId: string): { isOpen: boolean; reason?: string } {
    const breaker = this.circuitBreakers.get(providerId);
    if (!breaker) return { isOpen: false };

    if (breaker.state === 'OPEN') {
      if (Date.now() >= breaker.nextAttemptMs) {
        breaker.state = 'HALF_OPEN';
        return { isOpen: false };
      }
      return {
        isOpen: true,
        reason: `Circuit breaker OPEN for provider '${providerId}'. Failover recommended.`,
      };
    }

    return { isOpen: false };
  }

  public recordSuccess(providerId: string): void {
    const breaker = this.circuitBreakers.get(providerId);
    if (breaker) {
      breaker.failures = 0;
      breaker.state = 'CLOSED';
    }
  }

  public recordFailure(providerId: string): void {
    let breaker = this.circuitBreakers.get(providerId);
    if (!breaker) {
      breaker = { failures: 0, state: 'CLOSED', nextAttemptMs: 0 };
      this.circuitBreakers.set(providerId, breaker);
    }

    breaker.failures++;
    if (breaker.failures >= 3) {
      breaker.state = 'OPEN';
      breaker.nextAttemptMs = Date.now() + 30000; // 30-second cooldown
    }
  }

  // Offline Queue
  public enqueueOffline(request: ApiInvocationRequest, priority: 'high' | 'medium' | 'low' = 'medium'): string {
    const id = `queue-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.offlineQueue.push({
      id,
      request,
      queuedAt: Date.now(),
      priority,
      retryCount: 0,
      status: 'pending',
    });
    return id;
  }

  public getOfflineQueue(): readonly QueuedOfflineApiRequest[] {
    return [...this.offlineQueue];
  }

  public removeQueuedItem(id: string): void {
    const index = this.offlineQueue.findIndex((q) => q.id === id);
    if (index !== -1) {
      this.offlineQueue.splice(index, 1);
    }
  }

  private computeCacheKey(request: ApiInvocationRequest): string {
    return `${request.providerId}:${request.endpointId}:${JSON.stringify(request.queryParams || {})}:${JSON.stringify(request.pathParams || {})}`;
  }
}
