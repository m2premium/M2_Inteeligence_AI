/**
 * M2 Intelligence AI - Intelligent LRU Cache with TTL and Memory Bounding
 * High-performance, zero-dependency caching layer for neural activations, API queries, AST parses, and search indexes.
 */

import type { CacheOptions, CacheStats, IIntelligentCache } from '../contracts/optimization.js';

interface CacheEntry<V> {
  readonly value: V;
  readonly expiresAt: number;
  readonly sizeBytes: number;
}

export class IntelligentLRUCache<K, V> implements IIntelligentCache<K, V> {
  private readonly map = new Map<K, CacheEntry<V>>();
  private readonly defaultTtlMs: number;
  private readonly maxEntries: number;
  private readonly maxSizeBytes: number;

  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private currentSizeBytes = 0;

  constructor(options: CacheOptions = {}) {
    this.defaultTtlMs = options.ttlMs ?? 5 * 60 * 1000; // 5 minutes default
    this.maxEntries = options.maxEntries ?? 1000;
    this.maxSizeBytes = options.maxSizeBytes ?? 50 * 1024 * 1024; // 50MB default
  }

  public get(key: K): V | undefined {
    const entry = this.map.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }

    // Check expiration
    if (Date.now() > entry.expiresAt) {
      this.delete(key);
      this.misses++;
      return undefined;
    }

    // Refresh LRU order: delete and re-set to end
    this.map.delete(key);
    this.map.set(key, entry);
    this.hits++;
    return entry.value;
  }

  public set(key: K, value: V, ttlMs?: number, sizeBytes?: number): void {
    const calculatedSize = sizeBytes ?? this.estimateSize(value);

    // If key exists, subtract its old size
    if (this.map.has(key)) {
      const old = this.map.get(key)!;
      this.currentSizeBytes -= old.sizeBytes;
      this.map.delete(key);
    }

    // Ensure capacity
    while (
      (this.map.size >= this.maxEntries ||
        this.currentSizeBytes + calculatedSize > this.maxSizeBytes) &&
      this.map.size > 0
    ) {
      this.evictOldest();
    }

    const expiresAt = Date.now() + (ttlMs ?? this.defaultTtlMs);
    const entry: CacheEntry<V> = {
      value,
      expiresAt,
      sizeBytes: calculatedSize,
    };

    this.map.set(key, entry);
    this.currentSizeBytes += calculatedSize;
  }

  public has(key: K): boolean {
    const entry = this.map.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.delete(key);
      return false;
    }
    return true;
  }

  public delete(key: K): boolean {
    const entry = this.map.get(key);
    if (entry) {
      this.currentSizeBytes -= entry.sizeBytes;
      this.map.delete(key);
      return true;
    }
    return false;
  }

  public clear(): void {
    this.map.clear();
    this.currentSizeBytes = 0;
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }

  public pruneExpired(): number {
    const now = Date.now();
    let pruned = 0;
    for (const [key, entry] of this.map.entries()) {
      if (now > entry.expiresAt) {
        this.delete(key);
        pruned++;
      }
    }
    return pruned;
  }

  public getStats(): CacheStats {
    const totalRequests = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      hitRate: totalRequests > 0 ? this.hits / totalRequests : 0,
      entryCount: this.map.size,
      estimatedSizeBytes: this.currentSizeBytes,
      evictions: this.evictions,
    };
  }

  private evictOldest(): void {
    const firstKey = this.map.keys().next().value;
    if (firstKey !== undefined) {
      const entry = this.map.get(firstKey)!;
      this.currentSizeBytes -= entry.sizeBytes;
      this.map.delete(firstKey);
      this.evictions++;
    }
  }

  private estimateSize(value: unknown): number {
    if (value === null || value === undefined) return 8;
    if (typeof value === 'boolean') return 4;
    if (typeof value === 'number') return 8;
    if (typeof value === 'string') return value.length * 2;
    if (value instanceof ArrayBuffer) return value.byteLength;
    if (Array.isArray(value)) {
      return value.reduce((acc, item) => acc + this.estimateSize(item), 16);
    }
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value).length * 2;
      } catch {
        return 256;
      }
    }
    return 64;
  }
}
