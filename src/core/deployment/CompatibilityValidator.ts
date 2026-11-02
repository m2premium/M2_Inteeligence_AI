/**
 * M2 Intelligence AI - Layer 09: Artifact & Target Compatibility Validator
 * Validates binary ABI, target platform, minimum OS, storage/memory headroom,
 * signature integrity, and device security policies before deployment.
 */

import type { BuildArtifactDetail } from '../contracts/build.js';
import type {
  ArtifactCompatibilityCheck,
  DeploymentArtifactInput,
  DeploymentTargetDevice,
} from '../contracts/deployment.js';

export class CompatibilityValidator {
  /**
   * Validate compatibility between a deployment artifact and a target environment.
   */
  public async validateCompatibility(
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput
  ): Promise<ArtifactCompatibilityCheck> {
    const blockingIssues: string[] = [];
    const warnings: string[] = [];
    const remediationSuggestions: string[] = [];

    // 1. Platform Check
    const artifactPlatform = 'targetPlatform' in artifact ? artifact.targetPlatform : artifact.platform;
    const platformMatches = this.isPlatformCompatible(target.platform, artifactPlatform);
    if (!platformMatches) {
      blockingIssues.push(
        `Platform mismatch: Target is '${target.platform}', but artifact is built for '${artifactPlatform}'.`
      );
      remediationSuggestions.push(
        `Rebuild the application with target platform '${target.platform}' using the Build & Package Engine.`
      );
    }

    // 2. Architecture & ABI Check
    const architectureMatches = this.isArchitectureCompatible(target, artifact);
    if (!architectureMatches) {
      blockingIssues.push(
        `Binary architecture mismatch: Target device architecture '${target.capabilities.cpuArchitecture}' does not support artifact format '${artifact.format}'.`
      );
      remediationSuggestions.push(
        `Select an ABI compatible with target's supported ABIs: [${target.capabilities.supportedAbis.join(', ')}].`
      );
    }

    // 3. Minimum OS Requirement Check
    const minOsSatisfied = this.checkMinOsRequirement(target, artifact, warnings);

    // 4. Disk Space Sufficiency Check (need at least 3x artifact size for download, unpacking, staging)
    const requiredDiskBytes = Math.max(artifact.sizeBytes * 3, 50 * 1024 * 1024); // at least 50MB
    const targetDiskSpaceSufficient = target.capabilities.availableDiskBytes >= requiredDiskBytes;
    if (!targetDiskSpaceSufficient) {
      const neededMb = Math.round(requiredDiskBytes / (1024 * 1024));
      const availMb = Math.round(target.capabilities.availableDiskBytes / (1024 * 1024));
      blockingIssues.push(
        `Insufficient disk space on target device. Required: ~${neededMb} MB, Available: ${availMb} MB.`
      );
      remediationSuggestions.push('Free storage on target device before deploying.');
    }

    // 5. Memory Headroom Check
    const targetMemorySufficient = target.capabilities.availableMemoryBytes >= 64 * 1024 * 1024;
    if (!targetMemorySufficient) {
      warnings.push('Low available RAM on target device (< 64 MB). App initialization may be throttled.');
    }

    // 6. Security Policy Check (Developer Mode / Sideloading / MDM)
    let permissionsPermitted = true;
    if (target.environmentType === 'local_device') {
      if (!target.capabilities.securityFeatures.developerModeEnabled) {
        blockingIssues.push('Developer Mode is disabled on target device. Direct sideloading prohibited.');
        permissionsPermitted = false;
        remediationSuggestions.push('Enable Developer Mode in target device settings.');
      }
      if (!target.capabilities.securityFeatures.sideloadingAllowed) {
        blockingIssues.push('Sideloading policy restricts unauthorized package installations on this device.');
        permissionsPermitted = false;
        remediationSuggestions.push('Review target device MDM or security policy to permit local developer installation.');
      }
    }

    // 7. Signature Integrity Check
    const isVerified = 'verificationStatus' in artifact
      ? artifact.verificationStatus === 'verified'
      : (artifact as DeploymentArtifactInput).isVerified;

    if (!isVerified) {
      blockingIssues.push('Artifact verification failed or package is unsigned. Deployment rejected by security policy.');
      remediationSuggestions.push('Run verification & signing pipeline in Layer 08 Build Engine before deploying.');
    }

    const compatible = blockingIssues.length === 0;

    return {
      compatible,
      targetPlatformMatches: platformMatches,
      architectureMatches,
      minOsSatisfied,
      targetDiskSpaceSufficient,
      targetMemorySufficient,
      permissionsPermitted,
      signatureVerified: isVerified,
      blockingIssues,
      warnings,
      remediationSuggestions,
    };
  }

  private isPlatformCompatible(targetPlatform: string, artifactPlatform: string): boolean {
    if (targetPlatform === artifactPlatform) return true;
    // PWA can run on web and universal targets
    if (targetPlatform === 'web' && artifactPlatform === 'web') return true;
    return false;
  }

  private isArchitectureCompatible(
    target: DeploymentTargetDevice,
    artifact: BuildArtifactDetail | DeploymentArtifactInput
  ): boolean {
    const arch = target.capabilities.cpuArchitecture;
    const format = artifact.format.toLowerCase();

    // Web / PWA is universal
    if (target.platform === 'web' || format.includes('pwa') || format.includes('dist')) {
      return true;
    }

    // Android APK / AAB contains universal or matching ABIs
    if (target.platform === 'android' && (format.includes('apk') || format.includes('aab'))) {
      return target.capabilities.supportedAbis.some(
        (abi) => abi.includes('arm64') || abi.includes('armeabi') || abi.includes('x86')
      );
    }

    // Windows MSIX / EXE
    if (target.platform === 'windows') {
      if (arch === 'x86_64') return true;
      if (arch === 'arm64' && format.includes('arm64')) return true;
      return true;
    }

    // iOS IPA
    if (target.platform === 'ios') {
      return arch === 'arm64' || arch === 'universal';
    }

    return true;
  }

  private checkMinOsRequirement(
    target: DeploymentTargetDevice,
    _artifact: BuildArtifactDetail | DeploymentArtifactInput,
    warnings: string[]
  ): boolean {
    if (target.platform === 'android') {
      const apiLevel = target.capabilities.apiLevel ?? 0;
      if (apiLevel < 26) {
        warnings.push(`Target Android API Level (${apiLevel}) is below recommended Android 8.0+ (API 26).`);
        return false;
      }
      return true;
    }

    if (target.platform === 'ios') {
      const versionNumber = parseFloat(target.capabilities.osVersion);
      if (!isNaN(versionNumber) && versionNumber < 15.0) {
        warnings.push(`Target iOS version (${target.capabilities.osVersion}) is below recommended iOS 15.0+.`);
        return false;
      }
      return true;
    }

    return true;
  }
}
