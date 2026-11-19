/**
 * Logging & Diagnostics Service for M2 Universal Child Tracking Module
 * Maintains a redacted audit/diagnostic ring buffer (strips tokens & secrets).
 */

import type { DiagnosticLogEntry } from '../contracts.js';

const SENSITIVE_KEYS = new Set([
  'accesstoken',
  'refreshtoken',
  'appsecret',
  'secret',
  'authorization',
  'password',
  'token',
]);

export class LoggingDiagnosticsService {
  private readonly logs: DiagnosticLogEntry[] = [];
  private readonly maxLogs: number;

  constructor(maxLogs = 120) {
    this.maxLogs = maxLogs;
  }

  public log(
    level: 'info' | 'warn' | 'error',
    component: string,
    message: string,
    meta?: Record<string, unknown>
  ): DiagnosticLogEntry {
    const entry: DiagnosticLogEntry = {
      id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      level,
      component,
      message,
      redactedMeta: meta ? this.redactObject(meta) : undefined,
    };
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
    return entry;
  }

  public getLogs(limit = 50): readonly DiagnosticLogEntry[] {
    return this.logs.slice(-limit);
  }

  public clear(): void {
    this.logs.length = 0;
  }

  private redactObject(obj: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else if (typeof v === 'string' && (v.startsWith('eyJ') || v.startsWith('m2rt_') || v.startsWith('m2appsec_'))) {
        out[k] = `${v.slice(0, 6)}...[REDACTED]`;
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = this.redactObject(v as Record<string, unknown>);
      } else {
        out[k] = v;
      }
    }
    return out;
  }
}
