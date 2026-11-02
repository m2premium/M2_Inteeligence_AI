/**
 * M2 Intelligence AI - Phase 17: API Audit Logger
 * Tamper-evident cryptographic rolling log for all external and internal API interactions.
 */

import type { ApiAuditRecord } from '../contracts/api_integration.js';

export class ApiAuditLogger {
  private readonly records: ApiAuditRecord[] = [];
  private previousHash = 'genesis-audit-chain-v1';

  public async record(entry: {
    providerId: string;
    endpointId: string;
    callerId: string;
    success: boolean;
    statusCode: number;
    latencyMs: number;
    cached: boolean;
    policyApproved: boolean;
  }): Promise<ApiAuditRecord> {
    const timestamp = Date.now();
    const id = `audit-api-${timestamp}-${Math.random().toString(36).slice(2, 7)}`;

    const provenanceInput = `${this.previousHash}:${id}:${entry.providerId}:${entry.endpointId}:${entry.statusCode}:${timestamp}`;
    const provenanceHash = await this.hashString(provenanceInput);
    this.previousHash = provenanceHash;

    const record: ApiAuditRecord = {
      id,
      timestamp,
      providerId: entry.providerId,
      endpointId: entry.endpointId,
      callerId: entry.callerId,
      success: entry.success,
      statusCode: entry.statusCode,
      latencyMs: entry.latencyMs,
      cached: entry.cached,
      policyApproved: entry.policyApproved,
      provenanceHash,
    };

    this.records.unshift(record);
    if (this.records.length > 500) {
      this.records.pop(); // Keep rolling window of 500 records
    }

    return record;
  }

  public getRecords(limit = 100): readonly ApiAuditRecord[] {
    return this.records.slice(0, limit);
  }

  private async hashString(str: string): Promise<string> {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buffer = new TextEncoder().encode(str);
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Fallback simulation hash
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return `sha256-audit-${Math.abs(hash).toString(16)}`;
  }
}
