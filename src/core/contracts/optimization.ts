/**
 * M2 Intelligence AI - Phase 21: Performance & Resource Optimization Contracts
 * Defines the contracts for multi-tier caching, resource management, streaming data chunking,
 * request coalescing, context compression, and performance benchmarking.
 */

import type { IEngine } from './engine.js';

export interface CacheOptions {
  readonly ttlMs?: number;
  readonly maxEntries?: number;
  readonly maxSizeBytes?: number;
}

export interface CacheStats {
  readonly hits: number;
  readonly misses: number;
  readonly hitRate: number;
  readonly entryCount: number;
  readonly estimatedSizeBytes: number;
  readonly evictions: number;
}

export interface IIntelligentCache<K, V> {
  get(key: K): V | undefined;
  set(key: K, value: V, ttlMs?: number, sizeBytes?: number): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  clear(): void;
  getStats(): CacheStats;
  pruneExpired(): number;
}

export type ResourcePressureLevel = 'nominal' | 'moderate' | 'high' | 'critical';

export interface DeviceResourceSnapshot {
  readonly timestamp: number;
  readonly estimatedHeapUsedMB: number;
  readonly estimatedHeapTotalMB: number;
  readonly heapUtilizationRatio: number;
  readonly activeTasksCount: number;
  readonly maxConcurrencyRecommended: number;
  readonly pressureLevel: ResourcePressureLevel;
  readonly isBatteryConstrained: boolean;
  readonly networkType: 'online' | 'offline' | 'slow';
  readonly cacheMemoryUsageMB: number;
}

export interface IDeviceResourceManager {
  getSnapshot(): DeviceResourceSnapshot;
  getRecommendedConcurrency(): number;
  isUnderPressure(): boolean;
  registerCleanupHook(name: string, hook: () => Promise<void> | void): () => void;
  triggerEmergencyMemoryRelief(): Promise<{ reclaimedBytes: number; hooksExecuted: number }>;
}

export interface StreamChunkResult<T> {
  readonly chunkIndex: number;
  readonly totalChunks: number;
  readonly data: T;
  readonly isLast: boolean;
  readonly bytesProcessed: number;
}

export interface IStreamChunker {
  chunkBuffer(buffer: ArrayBuffer, chunkSize?: number): AsyncIterable<StreamChunkResult<ArrayBuffer>>;
  chunkText(text: string, chunkSizeChars?: number): AsyncIterable<StreamChunkResult<string>>;
  chunkArray<T>(items: readonly T[], chunkSize?: number): AsyncIterable<StreamChunkResult<readonly T[]>>;
}

export interface CompressedContext {
  readonly originalTokenCount: number;
  readonly compressedTokenCount: number;
  readonly compressionRatio: number;
  readonly compressedText: string;
  readonly keyPointsPreserved: readonly string[];
  readonly retainedMessageCount: number;
}

export interface IContextOptimizer {
  optimizeConversationHistory(
    messages: readonly { role: string; content: string }[],
    maxTokensBudget: number
  ): CompressedContext;
}

export interface IRequestCoalescer {
  executeCoalesced<T>(key: string, fetcher: () => Promise<T>, ttlMs?: number): Promise<T>;
  getPendingCount(): number;
  clearCache(): void;
}

export interface OptimizationBenchmarkRecord {
  readonly benchmarkId: string;
  readonly name: string;
  readonly category:
    | 'startup'
    | 'chat'
    | 'neural'
    | 'files'
    | 'projects'
    | 'conversations'
    | 'concurrency'
    | 'api'
    | 'offline_sync'
    | 'backup_restore'
    | 'build_package'
    | 'deployment'
    | 'resource_pressure';
  readonly beforeMetric: string;
  readonly changeDescription: string;
  readonly afterMetric: string;
  readonly improvementPercent: number;
  readonly regressionCheckPassed: boolean;
  readonly notes: string;
}

export interface GlobalPerformanceReport {
  readonly timestamp: number;
  readonly overallStatus: 'OPTIMAL' | 'DEGRADED' | 'CRITICAL';
  readonly benchmarks: readonly OptimizationBenchmarkRecord[];
  readonly resourceSnapshot: DeviceResourceSnapshot;
  readonly cacheStats: Record<string, CacheStats>;
  readonly recommendations: readonly string[];
}

export interface PurgeResult {
  readonly timestamp: number;
  readonly totalReclaimedBytes: number;
  readonly clearedCaches: readonly string[];
  readonly enginesReset: readonly string[];
  readonly freedHeapMB: number;
  readonly success: boolean;
  readonly message: string;
}

export interface IOptimizationEngine extends IEngine {
  readonly cacheManager: {
    readonly neuralCache: IIntelligentCache<string, unknown>;
    readonly apiCache: IIntelligentCache<string, unknown>;
    readonly astCache: IIntelligentCache<string, unknown>;
    readonly queryCache: IIntelligentCache<string, unknown>;
  };
  readonly resourceManager: IDeviceResourceManager;
  readonly streamChunker: IStreamChunker;
  readonly contextOptimizer: IContextOptimizer;
  readonly requestCoalescer: IRequestCoalescer;

  runFullBenchmarkSuite(): Promise<GlobalPerformanceReport>;
  getTelemetry(): DeviceResourceSnapshot;
  evictAllTransientCaches(): Promise<{ totalReclaimedBytes: number }>;
  purgeMemoryAndResetNonActiveStates(): Promise<PurgeResult>;
}
