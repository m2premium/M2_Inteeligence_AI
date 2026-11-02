/**
 * M2 Intelligence AI - Layer 09: Base Platform Deployment Adapter
 * Common scaffolding for platform-specific installation, verification,
 * and rollback execution.
 */

import type { BuildArtifactDetail } from '../../contracts/build.js';
import type {
  AdapterDeployResult,
  ArtifactCompatibilityCheck,
  CleanupResult,
  DeploymentArtifactInput,
  DeploymentEnvironmentType,
  DeploymentPlan,
  DeploymentRollbackResult,
  DeploymentTargetDevice,
  IPlatformDeploymentAdapter,
  PostInstallVerificationResult,
  PreDeployBackupSnapshot,
  SupportedDeploymentPlatform,
} from '../../contracts/deployment.js';
import { BackupRollbackCoordinator } from '../BackupRollbackCoordinator.js';
import { CompatibilityValidator } from '../CompatibilityValidator.js';
import { PostInstallHealthVerifier } from '../PostInstallHealthVerifier.js';

export abstract class BaseDeploymentAdapter implements IPlatformDeploymentAdapter {
  public abstract readonly platform: SupportedDeploymentPlatform;
  public abstract readonly displayName: string;
  public abstract readonly supportedEnvironments: readonly DeploymentEnvironmentType[];

  protected readonly validator = new CompatibilityValidator();
  protected readonly verifier = new PostInstallHealthVerifier();
  protected readonly backupCoordinator = new BackupRollbackCoordinator();

  public abstract detectDevices(): Promise<readonly DeploymentTargetDevice[]>;

  public async checkCompatibility(
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput
  ): Promise<ArtifactCompatibilityCheck> {
    return await this.validator.validateCompatibility(target, artifact);
  }

  public async preparePreDeployBackup(
    target: DeploymentTargetDevice,
    appId: string
  ): Promise<PreDeployBackupSnapshot> {
    return await this.backupCoordinator.createPreDeployBackup(target, appId);
  }

  public abstract installArtifact(
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput,
    plan: DeploymentPlan
  ): Promise<AdapterDeployResult>;

  public async verifyInstallation(
    target: DeploymentTargetDevice,
    appId: string
  ): Promise<PostInstallVerificationResult> {
    return await this.verifier.verifyApplicationHealth(target, appId);
  }

  public async executeRollback(
    target: DeploymentTargetDevice,
    backup: PreDeployBackupSnapshot
  ): Promise<DeploymentRollbackResult> {
    return await this.backupCoordinator.executeRollback(target, backup);
  }

  public async cleanupFailedDeployment(
    target: DeploymentTargetDevice,
    appId: string
  ): Promise<CleanupResult> {
    return await this.backupCoordinator.cleanupTarget(target, appId);
  }
}
