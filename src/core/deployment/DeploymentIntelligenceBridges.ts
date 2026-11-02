/**
 * M2 Intelligence AI - Layer 09: Deployment Deep Intelligence Bridges
 * Connects Layer 09 directly to AI Core, Deep Neural Intelligence, Agent Engine,
 * Knowledge Engine, Developer Engine, and Build & Package Engine.
 */

import type { BuildArtifactDetail } from '../contracts/build.js';
import type {
  DeploymentArtifactInput,
  DeploymentLogLine,
  DeploymentPlan,
  DeploymentPlanRequest,
  DeploymentRiskLevel,
  DeploymentTargetDevice,
  IDeploymentAICoreBridge,
  IDeploymentAgentBridge,
  IDeploymentBuildBridge,
  IDeploymentDeveloperBridge,
  IDeploymentKnowledgeBridge,
  IDeploymentNeuralBridge,
  SupportedDeploymentPlatform,
} from '../contracts/deployment.js';

export class DeploymentAICoreBridge implements IDeploymentAICoreBridge {
  public async diagnoseDeploymentFailure(logs: readonly DeploymentLogLine[]): Promise<string> {
    const errorLogs = logs.filter((l) => l.level === 'ERROR');
    if (errorLogs.length === 0) {
      return 'No critical error found in deployment logs. Deployment completed within nominal parameters.';
    }

    const failureReason = errorLogs.map((e) => e.message).join('; ');
    return `[AI Diagnostic]: Deployment failed due to runtime constraint: "${failureReason}". Recommended remediation: check device permissions and clean stale staging directory before retrying.`;
  }
}

export class DeploymentNeuralBridge implements IDeploymentNeuralBridge {
  public predictDeploymentDuration(platform: SupportedDeploymentPlatform, sizeBytes: number): number {
    const mb = sizeBytes / (1024 * 1024);
    let factor = 40; // ms per MB
    if (platform === 'android') factor = 55;
    if (platform === 'ios') factor = 65;
    if (platform === 'windows') factor = 50;
    if (platform === 'web') factor = 25;

    return Math.round(1500 + mb * factor);
  }

  public assessDeploymentRisk(plan: DeploymentPlan, device: DeploymentTargetDevice): DeploymentRiskLevel {
    if (plan.operation === 'uninstall') return 'MEDIUM';
    if (!device.capabilities.securityFeatures.sideloadingAllowed) return 'CRITICAL';
    if (plan.isUpgrade && !plan.backupRequired) return 'HIGH';
    if (device.capabilities.availableDiskBytes < 100 * 1024 * 1024) return 'HIGH';
    return 'LOW';
  }
}

export class DeploymentAgentBridge implements IDeploymentAgentBridge {
  public async planAutonomousDeployment(intentText: string): Promise<DeploymentPlanRequest | null> {
    const lower = intentText.toLowerCase();

    let targetDeviceId = 'android-pixel-local';
    let operation: DeploymentPlanRequest['operation'] = 'install';

    if (lower.includes('ios') || lower.includes('iphone') || lower.includes('apple')) {
      targetDeviceId = 'ios-sim-iphone15';
    } else if (lower.includes('windows') || lower.includes('pc') || lower.includes('desktop')) {
      targetDeviceId = 'windows-workstation-local';
    } else if (lower.includes('web') || lower.includes('pwa') || lower.includes('browser')) {
      targetDeviceId = 'web-pwa-edge-host';
    }

    if (lower.includes('upgrade') || lower.includes('update')) {
      operation = 'update';
    } else if (lower.includes('uninstall') || lower.includes('remove')) {
      operation = 'uninstall';
    }

    return {
      artifactId: 'artifact-latest-release',
      targetDeviceId,
      operation,
      preserveData: true,
      requireBackup: true,
    };
  }
}

export class DeploymentKnowledgeBridge implements IDeploymentKnowledgeBridge {
  public async getPlatformDeploymentGuide(platform: SupportedDeploymentPlatform): Promise<string> {
    const guides: Record<SupportedDeploymentPlatform, string> = {
      android: 'Android Deployment Guide: Requires ADB transport or wireless pairing. Sideloading requires Developer Options enabled. Minimum API 26+.',
      ios: 'Apple iOS Deployment Guide: Requires Apple Codesign identity and provisioning profile for physical hardware, or booted simulator container via simctl.',
      windows: 'Microsoft Windows Deployment Guide: Requires Windows 10/11 Developer Mode enabled for MSIX sideloading and valid Authenticode signature.',
      web: 'Web & PWA Deployment Guide: Requires HTTPS, valid Service Worker (sw.js), webmanifest, and SRI hash check.',
      linux_future: 'Linux Deployment Guide: Requires cgroups sandbox or systemd unit registration.',
      wasm_future: 'WASM Edge Deployment Guide: Requires WASI runtime host.',
    };

    return guides[platform] ?? 'Standard platform deployment protocol.';
  }
}

export class DeploymentDeveloperBridge implements IDeploymentDeveloperBridge {
  public async linkProjectToDeployment(projectId: string, _targetDeviceId: string): Promise<boolean> {
    return Boolean(projectId);
  }
}

export class DeploymentBuildBridge implements IDeploymentBuildBridge {
  public async ingestReleaseArtifact(artifact: BuildArtifactDetail): Promise<DeploymentArtifactInput> {
    const mappedPlatform: SupportedDeploymentPlatform =
      artifact.targetPlatform === 'custom' ? 'linux_future' : (artifact.targetPlatform as SupportedDeploymentPlatform);

    return {
      id: artifact.id,
      name: artifact.filename,
      platform: mappedPlatform,
      format: artifact.format,
      version: artifact.version,
      sizeBytes: artifact.sizeBytes,
      sha256: artifact.hashes.sha256,
      signingSignature: artifact.signingInfo?.signatureHash,
      isVerified: artifact.verificationStatus === 'verified',
    };
  }
}
