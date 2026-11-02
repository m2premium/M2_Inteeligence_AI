/**
 * M2 INTELLIGENCE AI - COMMAND: M2-PUBLIC-ACCESS-001
 * Phase 7 Verification Suite
 */

import { AccountManager } from '../core/auth/AccountManager.js';
import { PermissionsPolicyEngine } from '../core/engines/PermissionsPolicyEngine.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';
import { CoreOrchestratorEngine } from '../core/engines/CoreOrchestratorEngine.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { bootstrapM2System } from '../core/bootstrap.js';

async function runVerification() {
  console.log('--- STARTING M2-PUBLIC-ACCESS-001 VERIFICATION ---');

  // Test 1: Guest can open the application with default public access
  const accountManager = AccountManager.getInstance();
  const initialProfile = accountManager.getProfile();
  console.log('Test 1: Initial Profile:', initialProfile.name, 'Provider:', initialProfile.provider, 'Tier:', initialProfile.tier);
  if (initialProfile.provider !== 'guest' || initialProfile.tier !== 'Free') {
    throw new Error(`Test 1 Failed: Expected guest provider and Free tier, got ${initialProfile.provider} / ${initialProfile.tier}`);
  }
  console.log('✓ Test 1 Passed: Default session is unauthenticated Free Public Guest.');

  // Test 2 & 3: Permissions Engine allows Guest to execute AI Core and chat operations
  const policyEngine = new PermissionsPolicyEngine();
  await policyEngine.initialize({} as any);

  const evalAiCore = policyEngine.evaluate('EXECUTE', 'ai_core', { role: 'guest' });
  const evalChat = policyEngine.evaluate('EXECUTE', 'chat_ui_interface', { role: 'guest' });
  const evalOrch = policyEngine.evaluate('execute_orchestrated_task', 'ai_core', { role: 'guest' });

  console.log('Test 2: Policy AI Core eval:', evalAiCore.permitted, evalAiCore.reason);
  console.log('Test 2: Policy Chat UI eval:', evalChat.permitted, evalChat.reason);
  console.log('Test 2: Policy Orchestrate eval:', evalOrch.permitted, evalOrch.reason);

  if (!evalAiCore.permitted || !evalChat.permitted || !evalOrch.permitted) {
    throw new Error('Test 2 Failed: Guest AI Core or Orchestrated Task execution was blocked by policy.');
  }
  console.log('✓ Test 2 Passed: Guest can execute AI Core and Orchestrated operations.');

  // Test 4: Email continuation works independently without passwords
  const otpResult = accountManager.requestEmailOtp('guest-user@test.org');
  console.log('Test 4: OTP Request message:', otpResult.message, 'Code:', otpResult.testCode);
  if (!otpResult.success || !otpResult.testCode) {
    throw new Error('Test 4 Failed: Could not request email OTP.');
  }

  const verifyResult = await accountManager.verifyEmailOtp('guest-user@test.org', otpResult.testCode);
  console.log('Test 4: OTP Verification result:', verifyResult.success, 'Profile:', verifyResult.profile?.email);
  if (!verifyResult.success || verifyResult.profile?.email !== 'guest-user@test.org') {
    throw new Error('Test 4 Failed: Could not verify email OTP.');
  }
  console.log('✓ Test 4 Passed: Email continuation works independently without passwords.');

  // Test 5: No password or mandatory login is required (Switch back to Guest seamlessly)
  const guestProfile = accountManager.continueAsGuest();
  if (guestProfile.provider !== 'guest') {
    throw new Error('Test 5 Failed: continueAsGuest did not return guest session.');
  }
  console.log('✓ Test 5 Passed: Zero password requirement verified; guest continuation immediate.');

  // Test 6: Unauthorized internal administrative operations remain protected
  const evalAdmin = policyEngine.evaluateHardened('ADMIN', 'system_root_config', 'guest');
  const evalDelete = policyEngine.evaluateHardened('DELETE', 'system_database', 'guest');
  const evalDeploy = policyEngine.evaluateHardened('DEPLOY', 'core_firmware_upgrade', 'guest');

  console.log('Test 6: Admin evaluation for guest:', evalAdmin.permitted, evalAdmin.reason);
  console.log('Test 6: Delete evaluation for guest:', evalDelete.permitted, evalDelete.reason);
  console.log('Test 6: Deploy evaluation for guest:', evalDeploy.permitted, evalDeploy.reason);

  if (evalAdmin.permitted || evalDelete.permitted || evalDeploy.permitted) {
    throw new Error('Test 6 Failed: Critical administrative actions must be DENIED to guests.');
  }
  console.log('✓ Test 6 Passed: Sensitive administrative operations remain strictly protected.');

  // Test 7: Rate limiting protects against abuse
  const chatEngine = new ChatUIEngine();
  await chatEngine.initialize({
    getEngine: () => null,
    emitEvent: () => {},
  } as any);

  // Send 31 simulated messages to trigger rate limit
  for (let i = 0; i < 30; i++) {
    await chatEngine.postUserMessage(`Prompt ${i}`);
  }
  const overLimitMsg = await chatEngine.postUserMessage('Prompt 31');
  const history = chatEngine.getConversationHistory();
  const lastAssistant = history.filter((m) => m.role === 'assistant').pop();
  console.log('Test 7: Last Assistant Message:', lastAssistant?.content);
  if (!lastAssistant?.content.includes('rate limit reached')) {
    throw new Error('Test 7 Failed: Expected rate limit notice on prompt 31.');
  }
  console.log('✓ Test 7 Passed: Public session rate limiter operates properly (30 req/min).');

  // Test 8: Secrets and private provider credentials are NOT exposed in public sessions
  const secrets = policyEngine.getSecretsVault();
  const dumpedPublicData = JSON.stringify({
    profile: accountManager.getProfile(),
    history: chatEngine.getConversationHistory(),
  });
  if (dumpedPublicData.includes('AIzaSy') || dumpedPublicData.includes('sk-ant-') || dumpedPublicData.includes('private_key')) {
    throw new Error('Test 8 Failed: Private credentials detected in public state.');
  }
  console.log('✓ Test 8 Passed: API credentials and secrets remain strictly private.');

  console.log('--- ALL 8 VERIFICATION TESTS PASSED SUCCESSFULLY ---');
}

runVerification().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
