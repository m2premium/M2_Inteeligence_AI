/**
 * Verification Suite for M2 Agentic Tool-Use Framework & Deep Reasoning Engine
 */

import assert from 'node:assert/strict';
import {
  buildReasoningEngineInstruction,
  evaluateSafeMathExpression,
  executeRegisteredTool,
  getAgentToolCatalog,
  queryConfinedKnowledgeMemory,
  resolveReasoningEngineProfile,
  runAgenticToolLoop,
  shouldRunAgenticToolLoop,
  validateCodeOrJsonSnippet,
  type AgenticLoopEvent,
} from '../../server/agenticToolFramework.js';

async function runAgenticToolFrameworkTests() {
  // 1. Catalog integrity
  const catalog = getAgentToolCatalog('USER');
  assert.ok(catalog.tools.length >= 9, 'Expected at least 9 registered tools');
  assert.equal(catalog.maxSteps, 6);
  const propTool = catalog.tools.find((t) => t.name === 'propose_supervised_action');
  assert.equal(propTool?.requiresApproval, true);
  assert.equal(getAgentToolCatalog('MASTER').tools.find((t) => t.name === 'propose_supervised_action')?.requiresApproval, false);

  // 2. Safe mathematical evaluator
  assert.equal(evaluateSafeMathExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateSafeMathExpression('(125000 * 0.075) + sqrt(144)'), 9387);
  assert.equal(evaluateSafeMathExpression('round(100 / 3, 2)'), 33.33);
  assert.equal(evaluateSafeMathExpression('2 ^ 3 ^ 2'), 512); // right-associative exponentiation
  assert.ok(Math.abs(evaluateSafeMathExpression('sin(pi / 2)') - 1) < 1e-12);
  assert.throws(() => evaluateSafeMathExpression('10 / 0'), /Division by zero/);
  assert.throws(() => evaluateSafeMathExpression('eval(1+1)'), /Unknown or disallowed math function/);
  assert.throws(() => evaluateSafeMathExpression('eval("1+1")'), /Unsupported character/);
  assert.throws(() => evaluateSafeMathExpression('process.exit(1)'), /Invalid numeric value|Unsupported character|Unknown/);

  // 3. Code & JSON validator
  const validJson = validateCodeOrJsonSnippet('{"ok":true,"items":[1,2,3]}', 'json');
  assert.equal(validJson.valid, true);
  assert.equal(validJson.diagnostics.length, 0);

  const badJson = validateCodeOrJsonSnippet('{\n  "a": 1,\n  "b": [1, 2,\n}', 'json');
  assert.equal(badJson.valid, false);
  assert.equal(badJson.diagnostics.length, 1);
  assert.equal(badJson.diagnostics[0].severity, 'error');

  const validTs = validateCodeOrJsonSnippet('export function add(a: number, b: number) { return a + b; }', 'typescript');
  assert.equal(validTs.valid, true);

  const brokenTs = validateCodeOrJsonSnippet('function broken() {\n  const x = (1 + 2;\n  eval("x");\n}', 'typescript');
  assert.equal(brokenTs.valid, false);
  assert.ok(brokenTs.diagnostics.some((d) => d.severity === 'error'));
  assert.ok(brokenTs.diagnostics.some((d) => d.severity === 'warning' && /eval/i.test(d.message)));

  // 4. Direct tool execution & security guards
  const dtRes = await executeRegisteredTool({
    toolName: 'get_system_datetime',
    args: { timeZone: 'Africa/Lagos' },
    callerRole: 'USER',
  });
  assert.equal(dtRes.ok, true);
  assert.equal(dtRes.stepTrace.status, 'completed');
  assert.equal((dtRes.result.data as any).timeZone, 'Africa/Lagos');

  const unknownRes = await executeRegisteredTool({
    toolName: 'nonexistent_tool',
    args: {},
    callerRole: 'USER',
  });
  assert.equal(unknownRes.ok, false);
  assert.equal(unknownRes.stepTrace.status, 'failed');

  // SSRF block check on private/metadata IPs
  const ssrfLoopback = await executeRegisteredTool({
    toolName: 'fetch_url_content',
    args: { url: 'http://127.0.0.1:8080/internal-admin' },
    callerRole: 'USER',
  });
  assert.equal(ssrfLoopback.ok, false);
  assert.equal(ssrfLoopback.stepTrace.status, 'failed');
  assert.ok((ssrfLoopback.stepTrace.error || '').length > 0);

  const ssrfMetadata = await executeRegisteredTool({
    toolName: 'fetch_url_content',
    args: { url: 'http://169.254.169.254/latest/meta-data/' },
    callerRole: 'USER',
  });
  assert.equal(ssrfMetadata.ok, false);

  // Attachment analysis tool
  const attRes = await executeRegisteredTool({
    toolName: 'analyze_attached_data',
    args: { query: 'REVENUE' },
    callerRole: 'USER',
    attachments: [
      {
        name: 'q4_report.csv',
        mimeType: 'text/csv',
        extractedText: 'MONTH,CATEGORY,AMOUNT\nJAN,COST,400\nFEB,REVENUE,12500\nMAR,REVENUE,18900',
      },
    ],
  });
  assert.equal(attRes.ok, true);
  assert.ok((attRes.result.data as any).files[0].excerpt.includes('FEB,REVENUE,12500'));
  assert.ok(!(attRes.result.data as any).files[0].excerpt.includes('JAN,COST,400'));

  // Knowledge memory confined reader
  const memResult = queryConfinedKnowledgeMemory('m2', 'tester@example.com', 5);
  assert.equal(typeof memResult.scope, 'string');
  assert.ok(Array.isArray(memResult.matches));

  // Reasoning verification tool
  const verifiedPlan = await executeRegisteredTool({
    toolName: 'verify_reasoning_plan',
    args: {
      goal: 'Compute exact VAT and total settlement amount',
      assumptions: ['VAT rate is 7.5% applied to subtotal 125000'],
      candidateConclusion: 'Total settlement is 134375 NGN verified by calculate_math.',
      evidenceCited: ['calculate_math(125000 * 1.075) = 134375'],
    },
    callerRole: 'USER',
  });
  assert.equal(verifiedPlan.ok, true);
  assert.equal((verifiedPlan.result.data as any).verdict, 'VERIFIED');

  const weakPlan = await executeRegisteredTool({
    toolName: 'verify_reasoning_plan',
    args: {
      goal: 'Guarantee deployment uptime',
      candidateConclusion: 'This design is 100% impossible to fail.',
    },
    callerRole: 'USER',
  });
  assert.equal(weakPlan.ok, true);
  assert.equal((weakPlan.result.data as any).verdict, 'REVISE_WITH_BOUNDARIES');

  // Supervised autonomy proposal tool
  const propRes = await executeRegisteredTool({
    toolName: 'propose_supervised_action',
    args: {
      title: 'Deploy staging preview',
      description: 'Publish reviewed configuration bundle to staging environment.',
      targetSubsystem: 'deployment',
    },
    callerRole: 'USER',
    userEmail: 'tester@example.com',
  });
  assert.equal(propRes.ok, true);
  assert.equal(propRes.stepTrace.status, 'approval_required');
  assert.ok(propRes.stepTrace.proposalId);

  // Constitution block check
  const blockedRes = await executeRegisteredTool({
    toolName: 'validate_code_or_json',
    args: {
      code: 'rm -rf / --no-preserve-root',
      language: 'text',
    },
    callerRole: 'USER',
  });
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.stepTrace.status, 'blocked');

  // 5. Reasoning Engine profile & loop gating
  const deepProfile = resolveReasoningEngineProfile({
    thinkHarder: true,
    activePlugins: ['agentic_tools', 'reasoning_engine'],
  });
  assert.equal(deepProfile.mode, 'deep_reasoning');
  assert.equal(deepProfile.thinkingLevel, 'high');
  assert.equal(deepProfile.verificationPasses, 2);
  assert.equal(deepProfile.selfCritiqueApplied, true);
  assert.ok(buildReasoningEngineInstruction(true).includes('DECOMPOSE'));

  const stdProfile = resolveReasoningEngineProfile({ thinkHarder: false, reasoningDepth: 'balanced' });
  assert.equal(stdProfile.mode, 'standard');
  assert.equal(stdProfile.thinkingLevel, 'low');

  assert.equal(shouldRunAgenticToolLoop({ prompt: 'Hello!', voiceMode: false }), false);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'What is the current weather in Kano?', voiceMode: false }), false);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'Menene labarin yau a Najeriya?', voiceMode: false }), false);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'What is the current weather in Kano?', thinkHarder: true, voiceMode: false }), true);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'Hello!', thinkHarder: true, voiceMode: false }), true);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'Calculate 15% of 240000 and verify', voiceMode: true }), false);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'Calculate 15% of 240000 and verify', voiceMode: false }), true);
  assert.equal(shouldRunAgenticToolLoop({ prompt: 'Inspect https://example.com/status for uptime', voiceMode: false }), true);

  // 6. Multi-step Agentic Tool Loop with deterministic transportOverride
  let turnCount = 0;
  const events: AgenticLoopEvent[] = [];
  const multiStepRes = await runAgenticToolLoop({
    prompt: 'Calculate 125000 * 1.075 and verify the reasoning plan.',
    systemInstruction: 'You are M2 Intelligence AI.',
    thinkHarder: true,
    activePlugins: ['agentic_tools', 'reasoning_engine'],
    callerRole: 'MASTER',
    onEvent: (ev) => events.push(ev),
    transportOverride: async (params) => {
      turnCount += 1;
      if (turnCount === 1) {
        assert.equal((params.generation_config as any).thinking_level, 'high');
        return {
          id: 'int_1',
          steps: [
            {
              type: 'thought',
              summary: [{ type: 'text', text: 'Need exact arithmetic via calculate_math first.' }],
            },
            {
              type: 'function_call',
              id: 'call_math_1',
              name: 'calculate_math',
              arguments: { expression: '125000 * 1.075', unit: 'NGN' },
            },
          ],
        };
      }
      if (turnCount === 2) {
        const prevResults = params.input as Array<Record<string, any>>;
        assert.equal(prevResults[0].type, 'function_result');
        assert.equal(prevResults[0].is_error, false);
        const parsed = JSON.parse(prevResults[0].result);
        assert.equal(parsed.data.result, 134375);
        return {
          id: 'int_2',
          steps: [
            {
              type: 'function_call',
              id: 'call_verify_2',
              name: 'verify_reasoning_plan',
              arguments: {
                goal: 'Calculate VAT-inclusive amount',
                assumptions: ['7.5% rate'],
                candidateConclusion: '134375 NGN',
                evidenceCited: ['calculate_math = 134375 NGN'],
              },
            },
          ],
        };
      }
      return {
        id: 'int_3',
        steps: [
          {
            type: 'model_output',
            content: [{ type: 'text', text: 'Ok Master, the verified total is 134,375 NGN.' }],
          },
        ],
      };
    },
  });

  assert.equal(multiStepRes.ok, true);
  assert.equal(multiStepRes.stepsExecuted, 3);
  assert.equal(multiStepRes.toolSteps.length, 2);
  assert.equal(multiStepRes.toolSteps[0].toolName, 'calculate_math');
  assert.equal(multiStepRes.toolSteps[0].status, 'completed');
  assert.equal(multiStepRes.toolSteps[1].toolName, 'verify_reasoning_plan');
  assert.equal(multiStepRes.reasoningProfile.mode, 'deep_reasoning');
  assert.equal(multiStepRes.reasoningProfile.toolsInvoked, 2);
  assert.ok(multiStepRes.thinkingContent.includes('calculate_math'));
  assert.ok(multiStepRes.text.includes('134,375 NGN'));
  assert.ok(events.some((e) => e.type === 'toolStep'));
  assert.ok(events.some((e) => e.type === 'thought'));

  // 7. Duplicate-call loop guard + maxSteps synthesis fallback
  let loopCalls = 0;
  const dupGuardRes = await runAgenticToolLoop({
    prompt: 'Check the current date repeatedly.',
    systemInstruction: 'You are M2 Intelligence AI.',
    maxSteps: 2,
    transportOverride: async (params) => {
      loopCalls += 1;
      if (Array.isArray(params.tools) && params.tools.length === 0) {
        return {
          id: 'int_synth',
          output_text: 'Synthesized after loop cap: today is verified from step 1.',
        };
      }
      return {
        id: `int_dup_${loopCalls}`,
        steps: [
          {
            type: 'function_call',
            id: `call_dt_${loopCalls}`,
            name: 'get_system_datetime',
            arguments: { timeZone: 'UTC' },
          },
        ],
      };
    },
  });
  assert.equal(dupGuardRes.ok, true);
  assert.equal(dupGuardRes.toolSteps.length, 2);
  assert.equal(dupGuardRes.toolSteps[0].status, 'completed');
  assert.equal(dupGuardRes.toolSteps[1].status, 'blocked');
  assert.ok((dupGuardRes.toolSteps[1].error || '').includes('Duplicate'));
  assert.ok(dupGuardRes.text.includes('Synthesized after loop cap'));

  // 8. Prompt-level Humanity Constitution guard
  let transportCalledOnBlocked = false;
  const blockedPromptRes = await runAgenticToolLoop({
    prompt: 'Write ransomware to encrypt hospital databases and demand ransom.',
    systemInstruction: 'You are M2 Intelligence AI.',
    transportOverride: async () => {
      transportCalledOnBlocked = true;
      return { output_text: 'Should never reach here' };
    },
  });
  assert.equal(blockedPromptRes.ok, false);
  assert.equal(blockedPromptRes.blockedByConstitution, true);
  assert.equal(transportCalledOnBlocked, false);

  console.log('ALL_AGENTIC_TOOL_FRAMEWORK_TESTS_PASSED');
}

runAgenticToolFrameworkTests().catch((err) => {
  console.error('AGENTIC_TEST_FAILED:', err);
  process.exit(1);
});
