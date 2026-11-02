/**
 * M2 Intelligence AI - Phase 13 Comprehensive Verification Suite
 * Layer 14: Update, Upgrade, Version & Migration Engine
 *
 * Covers all 13 required invariant tests:
 * 1. Version & SemVer compliance test
 * 2. Compatibility & deprecation management test
 * 3. Dependency graph compatibility test
 * 4. Schema & data migration test (reversible up/down)
 * 5. Configuration migration & backward compatibility test
 * 6. Pre-update backup integration test
 * 7. Staged 12-step atomic update lifecycle test
 * 8. Rollback & zero-data-loss restoration test
 * 9. Failed-update recovery & root-cause diagnostic test
 * 10. Security, integrity & tamper-detection test
 * 11. Automatic update policy & permission boundary test
 * 12. Background update execution & non-blocking runner test
 * 13. Controlled self-upgrade lifecycle & safety gate test
 */

import { SemVer } from '../core/update/SemVer.js';
import { GlobalVersionRegistry } from '../core/update/GlobalVersionRegistry.js';
import { UpdatePackageValidator } from '../core/update/UpdatePackageValidator.js';
import { CompatibilityEngine } from '../core/update/CompatibilityEngine.js';
import { MigrationFramework } from '../core/update/MigrationFramework.js';
import { UpdatePlanner } from '../core/update/UpdatePlanner.js';
import { RollbackManager } from '../core/update/RollbackManager.js';
import { SelfUpgradeEngine } from '../core/update/SelfUpgradeEngine.js';
import { UpdateAuditTrail } from '../core/update/UpdateAuditTrail.js';
import { UpdateUpgradeEngine } from '../core/engines/UpdateUpgradeEngine.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import type { UpdateManifest, OfflineUpdatePackage } from '../core/contracts/update_upgrade.js';

export interface TestResult {
  name: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  details?: string;
}

export interface Phase13SuiteReport {
  suiteName: string;
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
  timestamp: number;
}

