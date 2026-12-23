/**
 * M2 Runtime Observability & Monitoring Layer
 *
 * Lightweight in-app telemetry collector for the Development Environment:
 * - Captures runtime JS errors & unhandled Promise rejections
 * - Detects heavy main-thread work (long tasks > 50ms)
 * - Tracks API/network latency & failed requests (never clones bodies or leaks secrets)
 * - Samples browser heap memory when supported
 * - Samples live FPS only while the Monitor panel is actively subscribed
 */

import type { M2TelemetryEvent } from '@m2/core-contracts';

export interface RuntimeMonitorSnapshot {
  fps: number | null;
  memoryUsedMb: number | null;
  memoryLimitMb: number | null;
  totalErrors: number;
  totalWarnings: number;
  avgLatencyMs: number | null;
  slowRequestCount: number;
  longTaskCount: number;
  uptimeSeconds: number;
  events: readonly M2TelemetryEvent[];
  installed: boolean;
}

const MAX_EVENTS = 120;
const SLOW_REQUEST_MS = 1800;

function sanitizeMessage(raw: string): string {
  return (raw || '')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:key|token|secret)=)[^&\s]+/gi, '$1[REDACTED]')
    .slice(0, 260);
}

function sanitizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    return parsed.pathname.slice(0, 120);
  } catch {
    return sanitizeMessage(rawUrl).split('?')[0].slice(0, 120);
  }
}

class RuntimeMonitorService {
  private static instance: RuntimeMonitorService | null = null;
  private events: M2TelemetryEvent[] = [];
  private listeners = new Set<() => void>();
  private installed = false;
  private startedAt = Date.now();
  private latencies: number[] = [];
  private slowRequestCount = 0;
  private longTaskCount = 0;
  private totalErrors = 0;
  private totalWarnings = 0;
  private fps: number | null = null;
  private rafId: number | null = null;
  private fpsFrames = 0;
  private fpsWindowStart = 0;
  private fpsSubscribers = 0;
  private perfObserver: PerformanceObserver | null = null;
  private alertWebhookUrl = '';
  private lastAlertSentAt = 0;

  static getInstance(): RuntimeMonitorService {
    if (!this.instance) {
      this.instance = new RuntimeMonitorService();
    }
    return this.instance;
  }

