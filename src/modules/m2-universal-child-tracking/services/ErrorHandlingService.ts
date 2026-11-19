/**
 * Error Handling Service for M2 Universal Child Tracking Module
 * Classifies network, auth, permission, consent, ownership, and validation faults,
 * provides retry backoff calculation, and ensures user-safe error messages.
 */

import type { StructuredModuleError, TrackingErrorCategory } from '../contracts.js';

export class ErrorHandlingService {
  public createError(
    category: TrackingErrorCategory,
    code: string,
    message: string,
    options?: {
      retryable?: boolean;
      statusCode?: number;
      details?: Record<string, unknown>;
    }
  ): StructuredModuleError {
    return {
      category,
      code,
      message,
      retryable: options?.retryable ?? (category === 'NETWORK'),
      statusCode: options?.statusCode,
      timestamp: Date.now(),
      details: options?.details,
    };
  }

  public fromHttpResponse(statusCode: number, body: Record<string, unknown> | undefined): StructuredModuleError {
    const code = String(body?.code || `HTTP_${statusCode}`);
    const message = String(body?.error || body?.message || `Tracking API returned HTTP ${statusCode}.`);

    if (statusCode === 401) {
      return this.createError('AUTH', code, message, { retryable: false, statusCode });
    }
    if (statusCode === 403) {
      const isOwnership = code.includes('OWNERSHIP') || code.includes('CROSS_FAMILY');
      const isConsent = code.includes('CONSENT') || code.includes('PAIRING');
      const cat: TrackingErrorCategory = isOwnership ? 'OWNERSHIP' : isConsent ? 'CONSENT' : 'PERMISSION';
      return this.createError(cat, code, message, { retryable: false, statusCode });
    }
    if (statusCode === 400 || statusCode === 404 || statusCode === 422) {
      return this.createError('VALIDATION', code, message, { retryable: false, statusCode });
    }
    if (statusCode >= 500 || statusCode === 429) {
      return this.createError('NETWORK', code, message, { retryable: true, statusCode });
    }
    return this.createError('INTERNAL', code, message, { retryable: false, statusCode });
  }

  public fromException(err: unknown, fallbackCode = 'UNEXPECTED_ERROR'): StructuredModuleError {
    if (err && typeof err === 'object' && 'category' in err && 'code' in err && 'message' in err) {
      return err as StructuredModuleError;
    }
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    const isNetwork =
      lower.includes('fetch') ||
      lower.includes('network') ||
      lower.includes('timeout') ||
      lower.includes('abort') ||
      lower.includes('econnrefused');

    return this.createError(
      isNetwork ? 'NETWORK' : 'INTERNAL',
      isNetwork ? 'NETWORK_UNREACHABLE' : fallbackCode,
      msg,
      { retryable: isNetwork }
    );
  }

  public computeBackoffDelayMs(attempt: number, baseMs = 250, maxMs = 4000): number {
    const exp = Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempt - 1)));
    const jitter = Math.floor(Math.random() * 80);
    return exp + jitter;
  }
}