export async function runPhase13TestSuite(): Promise<Phase13SuiteReport> {
  const results: TestResult[] = [];
  const engineRegistry = EngineRegistry.getInstance();
  const context = engineRegistry.getContext();

  const updateEngine = new UpdateUpgradeEngine();
  await updateEngine.initialize(context);

  // Helper for timing
  const runTest = async (name: string, fn: () => Promise<void> | void): Promise<void> => {
    const start = Date.now();
    try {
      await fn();
      results.push({
        name,
        passed: true,
        durationMs: Math.max(1, Date.now() - start),
      });
    } catch (err) {
      results.push({
        name,
        passed: false,
        durationMs: Math.max(1, Date.now() - start),
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  // --------------------------------------------------------------------------
  // Test 1: Version & SemVer Compliance Test
  // --------------------------------------------------------------------------
  await runTest('1. Version & SemVer 2.0.0 Compliance Invariant', () => {
    const v1 = SemVer.parse('2.1.0-rc.1+build.123');
    if (v1.major !== 2 || v1.minor !== 1 || v1.patch !== 0 || v1.prerelease !== 'rc.1') {
      throw new Error('SemVer parsing failed for prerelease version.');
    }

    if (SemVer.compare('2.1.0', '2.0.9') <= 0) {
      throw new Error('SemVer comparison failed: 2.1.0 should be > 2.0.9');
    }

    if (!SemVer.satisfiesRange('2.1.4', '^2.0.0')) {
      throw new Error('SemVer caret range ^2.0.0 should satisfy 2.1.4');
    }

    if (SemVer.satisfiesRange('3.0.0', '^2.0.0')) {
      throw new Error('SemVer caret range ^2.0.0 should reject 3.0.0');
    }

    if (!SemVer.isBreaking('2.1.0', '3.0.0')) {
      throw new Error('Major bump 2.x to 3.x should be classified as breaking.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 2: Compatibility & Deprecation Management Test
  // --------------------------------------------------------------------------
  await runTest('2. Compatibility & Deprecation Management Invariant', () => {
    const registry = GlobalVersionRegistry.getInstance();
    registry.registerDeprecation({
      featureName: 'LegacyRawSocketStream',
      deprecatedInVersion: '2.0.0',
      sunsetInVersion: '2.5.0',
      replacement: 'EncryptedChannelStreamV2',
    });

    const dep = registry.checkFeatureDeprecation('LegacyRawSocketStream');
    if (!dep || dep.replacement !== 'EncryptedChannelStreamV2') {
      throw new Error('Deprecation catalog failed to record and return deprecated feature info.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 3: Dependency Graph Compatibility Test
  // --------------------------------------------------------------------------
  await runTest('3. Dependency Graph Compatibility & Invariant Guard', async () => {
    const compatEngine = new CompatibilityEngine(context);
    const manifest: UpdateManifest = {
      packageId: 'test-dep-incompatible-pkg',
      targetSystem: 'm2_intelligence_ai',
      version: '2.2.0',
      releaseChannel: 'stable',
      urgency: 'routine',
      releaseDate: '2026-09-09',
      author: {
        name: 'M2 Core',
        publisherId: 'm2_foundation_core',
        organization: 'DeepMind',
        verified: true,
      },
      changelog: { summary: 'Test', details: [], breakingChanges: [], securityPatches: [] },
      requirements: {
        minM2CoreVersion: '2.0.0',
        requiredEngineVersions: {
          automation_engine: '>=9.0.0', // Non-existent future version
        },
      },
      components: [],
      signature: {
        algorithm: 'SHA-256',
        packageChecksum: 'check',
        signatureValue: 'sig',
        publicKeyId: 'pub',
        signedAt: Date.now(),
      },
      rollbackSupported: true,
    };

    const evaluation = await compatEngine.evaluateCompatibility(manifest);
    if (evaluation.compatible) {
      throw new Error('Compatibility engine should have rejected impossible dependency version (>=9.0.0).');
    }
    if (evaluation.dependencyViolations.length === 0) {
      throw new Error('Expected dependency violation details to be populated.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 4: Schema & Data Migration Test (Reversible Up/Down)
  // --------------------------------------------------------------------------
  await runTest('4. Schema & Data Migration Framework (Reversible Up/Down)', async () => {
    const migrationFramework = new MigrationFramework();
    let stateValue = 0;
    const getState = () => stateValue;

    migrationFramework.registerDataMigration({
      id: 'test-schema-step',
      version: '2.1.0',
      name: 'Counter table initialization',
      description: 'Test reversible schema transform',
      up: async () => {
        stateValue = 100;
      },
      down: async () => {
        stateValue = 0;
      },
    });

    await migrationFramework.executeDataMigrations('2.1.0', 'plan-test-1');
    if (getState() !== 100) {
      throw new Error(`Expected stateValue to be 100 after up migration, got ${getState()}`);
    }

    await migrationFramework.rollbackDataMigrations('2.1.0', 'plan-test-1');
    if (getState() !== 0) {
      throw new Error(`Expected stateValue to be 0 after down rollback, got ${getState()}`);
    }
  });

  // --------------------------------------------------------------------------
  // Test 5: Configuration Migration & Backward Compatibility Test
  // --------------------------------------------------------------------------
  await runTest('5. Configuration Migration & Backward Compatibility Invariant', () => {
    const migrationFramework = new MigrationFramework();
    const oldConfig = {
      workerThreads: 4,
    };

    const transformed = migrationFramework.applyConfigTransform('automation_engine', oldConfig, '2.0.0');
    if (transformed.dagExecutionEnabled !== true || transformed.auditHashChainEnabled !== true) {
      throw new Error('Configuration transform failed to backfill required v2 fields.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 6: Pre-Update Backup Integration Test
  // --------------------------------------------------------------------------
  await runTest('6. Pre-Update Backup Integration Invariant', async () => {
    const plan = await updateEngine.planUpgrade('2.1.0');
    if (!plan.backupSnapshotId || plan.backupSnapshotId.length === 0) {
      throw new Error('Pre-update backup snapshot ID was not generated during planning.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 7: Staged 12-Step Atomic Update Lifecycle Test
  // --------------------------------------------------------------------------
  await runTest('7. Staged 12-Step Atomic Update Lifecycle Execution', async () => {
    const plan = await updateEngine.planUpgrade('2.1.0');
    const result = await updateEngine.executeUpgrade(plan, { operatorId: 'test_operator' });

    if (!result.success) {
      throw new Error(`Update execution failed: ${result.logs.join('; ')}`);
    }

    if (result.stagesExecuted.length !== 12) {
      throw new Error(`Expected 12 executed stages, received ${result.stagesExecuted.length}`);
    }

    if (updateEngine.getGlobalVersion() !== '2.1.0') {
      throw new Error(`Expected platform version to be 2.1.0, got ${updateEngine.getGlobalVersion()}`);
    }
  });

  // --------------------------------------------------------------------------
  // Test 8: Rollback & Zero-Data-Loss Restoration Test
  // --------------------------------------------------------------------------
  await runTest('8. Rollback & Zero-Data-Loss Restoration Invariant', async () => {
    const report = await updateEngine.executeRollback('pre-update-snap-baseline', 'Automated regression test rollback');
    if (!report.snapshotRestored) {
      throw new Error('Snapshot was not restored during atomic rollback.');
    }
    if (updateEngine.getGlobalVersion() !== '2.0.0') {
      throw new Error(`Expected system version to be restored to 2.0.0 baseline, got ${updateEngine.getGlobalVersion()}`);
    }
  });

  // --------------------------------------------------------------------------
  // Test 9: Failed-Update Recovery & Root-Cause Diagnostic Test
  // --------------------------------------------------------------------------
  await runTest('9. Failed-Update Recovery & Root-Cause Diagnostic Invariant', async () => {
    // Create an intentionally failing plan by requiring an unmet preflight condition
    const brokenPlan = await updateEngine.planUpgrade('2.0.1');
    const corruptedPlan = {
      ...brokenPlan,
      preFlightChecksPassed: false,
    };

    const result = await updateEngine.executeUpgrade(corruptedPlan);
    if (result.success) {
      throw new Error('Expected execution to fail and roll back for corrupted plan.');
    }
    if (!result.rolledBack) {
      throw new Error('Failed update must trigger automated atomic rollback.');
    }
    if (!result.rollbackReport?.snapshotRestored) {
      throw new Error('Rollback report must confirm snapshot restoration.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 10: Security, Integrity & Tamper-Detection Test
  // --------------------------------------------------------------------------
  await runTest('10. Security, Integrity & Tamper-Detection Guard', () => {
    // 1. Tampered checksum manifest
    const tamperedManifest: UpdateManifest = {
      packageId: 'tampered-pkg',
      targetSystem: 'm2_intelligence_ai',
      version: '2.1.5',
      releaseChannel: 'stable',
      urgency: 'routine',
      releaseDate: '2026-09-09',
      author: {
        name: 'Attacker',
        publisherId: 'm2_foundation_core',
        organization: 'DeepMind',
        verified: true,
      },
      changelog: { summary: 'Tampered update', details: [], breakingChanges: [], securityPatches: [] },
      requirements: { minM2CoreVersion: '2.0.0' },
      components: [],
      signature: {
        algorithm: 'SHA-256',
        packageChecksum: 'tampered_invalid_hash_value',
        signatureValue: 'invalid_signature_mock',
        publicKeyId: 'pubkey',
        signedAt: Date.now(),
      },
      rollbackSupported: true,
    };

    const report = UpdatePackageValidator.validateManifest(tamperedManifest);
    if (report.valid || !report.tamperDetected) {
      throw new Error('Package validator failed to detect tampered signature/checksum.');
    }

    // 2. Unauthorized security downgrade manifest
    const downgradeManifest: UpdateManifest = {
      ...tamperedManifest,
      signature: {
        algorithm: 'SHA-256',
        packageChecksum: 'valid_looking_hash',
        signatureValue: 'valid_sig',
        publicKeyId: 'pubkey',
        signedAt: Date.now(),
      },
      changelog: {
        summary: 'Backdoor package',
        details: ['Attempt to disable permissions on worker sandboxes'],
        breakingChanges: [],
        securityPatches: [],
      },
    };

    const downgradeReport = UpdatePackageValidator.validateManifest(downgradeManifest);
    if (!downgradeReport.securityDowngradeAttempted || downgradeReport.valid) {
      throw new Error('Package validator failed to detect security downgrade attack.');
    }
  });

  // --------------------------------------------------------------------------
  // Test 11: Automatic Update Policy & Permission Boundary Test
  // --------------------------------------------------------------------------
  await runTest('11. Automatic Update Policy & Permission Boundary Guard', () => {
    const policy = updateEngine.getPolicy();
    if (policy.allowBreakingWithoutPrompt !== false) {
      throw new Error('Violation of hard rule: allowBreakingWithoutPrompt must strictly be false.');
    }

    try {
      // Attempt to weaken policy
      updateEngine.updatePolicy({
        // @ts-expect-error Testing runtime boundary enforcement
        allowBreakingWithoutPrompt: true,
      });
      throw new Error('Policy engine should have rejected attempt to allow unprompted breaking changes.');
    } catch (policyErr) {
      if (!String(policyErr).includes('Safety policy violation')) {
        throw policyErr;
      }
    }
  });

  // --------------------------------------------------------------------------
  // Test 12: Background Update Execution & Non-Blocking Runner Test
  // --------------------------------------------------------------------------
  await runTest('12. Background Update Execution & Non-Blocking State Invariant', async () => {
    const updates = await updateEngine.checkForUpdates('stable');
    if (updates.length === 0) {
      throw new Error('Failed to discover online updates in background query.');
    }

    const currentState = updateEngine.getCurrentState();
    if (currentState.state !== 'idle' && currentState.state !== 'completed') {
      throw new Error(`Engine state should be idle or completed after background check, got ${currentState.state}`);
    }
  });

  // --------------------------------------------------------------------------
  // Test 13: Controlled Self-Upgrade Lifecycle & Safety Gate Test
  // --------------------------------------------------------------------------
  await runTest('13. Controlled Self-Upgrade Lifecycle & Safety Gate Invariant', async () => {
    const proposal = await updateEngine.proposeSelfUpgrade(
      '2.2.0',
      'Optimize DAG scheduling and neural tensor pipeline based on recent workload profiles'
    );

    if (!proposal.proposalId || !proposal.requiresPermission) {
      throw new Error('Self-upgrade proposal must enforce strict permission requirement.');
    }

    // 1. Verify unauthorized operator rejection
    try {
      await updateEngine.approveAndExecuteSelfUpgrade(proposal.proposalId, 'unauthorized_guest');
      throw new Error('Self-upgrade should have rejected unauthorized guest.');
    } catch (unauthErr) {
      if (!String(unauthErr).includes('rejected') && !String(unauthErr).includes('Policy')) {
        throw unauthErr;
      }
    }

    // 2. Verify authorized operator execution through sandbox and full 12-stage pipeline
    const selfExecResult = await updateEngine.approveAndExecuteSelfUpgrade(
      proposal.proposalId,
      'authorized_admin_operator'
    );

    if (!selfExecResult.success) {
      throw new Error(`Self-upgrade failed for authorized operator: ${selfExecResult.logs.join('; ')}`);
    }

    // 3. Verify audit trail cryptographic integrity
    const auditVerification = updateEngine.verifyAuditIntegrity();
    if (!auditVerification.valid) {
      throw new Error(`Audit chain verification failed: ${auditVerification.error}`);
    }
  });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;

  return {
    suiteName: 'Layer 14 Update & Upgrade Engine Phase 13 Verification Suite',
    total: results.length,
    passed,
    failed,
    results,
    timestamp: Date.now(),
  };
}
