/**
 * M2 Intelligence AI - Layer 14: Update, Upgrade, Version & Migration Engine Contracts
 * Production-ready contract definitions for the 12-stage core lifecycle:
 * DISCOVER -> ANALYZE -> COMPATIBILITY -> BACKUP -> PLAN -> APPLY -> MIGRATE -> BUILD -> TEST -> VERIFY -> HEALTH CHECK -> COMMIT
 * With atomic rollback:
 * STOP -> ROLLBACK -> RESTORE -> VERIFY -> REPORT
 */

import type { EngineMetadata, EngineStatus, IEngine } from './engine.js';
import type { StateSnapshot } from './layers.js';

// ============================================================================
// Semantic Versioning & Version Registry
// ============================================================================

export interface SemanticVersion {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease?: string;
  readonly buildMetadata?: string;
  readonly raw: string;
}

export interface ComponentVersionInfo {
  readonly componentId: string;
  readonly componentType: 'core' | 'engine' | 'application' | 'plugin' | 'schema';
  readonly name: string;
  readonly version: string;
  readonly semver: SemanticVersion;
  readonly layer?: number;
  readonly minSystemVersion: string;
  readonly supportedApiVersions: readonly string[];
  readonly dependencies: readonly {
    readonly componentId: string;
    readonly versionRange: string;
    readonly optional?: boolean;
  }[];
  readonly deprecatedFeatures?: readonly DeprecatedFeature[];
}

export interface DeprecatedFeature {
  readonly featureName: string;
  readonly deprecatedInVersion: string;
  readonly sunsetInVersion: string;
  readonly replacement?: string;
  readonly migrationGuideUrl?: string;
}

// ============================================================================
// Update Manifest & Package Models
// ============================================================================

export type UpdateUrgency = 'routine' | 'enhancement' | 'security_critical' | 'breaking';
export type ReleaseChannel = 'stable' | 'beta' | 'nightly' | 'security_patch';

export interface ComponentUpdateItem {
  readonly targetComponentId: string;
  readonly fromVersionRange: string;
  readonly toVersion: string;
  readonly isBreaking: boolean;
  readonly migrationRequired: boolean;
  readonly schemaMigrationVersion?: string;
  readonly configTransformRequired?: boolean;
}

export interface UpdateManifest {
  readonly packageId: string;
  readonly targetSystem: 'm2_intelligence_ai';
  readonly version: string;
  readonly releaseChannel: ReleaseChannel;
  readonly urgency: UpdateUrgency;
  readonly releaseDate: string;
  readonly author: {
    readonly name: string;
    readonly publisherId: string;
    readonly organization: string;
    readonly verified: boolean;
  };
  readonly changelog: {
    readonly summary: string;
    readonly details: readonly string[];
    readonly breakingChanges: readonly string[];
    readonly securityPatches: readonly string[];
  };
  readonly requirements: {
    readonly minM2CoreVersion: string;
    readonly maxM2CoreVersion?: string;
    readonly requiredEngineVersions?: Record<string, string>;
  };
  readonly components: readonly ComponentUpdateItem[];
  readonly signature: {
    readonly algorithm: 'SHA-256' | 'ED25519-SHA256';
    readonly packageChecksum: string;
    readonly signatureValue: string;
    readonly publicKeyId: string;
    readonly signedAt: number;
  };
  readonly rollbackSupported: boolean;
}

export interface OfflineUpdatePackage {
  readonly packageId: string;
  readonly manifest: UpdateManifest;
  readonly payload: Record<string, unknown>;
  readonly rawChecksum: string;
  readonly isOfflineBundle: true;
}

// ============================================================================
// Compatibility & Dependency Analysis
// ============================================================================

export interface CompatibilityEvaluation {
  readonly compatible: boolean;
  readonly score: number; // 0.0 to 1.0
  readonly isBreaking: boolean;
  readonly blockers: readonly string[];
  readonly warnings: readonly string[];
  readonly dependencyViolations: readonly {
    readonly dependentId: string;
    readonly requiredDependency: string;
    readonly requiredRange: string;
    readonly actualVersion: string;
  }[];
  readonly apiIncompatibilities: readonly {
    readonly engineId: string;
    readonly requestedApiVersion: string;
    readonly supportedApiVersions: readonly string[];
  }[];
  readonly neuralReasoningSummary?: string;
}

// ============================================================================
// Migration Framework & Checkpoints
// ============================================================================

export interface DataMigrationStep {
  readonly id: string;
  readonly version: string;
  readonly name: string;
  readonly description: string;
  up: (context: MigrationExecutionContext) => Promise<void>;
  down: (context: MigrationExecutionContext) => Promise<void>;
}

