/**
 * M2 INTELLIGENCE AI — COMMAND: M2-INTELLIGENCE-RESPONSE-003 (v3.0.0)
 * Live End-to-End Conversational Response & Reasoning Verification Suite
 *
 * Tests all 10 required scenarios through the full M2 stack:
 * ChatUIEngine.postUserMessage -> CoreOrchestratorEngine -> AICoreEngine -> GeminiModelAdapter -> Live Express /api/ai/* -> @google/genai
 * Verified in Guest Mode (Phase 8: public access without mandatory login).
 */

import assert from 'node:assert/strict';
import http from 'node:http';
import { bootstrapM2System } from '../core/bootstrap.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';
import { AICoreEngine } from '../core/engines/AICoreEngine.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import type { GeminiModelAdapter } from '../core/adapters/GeminiModelAdapter.js';

const BANNED_GENERIC_PHRASES = [
  'could you please specify what particular aspect',
  'could you please specify what aspect',
  'i am ready to provide a detailed explanation',
  'here is the relevant information regarding',
  'please provide more context',
  'can you clarify what you mean',
  'authentication required',
  'service notice: an internal subsystem condition was intercepted',
  'self-healing alert',
  'layer 21',
  'layer 01',
  'j.a.r.v.i.s.',
];

function assertNoBannedGenericText(testName: string, text: string): void {
  const lower = text.toLowerCase();
  for (const banned of BANNED_GENERIC_PHRASES) {
    assert.equal(
      lower.includes(banned),
      false,
      `[${testName}] Response contained banned generic/internal phrase "${banned}":\n${text}`
    );
  }
  assert.equal(
    text.trim().startsWith('Error:'),
    false,
    `[${testName}] Expected successful AI answer, got error:\n${text}`
  );
}

async function sendAndGetReply(chatEngine: ChatUIEngine, prompt: string): Promise<{
  reply: string;
  modelId: string;
  isError: boolean;
  latencyMs: number;
  streamedChunks: number;
}> {
  const beforeLen = chatEngine.getConversationHistory().length;
  await chatEngine.postUserMessage(prompt);
  const history = chatEngine.getConversationHistory();
  assert.ok(
    history.length >= beforeLen + 2,
    `Expected user + assistant message added for prompt "${prompt}"`
  );
  const lastMsg = history[history.length - 1];
  assert.equal(lastMsg.role, 'assistant', `Last message must be assistant for "${prompt}"`);
  return {
    reply: lastMsg.content,
    modelId: lastMsg.metadata?.engineSource || 'unknown',
    isError: Boolean(lastMsg.metadata?.isError),
    latencyMs: lastMsg.metadata?.latencyMs || 0,
    streamedChunks: 1,
  };
}

