/**
 * M2 Intelligence AI - Phase 23: Final Release Readiness Contracts
 *
 * Defines the unified interfaces, data structures, blocker severity classifications,
 * release gate validation standards, and report formats for Phase 23.
 */

export type ReleaseBlockerSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface ReleaseFinding {
  readonly id: string;
  readonly component: string;
  readonly area:
    | 'ARCHITECTURE'
    | 'FUNCTIONAL'
    | 'SECURITY'
    | 'DATA_MIGRATION'
    | 'BACKUP_RESTORE'
    | 'VERSIONING'
    | 'BUILD_PACKAGE'
    | 'DEPLOYMENT'
    | 'PERFORMANCE';
  readonly severity: ReleaseBlockerSeverity;
  readonly title: string;
  readonly description: string;
  readonly evidence?: string;
  readonly mitigation: string;
  readonly isResolved: boolean;
  readonly releaseBlocking: boolean;
}

export interface ReleaseManifest {
  readonly releaseVersion: string;
  readonly codename: string;
  readonly releaseTimestamp: string;
  readonly gitCommitHash: string;
  readonly totalLayers: number;
  readonly totalEngines: number;
  readonly targetPlatforms: readonly ('web' | 'android' | 'ios' | 'windows' | 'node')[];
  readonly minSystemVersion: string;
  readonly supportedApiVersions: readonly string[];
  readonly checksumSha256: string;
}

export interface ArchitectureAuditResult {
  readonly status: 'PASS' | 'FAIL';
  readonly totalEngines: number;
  readonly activeEngines: number;
  readonly duplicateEnginesCount: number;
  readonly circularDependenciesCount: number;
  readonly hiddenInfrastructureEnforced: boolean;
  readonly details: readonly string[];
}

export interface WorkflowFunctionalItem {
  readonly workflowId: string;
  readonly name: string;
  readonly description: string;
  readonly stagesExecuted: number;
  readonly totalStages: number;
  readonly status: 'PASS' | 'FAIL' | 'PARTIAL';
  readonly latencyMs: number;
  readonly details: string;
}

export interface FunctionalVerificationResult {
  readonly status: 'PASS' | 'FAIL' | 'PARTIAL';
  readonly totalWorkflowsTested: number;
  readonly passedCount: number;
  readonly failedCount: number;
  readonly workflows: readonly WorkflowFunctionalItem[];
}

export interface SecurityReleaseCheckItem {
  readonly checkId: string;
  readonly name: string;
  readonly category: string;
  readonly status: 'PASS' | 'FAIL';
  readonly description: string;
  readonly defenseMechanism: string;
}

export interface SecurityReleaseCheckResult {
  readonly status: 'PASS' | 'FAIL';
  readonly totalChecks: number;
  readonly passedCount: number;
  readonly failedCount: number;
  readonly checks: readonly SecurityReleaseCheckItem[];
  readonly secretsExposed: number;
  readonly privilegeEscalationsDetected: number;
}

export interface DataMigrationAuditResult {
  readonly status: 'PASS' | 'FAIL';
  readonly databaseSchemaValid: boolean;
  readonly registeredMigrationsCount: number;
  readonly appliedMigrationsCount: number;
  readonly bidirectionalMigrationTested: boolean;
  readonly backwardCompatibilityValid: boolean;
  readonly forwardCompatibilityValid: boolean;
  readonly stateLossRisk: 'ZERO_RISK' | 'LOW_RISK' | 'MEDIUM_RISK' | 'CRITICAL_RISK';
  readonly preservedEntities: readonly string[];
}

export interface BackupReadinessResult {
  readonly status: 'PASS' | 'FAIL';
  readonly fullBackupSupported: boolean;
  readonly selectiveBackupSupported: boolean;
  readonly exportImportSupported: boolean;
  readonly restoreVerified: boolean;
  readonly sha256IntegrityVerified: boolean;
  readonly preRestoreSnapshotEnforced: boolean;
  readonly rollbackVerified: boolean;
  readonly userDataPreserved: boolean;
  readonly latestSnapshotChecksum: string;
}

