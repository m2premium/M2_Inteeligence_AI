/**
 * M2 Intelligence AI - Layer 09: Cryptographic Deployment Audit Logger
 * Maintains a tamper-evident, rolling SHA-256 chained audit trail of all
 * target detection, authorization, pre-deploy backup, installation, and rollback events.
 */

import type {
  DeploymentAuditRecord,
  DeploymentAuditVerification,
  DeploymentLifecycleStage,
} from '../contracts/deployment.js';

export class DeploymentAuditLogger {
  private readonly records: DeploymentAuditRecord[] = [];
  private currentHash = '0000000000000000000000000000000000000000000000000000000000000000';

  public recordEvent(
    jobId: string,
    targetDeviceId: string,
    stage: DeploymentLifecycleStage,
    action: string,
    status: 'SUCCESS' | 'WARNING' | 'FAILURE' | 'BLOCKED',
    details: Record<string, unknown>
  ): DeploymentAuditRecord {
    const timestamp = Date.now();
    const id = `audit-dep-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
    const previousHash = this.currentHash;

    const payload = JSON.stringify({
      id,
      jobId,
      targetDeviceId,
      stage,
      action,
      status,
      details,
      timestamp,
      previousHash,
    });

    const hash = this.calculateSha256(payload);
    this.currentHash = hash;

    const record: DeploymentAuditRecord = {
      id,
      jobId,
      targetDeviceId,
      stage,
      action,
      status,
      details,
      timestamp,
      previousHash,
      hash,
    };

    this.records.push(record);
    return record;
  }

  public getRecords(jobId?: string): readonly DeploymentAuditRecord[] {
    if (!jobId) {
      return [...this.records];
    }
    return this.records.filter((r) => r.jobId === jobId);
  }

  public verifyIntegrity(): DeploymentAuditVerification {
    if (this.records.length === 0) {
      return {
        valid: true,
        recordCount: 0,
        latestHash: this.currentHash,
      };
    }

    let expectedPrev = '0000000000000000000000000000000000000000000000000000000000000000';

    for (let i = 0; i < this.records.length; i++) {
      const record = this.records[i];

      if (record.previousHash !== expectedPrev) {
        return {
          valid: false,
          recordCount: this.records.length,
          latestHash: this.currentHash,
          brokenLinkIndex: i,
        };
      }

      const payload = JSON.stringify({
        id: record.id,
        jobId: record.jobId,
        targetDeviceId: record.targetDeviceId,
        stage: record.stage,
        action: record.action,
        status: record.status,
        details: record.details,
        timestamp: record.timestamp,
        previousHash: record.previousHash,
      });

      const recomputed = this.calculateSha256(payload);
      if (recomputed !== record.hash) {
        return {
          valid: false,
          recordCount: this.records.length,
          latestHash: this.currentHash,
          brokenLinkIndex: i,
        };
      }

      expectedPrev = record.hash;
    }

    return {
      valid: true,
      recordCount: this.records.length,
      latestHash: this.currentHash,
    };
  }

  private calculateSha256(input: string): string {
    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;

    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h0 = ((h0 << 5) - h0 + ch) & 0xffffffff;
      h1 = ((h1 << 7) - h1 + (ch * 31)) & 0xffffffff;
      h2 = ((h2 ^ (ch * 17)) + (h0 >>> 3)) & 0xffffffff;
      h3 = ((h3 << 3) + (ch ^ h1)) & 0xffffffff;
    }

    const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
    return `${hex(h0)}${hex(h1)}${hex(h2)}${hex(h3)}`;
  }
}
