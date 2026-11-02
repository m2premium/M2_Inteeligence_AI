/**
 * M2 Intelligence AI - Layer 09: Deployment & Installation Engine Contracts
 * Phase 9 Architecture Specification
 *
 * Core Lifecycle:
 * ARTIFACT
 *  -> TARGET DETECTION
 *  -> COMPATIBILITY CHECK
 *  -> DEPLOYMENT PLAN
 *  -> PERMISSION
 *  -> PRE-DEPLOY BACKUP
 *  -> DEPLOY/INSTALL
 *  -> VERIFY
 *  -> HEALTH CHECK
 *  -> FINAL STATUS
 *  -> ROLLBACK IF REQUIRED
 */

import type { IEngine } from './engine.js';
import type { BuildArtifactDetail, PackageOutputFormat, SupportedBuildPlatform } from './build.js';

// ============================================================================
// 1. Target Environment, Device & Architecture Types
// ============================================================================

export type DeploymentEnvironmentType =
  | 'local_device'
  | 'remote_device'
  | 'cloud_host'
  | 'edge_node'
  | 'emulator_simulator';

export type SupportedDeploymentPlatform =
  | 'android'
  | 'ios'
  | 'windows'
  | 'web'
  | 'linux_future'
  | 'wasm_future';

export type DeviceArchitecture =
  | 'arm64'
  | 'x86_64'
  | 'armv7'
  | 'x86'
  | 'universal'
  | 'wasm32';

export type DeviceConnectionState =
  | 'connected'
  | 'authorized'
  | 'unauthorized'
  | 'offline'
  | 'pairing';

export interface DeviceSecurityFeatures {
  readonly sandboxEnforced: boolean;
  readonly developerModeEnabled: boolean;
  readonly usbDebuggingEnabled?: boolean;
  readonly mdmManaged?: boolean;
  readonly sideloadingAllowed: boolean;
  readonly biometricsSupported: boolean;
}

export interface DeviceCapabilityProfile {
  readonly cpuArchitecture: DeviceArchitecture;
  readonly osName: string;
  readonly osVersion: string;
  readonly apiLevel?: number;
  readonly availableDiskBytes: number;
  readonly totalDiskBytes: number;
  readonly totalMemoryBytes: number;
  readonly availableMemoryBytes: number;
  readonly batteryLevel?: number;
  readonly isCharging?: boolean;
  readonly hasCellular?: boolean;
  readonly hasWifi?: boolean;
  readonly screenResolution?: string;
  readonly supportedAbis: readonly string[];
  readonly securityFeatures: DeviceSecurityFeatures;
}

export interface InstalledAppRecord {
  readonly appId: string;
  readonly appName: string;
  readonly version: string;
  readonly versionCode?: number;
  readonly installPath?: string;
  readonly installTimestamp: number;
  readonly lastHealthyTimestamp?: number;
  readonly activeArtifactHash: string;
  readonly appDataPreserved: boolean;
  readonly configurationSnapshotId?: string;
}

export interface DeploymentTargetDevice {
  readonly id: string;
  readonly name: string;
  readonly platform: SupportedDeploymentPlatform;
  readonly environmentType: DeploymentEnvironmentType;
  readonly connectionState: DeviceConnectionState;
  readonly connectionEndpoint?: string;
  readonly capabilities: DeviceCapabilityProfile;
  readonly isAuthorized: boolean;
  readonly authorizationFingerprint?: string;
  readonly installedApps: readonly InstalledAppRecord[];
  readonly lastSeen: number;
}

// ============================================================================
// 2. Deployment Operations & Lifecycle Stages
// ============================================================================

export type DeploymentOperationType =
  | 'install'
  | 'update'
  | 'uninstall'
  | 'rollback'
  | 'health_probe';

export type DeploymentLifecycleStage =
  | 'ARTIFACT_VALIDATION'
  | 'TARGET_DETECTION'
  | 'COMPATIBILITY_CHECK'
  | 'DEPLOYMENT_PLAN'
  | 'PERMISSION_AUTHORIZATION'
  | 'PRE_DEPLOY_BACKUP'
  | 'DEPLOY_INSTALL'
  | 'POST_INSTALL_VERIFY'
  | 'HEALTH_CHECK'
  | 'FINAL_STATUS'
  | 'ROLLBACK_RECOVERY';

export type DeploymentJobStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'rolled_back'
  | 'cancelled'
  | 'awaiting_authorization';

