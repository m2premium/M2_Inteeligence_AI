/**
 * Phase 7 Verification Runner
 * Validates Phase 7 implementation:
 * - Structural validation
 * - Sandbox tests
 * - Project-analysis tests
 * - Change-tracking tests
 * - Rollback tests
 * - Compatibility tests
 * - Update/upgrade tests
 */

import { bootstrapM2System } from '../src/core/bootstrap.js';
import { runStructuralValidation } from '../src/core/validator.js';
import type { IVerificationTestingEngine } from '../src/core/contracts/layers.js';

async function main() {
  console.log('=== Starting Phase 7 Validation & Testing Suite ===\n');

  // 1. Bootstrap System
  const bootstrap = await bootstrapM2System();
  console.log(`[BOOTSTRAP] Success: ${bootstrap.success}, Registered: ${bootstrap.registeredCount}/17 engines`);
  if (!bootstrap.success) {
    console.error('Bootstrap failed:', bootstrap.error);
    process.exit(1);
  }

  // 2. Structural Validation
  const structural = runStructuralValidation(bootstrap.registry);
  console.log(`[STRUCTURAL VALIDATION] Overall Valid: ${structural.overallValid}`);
  console.log(`  - Total Layers: ${structural.totalLayersDeclared}`);
  console.log(`  - Duplicates: ${structural.duplicatesDetected.length}`);
  console.log(`  - Missing Layers: ${structural.missingLayers.length}`);
  console.log(`  - Dependency Conflicts: ${structural.dependencyConflicts.length}`);
  console.log(`  - Architecture Conflicts: ${structural.architectureConflicts.length}`);

  if (!structural.overallValid) {
    console.error('Structural validation failed:', structural);
    process.exit(1);
  }

  // 3. Verification & Invariant Testing Suite
  const verificationEngine = bootstrap.registry.getEngine<IVerificationTestingEngine>('verification_testing');
  if (!verificationEngine) {
    console.error('VerificationTestingEngine not found');
    process.exit(1);
  }

  const report = await verificationEngine.runEngineVerificationSuite();
  console.log(`\n[TEST SUITE] Total Tests: ${report.total}, Passed: ${report.passed}, Failed: ${report.failed}`);

  console.log('\nDetailed Test Results:');
  for (const test of report.results) {
    const mark = test.passed ? '✓ PASS' : '✗ FAIL';
    console.log(`  ${mark} - ${test.name} (${test.durationMs}ms)`);
    if (test.error) {
      console.log(`      Error: ${test.error}`);
    }
  }

  if (report.failed > 0) {
    console.error(`\nFailed tests detected: ${report.failed}`);
    process.exit(1);
  }

  console.log('\n=== All Phase 7 Invariants and Structural Validations Passed Perfectly ===');
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