export interface VersioningAuditResult {
  readonly status: 'PASS' | 'FAIL';
  readonly releaseVersion: string;
  readonly semverCompliant: boolean;
  readonly moduleVersionsConsistent: boolean;
  readonly manifestGenerated: boolean;
  readonly compatibilityRequirementsDocumented: boolean;
  readonly futureUpgradePathValid: boolean;
  readonly manifest: ReleaseManifest;
}

export interface BuildPackageReadinessResult {
  readonly status: 'PASS' | 'FAIL';
  readonly webPwaToolchainAvailable: boolean;
  readonly androidToolchainStatus: 'VERIFIED' | 'EMULATED_SANDBOX' | 'UNAVAILABLE';
  readonly iosToolchainStatus: 'VERIFIED' | 'EMULATED_SANDBOX' | 'UNAVAILABLE';
  readonly windowsToolchainStatus: 'VERIFIED' | 'EMULATED_SANDBOX' | 'UNAVAILABLE';
  readonly productionConfigValid: boolean;
  readonly packageMetadataValid: boolean;
  readonly applicationIntegrityValid: boolean;
  readonly verifiedArtifactsOnlyPolicyEnforced: boolean;
  readonly verifiedArtifacts: readonly string[];
}

export interface DeploymentReadinessResult {
  readonly status: 'PASS' | 'FAIL';
  readonly webPwaReady: boolean;
  readonly androidReady: boolean;
  readonly iosReady: boolean;
  readonly windowsReady: boolean;
  readonly deploymentPermissionsEnforced: boolean;
  readonly targetCompatibilityVerified: boolean;
  readonly rollbackProceduresOperational: boolean;
  readonly platformSecurityBypassAttempted: boolean;
}

export interface PerformanceFinalCheckItem {
  readonly dimension: string;
  readonly metric: string;
  readonly target: string;
  readonly measured: string;
  readonly status: 'PASS' | 'FAIL';
  readonly margin: string;
}

export interface PerformanceFinalCheckResult {
  readonly status: 'PASS' | 'FAIL';
  readonly dimensionsTested: number;
  readonly passedCount: number;
  readonly items: readonly PerformanceFinalCheckItem[];
}

export interface FinalReleaseGateResult {
  readonly isReady: boolean;
  readonly overallVerdict: 'READY' | 'NOT_READY';
  readonly gateChecks: {
    readonly noUnresolvedCriticalBlockers: boolean;
    readonly securityChecksPass: boolean;
    readonly coreIntegrationPasses: boolean;
    readonly dataIntegrityPasses: boolean;
    readonly backupRestorePasses: boolean;
    readonly updateRollbackPathsValid: boolean;
    readonly majorWorkflowsPass: boolean;
    readonly buildPackageStatusVerified: boolean;
    readonly knownLimitationsDocumented: boolean;
  };
  readonly criticalBlockersCount: number;
  readonly highBlockersCount: number;
  readonly mediumFindingsCount: number;
  readonly lowFindingsCount: number;
  readonly knownLimitations: readonly string[];
}

export interface FinalReleaseReadinessReport {
  readonly timestamp: number;
  readonly releaseVersion: string;
  readonly overallReadiness: 'READY' | 'NOT_READY';
  readonly architecture: ArchitectureAuditResult;
  readonly functional: FunctionalVerificationResult;
  readonly security: SecurityReleaseCheckResult;
  readonly dataMigration: DataMigrationAuditResult;
  readonly backupRestore: BackupReadinessResult;
  readonly versioning: VersioningAuditResult;
  readonly buildPackage: BuildPackageReadinessResult;
  readonly deployment: DeploymentReadinessResult;
  readonly performance: PerformanceFinalCheckResult;
  readonly blockerPolicy: {
    readonly criticalBlockers: readonly ReleaseFinding[];
    readonly highBlockers: readonly ReleaseFinding[];
    readonly mediumFindings: readonly ReleaseFinding[];
    readonly lowFindings: readonly ReleaseFinding[];
  };
  readonly releaseGate: FinalReleaseGateResult;
  readonly formattedSummary: string;
}

export interface IFinalReleaseReadinessAuditor {
  runFullReleaseAudit(): Promise<FinalReleaseReadinessReport>;
  getLatestReport(): FinalReleaseReadinessReport | null;
}