// ============================================================================
// 3. Artifact Input & Compatibility Validation
// ============================================================================

export interface DeploymentArtifactInput {
  readonly id: string;
  readonly name: string;
  readonly platform: SupportedDeploymentPlatform;
  readonly format: PackageOutputFormat | string;
  readonly version: string;
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly binaryDataUri?: string;
  readonly signingSignature?: string;
  readonly isVerified: boolean;
}

export interface ArtifactCompatibilityCheck {
  readonly compatible: boolean;
  readonly targetPlatformMatches: boolean;
  readonly architectureMatches: boolean;
  readonly minOsSatisfied: boolean;
  readonly targetDiskSpaceSufficient: boolean;
  readonly targetMemorySufficient: boolean;
  readonly permissionsPermitted: boolean;
  readonly signatureVerified: boolean;
  readonly blockingIssues: readonly string[];
  readonly warnings: readonly string[];
  readonly remediationSuggestions: readonly string[];
}

// ============================================================================
// 4. Deployment Planning & Authorization
// ============================================================================

export type DeploymentRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface DeploymentPlanRequest {
  readonly artifactId: string;
  readonly targetDeviceId: string;
  readonly operation?: DeploymentOperationType;
  readonly preserveData?: boolean;
  readonly requireBackup?: boolean;
  readonly customParameters?: Record<string, unknown>;
}

export interface DeploymentPlan {
  readonly planId: string;
  readonly targetDeviceId: string;
  readonly operation: DeploymentOperationType;
  readonly sourceArtifactId: string;
  readonly sourceArtifactVersion: string;
  readonly currentInstalledVersion?: string;
  readonly isUpgrade: boolean;
  readonly dataPreservationRequired: boolean;
  readonly backupRequired: boolean;
  readonly requiredPermissions: readonly string[];
  readonly riskLevel: DeploymentRiskLevel;
  readonly estimatedDurationMs: number;
  readonly executionSteps: readonly string[];
  readonly rollbackStrategy: string;
  readonly timestamp: number;
}

export interface AuthorizationCredentials {
  readonly operatorId: string;
  readonly secretPlaceholder?: string;
  readonly authorizationToken?: string;
  readonly bypassConfirm?: boolean;
}

export interface DeploymentAuthorization {
  readonly authorizationId: string;
  readonly isApproved: boolean;
  readonly authorizedBy: string;
  readonly timestamp: number;
  readonly targetDeviceId: string;
  readonly operation: DeploymentOperationType;
  readonly securityTokenHash: string;
  readonly restrictions: readonly string[];
}

// ============================================================================
// 5. Pre-Deploy Backup & Snapshot
// ============================================================================

export interface PreDeployBackupSnapshot {
  readonly backupId: string;
  readonly targetDeviceId: string;
  readonly appId: string;
  readonly previousVersion: string;
  readonly appDataSnapshotHash: string;
  readonly configurationSnapshotHash: string;
  readonly timestamp: number;
  readonly backupPath?: string;
  readonly sizeBytes: number;
  readonly verifiedRestorable: boolean;
}

// ============================================================================
// 6. Post-Install Health Verification & Rollback
// ============================================================================

export type HealthVerdict = 'HEALTHY' | 'DEGRADED' | 'CRITICAL_FAILURE';

