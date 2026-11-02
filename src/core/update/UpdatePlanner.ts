/**
 * M2 Intelligence AI - Update Planning Engine
 * Generates the formal 12-stage staged update plan with dependency topology,
 * risk classification, and atomic rollback contingencies.
 */

import type {
  UpdateManifest,
  UpdatePlanV2,
  UpdateMode,
  StagedUpdateStep,
  CompatibilityEvaluation,
} from '../contracts/update_upgrade.js';
import { SemVer } from './SemVer.js';

export class UpdatePlanner {
  public static createPlan(
    manifest: UpdateManifest,
    compatibility: CompatibilityEvaluation,
    mode: UpdateMode = 'manual'
  ): UpdatePlanV2 {
    const planId = `plan-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // Determine risk level based on compatibility evaluation and urgency
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (manifest.urgency === 'security_critical') {
      riskLevel = 'critical';
    } else if (compatibility.isBreaking || manifest.urgency === 'breaking') {
      riskLevel = 'high';
    } else if (manifest.urgency === 'enhancement' || compatibility.warnings.length > 0) {
      riskLevel = 'medium';
    }

    // Define the 12-stage lifecycle steps
    const steps: StagedUpdateStep[] = [
      {
        stepNumber: 1,
        stage: 'DISCOVER_UPDATE',
        name: 'Discover Update Package',
        description: `Package "${manifest.packageId}" discovered and parsed from provider.`,
        isAtomic: true,
      },
      {
        stepNumber: 2,
        stage: 'ANALYZE_CURRENT_VERSION',
        name: 'Analyze Current System State',
        description: 'Audits active versions across all 17 foundation engines and applications.',
        isAtomic: true,
      },
      {
        stepNumber: 3,
        stage: 'CHECK_COMPATIBILITY',
        name: 'Evaluate Compatibility & Dependencies',
        description: `Compatibility score: ${(compatibility.score * 100).toFixed(0)}%. Invariants validated.`,
        isAtomic: true,
      },
      {
        stepNumber: 4,
        stage: 'CREATE_BACKUP',
        name: 'Capture Pre-Update State Snapshot',
        description: 'Creates pre-update state snapshot via Layer 16 BackupRestoreRollbackEngine.',
        isAtomic: true,
      },
      {
        stepNumber: 5,
        stage: 'PLAN_MIGRATION',
        name: 'Generate Migration Topological DAG',
        description: 'Plans ordered execution of data transforms and configuration migrations.',
        isAtomic: true,
      },
      {
        stepNumber: 6,
        stage: 'APPLY_UPDATE',
        name: 'Apply Component Updates',
        description: `Applies binary/contract upgrades for ${manifest.components.length} component(s).`,
        isAtomic: true,
      },
      {
        stepNumber: 7,
        stage: 'MIGRATE_DATA_CONFIGURATION',
        name: 'Migrate Schemas & Configurations',
        description: 'Applies reversible schema transforms and updates configuration records.',
        isAtomic: true,
      },
      {
        stepNumber: 8,
        stage: 'BUILD_VALIDATE',
        name: 'Validate Package & Component Integrity',
        description: 'Runs compile/build verification via Layer 08 BuildPackageEngine.',
        isAtomic: true,
      },
      {
        stepNumber: 9,
        stage: 'TEST',
        name: 'Execute Integration Test Suite',
        description: 'Runs automated integration probes to detect contract regressions.',
        isAtomic: true,
      },
      {
        stepNumber: 10,
        stage: 'VERIFY',
        name: 'Post-Update Verification & Invariants',
        description: 'Deep architectural verification via Layer 12 VerificationTestingEngine.',
        isAtomic: true,
      },
      {
        stepNumber: 11,
        stage: 'HEALTH_CHECK',
        name: 'System-Wide Health Check',
        description: 'Confirms all 17 registered engines report healthy status.',
        isAtomic: true,
      },
      {
        stepNumber: 12,
        stage: 'COMMIT',
        name: 'Commit Update State & Promote Version',
        description: `Promotes active platform version to v${manifest.version} in Global Version Registry.`,
        isAtomic: true,
      },
    ];

    // Build reverse rollback plan
    const reverseSteps: string[] = [
      'Stop active operations and freeze incoming mutations',
      'Rollback applied schema migrations using reversible down() transforms',
      'Restore pre-update snapshot from Layer 16 Backup Engine',
      'Revert Global Version Registry component versions to pre-update baselines',
      'Run post-rollback verification probe to ensure healthy baseline state',
      'Generate failure audit report with root-cause diagnosis',
    ];

    return {
      planId,
      packageId: manifest.packageId,
      targetVersion: manifest.version,
      urgency: manifest.urgency,
      updateMode: mode,
      riskLevel,
      steps,
      preFlightChecksPassed: compatibility.compatible,
      backupSnapshotId: '',
      rollbackSupported: manifest.rollbackSupported,
      compatibility,
      rollbackPlan: {
        supported: manifest.rollbackSupported,
        reverseSteps,
        estimatedReversalTimeMs: 15,
      },
      createdAt: Date.now(),
    };
  }
}
