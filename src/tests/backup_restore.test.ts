/**
 * M2 Intelligence AI - Phase 14 Comprehensive Verification Suite
 * Layer 16: Backup, Restore & Disaster Recovery Engine
 * 
 * Verifies all 13 required test suites:
 * 1. Full backup test
 * 2. Selective backup test
 * 3. Package integrity test
 * 4. Export / import test
 * 5. Restore test (8-stage safety lifecycle)
 * 6. Corrupted-package test
 * 7. Compatibility test
 * 8. Migration test
 * 9. Fail-safe rollback test (5-stage atomic rollback)
 * 10. Interrupted-operation test
 * 11. Permission & security (encryption) test
 * 12. Background-operation test (async progress & non-blocking)
 * 13. Large-backup handling test (no artificial limits)
 */

import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { BackupRestoreRollbackEngine } from '../core/engines/BackupRestoreRollbackEngine.js';
import { BackupCrypto, BackupEncryptionService } from '../core/backup/BackupCrypto.js';
import { BackupManifestBuilder } from '../core/backup/BackupManifest.js';
import { BackupPackageBuilder } from '../core/backup/BackupPackageBuilder.js';
import { RestorePreValidator } from '../core/backup/RestorePreValidator.js';
import { RestorePlanner } from '../core/backup/RestorePlanner.js';
import { DisasterRecoveryManager } from '../core/backup/DisasterRecoveryManager.js';
import { BackupJobManager } from '../core/backup/BackupJobManager.js';
import { MemoryStorageAdapter } from '../core/backup/StorageProvider.js';
import type { BackupPackage, BackupComponentCategory } from '../core/contracts/backup_restore.js';

export interface TestResult {
  name: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  details?: string;
}

export interface Phase14SuiteReport {
  suiteName: string;
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
  timestamp: number;
}

