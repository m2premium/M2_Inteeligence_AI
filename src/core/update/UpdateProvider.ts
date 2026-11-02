/**
 * M2 Intelligence AI - Update Provider Abstraction
 * Supports Online update discovery from official feeds, and Offline update package loading.
 */

import type {
  IUpdateProvider,
  UpdateManifest,
  OfflineUpdatePackage,
  ReleaseChannel,
} from '../contracts/update_upgrade.js';
import { UpdatePackageValidator } from './UpdatePackageValidator.js';

export class OnlineM2UpdateProvider implements IUpdateProvider {
  public readonly providerId = 'official_m2_online';
  public readonly name = 'M2 Official Intelligence AI Cloud Registry';
  public readonly providerType = 'online_cdn' as const;

  private availableManifests: UpdateManifest[] = [];

  public constructor() {
    this.seedAvailableUpdates();
  }

  private seedAvailableUpdates(): void {
    const rawPayloadV21 = JSON.stringify({
      id: 'm2-update-v2.1.0-release',
      ver: '2.1.0',
      components: [
        {
          targetComponentId: 'automation_engine',
          fromVersionRange: '^2.0.0',
          toVersion: '2.1.0',
          isBreaking: false,
          migrationRequired: false,
        },
        {
          targetComponentId: 'neural_intelligence',
          fromVersionRange: '^2.0.0',
          toVersion: '2.1.0',
          isBreaking: false,
          migrationRequired: false,
        },
      ],
    });

    const v21Manifest: UpdateManifest = {
      packageId: 'm2-update-v2.1.0-release',
      targetSystem: 'm2_intelligence_ai',
      version: '2.1.0',
      releaseChannel: 'stable',
      urgency: 'routine',
      releaseDate: '2026-09-15',
      author: {
        name: 'M2 Foundation Core Team',
        publisherId: 'm2_foundation_core',
        organization: 'DeepMind / Google AI Studio',
        verified: true,
      },
      changelog: {
        summary: 'M2 Intelligence AI v2.1.0: Multimodal tensor streaming & enhanced DAG orchestration',
        details: [
          'Optimized DAG dependency resolution with parallel batching',
          'Deep neural tensor compression for low-latency chat UI streaming',
          'Enhanced memory retention index with cryptographic seals',
        ],
        breakingChanges: [],
        securityPatches: ['Patch SEC-2026-004: Strengthened worker sandbox memory boundaries'],
      },
      requirements: {
        minM2CoreVersion: '2.0.0',
      },
      components: [
        {
          targetComponentId: 'automation_engine',
          fromVersionRange: '^2.0.0',
          toVersion: '2.1.0',
          isBreaking: false,
          migrationRequired: false,
        },
        {
          targetComponentId: 'neural_intelligence',
          fromVersionRange: '^2.0.0',
          toVersion: '2.1.0',
          isBreaking: false,
          migrationRequired: false,
        },
      ],
      signature: {
        algorithm: 'SHA-256',
        packageChecksum: UpdatePackageValidator.computeSha256(rawPayloadV21),
        signatureValue: 'sig_ed25519_valid_m2_foundation_key_01',
        publicKeyId: 'pubkey_m2_foundation_2026',
        signedAt: Date.now() - 86400000,
      },
      rollbackSupported: true,
    };

    // Security critical patch
    const rawPayloadSec = JSON.stringify({
      id: 'm2-patch-v2.0.1-sec',
      ver: '2.0.1',
      components: [
        {
          targetComponentId: 'permissions_policy',
          fromVersionRange: '^2.0.0',
          toVersion: '2.0.1',
          isBreaking: false,
          migrationRequired: false,
        },
      ],
    });

    const v201SecManifest: UpdateManifest = {
      packageId: 'm2-patch-v2.0.1-sec',
      targetSystem: 'm2_intelligence_ai',
      version: '2.0.1',
      releaseChannel: 'security_patch',
      urgency: 'security_critical',
      releaseDate: '2026-09-10',
      author: {
        name: 'M2 Security Advisory',
        publisherId: 'deepmind_m2_security',
        organization: 'DeepMind Security Team',
        verified: true,
      },
      changelog: {
        summary: 'Critical Security Fix: Restrict untrusted AST execution in developer sandbox',
        details: [
          'Enforces hardened permission evaluation on dynamically created worker nodes',
          'Audit chain validation check before tool invocation',
        ],
        breakingChanges: [],
        securityPatches: ['CVE-2026-9901: AST injection mitigation in isolated developer environment'],
      },
      requirements: {
        minM2CoreVersion: '2.0.0',
      },
      components: [
        {
          targetComponentId: 'permissions_policy',
          fromVersionRange: '^2.0.0',
          toVersion: '2.0.1',
          isBreaking: false,
          migrationRequired: false,
        },
      ],
      signature: {
        algorithm: 'SHA-256',
        packageChecksum: UpdatePackageValidator.computeSha256(rawPayloadSec),
        signatureValue: 'sig_ed25519_valid_m2_security_key_01',
        publicKeyId: 'pubkey_m2_security_2026',
        signedAt: Date.now() - 3600000,
      },
      rollbackSupported: true,
    };

    this.availableManifests = [v21Manifest, v201SecManifest];
  }

  public async discoverAvailableUpdates(
    _currentVersion: string,
    channel: ReleaseChannel = 'stable'
  ): Promise<readonly UpdateManifest[]> {
    if (channel === 'security_patch') {
      return this.availableManifests.filter((m) => m.releaseChannel === 'security_patch');
    }
    return this.availableManifests;
  }

  public async fetchUpdatePackage(packageId: string): Promise<OfflineUpdatePackage> {
    const manifest = this.availableManifests.find((m) => m.packageId === packageId);
    if (!manifest) {
      throw new Error(`Update package "${packageId}" not found in provider registry.`);
    }

    const payload = {
      packageId: manifest.packageId,
      version: manifest.version,
      components: manifest.components,
      binaries: {
        'automation_engine.bundle.js': '// M2 Automation Engine v2.1.0 bundle',
        'neural_intelligence.bundle.js': '// M2 Neural Intelligence v2.1.0 bundle',
      },
    };

    const rawChecksum = UpdatePackageValidator.computeSha256(JSON.stringify(payload));

    return {
      packageId: manifest.packageId,
      manifest,
      payload,
      rawChecksum,
      isOfflineBundle: true,
    };
  }
}

export class OfflineBundleUpdateProvider implements IUpdateProvider {
  public readonly providerId = 'offline_bundle_loader';
  public readonly name = 'Offline Local Bundle Importer';
  public readonly providerType = 'offline_bundle' as const;

  private importedPackages: Map<string, OfflineUpdatePackage> = new Map();

  public importPackage(pkg: OfflineUpdatePackage): void {
    this.importedPackages.set(pkg.packageId, pkg);
  }

  public async discoverAvailableUpdates(): Promise<readonly UpdateManifest[]> {
    return Array.from(this.importedPackages.values()).map((p) => p.manifest);
  }

  public async fetchUpdatePackage(packageId: string): Promise<OfflineUpdatePackage> {
    const pkg = this.importedPackages.get(packageId);
    if (!pkg) {
      throw new Error(`Offline bundle package "${packageId}" not imported.`);
    }
    return pkg;
  }
}
