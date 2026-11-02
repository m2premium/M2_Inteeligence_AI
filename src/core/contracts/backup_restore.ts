/**
 * M2 Intelligence AI - Phase 14: Backup, Restore & Disaster Recovery Engine Contracts
 * 
 * Defines the complete enterprise disaster recovery, backup, restore,
 * verification, encryption, migration, and device storage export/import framework.
 * 
 * RESTORE SAFETY LIFECYCLE:
 * VALIDATE PACKAGE -> CHECK VERSION -> CHECK COMPATIBILITY -> CREATE CURRENT-STATE BACKUP
 * -> PLAN MIGRATION -> REQUIRE APPROVAL WHEN NECESSARY -> RESTORE -> VERIFY -> HEALTH CHECK
 * 
 * FAIL-SAFE ROLLBACK LIFECYCLE:
 * STOP -> ROLLBACK -> RESTORE PREVIOUS STATE -> VERIFY -> REPORT
 */

import type { EngineMetadata, EngineStatus, IEngine } from './engine.js';
import type { StateSnapshot } from './layers.js';

// ============================================================================
// 1. Core Scopes & Components
// ============================================================================

export type BackupScopeType = 'full' | 'selective';

export type BackupComponentCategory =
  | 'ai_configuration'            // Layer 01: AI Core config, models, system instructions
  | 'neural_intelligence'         // Layer 02: Neural Intelligence config & model references
  | 'agent_state'                 // Layer 03: Agent configurations, goals, states
  | 'knowledge_indexes'           // Layer 04: Research documents, citations, indexes
  | 'memory_learned_knowledge'    // Layer 05: Memory tiers, learned concepts, episodic logs
  | 'tool_configuration'          // Layer 06: Tool registry, execution policies
  | 'developer_projects'          // Layer 07: Dev workspaces, AST models, app configs
  | 'build_packages'              // Layer 08: Build manifests, artifact metadata
  | 'deployment_records'          // Layer 09: Device targets, deployment histories
  | 'automation_workflows'        // Layer 10: Workflow definitions, triggers, step graphs
  | 'permissions_policies'        // Layer 11: Security rules, access control policies
  | 'verification_audit'          // Layer 12: Test suites, audit verification logs
  | 'error_recovery_history'      // Layer 13: Incident records, healing history
  | 'update_upgrade_matrix'       // Layer 14: Version registry, update history
  | 'migration_metadata'          // Layer 15: Schema migration states, applied steps
  | 'application_settings'        // System settings, preferences, UI configuration
  | 'user_preferences'            // Personalized user profiles, themes, defaults
  | 'internal_state';             // Critical foundation engine states

export const ALL_BACKUP_COMPONENTS: readonly BackupComponentCategory[] = [
  'ai_configuration',
  'neural_intelligence',
  'agent_state',
  'knowledge_indexes',
  'memory_learned_knowledge',
  'tool_configuration',
  'developer_projects',
  'build_packages',
  'deployment_records',
  'automation_workflows',
  'permissions_policies',
  'verification_audit',
  'error_recovery_history',
  'update_upgrade_matrix',
  'migration_metadata',
  'application_settings',
  'user_preferences',
  'internal_state',
] as const;

// ============================================================================
// 2. Backup Package Manifest & Metadata
// ============================================================================

export interface BackupItemRecord {
  readonly itemId: string;
  readonly component: BackupComponentCategory;
  readonly key: string;
  readonly sha256: string;
  readonly sizeBytes: number;
  readonly contentType: 'json' | 'binary' | 'text';
  readonly encrypted: boolean;
  readonly data: unknown;
}

export interface BackupOmissionWarning {
  readonly component: BackupComponentCategory;
  readonly key?: string;
  readonly reason: string;
  readonly severity: 'info' | 'warning' | 'critical';
  readonly timestamp: number;
}

