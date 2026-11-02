/**
 * M2 Intelligence AI - Phase 14: Restore Planner
 * 
 * Generates structured restore plans and previews, assessing component-level impact,
 * schema migration requirements, risk levels, and approval mandates.
 */

import type {
  BackupComponentCategory,
  BackupPackage,
  BackupScopeType,
  ComponentRestorePreview,
  RestorePlan,
  RestoreRiskLevel,
} from '../contracts/backup_restore.js';
import { ALL_BACKUP_COMPONENTS } from '../contracts/backup_restore.js';
import { EngineRegistry } from '../registry/EngineRegistry.js';

export class RestorePlanner {
  public plan(
    pkg: BackupPackage,
    options?: {
      scope?: BackupScopeType;
      selectedComponents?: readonly BackupComponentCategory[];
      currentCoreVersion?: string;
    }
  ): RestorePlan {
    const planId = `plan-rst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const targetScope = options?.scope ?? pkg.manifest.scope;
    const currentCoreVersion = options?.currentCoreVersion || '1.0.0-foundation';

    const targetComponents: readonly BackupComponentCategory[] =
      targetScope === 'full'
        ? pkg.manifest.includedComponents
        : options?.selectedComponents && options?.selectedComponents.length > 0
        ? options.selectedComponents.filter((c) => pkg.manifest.includedComponents.includes(c))
        : pkg.manifest.includedComponents;

    const previews: ComponentRestorePreview[] = [];
    const sourceVersion = pkg.manifest.versionMetadata.m2CoreVersion;
    const requiresMigration = sourceVersion !== currentCoreVersion;

    for (const comp of targetComponents) {
      const compItems = pkg.items.filter((i) => i.component === comp);
      const sizeBytes = compItems.reduce((acc, i) => acc + i.sizeBytes, 0);

      previews.push({
        component: comp,
        itemCount: compItems.length,
        sizeBytes,
        existingItemCount: 1, // Active engine baseline
        action: 'overwrite',
        requiresSchemaMigration: requiresMigration,
      });
    }

    // Determine risk level
    let riskLevel: RestoreRiskLevel = 'LOW';
    if (requiresMigration) {
      riskLevel = 'MEDIUM';
    }
    if (targetComponents.includes('permissions_policies') || targetComponents.includes('update_upgrade_matrix')) {
      riskLevel = 'HIGH';
    }
    if (pkg.manifest.omissions.some((o) => o.severity === 'critical')) {
      riskLevel = 'CRITICAL';
    }

    const requiresApproval = riskLevel === 'HIGH' || riskLevel === 'CRITICAL';

    return {
      planId,
      packageId: pkg.manifest.packageId,
      targetScope,
      targetComponents,
      previews,
      riskLevel,
      requiresApproval,
      preRestoreBackupRequired: true, // Non-negotiable safety invariant
      estimatedDurationMs: Math.max(50, previews.length * 15),
      createdAt: Date.now(),
    };
  }
}
