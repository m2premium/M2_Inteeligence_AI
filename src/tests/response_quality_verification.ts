/**
 * M2 INTELLIGENCE AI — COMMAND: M2-RESPONSE-QUALITY-001
 * Direct Answer Mode & Response Quality Verification Suite
 */

import { bootstrapM2System } from '../core/bootstrap.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { CoreOrchestratorEngine } from '../core/engines/CoreOrchestratorEngine.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import { LocalNeuralSynthesizer } from '../core/neural/LocalNeuralSynthesizer.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';

interface TestCase {
  name: string;
  query: string;
  validator: (response: string) => { passed: boolean; details: string };
}

async function runResponseQualityAudit() {
  console.log('================================================================');
  console.log(' M2 INTELLIGENCE AI — COMMAND: M2-RESPONSE-QUALITY-001 AUDIT');
  console.log('================================================================\n');

  await bootstrapM2System();
  const registry = EngineRegistry.getInstance();
  const orchestrator = registry.getEngine<CoreOrchestratorEngine>('core_orchestrator')!;
  const accountManager = AccountManager.getInstance();

  // Authenticate as active user to execute AI Core queries through Orchestrator
  await accountManager.signInWithGoogle();
  const profile = accountManager.getProfile();

  const bannedNarrationTerms = [
    'Analysis & Intelligence Synthesis',
    'Context Alignment',
    'Architectural Readiness',
    'Neural Processing',
    'Focal Vector',
    'focal vectors',
    'epistemic grounding',
    '22 M2 Foundation Layers',
    'J.A.R.V.I.S. Core Online',
    'Deep Neural Reasoning Complete',
    'Corroborated across',
    'Episodic interaction safely indexed',
    'Layer 02',
    'Layer 21',
    'Layer 11',
    'Layer 19',
  ];

  function checkNoNarration(text: string): { clean: boolean; detected: string[] } {
    const detected: string[] = [];
    for (const term of bannedNarrationTerms) {
      if (text.toLowerCase().includes(term.toLowerCase())) {
        detected.push(term);
      }
    }
    return { clean: detected.length === 0, detected };
  }

  const tests: TestCase[] = [
    // 1. Direct answer: What is artificial intelligence?
    {
      name: 'Direct Answer: What is artificial intelligence?',
      query: 'What is artificial intelligence?',
      validator: (res: string) => {
        const lower = res.toLowerCase();
        const hasDirectDefinition =
          lower.includes('human intelligence') ||
          lower.includes('intelligence in machines') ||
          lower.includes('computer science') ||
          lower.includes('learning, reasoning');
        const narrationCheck = checkNoNarration(res);
        const startsDirectly = !lower.startsWith('regarding:') && !lower.startsWith('### analysis');

        const passed = hasDirectDefinition && narrationCheck.clean && startsDirectly;
        return {
          passed,
          details: `Starts directly: ${startsDirectly}, Valid definition: ${hasDirectDefinition}, Banned narration detected: [${narrationCheck.detected.join(', ')}]. Content: "${res.slice(0, 120)}..."`,
        };
      },
    },

    // 2. Direct answer: Can you help me develop an application?
    {
      name: 'Direct Answer: Can you help me develop an application?',
      query: 'Can you help me develop an application?',
      validator: (res: string) => {
        const lower = res.toLowerCase();
        const exactOrDirect =
          lower.includes('yes. tell me what kind of application you want to build') ||
          (lower.startsWith('yes') && lower.includes('what kind of application')) ||
          (lower.includes('help you develop an application') && !lower.startsWith('regarding:'));
        const narrationCheck = checkNoNarration(res);

        const passed = exactOrDirect && narrationCheck.clean;
        return {
          passed,
          details: `Direct answer: ${exactOrDirect}, Narration detected: [${narrationCheck.detected.join(', ')}]. Content: "${res}"`,
        };
      },
    },

    // 3. Direct answer: What is 2 + 2?
    {
      name: 'Direct Answer: What is 2 + 2?',
      query: 'What is 2 + 2?',
      validator: (res: string) => {
        const clean = res.trim();
        const isDirectFour = clean === '4.' || clean === '4' || clean.startsWith('4') || /^2\s*\+\s*2\s*=\s*4\.?$/.test(clean);
        const noMathDecompositionHeaders = !res.includes('### Mathematical Evaluation') && !res.includes('First Operand');
        const narrationCheck = checkNoNarration(res);

        const passed = isDirectFour && noMathDecompositionHeaders && narrationCheck.clean;
        return {
          passed,
          details: `Result is direct 4: ${isDirectFour}, Clean of breakdown headers: ${noMathDecompositionHeaders}. Content: "${res}"`,
        };
      },
    },

    // 4. Hausa Language: Menene artificial intelligence?
    {
      name: 'Hausa Direct Answer: Menene artificial intelligence?',
      query: 'Menene artificial intelligence?',
      validator: (res: string) => {
        const lower = res.toLowerCase();
        const isHausa =
          lower.includes('fasahar basira') ||
          lower.includes('na\'urori') ||
          lower.includes('kwamfuta') ||
          lower.includes('dan adam');
        const noEnglishDiagnosticHeaders = !res.includes('### Analysis') && !res.includes('Regarding:');
        const narrationCheck = checkNoNarration(res);

        const passed = isHausa && noEnglishDiagnosticHeaders && narrationCheck.clean;
        return {
          passed,
          details: `Natural Hausa explanation: ${isHausa}, No English intro headers: ${noEnglishDiagnosticHeaders}. Content: "${res.slice(0, 120)}..."`,
        };
      },
    },

    // 5. Hausa Language: Shin zaka iya taimaka min in gina application?
    {
      name: 'Hausa Direct Answer: Shin zaka iya taimaka min in gina application?',
      query: 'Shin zaka iya taimaka min in gina application?',
      validator: (res: string) => {
        const lower = res.toLowerCase();
        const isDirectHausaHelp =
          lower.includes('e, zan iya taimaka maka') ||
          (lower.includes('application') && lower.includes('kake son ginawa'));
        const narrationCheck = checkNoNarration(res);

        const passed = isDirectHausaHelp && narrationCheck.clean;
        return {
          passed,
          details: `Natural Hausa response: ${isDirectHausaHelp}. Content: "${res}"`,
        };
      },
    },

    // 6. Hausa Math: Menene 2 + 2?
    {
      name: 'Hausa Direct Math: Menene 2 + 2?',
      query: 'Menene 2 + 2?',
      validator: (res: string) => {
        const clean = res.trim();
        const isDirectFour = clean === '4.' || clean === '4' || clean.startsWith('4') || /^2\s*\+\s*2\s*=\s*4\.?$/.test(clean);
        const narrationCheck = checkNoNarration(res);

        const passed = isDirectFour && narrationCheck.clean;
        return {
          passed,
          details: `Direct answer: ${isDirectFour}. Content: "${res}"`,
        };
      },
    },

    // 7. Greetings: Hello
    {
      name: 'Direct Greeting: Hello',
      query: 'Hello',
      validator: (res: string) => {
        const lower = res.toLowerCase();
        const isNaturalGreeting =
          lower.includes('hello! how can i help you today?') ||
          lower.startsWith('hello');
        const noJarvisNoLayers =
          !res.includes('J.A.R.V.I.S.') &&
          !res.includes('22 M2 Foundation Layers') &&
          !res.includes('Layer 02');
        const narrationCheck = checkNoNarration(res);

        const passed = isNaturalGreeting && noJarvisNoLayers && narrationCheck.clean;
        return {
          passed,
          details: `Natural greeting: ${isNaturalGreeting}, No JARVIS/layers: ${noJarvisNoLayers}. Content: "${res}"`,
        };
      },
    },

    // 8. General Knowledge: What is photosynthesis?
    {
      name: 'Concise Explanation: What is photosynthesis?',
      query: 'What is photosynthesis?',
      validator: (res: string) => {
        const lower = res.toLowerCase();
        const isDirect =
          lower.includes('process by which green plants') ||
          lower.includes('sunlight') ||
          lower.includes('oxygen');
        const noInternalNarration = checkNoNarration(res);
        const startsDirectly = !lower.startsWith('regarding:') && !lower.startsWith('### analysis');

        const passed = isDirect && noInternalNarration.clean && startsDirectly;
        return {
          passed,
          details: `Direct concise answer: ${isDirect}, No narration: ${noInternalNarration.clean}. Content: "${res}"`,
        };
      },
    },
  ];

  let allPassed = true;
  let passedCount = 0;

  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    try {
      // Execute through full Core Orchestration Pipeline
      const orchResult = await orchestrator.orchestrate({
        prompt: t.query,
        callerRole: profile.role,
        userId: profile.id,
        priority: 'normal',
      });

      // Pass through UI Cleaner
      const cleaned = ChatUIEngine.cleanUserFacingMessage(orchResult.finalOutput, profile.role);
      const evalOutcome = t.validator(cleaned.userMessage);

      if (evalOutcome.passed) {
        passedCount++;
        console.log(`✓ [PASS] TEST-${i + 1}: ${t.name}`);
        console.log(`   ${evalOutcome.details}\n`);
      } else {
        allPassed = false;
        console.log(`✗ [FAIL] TEST-${i + 1}: ${t.name}`);
        console.log(`   ${evalOutcome.details}\n`);
      }
    } catch (err: any) {
      allPassed = false;
      console.log(`✗ [FAIL] TEST-${i + 1}: ${t.name}`);
      console.log(`   Exception: ${err.message}\n`);
    }
  }

  console.log('================================================================');
  console.log(`VERIFICATION RESULT: ${passedCount}/${tests.length} TESTS PASSED (${allPassed ? 'ALL PASS' : 'FAILURES DETECTED'})`);
  console.log('================================================================');

  if (!allPassed) {
    process.exit(1);
  }
}

runResponseQualityAudit().catch((err) => {
  console.error('Audit suite error:', err);
  process.exit(1);
});
