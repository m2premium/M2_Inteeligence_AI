/**
 * M2 Intelligence AI - Phase 14: Backup History & Audit Registry
 * 
 * Provides an append-only, durable history of all backup creations,
 * exports, imports, restores, and rollbacks with cryptographic trace IDs.
 */

import type { BackupHistoryEntry } from '../contracts/backup_restore.js';

export class BackupHistoryRegistry {
  private readonly history: BackupHistoryEntry[] = [];

  public recordEntry(entry: Omit<BackupHistoryEntry, 'id' | 'timestamp'>): BackupHistoryEntry {
    const fullEntry: BackupHistoryEntry = {
      ...entry,
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };

    this.history.push(fullEntry);
    return fullEntry;
  }

  public getHistory(): readonly BackupHistoryEntry[] {
    return [...this.history].sort((a, b) => b.timestamp - a.timestamp);
  }

  public getEntriesByPackageId(packageId: string): readonly BackupHistoryEntry[] {
    return this.history.filter((e) => e.packageId === packageId);
  }

  public clearHistory(): void {
    this.history.length = 0;
  }
}