export interface ConfigurationMigrationStep {
  readonly id: string;
  readonly targetComponentId: string;
  readonly fromVersion: string;
  readonly toVersion: string;
  transform: (oldConfig: Record<string, unknown>) => Record<string, unknown>;
  reverseTransform: (newConfig: Record<string, unknown>) => Record<string, unknown>;
}

export interface MigrationExecutionContext {
  readonly planId: string;
  readonly targetVersion: string;
  readonly isDryRun: boolean;
  readonly snapshotId?: string;
  log: (message: string) => void;
  recordCheckpoint: (checkpointName: string, state: Record<string, unknown>) => Promise<string>;
}

export interface MigrationCheckpoint {
  readonly id: string;
  readonly planId: string;
  readonly stage: string;
  readonly timestamp: number;
  readonly snapshotData: Record<string, unknown>;
  readonly verified: boolean;
}

// ============================================================================
// Update Modes & Policy
// ============================================================================

export type UpdateMode = 'manual' | 'approved_automatic' | 'scheduled' | 'critical';

export interface UpdatePolicyConfig {
  readonly mode: UpdateMode;
  readonly allowedChannels: readonly ReleaseChannel[];
  readonly autoApproveMinor: boolean;
  readonly autoApprovePatch: boolean;
  readonly autoApproveSecurityCritical: boolean;
  readonly allowBreakingWithoutPrompt: false; // Safety rule: Never allow breaking without prompt
  readonly maintenanceWindow?: {
    readonly startHourUtc: number;
    readonly endHourUtc: number;
    readonly daysOfWeek: readonly number[];
  };
  readonly requireBackupBeforeUpdate: true; // Hard invariant
  readonly notifyOnDiscovery: boolean;
}

// ============================================================================
// Core 12-Stage Lifecycle & Staged Plan
// ============================================================================

export type LifecycleStage =
  | 'DISCOVER_UPDATE'
  | 'ANALYZE_CURRENT_VERSION'
  | 'CHECK_COMPATIBILITY'
  | 'CREATE_BACKUP'
  | 'PLAN_MIGRATION'
  | 'APPLY_UPDATE'
  | 'MIGRATE_DATA_CONFIGURATION'
  | 'BUILD_VALIDATE'
  | 'TEST'
  | 'VERIFY'
  | 'HEALTH_CHECK'
  | 'COMMIT'
  | 'ROLLBACK'
  | 'RESTORE'
  | 'REPORT';

export interface StagedUpdateStep {
  readonly stepNumber: number;
  readonly stage: LifecycleStage;
  readonly name: string;
  readonly description: string;
  readonly targetComponentId?: string;
  readonly isAtomic: boolean;
  readonly checkpointId?: string;
}

export interface UpdatePlanV2 {
  readonly planId: string;
  readonly packageId: string;
  readonly targetVersion: string;
  readonly urgency: UpdateUrgency;
  readonly updateMode: UpdateMode;
  readonly riskLevel: 'low' | 'medium' | 'high' | 'critical';
  readonly steps: readonly StagedUpdateStep[];
  readonly preFlightChecksPassed: boolean;
  readonly backupSnapshotId: string;
  readonly rollbackSupported: boolean;
  readonly compatibility: CompatibilityEvaluation;
  readonly rollbackPlan: {
    readonly supported: boolean;
    readonly reverseSteps: readonly string[];
    readonly estimatedReversalTimeMs: number;
  };
  readonly createdAt: number;
}

export interface StageExecutionRecord {
  readonly stage: LifecycleStage;
  readonly status: 'success' | 'failed' | 'skipped';
  readonly durationMs: number;
  readonly checkpointId?: string;
  readonly error?: string;
  readonly notes?: string;
}

export interface UpdateExecutionResultV2 {
  readonly success: boolean;
  readonly successful: boolean; // Backward compatibility alias
  readonly planId: string;
  readonly appliedVersion: string;
  readonly previousVersion: string;
  readonly executionTimeMs: number;
  readonly stagesExecuted: readonly StageExecutionRecord[];
  readonly snapshotId: string;
  readonly rolledBack: boolean;
  readonly rollbackReport?: RollbackReport;
  readonly postUpdateHealth: {
    readonly healthy: boolean;
    readonly checkedEnginesCount: number;
    readonly activeAnomaliesCount: number;
  };
  readonly auditRecordHash: string;
  readonly logs: readonly string[];
  readonly log: readonly string[]; // Backward compatibility alias
}

export interface RollbackReport {
  readonly rollbackInitiatedAt: number;
  readonly reason: string;
  readonly snapshotId: string;
  readonly snapshotRestored: boolean;
  readonly schemaStepsReverted: readonly string[];
  readonly restoredVersion: string;
  readonly postRollbackHealthVerified: boolean;
  readonly durationMs: number;
}

// ============================================================================
// Self-Upgrade Protocol
// ============================================================================