  configureAlertWebhook(rawUrl: string): void {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) {
      this.alertWebhookUrl = '';
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') {
        this.alertWebhookUrl = parsed.toString();
      }
    } catch {
      this.alertWebhookUrl = '';
    }
  }

  install(): void {
    if (this.installed || typeof window === 'undefined') return;
    this.installed = true;
    this.startedAt = Date.now();

    try {
      const envUrl = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
        ?.VITE_M2_ALERT_WEBHOOK_URL;
      if (envUrl) this.configureAlertWebhook(envUrl);
    } catch {
      // Optional env hook
    }

    window.addEventListener('error', (event) => {
      const msg = event.message || event.error?.message || 'Unhandled runtime error';
      const source = event.filename ? sanitizeUrl(event.filename) : '';
      this.recordEvent({
        severity: 'error',
        category: 'runtime_error',
        message: source ? `${sanitizeMessage(msg)} (${source}:${event.lineno || 0})` : sanitizeMessage(msg),
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === 'string'
          ? event.reason
          : 'Unhandled promise rejection';
      this.recordEvent({
        severity: 'error',
        category: 'runtime_error',
        message: sanitizeMessage(reason),
      });
    });

    // Observe main-thread long tasks (>50ms) when browser supports PerformanceObserver
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        this.perfObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const duration = Math.round(entry.duration);
            if (duration >= 80) {
              this.longTaskCount += 1;
              this.recordEvent({
                severity: duration >= 250 ? 'warning' : 'info',
                category: 'performance',
                message: `Heavy main-thread task detected (${duration}ms)`,
                durationMs: duration,
              });
            }
          }
        });
        this.perfObserver.observe({ entryTypes: ['longtask'] });
      } catch {
        // Unsupported entry type in this browser — silently skip
      }
    }

    // Non-intrusive fetch latency & error observer (never crashes if window.fetch is getter-only)
    let fetchWrapped = false;
    if (typeof window.fetch === 'function') {
      try {
        const desc =
          Object.getOwnPropertyDescriptor(window, 'fetch') ||
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), 'fetch');
        const canAssignDirectly = !desc || Boolean(desc.writable) || typeof desc.set === 'function';
        const originalFetch = window.fetch.bind(window);
        const wrappedFetch = async (...args: Parameters<typeof fetch>): Promise<Response> => {
          const start = performance.now();
          const rawTarget =
            typeof args[0] === 'string'
              ? args[0]
              : args[0] instanceof URL
              ? args[0].toString()
              : (args[0] as Request)?.url || '';
          const cleanPath = sanitizeUrl(rawTarget);

          try {
            const response = await originalFetch(...args);
            const durationMs = Math.round(performance.now() - start);
            this.trackRequest(cleanPath, durationMs, response.status, response.ok);
            return response;
          } catch (err) {
            const durationMs = Math.round(performance.now() - start);
            this.trackRequest(
              cleanPath,
              durationMs,
              0,
              false,
              err instanceof Error ? err.message : 'Network error'
            );
            throw err;
          }
        };

        if (canAssignDirectly) {
          window.fetch = wrappedFetch;
          fetchWrapped = true;
        }
      } catch {
        fetchWrapped = false;
      }
    }

    // Fallback: observe /api/ request durations via Resource Timing API when fetch is read-only
    if (!fetchWrapped && typeof PerformanceObserver !== 'undefined') {
      try {
        const resourceObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const resEntry = entry as PerformanceResourceTiming;
            if (resEntry.initiatorType !== 'fetch' && resEntry.initiatorType !== 'xmlhttprequest') {
              continue;
            }
            const cleanPath = sanitizeUrl(resEntry.name);
            const durationMs = Math.round(resEntry.duration);
            const status =
              typeof (resEntry as PerformanceResourceTiming & { responseStatus?: number }).responseStatus === 'number'
                ? (resEntry as PerformanceResourceTiming & { responseStatus?: number }).responseStatus!
                : 200;
            this.trackRequest(cleanPath, durationMs, status, status === 0 ? true : status < 400);
          }
        });
        resourceObserver.observe({ entryTypes: ['resource'] });
      } catch {
        // Silently skip if resource timing observer is unavailable
      }
    }
  }

  private trackRequest(
    cleanPath: string,
    durationMs: number,
    status: number,
    ok: boolean,
    errMsg?: string
  ): void {
    // Ignore non-API static Vite assets to keep monitor crisp and actionable
    if (!cleanPath.startsWith('/api/')) return;

    this.latencies.push(durationMs);
    if (this.latencies.length > 50) this.latencies.shift();

    if (!ok) {
      this.recordEvent({
        severity: status >= 500 || status === 0 ? 'error' : 'warning',
        category: 'network',
        message: errMsg
          ? `Request failed ${cleanPath} (${sanitizeMessage(errMsg)})`
          : `HTTP ${status} on ${cleanPath} (${durationMs}ms)`,
        durationMs,
        metadata: { status },
      });
    } else if (durationMs >= SLOW_REQUEST_MS) {
      this.slowRequestCount += 1;
      this.recordEvent({
        severity: 'warning',
        category: 'network',
        message: `Slow API response on ${cleanPath} (${durationMs}ms)`,
        durationMs,
        metadata: { status },
      });
    }
  }

  recordEvent(input: {
    severity: M2TelemetryEvent['severity'];
    category: M2TelemetryEvent['category'];
    message: string;
    durationMs?: number;
    metadata?: Record<string, string | number | boolean>;
  }): void {
    const event: M2TelemetryEvent = {
      id: `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      appId: 'm2-intelligence-ai',
      severity: input.severity,
      category: input.category,
      message: sanitizeMessage(input.message),
      durationMs: input.durationMs,
      metadata: input.metadata,
      timestamp: Date.now(),
    };

    if (event.severity === 'error') {
      this.totalErrors += 1;
      this.dispatchErrorAlert(event);
    }
    if (event.severity === 'warning') this.totalWarnings += 1;

    this.events.unshift(event);
    if (this.events.length > MAX_EVENTS) {
      this.events.pop();
    }
    this.notify();
  }

  private dispatchErrorAlert(event: M2TelemetryEvent): void {
    if (!this.alertWebhookUrl || typeof navigator === 'undefined') return;
    const now = Date.now();
    // Throttle alerts to max 1 per 15 seconds so bursts never flood the webhook
    if (now - this.lastAlertSentAt < 15_000) return;
    this.lastAlertSentAt = now;
    try {
      const payload = JSON.stringify({
        source: 'm2-intelligence-ai',
        severity: event.severity,
        category: event.category,
        message: event.message,
        timestamp: event.timestamp,
      });
      if (typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(this.alertWebhookUrl, blob);
      }
    } catch {
      // Alert beacon must never throw or interfere with UX
    }
  }

  startFpsSampling(): () => void {
    this.fpsSubscribers += 1;
    if (this.fpsSubscribers === 1 && typeof window !== 'undefined') {
      this.fpsFrames = 0;
      this.fpsWindowStart = performance.now();
      const tick = (now: number) => {
        this.fpsFrames += 1;
        const elapsed = now - this.fpsWindowStart;
        if (elapsed >= 1000) {
          this.fps = Math.round((this.fpsFrames * 1000) / elapsed);
          this.fpsFrames = 0;
          this.fpsWindowStart = now;
          this.notify();
        }
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    return () => {
      this.fpsSubscribers = Math.max(0, this.fpsSubscribers - 1);
      if (this.fpsSubscribers === 0 && this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    };
  }

  clearEvents(): void {
    this.events = [];
    this.totalErrors = 0;
    this.totalWarnings = 0;
    this.slowRequestCount = 0;
    this.longTaskCount = 0;
    this.latencies = [];
    this.notify();
  }

  getSnapshot(): RuntimeMonitorSnapshot {
    const perfWithMem = performance as Performance & {
      memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
    };
    const memoryUsedMb = perfWithMem?.memory
      ? Math.round((perfWithMem.memory.usedJSHeapSize / (1024 * 1024)) * 10) / 10
      : null;
    const memoryLimitMb = perfWithMem?.memory
      ? Math.round((perfWithMem.memory.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10
      : null;

    const avgLatencyMs =
      this.latencies.length > 0
        ? Math.round(this.latencies.reduce((acc, v) => acc + v, 0) / this.latencies.length)
        : null;

    return {
      fps: this.fps,
      memoryUsedMb,
      memoryLimitMb,
      totalErrors: this.totalErrors,
      totalWarnings: this.totalWarnings,
      avgLatencyMs,
      slowRequestCount: this.slowRequestCount,
      longTaskCount: this.longTaskCount,
      uptimeSeconds: Math.max(0, Math.floor((Date.now() - this.startedAt) / 1000)),
      events: this.events.slice(),
      installed: this.installed,
    };
  }

  exportDiagnosticsJson(): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
        snapshot: this.getSnapshot(),
      },
      null,
      2
    );
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export const RuntimeMonitor = RuntimeMonitorService.getInstance();