export interface HealthCheckProbeResult {
  readonly probeName: string;
  readonly passed: boolean;
  readonly latencyMs: number;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

export interface PostInstallVerificationResult {
  readonly verified: boolean;
  readonly packageInstalled: boolean;
  readonly packageSignatureMatches: boolean;
  readonly processLaunchSuccessful: boolean;
  readonly endpointResponding: boolean;
  readonly ipcHeartbeatOk: boolean;
  readonly permissionIntegrityValid: boolean;
  readonly latencyMs: number;
  readonly diagnostics: readonly string[];
  readonly probes: readonly HealthCheckProbeResult[];
  readonly verdict: HealthVerdict;
}

export interface DeploymentRollbackResult {
  readonly success: boolean;
  readonly rollbackId: string;
  readonly targetDeviceId: string;
  readonly restoredVersion: string;
  readonly appDataRestored: boolean;
  readonly failedArtifactCleanedUp: boolean;
  readonly cleanupLogs: readonly string[];
  readonly durationMs: number;
}

export interface CleanupResult {
  readonly cleaned: boolean;
  readonly removedTemporaryFilesCount: number;
  readonly freedSpaceBytes: number;
  readonly errors: readonly string[];
}

// ============================================================================
// 7. Audit Trail & Logging
// ============================================================================

export type DeploymentLogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'SECURITY';

export interface DeploymentLogLine {
  readonly timestamp: number;
  readonly stage: DeploymentLifecycleStage;
  readonly level: DeploymentLogLevel;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

export interface DeploymentAuditRecord {
  readonly id: string;
  readonly jobId: string;
  readonly targetDeviceId: string;
  readonly stage: DeploymentLifecycleStage;
  readonly action: string;
  readonly status: 'SUCCESS' | 'WARNING' | 'FAILURE' | 'BLOCKED';
  readonly details: Record<string, unknown>;
  readonly timestamp: number;
  readonly previousHash: string;
  readonly hash: string;
}

export interface DeploymentAuditVerification {
  readonly valid: boolean;
  readonly recordCount: number;
  readonly latestHash: string;
  readonly brokenLinkIndex?: number;
}

// ============================================================================
// 8. Platform Deployment Adapters
// ============================================================================

export interface AdapterDeployResult {
  readonly success: boolean;
  readonly installedAppId: string;
  readonly installedVersion: string;
  readonly installPath?: string;
  readonly durationMs: number;
  readonly stdoutSummary: string;
  readonly error?: string;
  readonly handoffRequired?: boolean;
  readonly handoffInstructions?: string;
}

export interface IPlatformDeploymentAdapter {
  readonly platform: SupportedDeploymentPlatform;
  readonly displayName: string;
  readonly supportedEnvironments: readonly DeploymentEnvironmentType[];

  detectDevices(): Promise<readonly DeploymentTargetDevice[]>;
  checkCompatibility(
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput
  ): Promise<ArtifactCompatibilityCheck>;
  preparePreDeployBackup(
    target: DeploymentTargetDevice,
    appId: string
  ): Promise<PreDeployBackupSnapshot>;
  installArtifact(
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput,
    plan: DeploymentPlan
  ): Promise<AdapterDeployResult>;
  verifyInstallation(
    target: DeploymentTargetDevice,
    appId: string
  ): Promise<PostInstallVerificationResult>;
  executeRollback(
    target: DeploymentTargetDevice,
    backup: PreDeployBackupSnapshot
  ): Promise<DeploymentRollbackResult>;
  cleanupFailedDeployment(
    target: DeploymentTargetDevice,
    appId: string
  ): Promise<CleanupResult>;
}

// ============================================================================
// 9. Deployment Jobs & Lifecycle Report
// ============================================================================

export interface DeploymentJobRequest {
  readonly artifact: BuildArtifactDetail | DeploymentArtifactInput;
  readonly targetDeviceId: string;
  readonly operation?: DeploymentOperationType;
  readonly authorization?: AuthorizationCredentials;
  readonly autoRollbackOnFailure?: boolean;
  readonly preserveData?: boolean;
}

export interface DeploymentJobProgress {
  readonly jobId: string;
  readonly stage: DeploymentLifecycleStage;
  readonly percent: number;
  readonly status: DeploymentJobStatus;
  readonly message: string;
  readonly activeOperation: DeploymentOperationType;
  readonly targetDeviceId: string;
  readonly currentArtifactName: string;
}

export interface DeploymentLifecycleReport {
  readonly jobId: string;
  readonly targetDeviceId: string;
  readonly targetDeviceName: string;
  readonly platform: SupportedDeploymentPlatform;
  readonly operation: DeploymentOperationType;
  readonly status: DeploymentJobStatus;
  readonly artifactName: string;
  readonly deployedVersion: string;
  readonly previousVersion?: string;
  readonly stagesExecuted: readonly {
    readonly stage: DeploymentLifecycleStage;
    readonly durationMs: number;
    readonly success: boolean;
  }[];
  readonly compatibility: ArtifactCompatibilityCheck;
  readonly plan: DeploymentPlan;
  readonly authorization: DeploymentAuthorization;
  readonly backup?: PreDeployBackupSnapshot;
  readonly postInstallVerification?: PostInstallVerificationResult;
  readonly rollbackResult?: DeploymentRollbackResult;
  readonly totalDurationMs: number;
  readonly timestamp: number;
}

// ============================================================================
// 10. Deep Intelligence Bridges
// ============================================================================

export interface IDeploymentAICoreBridge {
  diagnoseDeploymentFailure(logs: readonly DeploymentLogLine[]): Promise<string>;
}

export interface IDeploymentNeuralBridge {
  predictDeploymentDuration(platform: SupportedDeploymentPlatform, sizeBytes: number): number;
  assessDeploymentRisk(plan: DeploymentPlan, device: DeploymentTargetDevice): DeploymentRiskLevel;
}

export interface IDeploymentAgentBridge {
  planAutonomousDeployment(intentText: string): Promise<DeploymentPlanRequest | null>;
}

export interface IDeploymentKnowledgeBridge {
  getPlatformDeploymentGuide(platform: SupportedDeploymentPlatform): Promise<string>;
}

export interface IDeploymentDeveloperBridge {
  linkProjectToDeployment(projectId: string, targetDeviceId: string): Promise<boolean>;
}

export interface IDeploymentBuildBridge {
  ingestReleaseArtifact(artifact: BuildArtifactDetail): Promise<DeploymentArtifactInput>;
}

// ============================================================================
// 11. Natural Language Intent & Conversational Execution
// ============================================================================

export interface NaturalDeploymentIntent {
  readonly prompt: string;
  readonly targetPlatform?: SupportedDeploymentPlatform;
  readonly targetDeviceId?: string;
  readonly operation?: DeploymentOperationType;
  readonly autoConfirm?: boolean;
}

export interface NaturalDeploymentWorkflowResult {
  readonly success: boolean;
  readonly message: string;
  readonly jobId?: string;
  readonly report?: DeploymentLifecycleReport;
  readonly handoffNotice?: string;
}

// ============================================================================
// 12. Main Engine Contract (Layer 09)
// ============================================================================

export interface DeploymentTarget {
  readonly id: string;
  readonly environment: 'local' | 'edge' | 'cloud';
  readonly url?: string;
  readonly activeVersion: string;
}

export interface DeploymentResult {
  readonly deploymentId: string;
  readonly targetId: string;
  readonly success: boolean;
  readonly deployedVersion: string;
  readonly rollbackReady: boolean;
  readonly timestamp: number;
}

export interface IDeploymentEngine extends IEngine {
  // Phase 1 Legacy Invariants
  deployVersion(targetId: string, version: string): Promise<DeploymentResult>;
  getDeploymentTargets(): readonly DeploymentTarget[];
  verifyDeploymentHealth(targetId: string): Promise<boolean>;