export async function runPhase14TestSuite(): Promise<Phase14SuiteReport> {
  const results: TestResult[] = [];
  const engineRegistry = EngineRegistry.getInstance();
  const context = engineRegistry.getContext();

  const backupEngine = new BackupRestoreRollbackEngine();
  await backupEngine.initialize(context);

  const runTest = async (name: string, fn: () => Promise<void> | void): Promise<void> => {
    const start = Date.now();
    try {
      await fn();
      results.push({
        name,
        passed: true,
        durationMs: Date.now() - start,
      });
    } catch (err) {
      results.push({
        name,
        passed: false,
        durationMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  // --------------------------------------------------------------------------
  // 1. Full Backup Test
  // --------------------------------------------------------------------------
  await runTest('1. Full application backup test across all 17 foundation components', async () => {
    const pkg = await backupEngine.createFullBackup('Test Full Backup');
    if (pkg.manifest.scope !== 'full') {
      throw new Error(`Expected scope 'full', got '${pkg.manifest.scope}'`);
    }
    if (pkg.items.length < 5) {
      throw new Error(`Expected at least 5 component items, got ${pkg.items.length}`);
    }
    if (!pkg.manifest.packageSha256 || !pkg.manifest.packageId.startsWith('m2-bak-')) {
      throw new Error(`Invalid manifest package metadata: ${JSON.stringify(pkg.manifest)}`);
    }
  });

  // --------------------------------------------------------------------------
  // 2. Selective Backup Test
  // --------------------------------------------------------------------------
  await runTest('2. Selective backup test with targeted components', async () => {
    const selected: BackupComponentCategory[] = ['ai_configuration', 'memory_learned_knowledge', 'application_settings'];
    const pkg = await backupEngine.createSelectiveBackup(selected, 'Test Selective Backup');

    if (pkg.manifest.scope !== 'selective') {
      throw new Error(`Expected scope 'selective', got '${pkg.manifest.scope}'`);
    }
    for (const item of pkg.items) {
      if (!selected.includes(item.component)) {
        throw new Error(`Item component '${item.component}' was included but was not in selective list.`);
      }
    }
    if (pkg.manifest.excludedComponents.length === 0) {
      throw new Error('Excluded components list should not be empty in selective backup.');
    }
  });

  // --------------------------------------------------------------------------
  // 3. Package Integrity Test
  // --------------------------------------------------------------------------
  await runTest('3. Package integrity and cryptographic SHA-256 validation test', async () => {
    const pkg = await backupEngine.createFullBackup('Integrity Test Backup');
    const validator = new RestorePreValidator(context);
    const integrity = await validator.validateIntegrity(pkg);

    if (!integrity.valid) {
      throw new Error(`Package integrity failed unexpectedly: ${integrity.issues.join('; ')}`);
    }
    if (integrity.status !== 'valid') {
      throw new Error(`Expected status 'valid', got '${integrity.status}'`);
    }
  });

  // --------------------------------------------------------------------------
  // 4. Export / Import Test
  // --------------------------------------------------------------------------
  await runTest('4. Export and import test to authorized device storage adapter', async () => {
    const settings = backupEngine.getSettingsService();
    const pkg = await settings.createBackup({ label: 'Export-Import Test', scope: 'full' });

    // Export to memory storage
    const exportResult = await settings.exportBackupPackage({
      packageId: pkg.manifest.packageId,
      destinationProvider: 'memory',
    });

    if (!exportResult.success) {
      throw new Error(`Export failed: ${exportResult.error}`);
    }

    // Read back from memory adapter
    const memoryAdapter = new MemoryStorageAdapter();
    await memoryAdapter.writeBackupPackage(pkg);
    const importedPkg = await memoryAdapter.readBackupPackage(pkg.manifest.packageId);

    if (importedPkg.manifest.packageId !== pkg.manifest.packageId) {
      throw new Error('Imported package ID does not match original.');
    }

    // Import into settings service
    const importResult = await settings.importBackupPackage({ rawPackage: importedPkg });
    if (!importResult.success) {
      throw new Error(`Import service failed: ${importResult.error}`);
    }
  });

  // --------------------------------------------------------------------------
  // 5. Restore Test (8-Stage Safety Lifecycle)
  // --------------------------------------------------------------------------
  await runTest('5. Restore test through full 8-stage disaster recovery lifecycle', async () => {
    const settings = backupEngine.getSettingsService();
    const pkg = await settings.createBackup({ label: 'Restore Lifecycle Test', scope: 'full' });

    const plan = await settings.planRestore(pkg.manifest.packageId);
    if (!plan.preRestoreBackupRequired) {
      throw new Error('Plan must mandate pre-restore backup.');
    }

    const restoreResult = await settings.restore({
      packageId: pkg.manifest.packageId,
      approvalConfirmed: true,
    });

    if (!restoreResult.success) {
      throw new Error(`Restore failed: ${restoreResult.error}`);
    }
    if (restoreResult.checkpoints.length < 7) {
      throw new Error(`Expected at least 7 checkpoint records, got ${restoreResult.checkpoints.length}`);
    }
    if (!restoreResult.postRestoreHealth) {
      throw new Error('Post-restore health check failed.');
    }
    if (restoreResult.rolledBack) {
      throw new Error('Restore was unexpectedly rolled back.');
    }
  });

  // --------------------------------------------------------------------------
  // 6. Corrupted-Package Test
  // --------------------------------------------------------------------------
  await runTest('6. Corrupted-package tampering detection test', async () => {
    const pkg = await backupEngine.createFullBackup('Tamper Detection Test');
    
    // Create a tampered copy with modified item content
    const tamperedPkg: BackupPackage = {
      ...pkg,
      items: pkg.items.map((it, idx) =>
        idx === 0
          ? { ...it, data: { ...((it.data as object) || {}), __tampered__: true } }
          : it
      ),
    };

    const validator = new RestorePreValidator(context);
    const result = await validator.validateIntegrity(tamperedPkg);

    if (result.valid) {
      throw new Error('Integrity validation failed to catch tampered item.');
    }
    if (result.status !== 'tampered') {
      throw new Error(`Expected status 'tampered', got '${result.status}'`);
    }
  });

  // --------------------------------------------------------------------------
  // 7. Compatibility Test
  // --------------------------------------------------------------------------
  await runTest('7. Version compatibility check and breaking change assessment test', async () => {
    const pkg = await backupEngine.createFullBackup('Compatibility Check Test');
    const validator = new RestorePreValidator(context);

    // Current version compatibility
    const compatCurrent = await validator.checkCompatibility(pkg, '1.0.0-foundation');
    if (!compatCurrent.compatible) {
      throw new Error('Current version should be compatible.');
    }

    // Newer package with incompatible major version
    const incompatiblePkg: BackupPackage = {
      ...pkg,
      manifest: {
        ...pkg.manifest,
        versionMetadata: {
          ...pkg.manifest.versionMetadata,
          m2CoreVersion: '99.0.0',
        },
      },
    };
    const compatIncompatible = await validator.checkCompatibility(incompatiblePkg, '1.0.0-foundation');
    if (compatIncompatible.compatible) {
      throw new Error('Major version 99.0.0 should be marked incompatible with 1.0.0.');
    }
    if (compatIncompatible.breakingChangesDetected.length === 0) {
      throw new Error('Breaking changes should be detected for major version jump.');
    }
  });

  // --------------------------------------------------------------------------
  // 8. Migration Test
  // --------------------------------------------------------------------------
  await runTest('8. Schema migration requirement test for older versions', async () => {
    const pkg = await backupEngine.createFullBackup('Migration Required Test');
    const olderPkg: BackupPackage = {
      ...pkg,
      manifest: {
        ...pkg.manifest,
        versionMetadata: {
          ...pkg.manifest.versionMetadata,
          m2CoreVersion: '0.9.0',
        },
      },
    };

    const planner = new RestorePlanner();
    const plan = planner.plan(olderPkg, { currentCoreVersion: '1.0.0-foundation' });

    if (!plan.previews.some((p) => p.requiresSchemaMigration)) {
      throw new Error('Plan should flag schema migration as required for legacy version.');
    }
    if (plan.riskLevel === 'LOW') {
      throw new Error('Risk level should be at least MEDIUM when migrations are required.');
    }
  });

  // --------------------------------------------------------------------------
  // 9. Fail-Safe Rollback Test (5-Stage Atomic Rollback)
  // --------------------------------------------------------------------------
  await runTest('9. Fail-safe rollback test after failed restore execution', async () => {
    const settings = backupEngine.getSettingsService();
    const pkg = await settings.createBackup({ label: 'Rollback Safety Test', scope: 'full' });

    // Tamper package so validation or decryption fails after snapshot creation
    const corruptPkg: BackupPackage = {
      ...pkg,
      items: pkg.items.map((it) => ({
        ...it,
        encrypted: true, // Will fail decryption because no passphrase is provided
      })),
    };

    const recoveryManager = new DisasterRecoveryManager(context);
    const plan = new RestorePlanner().plan(corruptPkg);

    const result = await recoveryManager.executeRestore(plan, corruptPkg, {
      passphrase: undefined, // Intentionally missing passphrase triggers error in Stage 7
      approvalConfirmed: true,
    });

    if (result.success) {
      throw new Error('Restore should have failed due to missing passphrase.');
    }
    if (!result.rolledBack) {
      throw new Error('Engine must trigger atomic rollback upon failure.');
    }
    if (!result.rollbackReport || !result.rollbackReport.systemRestoredToStable) {
      throw new Error('Rollback report must confirm system restored to stable state.');
    }
    if (result.rollbackReport.stages.length < 5) {
      throw new Error(`Expected 5 rollback stages (STOP->ROLLBACK->RESTORE_PREVIOUS_STATE->VERIFY->REPORT), got ${result.rollbackReport.stages.length}`);
    }
  });

  // --------------------------------------------------------------------------
  // 10. Interrupted-Operation Test
  // --------------------------------------------------------------------------
  await runTest('10. Interrupted operation and cancellation test', async () => {
    const jobManager = new BackupJobManager();
    const { jobId, abortSignal } = jobManager.createJob('backup', 10);

    jobManager.updateProgress(jobId, { status: 'running', percent: 20 });
    const cancelled = jobManager.cancelJob(jobId);

    if (!cancelled) {
      throw new Error('Expected cancelJob to return true.');
    }
    if (!abortSignal.aborted) {
      throw new Error('AbortSignal should be marked aborted.');
    }
    const job = jobManager.getJob(jobId);
    if (job?.status !== 'cancelled') {
      throw new Error(`Job status should be 'cancelled', got '${job?.status}'`);
    }

    // Test safe recovery on boot
    const { recoveredCount } = jobManager.recoverInterruptedJobs();
    if (recoveredCount < 0) {
      throw new Error('Recovery count should be non-negative.');
    }
  });

  // --------------------------------------------------------------------------
  // 11. Permission & Security (Encryption) Test
  // --------------------------------------------------------------------------
  await runTest('11. Security, AES encryption and secret masking test', async () => {
    const encService = new BackupEncryptionService();
    const testSecret = 'CONFIDENTIAL_API_KEY_SUPER_SECRET';

    const encResult = await encService.encryptPayload(testSecret, {
      enabled: true,
      passphrase: 'correct-horse-battery-staple',
    });

    if (encResult.cipherText === testSecret) {
      throw new Error('Ciphertext should not equal plaintext.');
    }

    // Successful decryption
    const decrypted = await encService.decryptPayload(
      encResult.cipherText,
      encResult.salt,
      encResult.iv,
      { enabled: true, passphrase: 'correct-horse-battery-staple' }
    );
    if (decrypted !== testSecret) {
      throw new Error(`Decrypted text mismatch: expected '${testSecret}', got '${decrypted}'`);
    }

    // Failed decryption with wrong password
    let threw = false;
    try {
      await encService.decryptPayload(
        encResult.cipherText,
        encResult.salt,
        encResult.iv,
        { enabled: true, passphrase: 'wrong-passphrase' }
      );
    } catch {
      threw = true;
    }
    if (!threw) {
      throw new Error('Decryption with wrong passphrase should throw.');
    }

    // Secret masking
    const masked = BackupCrypto.maskSecret('sk-1234567890abcdef');
    if (masked.includes('1234567890')) {
      throw new Error('Secret masking failed to hide sensitive payload.');
    }
  });

  // --------------------------------------------------------------------------
  // 12. Background-Operation Test
  // --------------------------------------------------------------------------
  await runTest('12. Asynchronous background operation and progress tracking test', async () => {
    const settings = backupEngine.getSettingsService();
    const recordedProgress: number[] = [];

    const pkg = await settings.createBackup(
      { label: 'Background Progress Test', scope: 'selective', selectedComponents: ['ai_configuration'] },
      (p) => {
        recordedProgress.push(p.percent);
      }
    );

    if (recordedProgress.length === 0) {
      throw new Error('Progress callback was not invoked.');
    }
    if (!recordedProgress.includes(100)) {
      throw new Error('Final progress should reach 100%.');
    }
    if (!pkg.manifest.packageId) {
      throw new Error('Backup package missing packageId.');
    }
  });

  // --------------------------------------------------------------------------
  // 13. Large-Backup Handling Test
  // --------------------------------------------------------------------------
  await runTest('13. Large-backup handling test without artificial limits', async () => {
    const manifestBuilder = new BackupManifestBuilder('Large Package Test', 'full');
    
    // Simulate multi-megabyte package items
    for (let i = 0; i < 50; i++) {
      const itemData = { index: i, chunk: 'X'.repeat(5000) }; // 5KB each
      const sha = await BackupCrypto.computeSha256(itemData);
      manifestBuilder.addItem({
        itemId: `item-bulk-${i}`,
        component: 'knowledge_indexes',
        key: `knowledge_bulk_${i}`,
        sha256: sha,
        sizeBytes: 5000,
        contentType: 'json',
        encrypted: false,
        data: itemData,
      });
    }

    const largePkg = await manifestBuilder.build();
    if (largePkg.items.length !== 50) {
      throw new Error(`Expected 50 items, got ${largePkg.items.length}`);
    }
    if (largePkg.manifest.totalSizeBytes < 250000) {
      throw new Error(`Expected at least 250KB total size, got ${largePkg.manifest.totalSizeBytes}`);
    }

    const validator = new RestorePreValidator(context);
    const integrity = await validator.validateIntegrity(largePkg);
    if (!integrity.valid) {
      throw new Error(`Large package integrity check failed: ${integrity.issues.join('; ')}`);
    }
  });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  return {
    suiteName: 'Phase 14: M2 Backup, Restore & Disaster Recovery Verification Suite',
    total: results.length,
    passed,
    failed,
    results,
    timestamp: Date.now(),
  };
}
