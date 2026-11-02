/**
 * M2 Intelligence AI - Update Audit Trail
 * Cryptographically chained SHA-256 audit log tracking all update discovery,
 * validation, backup, migration, verification, and rollback operations.
 */

import type {
  UpdateAuditRecord,
  UpdateAuditVerification,
} from '../contracts/update_upgrade.js';
import { UpdatePackageValidator } from './UpdatePackageValidator.js';

export class UpdateAuditTrail {
  private readonly records: UpdateAuditRecord[] = [];
  private currentHash: string = '0000000000000000000000000000000000000000000000000000000000000000';

  public constructor() {
    this.recordAction({
      action: 'UPDATE_DISCOVERED',
      fromVersion: '2.0.0',
      toVersion: '2.0.0',
      status: 'SUCCESS',
      details: { message: 'Initialized M2 Layer 14 Update & Upgrade Audit Trail baseline.' },
    });
  }

  public recordAction(params: {
    action: UpdateAuditRecord['action'];
    planId?: string;
    packageId?: string;
    fromVersion: string;
    toVersion: string;
    status: UpdateAuditRecord['status'];
    details: Record<string, unknown>;
  }): UpdateAuditRecord {
    const timestamp = Date.now();
    const recordId = `rec-upd-${timestamp}-${Math.random().toString(36).substring(2, 6)}`;
    const previousHash = this.currentHash;

    const payload = JSON.stringify({
      recordId,
      timestamp,
      action: params.action,
      planId: params.planId,
      packageId: params.packageId,
      fromVersion: params.fromVersion,
      toVersion: params.toVersion,
      status: params.status,
      details: params.details,
      previousHash,
    });

    const rollingHash = UpdatePackageValidator.computeSha256(payload);
    this.currentHash = rollingHash;

    const record: UpdateAuditRecord = {
      recordId,
      timestamp,
      action: params.action,
      planId: params.planId,
      packageId: params.packageId,
      fromVersion: params.fromVersion,
      toVersion: params.toVersion,
      status: params.status,
      details: params.details,
      previousHash,
      rollingHash,
    };

    this.records.push(record);
    return record;
  }

  public getRecords(): readonly UpdateAuditRecord[] {
    return [...this.records];
  }

  public verifyIntegrity(): UpdateAuditVerification {
    if (this.records.length === 0) {
      return {
        valid: true,
        totalRecords: 0,
        lastVerifiedHash: this.currentHash,
      };
    }

    let expectedPrev = '0000000000000000000000000000000000000000000000000000000000000000';

    for (let i = 0; i < this.records.length; i++) {
      const rec = this.records[i];

      if (rec.previousHash !== expectedPrev) {
        return {
          valid: false,
          totalRecords: this.records.length,
          lastVerifiedHash: rec.rollingHash,
          brokenIndex: i,
          error: `Audit chain broken at record index ${i} (${rec.recordId}): previousHash mismatch.`,
        };
      }

      const payload = JSON.stringify({
        recordId: rec.recordId,
        timestamp: rec.timestamp,
        action: rec.action,
        planId: rec.planId,
        packageId: rec.packageId,
        fromVersion: rec.fromVersion,
        toVersion: rec.toVersion,
        status: rec.status,
        details: rec.details,
        previousHash: rec.previousHash,
      });

      const recomputed = UpdatePackageValidator.computeSha256(payload);
      if (recomputed !== rec.rollingHash) {
        return {
          valid: false,
          totalRecords: this.records.length,
          lastVerifiedHash: rec.rollingHash,
          brokenIndex: i,
          error: `Tamper detected at record index ${i} (${rec.recordId}): rollingHash signature mismatch.`,
        };
      }

      expectedPrev = rec.rollingHash;
    }

    return {
      valid: true,
      totalRecords: this.records.length,
      lastVerifiedHash: this.currentHash,
    };
  }
}