  // Phase 9 Device & Target Registry
  getTargetDevices(): readonly DeploymentTargetDevice[];
  getTargetDevice(id: string): DeploymentTargetDevice | undefined;
  registerTargetDevice(device: DeploymentTargetDevice): void;
  scanForDevices(platform?: SupportedDeploymentPlatform): Promise<readonly DeploymentTargetDevice[]>;
  authorizeDevice(deviceId: string, credentials: AuthorizationCredentials): Promise<boolean>;

  // Phase 9 Planning & Lifecycle Execution
  planDeployment(request: DeploymentPlanRequest): Promise<DeploymentPlan>;
  submitDeploymentJob(request: DeploymentJobRequest): Promise<DeploymentLifecycleReport>;
  getDeploymentJobProgress(jobId: string): DeploymentJobProgress | undefined;
  getDeploymentJobReport(jobId: string): DeploymentLifecycleReport | undefined;
  getActiveDeploymentJobs(): readonly DeploymentJobProgress[];
  getDeploymentHistory(): readonly DeploymentLifecycleReport[];
  cancelDeploymentJob(jobId: string): Promise<boolean>;

  // Phase 9 Verification, Health & Rollback
  verifyTargetHealth(deviceId: string, appId?: string): Promise<PostInstallVerificationResult>;
  executeRollback(jobIdOrTargetId: string): Promise<DeploymentRollbackResult>;
  cleanupTarget(deviceId: string, appId?: string): Promise<CleanupResult>;

  // Phase 9 Adapters & Intelligence
  getPlatformAdapter(platform: SupportedDeploymentPlatform): IPlatformDeploymentAdapter | undefined;
  registerPlatformAdapter(adapter: IPlatformDeploymentAdapter): void;
  executeNaturalDeploymentWorkflow(intent: NaturalDeploymentIntent): Promise<NaturalDeploymentWorkflowResult>;

  // Phase 9 Audit Trail & Diagnostics
  getAuditTrail(jobId?: string): readonly DeploymentAuditRecord[];
  verifyAuditTrailIntegrity(): DeploymentAuditVerification;
  getJobLogs(jobId: string): readonly DeploymentLogLine[];
}
