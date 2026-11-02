/**
 * M2 INTELLIGENCE AI — COMMAND: M2-SECURITY-REPAIR-001
 * Comprehensive Security, Authentication, Permission & UI Cleaner Verification Suite
 */

import { AccountManager } from '../core/auth/AccountManager.js';
import { IdentityAuthManager } from '../core/security/IdentityAuthManager.js';
import { PermissionsPolicyEngine } from '../core/engines/PermissionsPolicyEngine.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';
import { CoreOrchestratorEngine } from '../core/engines/CoreOrchestratorEngine.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { bootstrapM2System } from '../core/bootstrap.js';

interface TestResult {
  id: string;
  name: string;
  passed: boolean;
  details: string;
}

const testResults: TestResult[] = [];

function record(id: string, name: string, passed: boolean, details: string) {
  testResults.push({ id, name, passed, details });
  console.log(`${passed ? '✓ [PASS]' : '✗ [FAIL]'} ${id}: ${name}`);
  console.log(`   Details: ${details}\n`);
}

async function runSecurityRepairVerification() {
  console.log('================================================================');
  console.log(' M2 INTELLIGENCE AI — COMMAND: M2-SECURITY-REPAIR-001 AUDIT');
  console.log('================================================================\n');

  // Initialize Core System & Engines
  await bootstrapM2System();
  const registry = EngineRegistry.getInstance();
  const policyEngine = registry.getEngine<PermissionsPolicyEngine>('permissions_policy')!;
  const orchestrator = registry.getEngine<CoreOrchestratorEngine>('core_orchestrator')!;
  const identityManager = IdentityAuthManager.getInstance();
  const accountManager = AccountManager.getInstance();

  // --------------------------------------------------------------------------
  // TEST 1: Authenticated User Execution
  // --------------------------------------------------------------------------
  try {
    const userProfile = await accountManager.signInWithGoogle();
    const currentUser = identityManager.getCurrentUser();

    const evalAiCore = policyEngine.evaluate('EXECUTE', 'ai_core', { role: userProfile.role });
    const evalOrch = policyEngine.evaluate('execute_orchestrated_task', 'ai_core', { role: userProfile.role });

    const passed =
      userProfile.role === 'user' &&
      currentUser !== null &&
      currentUser.role === 'user' &&
      evalAiCore.permitted === true &&
      evalOrch.permitted === true;

    record(
      'TEST-1',
      'Authenticated User Execution',
      passed,
      `User Profile: ${userProfile.email} (Role: ${userProfile.role}). Identity Session User: ${currentUser?.id} (${currentUser?.role}). AI Core Eval: ${evalAiCore.permitted} (${evalAiCore.reason}). Orchestrated Eval: ${evalOrch.permitted}.`
    );
  } catch (err: any) {
    record('TEST-1', 'Authenticated User Execution', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 2: Guest Execution Rejection
  // --------------------------------------------------------------------------
  try {
    const guestProfile = accountManager.continueAsGuest();
    const currentUser = identityManager.getCurrentUser();

    const evalAiCore = policyEngine.evaluate('EXECUTE', 'ai_core', { role: guestProfile.role });
    const evalOrch = policyEngine.evaluate('execute_orchestrated_task', 'ai_core', { role: guestProfile.role });

    const hasExactRejectionReason =
      evalAiCore.reason.includes("Guest unauthenticated role cannot perform 'EXECUTE' on 'ai_core'");

    const passed =
      guestProfile.role === 'guest' &&
      currentUser === null &&
      evalAiCore.permitted === false &&
      evalOrch.permitted === false &&
      hasExactRejectionReason;

    record(
      'TEST-2',
      'Guest Execution Rejection',
      passed,
      `Guest Profile Role: ${guestProfile.role}. Identity Session: ${currentUser ? 'ACTIVE' : 'NULL (Guest)'}. AI Core Eval: permitted=${evalAiCore.permitted}, reason="${evalAiCore.reason}". Exact Reason Matched: ${hasExactRejectionReason}.`
    );
  } catch (err: any) {
    record('TEST-2', 'Guest Execution Rejection', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 3: Authorized Role Execution Hierarchy
  // --------------------------------------------------------------------------
  try {
    const roles: Array<'user' | 'developer' | 'operator' | 'admin'> = ['user', 'developer', 'operator', 'admin'];
    let allAuthorizedPassed = true;
    const summaries: string[] = [];

    for (const r of roles) {
      const evalRes = policyEngine.evaluate('EXECUTE', 'ai_core', { role: r });
      if (!evalRes.permitted) {
        allAuthorizedPassed = false;
      }
      summaries.push(`${r}=${evalRes.permitted ? 'PERMIT' : 'DENY'}`);
    }

    record(
      'TEST-3',
      'Authorized Role Execution Hierarchy',
      allAuthorizedPassed,
      `Role Evaluation Results on ai_core: [${summaries.join(', ')}]. All authorized tiers permitted.`
    );
  } catch (err: any) {
    record('TEST-3', 'Authorized Role Execution Hierarchy', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 4: Unauthorized Role Rejection (Privilege Boundary Enforcement)
  // --------------------------------------------------------------------------
  try {
    // 1. Regular user trying ADMIN capability on system_root_config
    const evalAdmin = policyEngine.evaluate('ADMIN', 'system_root_config', { role: 'user' });
    // 2. Regular user trying DELETE capability on system_database
    const evalDelete = policyEngine.evaluate('DELETE', 'system_database', { role: 'user' });
    // 3. Developer trying ADMIN capability on system_root_config
    const evalDevAdmin = policyEngine.evaluate('ADMIN', 'system_root_config', { role: 'developer' });

    const passed =
      evalAdmin.permitted === false &&
      evalDelete.permitted === false &&
      evalDevAdmin.permitted === false;

    record(
      'TEST-4',
      'Unauthorized Role Rejection (Least-Privilege Barriers)',
      passed,
      `User ADMIN Root: permitted=${evalAdmin.permitted} (${evalAdmin.reason}). User DELETE DB: permitted=${evalDelete.permitted}. Dev ADMIN Root: permitted=${evalDevAdmin.permitted}.`
    );
  } catch (err: any) {
    record('TEST-4', 'Unauthorized Role Rejection', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 5: Session Expiration Enforcement
  // --------------------------------------------------------------------------
  try {
    // Sign in first
    await accountManager.signInWithEmail('session-test@m2.ai');
    const activeUserBefore = identityManager.getCurrentUser();

    // Force session expiration
    identityManager.expireCurrentSession();
    const activeUserAfter = identityManager.getCurrentUser();

    // Now evaluate without explicit role (must fall back to unauthenticated guest)
    const evalAfterExpiry = policyEngine.evaluate('EXECUTE', 'ai_core');

    const passed =
      activeUserBefore !== null &&
      activeUserAfter === null &&
      evalAfterExpiry.permitted === false &&
      evalAfterExpiry.reason.includes('Guest unauthenticated role cannot perform');

    record(
      'TEST-5',
      'Session Expiration Enforcement',
      passed,
      `Before Expiry: User=${activeUserBefore?.username}. After Expiry: User=${activeUserAfter ?? 'null'}. AI Core Eval after expiry: permitted=${evalAfterExpiry.permitted} (${evalAfterExpiry.reason}).`
    );
  } catch (err: any) {
    record('TEST-5', 'Session Expiration Enforcement', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 6: Orchestrator Permission Propagation
  // --------------------------------------------------------------------------
  try {
    // 6A. Guest Orchestrator Task Execution (Must be intercepted and contained)
    accountManager.continueAsGuest();
    const guestTaskResult = await orchestrator.orchestrate({
      prompt: 'Hello AI Core, test guest execution.',
      callerRole: 'guest',
      priority: 'normal',
    });

    const guestIntercepted =
      guestTaskResult.status === 'failed' &&
      guestTaskResult.finalOutput.includes('Guest unauthenticated role cannot perform');

    // 6B. Authenticated User Task Execution (Must succeed through Stage 6)
    const authedProfile = await accountManager.signInWithGoogle();
    const authedTaskResult = await orchestrator.orchestrate({
      prompt: 'Hello AI Core, explain quantum superposition.',
      callerRole: authedProfile.role,
      userId: authedProfile.id,
      priority: 'normal',
    });

    const authedPassed =
      authedTaskResult.status === 'completed' &&
      authedTaskResult.stagesExecuted.some((s) => s.stage === 'POLICY_ENFORCEMENT' && s.status === 'success');

    const passed = guestIntercepted && authedPassed;

    record(
      'TEST-6',
      'Orchestrator Permission Propagation',
      passed,
      `Guest Task Status: ${guestTaskResult.status} (Output contains barrier notice: ${guestIntercepted}). Authed Task Status: ${authedTaskResult.status} (Policy stage executed: ${authedPassed}, Duration: ${authedTaskResult.totalDurationMs}ms).`
    );
  } catch (err: any) {
    record('TEST-6', 'Orchestrator Permission Propagation', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 7: Self-Healing Recovery Reporting Accuracy
  // --------------------------------------------------------------------------
  try {
    // Attempting an unauthorized action through orchestrator
    accountManager.continueAsGuest();
    const result = await orchestrator.orchestrate({
      prompt: 'Trigger security rejection',
      callerRole: 'guest',
      priority: 'normal',
    });

    // Verification requirement: Never report RECOVERED on policy rejection
    const falselyReportedRecovered =
      result.finalOutput.includes('RECOVERED') || result.status === 'recovered';

    const passed = !falselyReportedRecovered && result.status === 'failed';

    record(
      'TEST-7',
      'Self-Healing Recovery Reporting Accuracy',
      passed,
      `Task Status: ${result.status}. Contains False 'RECOVERED': ${falselyReportedRecovered}. Recovery Summary: "${result.recoverySummary}". Policy barrier accurately preserved without fake recovery.`
    );
  } catch (err: any) {
    record('TEST-7', 'Self-Healing Recovery Reporting Accuracy', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // TEST 8: UI Cleaner Behavior (Ordinary User vs. Administrator)
  // --------------------------------------------------------------------------
  try {
    const rawTechnicalRejection =
      "[M2 Orchestrator Intercepted Notice]: [Permissions & Policy Rejection]: Guest unauthenticated role cannot perform 'EXECUTE' on 'ai_core' (Layer 21)\n\n🛡️ [Self-Healing Alert]: Automated ErrorRecoveryEngine engaged: ACCESS_BLOCKED. Strategy: zero-trust barrier enforced.\n    at PipelineStageCoordinator.executePipeline (/app/applet/src/core/orchestration/PipelineStageCoordinator.ts:281:17)";

    // Ordinary User View
    const userClean = ChatUIEngine.cleanUserFacingMessage(rawTechnicalRejection, 'user');
    const userLeakedInternals =
      userClean.userMessage.includes('Layer 21') ||
      userClean.userMessage.includes('PipelineStageCoordinator.ts') ||
      userClean.userMessage.includes('[M2 Orchestrator Intercepted Notice]') ||
      userClean.userMessage.includes('at PipelineStageCoordinator');

    const userFriendlyMessage =
      userClean.userMessage.includes('Authentication Required');

    // Administrator View
    const adminClean = ChatUIEngine.cleanUserFacingMessage(rawTechnicalRejection, 'admin');
    const adminHasFullDiagnostics =
      adminClean.userMessage.includes('Layer 21') &&
      adminClean.userMessage.includes('ACCESS_BLOCKED');

    const passed =
      !userLeakedInternals &&
      userFriendlyMessage &&
      adminHasFullDiagnostics;

    record(
      'TEST-8',
      'UI Cleaner Behavior',
      passed,
      `User Clean Message: "${userClean.userMessage}". Leaked Internals: ${userLeakedInternals}. Admin Sees Full Diagnostics: ${adminHasFullDiagnostics}.`
    );
  } catch (err: any) {
    record('TEST-8', 'UI Cleaner Behavior', false, `Exception: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // SUMMARY
  // --------------------------------------------------------------------------
  console.log('================================================================');
  const allPassed = testResults.every((t) => t.passed);
  const total = testResults.length;
  const passedCount = testResults.filter((t) => t.passed).length;
  console.log(`VERIFICATION RESULT: ${passedCount}/${total} TESTS PASSED (${allPassed ? 'ALL PASS' : 'FAILURES DETECTED'})`);
  console.log('================================================================');

  if (!allPassed) {
    process.exit(1);
  }
}

runSecurityRepairVerification().catch((e) => {
  console.error('Verification Suite Error:', e);
  process.exit(1);
});
