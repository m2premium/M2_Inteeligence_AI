/**
 * M2 Intelligence AI - Layer 13: Runtime Health Monitor & Circuit Breaker Harness
 * Asynchronously checks health across all registered engines in the background
 * without blocking UI rendering or workflow execution.
 */

import type { EngineRegistry } from '../registry/EngineRegistry.js';

interface CircuitBreakerEntry {
  failureCount: number;
  lastFailureTime: number;
  state: 'closed' | 'open' | 'half_open';
}

export class RuntimeHealthMonitor {
  private readonly circuitBreakers: Map<string, CircuitBreakerEntry> = new Map();
  private readonly failureThreshold = 5;
  private readonly resetTimeoutMs = 15000;

  public recordFailure(engineId: string): void {
    const entry = this.circuitBreakers.get(engineId) || {
      failureCount: 0,
      lastFailureTime: 0,
      state: 'closed',
    };

    entry.failureCount++;
    entry.lastFailureTime = Date.now();

    if (entry.failureCount >= this.failureThreshold) {
      entry.state = 'open';
    }

    this.circuitBreakers.set(engineId, entry);
  }

  public recordSuccess(engineId: string): void {
    const entry = this.circuitBreakers.get(engineId);
    if (!entry) return;

    if (entry.state === 'half_open' || entry.state === 'closed') {
      entry.failureCount = 0;
      entry.state = 'closed';
    }
  }

  public getCircuitBreakerState(engineId: string): 'closed' | 'open' | 'half_open' {
    const entry = this.circuitBreakers.get(engineId);
    if (!entry) return 'closed';

    if (entry.state === 'open' && Date.now() - entry.lastFailureTime > this.resetTimeoutMs) {
      entry.state = 'half_open';
    }

    return entry.state;
  }

  public resetCircuitBreaker(engineId: string): void {
    const entry = this.circuitBreakers.get(engineId);
    if (entry) {
      entry.failureCount = 0;
      entry.state = 'closed';
      this.circuitBreakers.set(engineId, entry);
    }
  }

  public getOpenCircuits(): readonly string[] {
    const open: string[] = [];
    for (const [id, entry] of this.circuitBreakers.entries()) {
      if (this.getCircuitBreakerState(id) === 'open') {
        open.push(id);
      }
    }
    return open;
  }

  /**
   * Non-blocking background health check across all registered engines.
   */
  public async runBackgroundHealthCheck(
    registry?: EngineRegistry
  ): Promise<{
    healthyCount: number;
    unhealthyCount: number;
    engineReports: Record<string, boolean>;
    openCircuits: readonly string[];
  }> {
    const engineReports: Record<string, boolean> = {};
    let healthyCount = 0;
    let unhealthyCount = 0;

    if (registry) {
      const engines = registry.getAllEngines();
      for (const eng of engines) {
        try {
          const report = await eng.healthCheck();
          engineReports[eng.metadata.id] = report.healthy;
          if (report.healthy) healthyCount++;
          else unhealthyCount++;
        } catch {
          engineReports[eng.metadata.id] = false;
          unhealthyCount++;
        }
      }
    }

    return {
      healthyCount,
      unhealthyCount,
      engineReports,
      openCircuits: this.getOpenCircuits(),
    };
  }
}
