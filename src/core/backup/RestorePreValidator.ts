/**
 * M2 Intelligence AI - Phase 14: Restore Pre-Validator
 * 
 * Enforces strict pre-restore validation:
 * 1. Package schema & manifest validation
 * 2. Cryptographic SHA-256 item-level hash verification
 * 3. Package signature tamper detection
 * 4. Version compatibility matrix analysis
 * 5. Deep Neural Intelligence compatibility risk evaluation (without bypassing safety rules)
 */

import type { EngineContext } from '../contracts/engine.js';
import type {
  BackupIntegrityCheckResult,
  BackupPackage,
  CompatibilityCheckResult,
} from '../contracts/backup_restore.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';
import { BackupCrypto } from './BackupCrypto.js';
import { BackupManifestBuilder } from './BackupManifest.js';

export class RestorePreValidator {
  private readonly context?: EngineContext;

  constructor(context?: EngineContext) {
    this.context = context;
  }

  /**
   * Validates full package integrity, cryptographic item hashes, and detects tampering.
   */
  public async validateIntegrity(pkg: BackupPackage): Promise<BackupIntegrityCheckResult> {
    const issues: string[] = [];
    const mismatchedHashes: string[] = [];

    if (!pkg || !pkg.manifest || !Array.isArray(pkg.items)) {
      return {
        valid: false,
        status: 'corrupted',
        packageId: pkg?.manifest?.packageId ?? 'unknown',
        checkedItemsCount: 0,
        mismatchedHashes: [],
        issues: ['Invalid package bundle structure: missing manifest or items list.'],
        checkedAt: Date.now(),
      };
    }

    // 1. Validate manifest schema
    const schemaValidation = BackupManifestBuilder.validateManifestSchema(pkg.manifest);
    if (!schemaValidation.valid) {
      issues.push(...schemaValidation.errors);
    }

    // 2. Validate individual items
    let checkedCount = 0;
    const computedItemHashes: string[] = [];

    for (const item of pkg.items) {
      checkedCount++;
      try {
        // If encrypted, data is an envelope { cipherText, salt, iv }
        const itemJson = typeof item.data === 'string' ? item.data : JSON.stringify(item.data);
        const computedHash = await BackupCrypto.computeSha256(itemJson);

        computedItemHashes.push(item.sha256);

        // If item is unencrypted, verify against item.sha256
        if (!item.encrypted && computedHash !== item.sha256) {
          mismatchedHashes.push(item.itemId);
          issues.push(`Integrity mismatch on item '${item.itemId}': expected ${item.sha256}, got ${computedHash}`);
        }
      } catch (err) {
        mismatchedHashes.push(item.itemId);
        issues.push(`Failed to compute hash for item '${item.itemId}': ${String(err)}`);
      }
    }

    // 3. Verify manifest signature vs computed items
    if (pkg.manifest.manifestSignature) {
      const expectedSignature = await BackupCrypto.generatePackageSignature(
        pkg.manifest.packageId,
        pkg.items.map((i) => i.sha256)
      );

      if (pkg.manifest.manifestSignature !== expectedSignature) {
        issues.push(`Manifest signature mismatch: package has been tampered with or modified.`);
      }
    }

    const isTampered = mismatchedHashes.length > 0 || issues.some((i) => i.includes('signature mismatch'));
    const isValid = issues.length === 0;

    return {
      valid: isValid,
      status: isValid ? 'valid' : isTampered ? 'tampered' : 'corrupted',
      packageId: pkg.manifest.packageId,
      checkedItemsCount: checkedCount,
      mismatchedHashes,
      issues,
      checkedAt: Date.now(),
    };
  }

  /**
   * Evaluates version compatibility between the backup package and current M2 Core version.
   */
  public async checkCompatibility(
    pkg: BackupPackage,
    currentSystemVersion: string = '1.0.0-foundation'
  ): Promise<CompatibilityCheckResult> {
    const sourceVersion = pkg.manifest.versionMetadata.m2CoreVersion;
    const breakingChangesDetected: string[] = [];
    const deprecations: string[] = [];

    // Parse major versions
    const sourceMajor = parseInt(sourceVersion.split('.')[0] || '1', 10);
    const targetMajor = parseInt(currentSystemVersion.split('.')[0] || '1', 10);

    const requiresMigration = sourceVersion !== currentSystemVersion;

    if (sourceMajor > targetMajor) {
      breakingChangesDetected.push(
        `Backup package version ${sourceVersion} is newer than current system version ${currentSystemVersion} (Major version upgrade required).`
      );
    } else if (targetMajor > sourceMajor) {
      deprecations.push(
        `Backup package originates from legacy major version ${sourceVersion}; schema migrations will be applied.`
      );
    }

    // Neural Intelligence compatibility assessment
    let neuralAssessment: { confidence: number; riskSummary: string } | undefined;
    const neuralEngine = this.context?.getEngine<IDeepNeuralIntelligenceEngine>('deep_neural_intelligence');
    if (neuralEngine) {
      try {
        const assessment = neuralEngine.assessConfidence([
          sourceMajor === targetMajor ? 0.98 : 0.85,
          pkg.manifest.totalItems > 0 ? 0.95 : 0.7,
          breakingChangesDetected.length === 0 ? 0.97 : 0.4,
        ]);
        neuralAssessment = {
          confidence: assessment.calibratedConfidence,
          riskSummary:
            breakingChangesDetected.length > 0
              ? 'HIGH RISK: Version incompatibility detected by Neural Intelligence.'
              : requiresMigration
              ? 'MEDIUM RISK: Migration required; automated transforms available.'
              : 'LOW RISK: Fully compatible baseline.',
        };
      } catch {
        // Fallback gracefully without throwing
      }
    }

    const compatible = breakingChangesDetected.length === 0;

    return {
      compatible,
      sourceVersion,
      targetVersion: currentSystemVersion,
      requiresMigration,
      breakingChangesDetected,
      deprecations,
      neuralAssessment,
    };
  }
}
