/**
 * M2 Intelligence AI - Request Coalescer & API Network Optimizer (Phase 21)
 * Deduplicates in-flight requests to prevent duplicate network hits,
 * caches idempotent responses, and provides exponential backoff with jitter.
 */

import type { IRequestCoalescer } from '../contracts/optimization.js';
import { IntelligentLRUCache } from './LRUCache.js';

export class RequestCoalescer implements IRequestCoalescer {
  private readonly inFlight = new Map<string, Promise<any>>();
  private readonly responseCache = new IntelligentLRUCache<string, any>({
    ttlMs: 60 * 1000, // 1 min default
    maxEntries: 500,
  });

  public async executeCoalesced<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs?: number
  ): Promise<T> {
    // 1. Check cache first
    const cached = this.responseCache.get(key);
    if (cached !== undefined) {
      return cached as T;
    }

    // 2. Check if identical request is currently in-flight
    if (this.inFlight.has(key)) {
      return this.inFlight.get(key)! as Promise<T>;
    }

    // 3. Initiate single request with retry/backoff
    const promise = this.executeWithRetry(fetcher)
      .then((result) => {
        this.responseCache.set(key, result, ttlMs);
        return result;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  public getPendingCount(): number {
    return this.inFlight.size;
  }

  public clearCache(): void {
    this.responseCache.clear();
    this.inFlight.clear();
  }

  private async executeWithRetry<T>(
    fn: () => Promise<T>,
    maxRetries = 2,
    baseDelayMs = 50
  ): Promise<T> {
    let attempt = 0;
    while (true) {
      try {
        return await fn();
      } catch (err) {
        attempt++;
        if (attempt > maxRetries) {
          throw err;
        }
        // Exponential backoff with jitter
        const jitter = Math.random() * 20;
        const delay = Math.pow(2, attempt) * baseDelayMs + jitter;
        await new Promise((res) => setTimeout(res, delay));
      }
    }
  }
}
