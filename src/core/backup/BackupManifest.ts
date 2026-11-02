/**
 * M2 Intelligence AI - Phase 14: Backup Package Manifest Builder & Validator
 * 
 * Creates portable package manifests containing component inventories,
 * data checksums, version metadata, migration lineages, and omission reports.
 */

import type {
  BackupComponentCategory,
  BackupItemRecord,
  BackupOmissionWarning,
  BackupPackage,
  BackupPackageManifest,
  BackupScopeType,
  BackupVersionMetadata,
} from '../contracts/backup_restore.js';
import { BackupCrypto } from './BackupCrypto.js';

export class BackupManifestBuilder {
  private packageId: string;
  private label: string;
  private description: string;
  private scope: BackupScopeType;
  private includedComponents: BackupComponentCategory[] = [];
  private excludedComponents: BackupComponentCategory[] = [];
  private createdBy: string = 'm2-system';
  private versionMetadata: BackupVersionMetadata;
  private items: BackupItemRecord[] = [];
  private omissions: BackupOmissionWarning[] = [];
  private encrypted: boolean = false;
  private encryptionAlgorithm?: string;

  constructor(label: string, scope: BackupScopeType = 'full', m2CoreVersion: string = '1.0.0-foundation') {
    this.packageId = `m2-bak-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.label = label;
    this.description = `M2 Intelligence AI Backup Archive [${scope.toUpperCase()}]`;
    this.scope = scope;
    this.versionMetadata = {
      m2CoreVersion,
      manifestSchemaVersion: '14.0.0',
      componentVersions: {},
      minCompatibleCoreVersion: '1.0.0',
      migrationLineage: ['v1.0.0-foundation'],
    };
  }

  public setIncludedComponents(components: readonly BackupComponentCategory[]): this {
    this.includedComponents = [...components];
    return this;
  }

  public setExcludedComponents(components: readonly BackupComponentCategory[]): this {
    this.excludedComponents = [...components];
    return this;
  }

  public setComponentVersion(component: string, version: string): this {
    this.versionMetadata = {
      ...this.versionMetadata,
      componentVersions: {
        ...this.versionMetadata.componentVersions,
        [component]: version,
      },
    };
    return this;
  }

  public setEncryption(enabled: boolean, algorithm?: string): this {
    this.encrypted = enabled;
    this.encryptionAlgorithm = algorithm;
    return this;
  }

  public addItem(item: BackupItemRecord): this {
    this.items.push(item);
    return this;
  }

  public recordOmission(component: BackupComponentCategory, reason: string, severity: 'info' | 'warning' | 'critical' = 'info', key?: string): this {
    this.omissions.push({
      component,
      key,
      reason,
      severity,
      timestamp: Date.now(),
    });
    return this;
  }

  public async build(): Promise<BackupPackage> {
    const totalSizeBytes = this.items.reduce((acc, item) => acc + item.sizeBytes, 0);
    const itemHashes = this.items.map((i) => i.sha256);
    const manifestSignature = await BackupCrypto.generatePackageSignature(this.packageId, itemHashes);

    const manifestPreliminary: Omit<BackupPackageManifest, 'packageSha256'> = {
      packageId: this.packageId,
      label: this.label,
      description: this.description,
      scope: this.scope,
      includedComponents: this.includedComponents,
      excludedComponents: this.excludedComponents,
      createdAt: Date.now(),
      createdBy: this.createdBy,
      versionMetadata: this.versionMetadata,
      totalItems: this.items.length,
      totalSizeBytes,
      encrypted: this.encrypted,
      encryptionAlgorithm: this.encryptionAlgorithm,
      omissions: this.omissions,
      manifestSignature,
    };

    const packageSha256 = await BackupCrypto.computeSha256(manifestPreliminary);

    const manifest: BackupPackageManifest = {
      ...manifestPreliminary,
      packageSha256,
    };

    return {
      manifest,
      items: [...this.items],
      serializedAt: Date.now(),
    };
  }

  public static validateManifestSchema(manifest: unknown): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!manifest || typeof manifest !== 'object') {
      return { valid: false, errors: ['Manifest must be a valid JSON object.'] };
    }

    const m = manifest as Record<string, unknown>;
    if (typeof m.packageId !== 'string' || !m.packageId.startsWith('m2-bak-')) {
      errors.push("Invalid or missing 'packageId'. Must start with 'm2-bak-'.");
    }
    if (typeof m.label !== 'string' || m.label.trim().length === 0) {
      errors.push("Invalid or missing 'label'.");
    }
    if (m.scope !== 'full' && m.scope !== 'selective') {
      errors.push("Invalid 'scope'. Must be 'full' or 'selective'.");
    }
    if (!Array.isArray(m.includedComponents)) {
      errors.push("Missing 'includedComponents' array.");
    }
    if (typeof m.createdAt !== 'number' || m.createdAt <= 0) {
      errors.push("Invalid or missing 'createdAt' timestamp.");
    }
    if (!m.versionMetadata || typeof m.versionMetadata !== 'object') {
      errors.push("Missing 'versionMetadata' object.");
    }
    if (typeof m.packageSha256 !== 'string') {
      errors.push("Missing 'packageSha256' checksum.");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
