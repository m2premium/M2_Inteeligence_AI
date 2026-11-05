/**
 * M2 INTELLIGENCE AI — COMMAND ID: M2-INTELLIGENCE-RESPONSE-001
 * Deep Response Engine Repair Verification Test Suite
 *
 * Verifies:
 * 1. HAUSA: "Mi ake nufi da Artificial Intelligence?"
 * 2. ENGLISH: "What is Osiris?"
 * 3. TECHNICAL: "Explain how an API works step by step."
 * 4. CONVERSATIONAL: "Explain that again in simpler words." (multi-turn context memory)
 * 5. MULTILINGUAL: "Menene bambanci tsakanin AI da Machine Learning?"
 * 6. Zero generic placeholder responses ("Here is the relevant information regarding...")
 */

import { bootstrapM2System } from '../core/bootstrap.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { CoreOrchestratorEngine } from '../core/engines/CoreOrchestratorEngine.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';

async function runDeepResponseVerification() {
  console.log('================================================================');
  console.log(' M2 INTELLIGENCE AI — COMMAND ID: M2-INTELLIGENCE-RESPONSE-001');
  console.log(' DEEP RESPONSE ENGINE AUDIT & VERIFICATION SUITE');
  console.log('================================================================\n');

  await bootstrapM2System();
  const registry = EngineRegistry.getInstance();
  const orchestrator = registry.getEngine<CoreOrchestratorEngine>('core_orchestrator')!;
  const accountManager = AccountManager.getInstance();

  await accountManager.signInWithGoogle();
  const profile = accountManager.getProfile();

  const placeholderPhrases = [
    'Here is the relevant information regarding',
    'Please let me know if you would like me to elaborate',
    'Wannan fanni ne mai muhimmanci. Zan iya yi maka cikakken bayani dalla-dalla, ko amsa wata takamaiman tambaya a kai',
  ];

  function containsPlaceholder(text: string): boolean {
    return placeholderPhrases.some((phrase) => text.toLowerCase().includes(phrase.toLowerCase()));
  }

  let totalTests = 0;
  let passedTests = 0;

  // --------------------------------------------------------------------------
  // TEST 1: HAUSA - "Mi ake nufi da Artificial Intelligence?"
  // --------------------------------------------------------------------------
  totalTests++;
  console.log('>>> TEST 1: HAUSA EXPLANATION WITH PRACTICAL EXAMPLES');
  const q1 = 'Mi ake nufi da Artificial Intelligence?';
  const res1 = await orchestrator.orchestrate({
    prompt: q1,
    callerRole: profile.role,
    userId: profile.id,
    priority: 'normal',
  });
  const text1 = ChatUIEngine.cleanUserFacingMessage(res1.finalOutput, profile.role).userMessage;
  const isHausa1 = text1.toLowerCase().includes('fasahar basira') || text1.toLowerCase().includes('na\'urori');
  const hasExamples1 =
    text1.toLowerCase().includes('misali') ||
    text1.toLowerCase().includes('wayar salula') ||
    text1.toLowerCase().includes('motoci') ||
    text1.toLowerCase().includes('google assistant');
  const noPlaceholder1 = !containsPlaceholder(text1);

  if (isHausa1 && hasExamples1 && noPlaceholder1) {
    passedTests++;
    console.log(`✓ [PASS] TEST 1: Hausa explanation returned with real-world practical examples.`);
    console.log(`   Sample preview: "${text1.slice(0, 160)}..."\n`);
  } else {
    console.log(`✗ [FAIL] TEST 1: Hausa AI response incomplete.`);
    console.log(`   isHausa: ${isHausa1}, hasExamples: ${hasExamples1}, noPlaceholder: ${noPlaceholder1}`);
    console.log(`   Response: "${text1}"\n`);
  }

  // --------------------------------------------------------------------------
  // TEST 2: ENGLISH - "What is Osiris?"
  // --------------------------------------------------------------------------
  totalTests++;
  console.log('>>> TEST 2: ENGLISH HISTORICAL & MYTHOLOGICAL EXPLANATION - OSIRIS');
  const q2 = 'What is Osiris?';
  const res2 = await orchestrator.orchestrate({
    prompt: q2,
    callerRole: profile.role,
    userId: profile.id,
    priority: 'normal',
  });
  const text2 = ChatUIEngine.cleanUserFacingMessage(res2.finalOutput, profile.role).userMessage;
  const lower2 = text2.toLowerCase();
  const hasMythContext =
    (lower2.includes('egyptian') || lower2.includes('ancient egypt')) &&
    (lower2.includes('afterlife') || lower2.includes('underworld') || lower2.includes('resurrection')) &&
    (lower2.includes('isis') || lower2.includes('horus') || lower2.includes('set'));
  const noPlaceholder2 = !containsPlaceholder(text2);

  if (hasMythContext && noPlaceholder2) {
    passedTests++;
    console.log(`✓ [PASS] TEST 2: Meaningful Osiris explanation with rich historical & mythological context.`);
    console.log(`   Sample preview: "${text2.slice(0, 160)}..."\n`);
  } else {
    console.log(`✗ [FAIL] TEST 2: Osiris explanation lacked mythological context or contained placeholders.`);
    console.log(`   hasMythContext: ${hasMythContext}, noPlaceholder: ${noPlaceholder2}`);
    console.log(`   Response: "${text2}"\n`);
  }

  // --------------------------------------------------------------------------
  // TEST 3: TECHNICAL - "Explain how an API works step by step."
  // --------------------------------------------------------------------------
  totalTests++;
  console.log('>>> TEST 3: TECHNICAL STEP-BY-STEP EXPLANATION - HOW AN API WORKS');
  const q3 = 'Explain how an API works step by step.';
  const res3 = await orchestrator.orchestrate({
    prompt: q3,
    callerRole: profile.role,
    userId: profile.id,
    priority: 'normal',
  });
  const text3 = ChatUIEngine.cleanUserFacingMessage(res3.finalOutput, profile.role).userMessage;
  const lower3 = text3.toLowerCase();
  const hasStepByStep =
    (lower3.includes('step 1') || lower3.includes('1.') || lower3.includes('client request')) &&
    (lower3.includes('http') || lower3.includes('endpoint') || lower3.includes('json') || lower3.includes('waiter'));
  const noPlaceholder3 = !containsPlaceholder(text3);

  if (hasStepByStep && noPlaceholder3) {
    passedTests++;
    console.log(`✓ [PASS] TEST 3: Step-by-step API explanation returned with architecture details & examples.`);
    console.log(`   Sample preview: "${text3.slice(0, 160)}..."\n`);
  } else {
    console.log(`✗ [FAIL] TEST 3: Technical explanation not step-by-step or contained placeholders.`);
    console.log(`   hasStepByStep: ${hasStepByStep}, noPlaceholder: ${noPlaceholder3}`);
    console.log(`   Response: "${text3}"\n`);
  }

  // --------------------------------------------------------------------------
  // TEST 4: CONVERSATIONAL CONTEXT - "Explain that again in simpler words."
  // --------------------------------------------------------------------------
  totalTests++;
  console.log('>>> TEST 4: MULTI-TURN CONVERSATION MEMORY & SIMPLIFICATION');
  // First turn: Technical explanation of API (text3)
  // Second turn: "Explain that again in simpler words." with history containing first turn
  const conversationHistory = [
    { role: 'user', content: q3 },
    { role: 'assistant', content: text3 },
  ];
  const q4 = 'Explain that again in simpler words.';
  const res4 = await orchestrator.orchestrate({
    prompt: q4,
    callerRole: profile.role,
    userId: profile.id,
    priority: 'normal',
    history: conversationHistory,
  });
  const text4 = ChatUIEngine.cleanUserFacingMessage(res4.finalOutput, profile.role).userMessage;
  const lower4 = text4.toLowerCase();
  const understoodApiTopic =
    lower4.includes('api') ||
    lower4.includes('waiter') ||
    lower4.includes('restaurant') ||
    lower4.includes('kitchen');
  const isSimplified = lower4.includes('in simpler words') || lower4.includes('think of') || lower4.includes('simple');
  const noPlaceholder4 = !containsPlaceholder(text4);

  if (understoodApiTopic && isSimplified && noPlaceholder4) {
    passedTests++;
    console.log(`✓ [PASS] TEST 4: Contextual follow-up understood and simplified the previous API topic.`);
    console.log(`   Sample preview: "${text4.slice(0, 160)}..."\n`);
  } else {
    console.log(`✗ [FAIL] TEST 4: Multi-turn simplification failed to connect to previous subject.`);
    console.log(`   understoodApiTopic: ${understoodApiTopic}, isSimplified: ${isSimplified}, noPlaceholder: ${noPlaceholder4}`);
    console.log(`   Response: "${text4}"\n`);
  }

  // --------------------------------------------------------------------------
  // TEST 5: MULTILINGUAL COMPARISON - "Menene bambanci tsakanin AI da Machine Learning?"
  // --------------------------------------------------------------------------
  totalTests++;
  console.log('>>> TEST 5: HAUSA COMPARISON - "Menene bambanci tsakanin AI da Machine Learning?"');
  const q5 = 'Menene bambanci tsakanin AI da Machine Learning?';
  const res5 = await orchestrator.orchestrate({
    prompt: q5,
    callerRole: profile.role,
    userId: profile.id,
    priority: 'normal',
  });
  const text5 = ChatUIEngine.cleanUserFacingMessage(res5.finalOutput, profile.role).userMessage;
  const lower5 = text5.toLowerCase();
  const comparesBoth =
    (lower5.includes('bambanci') || lower5.includes('fasahar basira')) &&
    lower5.includes('machine learning') &&
    (lower5.includes('reshe') || lower5.includes('koyo') || lower5.includes('bayanai'));
  const noPlaceholder5 = !containsPlaceholder(text5);

  if (comparesBoth && noPlaceholder5) {
    passedTests++;
    console.log(`✓ [PASS] TEST 5: Comprehensive Hausa comparison between AI and Machine Learning provided.`);
    console.log(`   Sample preview: "${text5.slice(0, 160)}..."\n`);
  } else {
    console.log(`✗ [FAIL] TEST 5: Comparison failed or contained placeholder.`);
    console.log(`   comparesBoth: ${comparesBoth}, noPlaceholder: ${noPlaceholder5}`);
    console.log(`   Response: "${text5}"\n`);
  }

  console.log('================================================================');
  console.log(`FINAL RESULT: ${passedTests}/${totalTests} TESTS PASSED (${passedTests === totalTests ? 'ALL PASS - ZERO PLACEHOLDERS' : 'FAILURES DETECTED'})`);
  console.log('================================================================');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runDeepResponseVerification().catch((err) => {
  console.error('Deep response verification error:', err);
  process.exit(1);
});
