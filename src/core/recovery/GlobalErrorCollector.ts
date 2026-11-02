/**
 * M2 Intelligence AI - Layer 13: Global Error & Anomaly Collector
 * Ingests, normalizes, indexes, and de-duplicates system-wide anomalies
 * from engines, background tasks, and application workflows.
 */

import type { ErrorSeverity, GlobalErrorEvent } from '../contracts/error_recovery.js';

interface FlappingRecord {
  count: number;
  firstSeen: number;
  lastSeen: number;
}

export class GlobalErrorCollector {
  private readonly events: GlobalErrorEvent[] = [];
  private readonly eventsById: Map<string, GlobalErrorEvent> = new Map();
  private readonly flappingTracker: Map<string, FlappingRecord> = new Map();
  private readonly maxBufferSize = 200;
  private readonly flappingWindowMs = 3000;

  /**
   * Ingests a new error or anomaly into the global collector.
   */
  public ingestError(
    errorOrEvent: Partial<GlobalErrorEvent> | Error,
    sourceEngineId = 'system',
    severity: ErrorSeverity = 'ERROR'
  ): GlobalErrorEvent {
    const timestamp = Date.now();
    let name = 'ApplicationError';
    let message = 'An unspecified error occurred.';
    let stack: string | undefined;
    let rawError: unknown;
    let componentId = sourceEngineId;
    let errorType = 'RuntimeError';
    let context: Record<string, unknown> = {};
    let correlationId: string | undefined;

    if (errorOrEvent instanceof Error) {
      name = errorOrEvent.name || 'Error';
      message = errorOrEvent.message;
      stack = errorOrEvent.stack;
      rawError = errorOrEvent;
      if ('componentId' in errorOrEvent && typeof (errorOrEvent as any).componentId === 'string') {
        componentId = (errorOrEvent as any).componentId;
      }
      if ('context' in errorOrEvent && typeof (errorOrEvent as any).context === 'object') {
        context = { ...(errorOrEvent as any).context };
      }
    } else {
      name = errorOrEvent.name || 'ApplicationError';
      message = errorOrEvent.message || 'Unknown anomaly detected';
      stack = errorOrEvent.stack;
      componentId = errorOrEvent.componentId || errorOrEvent.sourceEngineId || sourceEngineId;
      errorType = errorOrEvent.errorType || 'RuntimeError';
      severity = errorOrEvent.severity || severity;
      context = errorOrEvent.context ? { ...errorOrEvent.context } : {};
      correlationId = errorOrEvent.correlationId;
      rawError = errorOrEvent.rawError ?? errorOrEvent;
    }

    // Storm & Flapping De-duplication check
    const signature = `${sourceEngineId}::${componentId}::${name}::${message}`;
    const flap = this.flappingTracker.get(signature);

    if (flap && timestamp - flap.lastSeen < this.flappingWindowMs) {
      flap.count++;
      flap.lastSeen = timestamp;
      context._flappingSuppressedCount = flap.count;
    } else {
      this.flappingTracker.set(signature, { count: 1, firstSeen: timestamp, lastSeen: timestamp });
    }

    const id = `anomaly-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
    const event: GlobalErrorEvent = {
      id,
      timestamp,
      sourceEngineId,
      componentId,
      errorType,
      name,
      message,
      stack,
      severity,
      correlationId,
      context,
      rawError,
    };

    this.events.unshift(event);
    this.eventsById.set(id, event);

    if (this.events.length > this.maxBufferSize) {
      const removed = this.events.pop();
      if (removed) {
        this.eventsById.delete(removed.id);
      }
    }

    return event;
  }

  public getEvent(id: string): GlobalErrorEvent | undefined {
    return this.eventsById.get(id);
  }

  public getAllEvents(): readonly GlobalErrorEvent[] {
    return [...this.events];
  }

  public queryEvents(filter: {
    sourceEngineId?: string;
    componentId?: string;
    severity?: ErrorSeverity;
    sinceTimestamp?: number;
    correlationId?: string;
  }): readonly GlobalErrorEvent[] {
    return this.events.filter((e) => {
      if (filter.sourceEngineId && e.sourceEngineId !== filter.sourceEngineId) return false;
      if (filter.componentId && e.componentId !== filter.componentId) return false;
      if (filter.severity && e.severity !== filter.severity) return false;
      if (filter.sinceTimestamp && e.timestamp < filter.sinceTimestamp) return false;
      if (filter.correlationId && e.correlationId !== filter.correlationId) return false;
      return true;
    });
  }

  public getFlappingStats(signature: string): FlappingRecord | undefined {
    return this.flappingTracker.get(signature);
  }

  public clear(): void {
    this.events.length = 0;
    this.eventsById.clear();
    this.flappingTracker.clear();
  }
}