export interface SelfUpgradeProposal {
  readonly proposalId: string;
  readonly proposedVersion: string;
  readonly reason: string;
  readonly improvements: readonly string[];
  readonly targetEngines: readonly string[];
  readonly riskScore: number; // 0.0 to 1.0
  readonly requiresPermission: true; // Hard safety rule: Never bypass permissions
  readonly permissionGranted: boolean;
  readonly sandboxValidationPassed: boolean;
  readonly generatedByAI: true;
  readonly timestamp: number;
}

// ============================================================================
// Update Providers & Sources
// ============================================================================

export interface IUpdateProvider {
  readonly providerId: string;
  readonly name: string;
  readonly providerType: 'online_cdn' | 'offline_bundle' | 'local_file';
  discoverAvailableUpdates(currentVersion: string, channel?: ReleaseChannel): Promise<readonly UpdateManifest[]>;
  fetchUpdatePackage(packageId: string): Promise<OfflineUpdatePackage>;
}

// ============================================================================
// Cryptographic Audit Trail
// ============================================================================

export interface UpdateAuditRecord {
  readonly recordId: string;
  readonly timestamp: number;
  readonly action:
    | 'UPDATE_DISCOVERED'
    | 'PACKAGE_VALIDATED'
    | 'COMPATIBILITY_CHECKED'
    | 'PLAN_CREATED'
    | 'BACKUP_CREATED'
    | 'MIGRATION_EXECUTED'
    | 'VERIFICATION_PASSED'
    | 'UPDATE_COMMITTED'
    | 'UPDATE_FAILED'
    | 'ROLLBACK_EXECUTED'
    | 'SELF_UPGRADE_PROPOSED';
  readonly planId?: string;
  readonly packageId?: string;
  readonly fromVersion: string;
  readonly toVersion: string;
  readonly status: 'SUCCESS' | 'FAILURE' | 'PENDING' | 'REVERTED';
  readonly details: Record<string, unknown>;
  readonly previousHash: string;
  readonly rollingHash: string;
}

export interface UpdateAuditVerification {
  readonly valid: boolean;
  readonly totalRecords: number;
  readonly lastVerifiedHash: string;
  readonly brokenIndex?: number;
  readonly error?: string;
}

// ============================================================================
// Status Tracking & Engine Contracts
// ============================================================================

export type UpdateEngineState =
  | 'idle'
  | 'discovering'
  | 'analyzing'
  | 'checking_compatibility'
  | 'backing_up'
  | 'planning'
  | 'applying'
  | 'migrating'
  | 'testing'
  | 'verifying'
  | 'health_checking'
  | 'committing'
  | 'rolling_back'
  | 'completed'
  | 'failed';

export interface UpdateEngineStatusReport {
  readonly state: UpdateEngineState;
  readonly currentPlanId?: string;
  readonly currentStage?: LifecycleStage;
  readonly progressPercentage: number;
  readonly currentVersion: string;
  readonly availableUpdatesCount: number;
  readonly lastUpdateResult?: UpdateExecutionResultV2;
  readonly activeQuarantinedUpdatesCount: number;
  readonly policy: UpdatePolicyConfig;
}

export interface IUpdateUpgradeEngineV2 extends IEngine {
  readonly metadata: EngineMetadata;
  getStatus(): EngineStatus;
  getCurrentState(): UpdateEngineStatusReport;
  getGlobalVersion(): string;
  getComponentVersions(): readonly ComponentVersionInfo[];

  // Provider & Discovery
  registerProvider(provider: IUpdateProvider): void;
  checkForUpdates(channel?: ReleaseChannel): Promise<readonly UpdateManifest[]>;
  importOfflinePackage(packageData: OfflineUpdatePackage): Promise<{ readonly valid: boolean; readonly manifest: UpdateManifest }>;

  // Planning & Execution
  planUpgrade(targetVersionOrPackageId: string, mode?: UpdateMode): Promise<UpdatePlanV2>;
  executeUpgrade(plan: UpdatePlanV2, options?: { readonly operatorId?: string; readonly background?: boolean }): Promise<UpdateExecutionResultV2>;
  executeRollback(snapshotId: string, reason: string): Promise<RollbackReport>;

  // Self-Upgrade
  proposeSelfUpgrade(targetVersion: string, reasoning: string): Promise<SelfUpgradeProposal>;
  approveAndExecuteSelfUpgrade(proposalId: string, operatorId: string): Promise<UpdateExecutionResultV2>;

  // Migration & Schema
  registerDataMigration(step: DataMigrationStep): void;
  registerConfigMigration(step: ConfigurationMigrationStep): void;
  getAppliedMigrations(): readonly string[];

  // Policy & Audit
  getPolicy(): UpdatePolicyConfig;
  updatePolicy(newPolicy: Partial<UpdatePolicyConfig>): void;
  getAuditRecords(): readonly UpdateAuditRecord[];
  verifyAuditIntegrity(): UpdateAuditVerification;
}
