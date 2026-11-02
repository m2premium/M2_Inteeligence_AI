/**
 * M2 Intelligence AI - Layer 09: Deployment Planner
 * Generates deterministic, safety-evaluated execution plans with risk scoring,
 * data preservation requirements, and rollback strategies.
 */

import type { BuildArtifactDetail } from '../contracts/build.js';
import type {
  ArtifactCompatibilityCheck,
  DeploymentArtifactInput,
  DeploymentOperationType,
  DeploymentPlan,
  DeploymentPlanRequest,
  DeploymentRiskLevel,
  DeploymentTargetDevice,
} from '../contracts/deployment.js';

export class DeploymentPlanner {
  /**
   * Plan a safe deployment or upgrade operation.
   */
  public createPlan(
    request: DeploymentPlanRequest,
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput,
    compatibility: ArtifactCompatibilityCheck
  ): DeploymentPlan {
    const planId = `plan-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // Identify if target device has an existing version of this app
    const artifactName = 'filename' in artifact ? artifact.filename : artifact.name;
    const artifactPlatform = 'targetPlatform' in artifact ? artifact.targetPlatform : artifact.platform;
    const existingApp = target.installedApps.find(
      (a) =>
        a.appId.toLowerCase().includes(artifactPlatform.toLowerCase()) ||
        a.appName.toLowerCase().includes('m2') ||
        artifactName.toLowerCase().includes(a.appId.toLowerCase())
    );

    const isUpgrade = Boolean(existingApp);
    const operation: DeploymentOperationType =
      request.operation ?? (isUpgrade ? 'update' : 'install');

    // Risk calculation
    const riskLevel = this.calculateRisk(target, compatibility, isUpgrade, operation);

    // Data preservation & backup requirement
    const dataPreservationRequired = request.preserveData !== false && isUpgrade;
    const backupRequired = request.requireBackup ?? (isUpgrade || riskLevel === 'HIGH' || riskLevel === 'CRITICAL');

    // Duration estimation
    const estimatedDurationMs = this.estimateDuration(artifact.sizeBytes, target.platform, isUpgrade, backupRequired);

    // Execution steps
    const executionSteps = [
      'Stage 1: Ingest and validate signed artifact checksum (SHA-256)',
      `Stage 2: Probe target environment '${target.name}' and verify authorization`,
      'Stage 3: Confirm ABI, OS version, and storage compatibility',
      'Stage 4: Evaluate deployment plan and risk profile',
      'Stage 5: Verify operator permissions and security policy gates',
      ...(backupRequired ? ['Stage 6: Capture atomic pre-deploy backup snapshot and user data'] : []),
      `Stage 7: Execute platform installation adapter (${target.platform.toUpperCase()} Transport)`,
      'Stage 8: Perform post-installation binary and signature verification',
      'Stage 9: Run multi-probe application runtime health check (Launch, Heartbeat, IPC)',
      'Stage 10: Commit final status and record cryptographic audit trail',
      'Stage 11: Fail-safe automatic rollback trigger if health check fails',
    ];

    const rollbackStrategy = backupRequired
      ? 'ATOMIC_STATE_RESTORE_WITH_DATA_PRESERVATION'
      : 'CLEANUP_FAILED_PACKAGE_AND_PURGE_STAGING';

    return {
      planId,
      targetDeviceId: target.id,
      operation,
      sourceArtifactId: artifact.id,
      sourceArtifactVersion: artifact.version,
      currentInstalledVersion: existingApp?.version,
      isUpgrade,
      dataPreservationRequired,
      backupRequired,
      requiredPermissions: [
        'DEPLOYMENT_EXECUTE_PRIVILEGED',
        `PLATFORM_${target.platform.toUpperCase()}_INSTALL`,
        ...(backupRequired ? ['STORAGE_PRE_DEPLOY_BACKUP'] : []),
      ],
      riskLevel,
      estimatedDurationMs,
      executionSteps,
      rollbackStrategy,
      timestamp: Date.now(),
    };
  }

  private calculateRisk(
    target: DeploymentTargetDevice,
    compatibility: ArtifactCompatibilityCheck,
    isUpgrade: boolean,
    operation: DeploymentOperationType
  ): DeploymentRiskLevel {
    if (!compatibility.compatible) {
      return 'CRITICAL';
    }

    if (target.environmentType === 'cloud_host' || target.environmentType === 'edge_node') {
      return isUpgrade ? 'HIGH' : 'MEDIUM';
    }

    if (operation === 'uninstall') {
      return 'MEDIUM';
    }

    if (isUpgrade) {
      return 'MEDIUM';
    }

    if (target.capabilities.securityFeatures.mdmManaged) {
      return 'HIGH';
    }

    return 'LOW';
  }

  private estimateDuration(
    sizeBytes: number,
    platform: string,
    isUpgrade: boolean,
    hasBackup: boolean
  ): number {
    let baseMs = 1200; // Base planning and verification

    // Transfer & unpack duration simulation
    const transferMs = Math.ceil(sizeBytes / (1024 * 1024)) * 30; // ~30ms per MB

    if (platform === 'android') baseMs += 1800; // ADB install package manager latency
    if (platform === 'windows') baseMs += 1500; // AppX staging & registration
    if (platform === 'ios') baseMs += 2200; // Apple container & verification
    if (platform === 'web') baseMs += 900; // Service worker & cache registration

    if (isUpgrade) baseMs += 800;
    if (hasBackup) baseMs += 1200;

    return baseMs + transferMs;
  }
}
