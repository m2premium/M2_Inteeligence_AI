/**
 * M2 Phase 20 Global Test & Verification CLI Runner
 */
import { bootstrapM2System } from '../src/core/bootstrap.js';
import { GlobalVerificationSuite } from '../src/core/verification/GlobalVerificationSuite.js';

async function main() {
  console.log('1. Starting Bootstrap...');
  const bootStart = Date.now();
  const boot = await bootstrapM2System();
  console.log(`2. Bootstrap completed in ${Date.now() - bootStart}ms. Success: ${boot.success}, Engines: ${boot.registeredCount}`);

  console.log('3. Instantiating GlobalVerificationSuite...');
  const suite = new GlobalVerificationSuite(boot.registry);

  console.log('4. Running Global Verification Suite...');
  const suiteStart = Date.now();
  const report = await suite.runFullGlobalVerification();
  console.log(`5. Suite completed in ${Date.now() - suiteStart}ms.`);

  console.log('\n======================================================');
  console.log('              PHASE 20 VERIFICATION MATRIX           ');
  console.log('======================================================');
  console.log(`Total Checks:    ${report.totalChecks}`);
  console.log(`Passed:          ${report.passedCount}`);
  console.log(`Failed:          ${report.failedCount}`);
  console.log(`Partial:         ${report.partialCount}`);
  console.log(`Blocked:         ${report.blockedCount}`);
  console.log(`Not Testable:    ${report.notTestableCount}`);
  console.log(`Overall Status:  ${report.overallStatus}`);
  console.log('------------------------------------------------------');

  for (const s of report.scenarioRecords) {
    console.log(`- ${s.scenarioId} [${s.status}] (${s.durationMs}ms): ${s.name}`);
    if (s.status !== 'PASS') {
      console.log(`  Details: ${s.details}`);
    }
  }

  for (const sec of report.securityRecords) {
    console.log(`- ${sec.id} [${sec.status}]: ${sec.category}`);
  }

  for (const p of report.performanceRecords) {
    console.log(`- ${p.id} [${p.status}]: ${p.profileName} -> ${p.measuredValue}`);
  }

  console.log('\n[Engine Records]');
  for (const e of report.engineRecords) {
    if (e.status !== 'PASS') {
      const failed = Object.entries(e.checks).filter(([_, v]) => !v).map(([k]) => k);
      console.log(`ENGINE CHECK NOT PASS: ${e.engineId} -> Status: ${e.status}, Failures: ${failed.join(', ')}`);
    }
  }

  console.log('\n[Failures Detail]');
  for (const f of report.failures) {
    console.log(`FAIL [${f.failureType}] Component: ${f.component} - Cause: ${f.rootCause}`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('CRITICAL ERROR in verification runner:', err);
  process.exit(1);
});