export interface BackupVersionMetadata {
  readonly m2CoreVersion: string;
  readonly manifestSchemaVersion: string;
  readonly componentVersions: Record<string, string>;
  readonly minCompatibleCoreVersion: string;
  readonly migrationLineage: readonly string[];
}

export interface BackupPackageManifest {
  readonly packageId: string;
  readonly label: string;
  readonly description: string;
  readonly scope: BackupScopeType;
  readonly includedComponents: readonly BackupComponentCategory[];
  readonly excludedComponents: readonly BackupComponentCategory[];
  readonly createdAt: number;
  readonly createdBy: string;
  readonly versionMetadata: BackupVersionMetadata;
  readonly totalItems: number;
  readonly totalSizeBytes: number;
  readonly encrypted: boolean;
  readonly encryptionAlgorithm?: string;
  readonly keyDerivationAlgorithm?: string;
  readonly omissions: readonly BackupOmissionWarning[];
  readonly packageSha256: string;
  readonly manifestSignature?: string;
}

export interface BackupPackage {
  readonly manifest: BackupPackageManifest;
  readonly items: readonly BackupItemRecord[];
  readonly serializedAt: number;
}

// ============================================================================
// 3. Encryption Interfaces
// ============================================================================

export interface BackupEncryptionOptions {
  readonly enabled: boolean;
  readonly passphrase?: string;
  readonly keyId?: string;
  readonly algorithm?: 'aes-256-gcm' | 'mock-vault';
}

export interface IBackupEncryptionService {
  encryptPayload(plainText: string, options: BackupEncryptionOptions): Promise<{ cipherText: string; salt: string; iv: string }>;
  decryptPayload(cipherText: string, salt: string, iv: string, options: BackupEncryptionOptions): Promise<string>;
}

// ============================================================================
// 4. Storage & Provider Interfaces
// ============================================================================

export type StorageProviderType = 'device_local' | 'browser_indexeddb' | 'memory' | 'filesystem_download';

export interface StorageCapabilityProfile {
  readonly providerType: StorageProviderType;
  readonly providerName: string;
  readonly isAvailable: boolean;
  readonly isOfflineCapable: boolean;
  readonly supportsStreaming: boolean;
  readonly totalSpaceBytes: number;
  readonly usedSpaceBytes: number;
  readonly availableSpaceBytes: number;
}

export interface ExportResult {
  readonly success: boolean;
  readonly destinationId: string;
  readonly exportedBytes: number;
  readonly exportedAt: number;
  readonly filePathOrKey: string;
  readonly error?: string;
}

export interface ImportResult {
  readonly success: boolean;
  readonly packageId: string;
  readonly importedBytes: number;
  readonly importedPackage?: BackupPackage;
  readonly error?: string;
}

export interface IDeviceStorageAdapter {
  readonly providerType: StorageProviderType;
  getCapabilities(): Promise<StorageCapabilityProfile>;
  writeBackupPackage(pkg: BackupPackage): Promise<ExportResult>;
  readBackupPackage(packageIdOrPath: string): Promise<BackupPackage>;
  listAvailablePackages(): Promise<readonly { packageId: string; sizeBytes: number; modifiedAt: number }[]>;
  deletePackage(packageId: string): Promise<boolean>;
}

// ============================================================================
// 5. Pre-Validation & Compatibility
// ============================================================================

export type ValidationSeverity = 'valid' | 'warning' | 'incompatible' | 'corrupted' | 'tampered';

export interface BackupIntegrityCheckResult {
  readonly valid: boolean;
  readonly status: ValidationSeverity;
  readonly packageId: string;
  readonly checkedItemsCount: number;
  readonly mismatchedHashes: readonly string[];
  readonly issues: readonly string[];
  readonly checkedAt: number;
}

export interface BackupCompatibilityCheckResult {
  readonly compatible: boolean;
  readonly sourceVersion: string;
  readonly targetVersion: string;
  readonly requiresMigration: boolean;
  readonly breakingChangesDetected: readonly string[];
  readonly deprecations: readonly string[];
  readonly neuralAssessment?: {
    readonly confidence: number;
    readonly riskSummary: string;
  };
}

