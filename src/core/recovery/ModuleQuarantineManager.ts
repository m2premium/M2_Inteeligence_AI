/**
 * M2 Intelligence AI - Layer 13: Module Quarantine Manager
 * Implements the Failure Isolation Rule: Safely isolates genuinely failed individual
 * modules while strictly preventing shared-service failures from falsely quarantining
 * dependent consumer modules.
 */

import type { FailureClassificationType, ModuleQuarantineRecord } from '../contracts/error_recovery.js';

export class ModuleQuarantineManager {
  private readonly quarantineRecords: Map<string, ModuleQuarantineRecord> = new Map();

  /**
   * Evaluates and applies module isolation.
   * If the failure is a SHARED_SERVICE_FAILURE, it isolates the shared service handle
   * while strictly protecting dependent modules from being marked crashed or quarantined.
   */
  public quarantine(
    componentId: string,
    failureCategory: FailureClassificationType,
    reason: string,
    isSharedService = false
  ): ModuleQuarantineRecord {
    const existing = this.quarantineRecords.get(componentId);
    if (existing && existing.status === 'quarantined') {
      return existing;
    }

    const record: ModuleQuarantineRecord = {
      componentId,
      failureCategory,
      isSharedServiceFailure: isSharedService,
      isolatedAt: Date.now(),
      isolationReason: reason,
      bypassDependentQuarantine: isSharedService,
      status: 'quarantined',
    };

    this.quarantineRecords.set(componentId, record);
    return record;
  }

  /**
   * Refuses to quarantine a dependent consumer if the root cause was an upstream shared service.
   */
  public attemptDependentQuarantine(
    dependentComponentId: string,
    rootCauseSharedServiceId: string
  ): { quarantined: boolean; reason: string } {
    return {
      quarantined: false,
      reason: `Quarantine rejected: Dependent component '${dependentComponentId}' is a healthy consumer affected by upstream shared service '${rootCauseSharedServiceId}'. Failure isolation rule enforced.`,
    };
  }

  /**
   * Releases a module from quarantine once self-healing or operator intervention completes.
   */
  public release(componentId: string): boolean {
    const existing = this.quarantineRecords.get(componentId);
    if (!existing) return false;

    this.quarantineRecords.set(componentId, {
      ...existing,
      status: 'released',
      releasedAt: Date.now(),
    });
    return true;
  }

  public isQuarantined(componentId: string): boolean {
    const rec = this.quarantineRecords.get(componentId);
    return rec ? rec.status === 'quarantined' : false;
  }

  public getActiveQuarantines(): readonly ModuleQuarantineRecord[] {
    return Array.from(this.quarantineRecords.values()).filter((r) => r.status === 'quarantined');
  }

  public getAllRecords(): readonly ModuleQuarantineRecord[] {
    return Array.from(this.quarantineRecords.values());
  }

  public clear(): void {
    this.quarantineRecords.clear();
  }
}