async function runVerificationSuite() {
  console.log('========================================================================');
  console.log(' M2-INTELLIGENCE-RESPONSE-003 (v3.0.0) — LIVE 10-TEST VERIFICATION');
  console.log('========================================================================\n');

  // Verify server AI status first
  const statusRes = await fetch('http://127.0.0.1:3000/api/ai/status');
  const statusJson = (await statusRes.json()) as any;
  console.log('Server /api/ai/status:', statusJson);
  assert.equal(statusRes.ok, true, 'Server /api/ai/status must return 200');
  assert.equal(statusJson.geminiLive, true, 'Server Gemini live provider must be operational');

  await bootstrapM2System();
  const registry = EngineRegistry.getInstance();
  const chatEngine = registry.getEngine<ChatUIEngine>('chat_ui_interface')!;
  const aiCore = registry.getEngine<AICoreEngine>('ai_core')!;
  const accountManager = AccountManager.getInstance();

  // Phase 8: Verify Guest Mode works without login!
  accountManager.continueAsGuest();
  assert.equal(accountManager.getProfile().role, 'guest', 'Must run in guest role');
  await chatEngine.clearConversation();

  let passed = 0;

  // TEST 1 — General Exploration
  console.log('>>> TEST 1: "I want to know more about AI."');
  const t1 = await sendAndGetReply(chatEngine, 'I want to know more about AI.');
  assertNoBannedGenericText('TEST 1', t1.reply);
  assert.ok(t1.reply.length > 150, `Expected substantial AI intro, got ${t1.reply.length} chars`);
  assert.ok(
    /artificial intelligence|\bai\b|machine|data|learn/i.test(t1.reply),
    'Expected AI concepts in Test 1 response'
  );
  passed++;
  console.log(`✓ PASS (${t1.latencyMs}ms): "${t1.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 2 — Concept Explanation
  console.log('>>> TEST 2: "Explain machine learning."');
  const t2 = await sendAndGetReply(chatEngine, 'Explain machine learning.');
  assertNoBannedGenericText('TEST 2', t2.reply);
  assert.ok(/machine learning|data|pattern|model|algorithm/i.test(t2.reply));
  passed++;
  console.log(`✓ PASS (${t2.latencyMs}ms): "${t2.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 3 — Comparison
  console.log('>>> TEST 3: "What is the difference between AI and ML?"');
  const t3 = await sendAndGetReply(chatEngine, 'What is the difference between AI and ML?');
  assertNoBannedGenericText('TEST 3', t3.reply);
  assert.ok(
    /(ai|artificial intelligence)/i.test(t3.reply) && /(ml|machine learning)/i.test(t3.reply),
    'Expected structured comparison of AI and ML'
  );
  passed++;
  console.log(`✓ PASS (${t3.latencyMs}ms): "${t3.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 4 — Language Switching (Hausa)
  console.log('>>> TEST 4: "Explain that in Hausa."');
  const t4 = await sendAndGetReply(chatEngine, 'Explain that in Hausa.');
  assertNoBannedGenericText('TEST 4', t4.reply);
  assert.ok(
    /\b(fasaha|basira|na'ura|naura|bayanai|koyo|bambanci|misali|kwamfuta|tsari|yadda|shi ne|ita ce)\b/i.test(
      t4.reply
    ),
    `Expected natural Hausa response referring to previous AI/ML topic, got:\n${t4.reply}`
  );
  passed++;
  console.log(`✓ PASS (${t4.latencyMs}ms): "${t4.reply.slice(0, 200).replace(/\n/g, ' ')}..."\n`);

  // TEST 5 — Follow-Up Context
  console.log('>>> TEST 5: "Give me a practical example."');
  const t5 = await sendAndGetReply(chatEngine, 'Give me a practical example.');
  assertNoBannedGenericText('TEST 5', t5.reply);
  assert.ok(t5.reply.length > 80, 'Expected real-world practical example');
  passed++;
  console.log(`✓ PASS (${t5.latencyMs}ms): "${t5.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 6 — Continuation
  console.log('>>> TEST 6: "Continue."');
  const t6 = await sendAndGetReply(chatEngine, 'Continue.');
  assertNoBannedGenericText('TEST 6', t6.reply);
  assert.ok(t6.reply.length > 80, 'Expected meaningful continuation');
  passed++;
  console.log(`✓ PASS (${t6.latencyMs}ms): "${t6.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 7 — Engineering Request
  console.log('>>> TEST 7: "Build a login system for my application."');
  const t7 = await sendAndGetReply(chatEngine, 'Build a login system for my application.');
  assertNoBannedGenericText('TEST 7', t7.reply);
  assert.ok(
    /(password|hash|bcrypt|argon|session|token|jwt|auth|endpoint|login)/i.test(t7.reply),
    'Expected concrete authentication architecture / implementation guidance'
  );
  passed++;
  console.log(`✓ PASS (${t7.latencyMs}ms): "${t7.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 8 — Underspecified Input (fresh conversation)
  await chatEngine.clearConversation();
  console.log('>>> TEST 8: "I want to know more." (fresh session)');
  const t8 = await sendAndGetReply(chatEngine, 'I want to know more.');
  assertNoBannedGenericText('TEST 8', t8.reply);
  assert.ok(t8.reply.length > 40, 'Expected helpful direction/overview');
  passed++;
  console.log(`✓ PASS (${t8.latencyMs}ms): "${t8.reply.slice(0, 180).replace(/\n/g, ' ')}..."\n`);

  // TEST 9 — Duplicate Question Consecutively
  await chatEngine.clearConversation();
  console.log('>>> TEST 9: Repeat "Explain machine learning." twice consecutively');
  const t9a = await sendAndGetReply(chatEngine, 'Explain machine learning.');
  assertNoBannedGenericText('TEST 9a', t9a.reply);
  const t9b = await sendAndGetReply(chatEngine, 'Explain machine learning.');
  assertNoBannedGenericText('TEST 9b', t9b.reply);
  assert.equal(chatEngine.getConversationHistory().length, 4, 'Expected 2 user + 2 assistant turns cleanly');
  passed++;
  console.log(`✓ PASS (${t9a.latencyMs}ms / ${t9b.latencyMs}ms): Both turns answered cleanly.\n`);

  // TEST 10 — Simulated AI Provider Failure (must display honest error, NEVER fake AI response!)
  console.log('>>> TEST 10: Simulated AI Provider Failure (HTTP 503 Upstream Outage)');
  const failingServer = http.createServer((_req, res) => {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        code: 'AI_PROVIDER_ERROR',
        error: 'Upstream Gemini service temporarily unavailable (simulated 503 outage).',
        retryable: true,
      })
    );
  });
  await new Promise<void>((resolve) => failingServer.listen(0, '127.0.0.1', resolve));
  const addr = failingServer.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  const geminiAdapter = aiCore.getActiveAdapter() as GeminiModelAdapter;
  geminiAdapter.setApiBaseUrl(`http://127.0.0.1:${port}`);
  try {
    const t10 = await sendAndGetReply(chatEngine, 'What is quantum computing?');
    assert.equal(t10.isError, true, 'Simulated provider failure must mark message metadata.isError = true');
    assert.ok(
      t10.reply.startsWith('Error:'),
      `Simulated failure must return honest Error notice, got: ${t10.reply}`
    );
    assert.ok(
      t10.reply.toLowerCase().includes('unavailable') || t10.reply.toLowerCase().includes('503'),
      `Error message must honestly explain outage: ${t10.reply}`
    );
    assert.equal(
      t10.reply.toLowerCase().includes('quantum mechanics'),
      false,
      'Must NOT fabricate a fake answer when AI provider fails'
    );
    assert.equal(
      t10.reply.includes('Self-Healing Alert'),
      false,
      'Must NOT spoof recovery notice on AI provider failure'
    );
    passed++;
    console.log(`✓ PASS: Honest error surfaced: "${t10.reply}"\n`);
  } finally {
    geminiAdapter.setApiBaseUrl(undefined);
    failingServer.close();
  }

  console.log('========================================================================');
  console.log(`FINAL VERIFICATION SCORE: ${passed}/10 TESTS PASSED`);
  console.log('========================================================================');
  assert.equal(passed, 10);
}

runVerificationSuite().catch((err) => {
  console.error('❌ Verification suite failed:', err);
  process.exit(1);
});