export type CompatibilityCheckResult = BackupCompatibilityCheckResult;

// ============================================================================
// 6. Restore Planning, Checkpoints & Safety
// ============================================================================

export type RestoreRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ComponentRestorePreview {
  readonly component: BackupComponentCategory;
  readonly itemCount: number;
  readonly sizeBytes: number;
  readonly existingItemCount: number;
  readonly action: 'overwrite' | 'merge' | 'skip';
  readonly requiresSchemaMigration: boolean;
}

export interface RestorePlan {
  readonly planId: string;
  readonly packageId: string;
  readonly targetScope: BackupScopeType;
  readonly targetComponents: readonly BackupComponentCategory[];
  readonly previews: readonly ComponentRestorePreview[];
  readonly riskLevel: RestoreRiskLevel;
  readonly requiresApproval: boolean;
  readonly preRestoreBackupRequired: boolean;
  readonly estimatedDurationMs: number;
  readonly createdAt: number;
}

export type RestoreLifecycleStage =
  | 'VALIDATE_PACKAGE'
  | 'CHECK_VERSION'
  | 'CHECK_COMPATIBILITY'
  | 'CREATE_CURRENT_STATE_BACKUP'
  | 'PLAN_MIGRATION'
  | 'REQUIRE_APPROVAL_WHEN_NECESSARY'
  | 'RESTORE'
  | 'VERIFY'
  | 'HEALTH_CHECK';

export type RollbackLifecycleStage =
  | 'STOP'
  | 'ROLLBACK'
  | 'RESTORE_PREVIOUS_STATE'
  | 'VERIFY'
  | 'REPORT';

export interface RestoreCheckpointRecord {
  readonly stage: RestoreLifecycleStage | RollbackLifecycleStage;
  readonly status: 'pending' | 'success' | 'failed' | 'skipped';
  readonly timestamp: number;
  readonly durationMs: number;
  readonly notes?: string;
  readonly error?: string;
}

export interface RestoreExecutionResult {
  readonly success: boolean;
  readonly planId: string;
  readonly packageId: string;
  readonly restoredComponents: readonly BackupComponentCategory[];
  readonly preRestoreSnapshotId: string;
  readonly checkpoints: readonly RestoreCheckpointRecord[];
  readonly postRestoreHealth: boolean;
  readonly rolledBack: boolean;
  readonly rollbackReport?: RollbackReport;
  readonly error?: string;
  readonly durationMs: number;
}

export interface RollbackReport {
  readonly rollbackExecuted: boolean;
  readonly originalSnapshotId: string;
  readonly stages: readonly RestoreCheckpointRecord[];
  readonly systemRestoredToStable: boolean;
  readonly timestamp: number;
  readonly errorDetails: string;
}

// ============================================================================
// 7. Background Jobs & Interruption
// ============================================================================

export type JobType = 'backup' | 'restore' | 'export' | 'import' | 'validate';
export type JobStatus = 'queued' | 'running' | 'completed' | 'cancelled' | 'failed' | 'interrupted';

export interface BackgroundJobProgress {
  readonly jobId: string;
  readonly type: JobType;
  readonly status: JobStatus;
  readonly percent: number; // 0 to 100
  readonly currentStage: string;
  readonly processedItems: number;
  readonly totalItems: number;
  readonly startTime: number;
  readonly error?: string;
}

// ============================================================================
// 8. Backup History & Audit Records
// ============================================================================

export interface BackupHistoryEntry {
  readonly id: string;
  readonly packageId: string;
  readonly label: string;
  readonly operation: 'backup_created' | 'package_exported' | 'package_imported' | 'restore_executed' | 'restore_rolled_back';
  readonly scope: BackupScopeType;
  readonly sizeBytes: number;
  readonly itemsCount: number;
  readonly success: boolean;
  readonly timestamp: number;
  readonly details?: Record<string, unknown>;
}

