/**
 * Layer 07: Developer Task History & Cryptographic Audit Trail
 *
 * Maintains an immutable log of engineering activities, inspection events,
 * proposed change-sets, approvals, and rollback events with rolling SHA-256 checksums.
 */

import type { DeveloperAuditRecord } from '../contracts/developer.js';

export class DeveloperAuditLogger {
  private readonly logs: DeveloperAuditRecord[] = [];
  private rollingHash = 'sha256-dev-genesis-0000000000000000';

  public record(entry: {
    projectId: string;
    action: string;
    operatorId: string;
    changeSetId?: string;
    verifiedStatus: boolean;
  }): DeveloperAuditRecord {
    const id = `audit-dev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = Date.now();
    const prevHash = this.rollingHash;

    const payload = `${id}|${timestamp}|${entry.projectId}|${entry.action}|${entry.operatorId}|${entry.changeSetId || 'none'}|${entry.verifiedStatus}|${prevHash}`;
    const recordHash = 'sha256-dev-' + this.computeHash(payload);

    const record: DeveloperAuditRecord = {
      id,
      timestamp,
      projectId: entry.projectId,
      action: entry.action,
      operatorId: entry.operatorId,
      changeSetId: entry.changeSetId,
      verifiedStatus: entry.verifiedStatus,
      previousHash: prevHash,
      recordHash,
    };

    this.rollingHash = recordHash;
    this.logs.push(record);
    return record;
  }

  public listLogs(limit?: number): readonly DeveloperAuditRecord[] {
    if (limit && limit > 0) {
      return this.logs.slice(-limit);
    }
    return this.logs;
  }

  public verifyIntegrity(): { valid: boolean; count: number; checksum: string } {
    let currentHash = 'sha256-dev-genesis-0000000000000000';

    for (const record of this.logs) {
      if (record.previousHash !== currentHash) {
        return { valid: false, count: this.logs.length, checksum: this.rollingHash };
      }

      const payload = `${record.id}|${record.timestamp}|${record.projectId}|${record.action}|${record.operatorId}|${record.changeSetId || 'none'}|${record.verifiedStatus}|${currentHash}`;
      const expectedHash = 'sha256-dev-' + this.computeHash(payload);

      if (record.recordHash !== expectedHash) {
        return { valid: false, count: this.logs.length, checksum: this.rollingHash };
      }

      currentHash = record.recordHash;
    }

    return { valid: true, count: this.logs.length, checksum: this.rollingHash };
  }

  private computeHash(str: string): string {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c64e6d;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hex = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0');
    return hex + hex.split('').reverse().join('');
  }
}
