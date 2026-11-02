/**
 * Phase 10 Verification Runner
 * Validates Layer 10: M2 Automation & Workflow Engine
 *
 * Checks:
 * 1. Structural validation & Layer 10 engine registration
 * 2. Multi-engine verification suite (VerificationTestingEngine)
 * 3. Topological sorting & DAG dependency resolution
 * 4. Step failure classification, self-recovery & multi-engine compensating rollback
 * 5. Human-in-the-loop policy gate & approval checkpoint suspension/resumption
 * 6. Cryptographic rolling SHA-256 tamper-evident audit trail integrity
 * 7. Legacy schema migration (v0.9 -> v2.0)
 * 8. Offline queue & background execution
 * 9. End-to-end multi-engine canonical workflow execution
 */

import { bootstrapM2System } from '../src/core/bootstrap.js';
import { runStructuralValidation } from '../src/core/validator.js';
import { runAutomationVerificationSuite } from '../src/tests/automation.test.js';
import type { IVerificationTestingEngine } from '../src/core/contracts/layers.js';
import type { IAutomationEngine } from '../src/core/contracts/automation.js';

async function main() {
  console.log('=== Starting Phase 10 Automation & Workflow Engine Validation Suite ===\n');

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

  // 3. Verification & Invariant Testing Engine Suite
  const verificationEngine = bootstrap.registry.getEngine<IVerificationTestingEngine>('verification_testing');
  if (!verificationEngine) {
    console.error('VerificationTestingEngine not found');
    process.exit(1);
  }

  const suiteReport = await verificationEngine.runEngineVerificationSuite();
  console.log(`\n[SYSTEM TEST SUITE] Total Tests: ${suiteReport.total}, Passed: ${suiteReport.passed}, Failed: ${suiteReport.failed}`);

  console.log('\nDetailed Invariant Checks:');
  for (const test of suiteReport.results) {
    if (test.name.includes('Automation') || test.name.includes('Workflow') || test.name.includes('Approval') || test.name.includes('Audit')) {
      const mark = test.passed ? '✓ PASS' : '✗ FAIL';
      console.log(`  ${mark} - ${test.name} (${test.durationMs}ms)`);
      if (test.error) {
        console.log(`      Error: ${test.error}`);
      }
    }
  }

  // 4. Targeted Layer 10 Deep Validation Suite
  console.log('\n=== Executing Direct Phase 10 Deep Validation Suite ===\n');
  const deepReport = await runAutomationVerificationSuite();

  for (const res of deepReport.results) {
    const mark = res.passed ? '✓ PASS' : '✗ FAIL';
    console.log(`${mark} [${res.durationMs}ms] ${res.name}`);
    if (res.details) {
      console.log(`    ↳ ${res.details}`);
    }
    if (res.error) {
      console.log(`    ↳ Error: ${res.error}`);
    }
  }

  // 5. Template & Natural Language Intent Checks
  const autoEngine = bootstrap.registry.getEngine<IAutomationEngine>('automation_engine');
  if (!autoEngine) {
    console.error('AutomationEngine not found in registry');
    process.exit(1);
  }

  console.log('\n=== Validating Natural Language Workflow Synthesis ===\n');
  const nlQuery = 'Analyze my local project, repair AST issues, build Android APK, and deploy to connected device';
  const nlIntent = await autoEngine.parseNaturalLanguageIntent(nlQuery);
  console.log(`[NL INTENT] Query: "${nlQuery}"`);
  console.log(`  - Goal: ${nlIntent.detectedGoal}`);
  console.log(`  - Confidence: ${(nlIntent.confidence * 100).toFixed(1)}%`);
  console.log(`  - Matching Template: ${nlIntent.matchingTemplateId}`);
  console.log(`  - Synthesized Steps (${nlIntent.suggestedSteps.length}): ${nlIntent.suggestedSteps.join(' -> ')}`);

  // Final Audit Verification
  const audit = autoEngine.verifyAuditTrailIntegrity();
  console.log('\n[AUDIT TRAIL] Automation Engine Ledger Verification:');
  console.log(`  - Valid: ${audit.valid ? '✓ Verified Cryptographically Intact' : '✗ Compromised'}`);
  console.log(`  - Record Count: ${audit.recordCount}`);
  console.log(`  - Rolling SHA-256 Checksum: ${audit.headHash}`);

  if (suiteReport.failed > 0 || deepReport.failed > 0 || !audit.valid) {
    console.error('\n✗ Phase 10 verification completed with failures.');
    process.exit(1);
  }

  console.log('\n✓ Phase 10 M2 Automation & Workflow Engine Verification Completed Successfully!');
}

main().catch((err) => {
  console.error('Fatal Phase 10 verification error:', err);
  process.exit(1);
});