// ============================================================================
// 9. Settings Integration Interfaces (Settings → Backup & Restore)
// ============================================================================

export interface CreateBackupRequest {
  readonly label: string;
  readonly description?: string;
  readonly scope: BackupScopeType;
  readonly selectedComponents?: readonly BackupComponentCategory[];
  readonly encryption?: BackupEncryptionOptions;
}

export interface ExportBackupRequest {
  readonly packageId: string;
  readonly destinationProvider?: StorageProviderType;
}

export interface ImportBackupRequest {
  readonly rawPackage: BackupPackage | string;
  readonly sourceProvider?: StorageProviderType;
}

export interface RestoreRequest {
  readonly packageId: string;
  readonly scope?: BackupScopeType;
  readonly selectedComponents?: readonly BackupComponentCategory[];
  readonly approvalConfirmed?: boolean;
  readonly encryptionPassphrase?: string;
}

export interface ISettingsBackupRestoreService {
  createBackup(request: CreateBackupRequest, onProgress?: (progress: BackgroundJobProgress) => void): Promise<BackupPackage>;
  exportBackupPackage(request: ExportBackupRequest): Promise<ExportResult>;
  importBackupPackage(request: ImportBackupRequest): Promise<ImportResult>;
  planRestore(packageId: string, options?: { scope?: BackupScopeType; selectedComponents?: readonly BackupComponentCategory[] }): Promise<RestorePlan>;
  restore(request: RestoreRequest, onProgress?: (progress: BackgroundJobProgress) => void): Promise<RestoreExecutionResult>;
  getBackupHistory(): Promise<readonly BackupHistoryEntry[]>;
  getStorageCapabilities(): Promise<readonly StorageCapabilityProfile[]>;
  validatePackage(packageIdOrPkg: string | BackupPackage): Promise<BackupIntegrityCheckResult>;
  cancelCurrentJob(jobId: string): Promise<boolean>;
}

// ============================================================================
// 10. Unified Layer 16 Engine Contract (Extended)
// ============================================================================

export interface IBackupRestoreDisasterRecoveryEngine extends IEngine {
  readonly metadata: EngineMetadata;
  getStatus(): EngineStatus;

  // Legacy snapshot compatibility (Layer 16 Foundation)
  createSnapshot(label: string): Promise<StateSnapshot>;
  restoreSnapshot(snapshotId: string): Promise<{ readonly restored: boolean; readonly snapshot: StateSnapshot }>;
  listSnapshots(): readonly StateSnapshot[];
  verifySnapshotIntegrity(snapshotId: string): Promise<boolean>;
  deleteSnapshot(snapshotId: string): Promise<boolean>;

  // Phase 14 Comprehensive Disaster Recovery & Backup Capabilities
  createFullBackup(label?: string, encryption?: BackupEncryptionOptions): Promise<BackupPackage>;
  createSelectiveBackup(
    components: readonly BackupComponentCategory[],
    label?: string,
    encryption?: BackupEncryptionOptions
  ): Promise<BackupPackage>;

  validatePackage(pkg: BackupPackage): Promise<BackupIntegrityCheckResult>;
  planRestore(packageId: string, options?: { scope?: BackupScopeType; selectedComponents?: readonly BackupComponentCategory[] }): Promise<RestorePlan>;
  executeRestore(plan: RestorePlan, options?: { passphrase?: string; abortSignal?: AbortSignal }): Promise<RestoreExecutionResult>;
  
  exportPackage(packageId: string, provider?: StorageProviderType): Promise<ExportResult>;
  importPackage(raw: BackupPackage | string): Promise<ImportResult>;

  getHistory(): readonly BackupHistoryEntry[];
  getPackage(packageId: string): BackupPackage | undefined;
  listPackages(): readonly BackupPackageManifest[];
  deletePackage(packageId: string): Promise<boolean>;

  getSettingsService(): ISettingsBackupRestoreService;
}
