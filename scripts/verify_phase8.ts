/**
 * Phase 8 Verification Runner
 * Validates Phase 8 implementation:
 * - Structural validation
 * - Sandbox/build tests
 * - Artifact validation
 * - Platform-adapter tests (Android, iOS, Windows, Web)
 * - Signing-boundary & secret-masking tests
 * - Background-job & async cancellation tests
 * - Rollback tests
 * - Version-compatibility & audit trail integrity tests
 */

import { bootstrapM2System } from '../src/core/bootstrap.js';
import { runStructuralValidation } from '../src/core/validator.js';
import type { IVerificationTestingEngine, IBuildPackageEngine } from '../src/core/contracts/layers.js';
import type { ProjectPackageInput } from '../src/core/contracts/developer.js';

async function main() {
  console.log('=== Starting Phase 8 Build & Package Engine Validation Suite ===\n');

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

  const suiteReport = await verificationEngine.runEngineVerificationSuite();
  console.log(`\n[TEST SUITE] Total Tests: ${suiteReport.total}, Passed: ${suiteReport.passed}, Failed: ${suiteReport.failed}`);

  console.log('\nDetailed Test Results:');
  for (const test of suiteReport.results) {
    const mark = test.passed ? '✓ PASS' : '✗ FAIL';
    console.log(`  ${mark} - ${test.name} (${test.durationMs}ms)`);
    if (test.error) {
      console.log(`      Error: ${test.error}`);
    }
  }

  // 4. Targeted Phase 8 Subsystem Tests
  const buildEngine = bootstrap.registry.getEngine<IBuildPackageEngine>('build_package');
  if (!buildEngine) {
    console.error('BuildPackageEngine not found in registry');
    process.exit(1);
  }

  console.log('\n=== Executing Direct Phase 8 Deep Validation ===\n');

  // A. Multi-Platform Matrix Tests (Android, iOS, Windows, Web)
  const platforms = ['android', 'ios', 'windows', 'web'] as const;
  for (const platform of platforms) {
    const toolchain = await buildEngine.detectPlatformToolchain(platform);
    const adapter = buildEngine.getPlatformAdapter(platform);
    console.log(`[PLATFORM] ${platform.toUpperCase()}:`);
    console.log(`  - Adapter: ${adapter?.displayName ?? 'None'}`);
    console.log(`  - Formats: ${adapter?.supportedFormats.join(', ')}`);
    console.log(`  - Toolchain: ${toolchain.toolchainName} (Version: ${toolchain.toolchainVersion})`);
    console.log(`  - SDK Path: ${toolchain.sdkPath ?? 'N/A'}`);
    console.log(`  - CLI Tools: ${toolchain.cliTools.map((c) => c.name).join(', ')}`);
  }

  // B. Full 13-Stage Android APK Build with Signing & Verification
  console.log('\n[LIFECYCLE TEST] Submitting Android APK Release Build Job...');
  const androidProject: ProjectPackageInput = {
    projectId: 'android-master-app',
    name: 'M2 AI Master Android',
    targetPlatform: 'android',
    format: 'android_project',
    files: [
      {
        path: 'AndroidManifest.xml',
        content: '<manifest package="ai.m2.master"><application android:label="M2 Master"/></manifest>',
        sizeBytes: 85,
        hash: 'h-manifest',
      },
      {
        path: 'build.gradle',
        content: 'plugins { id "com.android.application" }\ndependencies { implementation "androidx.core:core:1.12.0" }',
        sizeBytes: 110,
        hash: 'h-gradle',
      },
      {
        path: 'src/main/java/ai/m2/MainActivity.java',
        content: 'package ai.m2; public class MainActivity {}',
        sizeBytes: 60,
        hash: 'h-java',
      },
    ],
  };

  const androidJobId = await buildEngine.submitBuildJob({
    project: androidProject,
    targetPlatform: 'android',
    outputFormat: 'android_apk',
    profile: 'release',
    signingCredentials: {
      profileId: 'm2-android-release-profile',
      keyAlias: 'm2release',
      keystoreDataOrPath: '/secure/vault/keystore.jks',
      privateKeySecretPlaceholder: 'PROTECTED_VAULT_KEY',
    },
  });

  console.log(`  - Android Job ID: ${androidJobId}`);

  // Wait for asynchronous job completion
  let attempts = 0;
  while (attempts < 20) {
    await new Promise((r) => setTimeout(r, 40));
    const p = buildEngine.getJobProgress(androidJobId);
    if (p && (p.status === 'completed' || p.status === 'failed' || p.status === 'cancelled')) {
      break;
    }
    attempts++;
  }

  const finalProgress = buildEngine.getJobProgress(androidJobId);
  const finalReport = buildEngine.getJobReport(androidJobId);
  console.log(`  - Final Job Status: ${finalProgress?.status} (Progress: ${finalProgress?.progressPercent}%)`);
  console.log(`  - Activity: ${finalProgress?.currentActivity}`);
  console.log(`  - Artifact: ${finalReport?.artifact?.filename}`);
  console.log(`  - SHA-256: ${finalReport?.artifact?.hashes.sha256}`);
  console.log(`  - Verification: ${finalReport?.verification.finalStatus}`);
  console.log(`  - Signing Algorithm: ${finalReport?.signingResult?.algorithm}`);

  // C. Windows Package Build
  console.log('\n[LIFECYCLE TEST] Submitting Windows MSIX Release Build Job...');
  const winProject: ProjectPackageInput = {
    projectId: 'windows-master-app',
    name: 'M2 AI Master Windows',
    targetPlatform: 'windows',
    format: 'windows_project',
    files: [
      {
        path: 'AppxManifest.xml',
        content: '<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"></Package>',
        sizeBytes: 90,
        hash: 'h-win-manifest',
      },
      {
        path: 'App.csproj',
        content: '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>WinExe</OutputType></PropertyGroup></Project>',
        sizeBytes: 120,
        hash: 'h-csproj',
      },
    ],
  };

  const winJobId = await buildEngine.submitBuildJob({
    project: winProject,
    targetPlatform: 'windows',
    outputFormat: 'windows_msix',
    profile: 'release',
    signingCredentials: {
      profileId: 'win-authenticode-identity',
    },
  });

  attempts = 0;
  while (attempts < 20) {
    await new Promise((r) => setTimeout(r, 40));
    const p = buildEngine.getJobProgress(winJobId);
    if (p && (p.status === 'completed' || p.status === 'failed' || p.status === 'cancelled')) {
      break;
    }
    attempts++;
  }

  const winReport = buildEngine.getJobReport(winJobId);
  console.log(`  - Windows Artifact: ${winReport?.artifact?.filename}`);
  console.log(`  - Verification: ${winReport?.verification.finalStatus}`);

  // D. Secret Sanitization in Logs Test
  const logs = buildEngine.getJobLogs(androidJobId);
  const secretLeaked = logs.some((l) => l.message.includes('PROTECTED_VAULT_KEY'));
  console.log(`\n[SECURITY] Secret Masking Check:`);
  console.log(`  - Raw credentials masked: ${!secretLeaked ? '✓ PASSED (Zero raw secrets exposed)' : '✗ FAILED'}`);

  // E. Cryptographic Audit Trail Verification
  const auditStatus = buildEngine.verifyAuditIntegrity();
  console.log(`\n[AUDIT TRAIL] Cryptographic Chain Integrity:`);
  console.log(`  - Valid: ${auditStatus.valid}`);
  console.log(`  - Chained Records: ${auditStatus.count}`);
  console.log(`  - Latest Checksum: ${auditStatus.checksum}`);

  if (suiteReport.failed > 0 || !auditStatus.valid || secretLeaked) {
    console.error('\n✗ Phase 8 verification completed with failures.');
    process.exit(1);
  }

  console.log('\n✓ Phase 8 Build & Package Engine Verification Completed Successfully!');
}

main().catch((err) => {
  console.error('Fatal Phase 8 verification error:', err);
  process.exit(1);
});
