/**
 * M2 Intelligence AI - Layer 13: Recovery & Rollback Manager
 * Captures atomic pre-fix backups, executes compensating rollbacks if
 * self-healing fails verification, and preserves forensic diagnostics.
 */

import type {
  PreFixBackupSnapshot,
  RecoveryExecutionContext,
  RecoveryStrategy,
} from '../contracts/error_recovery.js';

export class RecoveryRollbackManager {
  private readonly snapshots: Map<string, PreFixBackupSnapshot> = new Map();

  /**
   * Captures an atomic pre-fix snapshot of the target component state.
   */
  public capturePreFixSnapshot(
    anomalyId: string,
    targetComponentId: string,
    initialState: Record<string, unknown> = {}
  ): PreFixBackupSnapshot {
    const timestamp = Date.now();
    const backupId = `snap-pre-fix-${timestamp}-${Math.random().toString(36).substring(2, 6)}`;
    const serialized = JSON.stringify(initialState);
    const snapshotHash = this.simpleHash(serialized);

    const snapshot: PreFixBackupSnapshot = {
      backupId,
      anomalyId,
      timestamp,
      targetComponentId,
      stateSnapshot: { ...initialState },
      snapshotHash,
    };

    this.snapshots.set(backupId, snapshot);
    return snapshot;
  }

  /**
   * Executes a compensating rollback using the strategy and the pre-fix snapshot.
   */
  public async executeCompensatingRollback(
    strategy: RecoveryStrategy,
    context: RecoveryExecutionContext
  ): Promise<{ success: boolean; rollbackReport: Record<string, unknown> }> {
    try {
      const rollbackSuccess = await strategy.rollbackRepair(context);
      return {
        success: rollbackSuccess,
        rollbackReport: {
          strategyId: strategy.id,
          targetComponentId: context.proposal.targetComponentId,
          backupId: context.backupSnapshot?.backupId,
          restoredAt: Date.now(),
          restorationConfirmed: rollbackSuccess,
        },
      };
    } catch (err) {
      return {
        success: false,
        rollbackReport: {
          strategyId: strategy.id,
          targetComponentId: context.proposal.targetComponentId,
          error: err instanceof Error ? err.message : String(err),
          restorationConfirmed: false,
        },
      };
    }
  }

  public getSnapshot(backupId: string): PreFixBackupSnapshot | undefined {
    return this.snapshots.get(backupId);
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }
}
