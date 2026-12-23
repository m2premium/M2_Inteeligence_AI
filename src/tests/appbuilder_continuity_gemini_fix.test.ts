/**
 * Targeted Verification Suite:
 * 1. AppBuilder Interactions API migration (gemini-3.5-flash-lite -> gemini-4-hydrogen) + Continuation preservation
 * 2. SupportDesk Alpha AI Resolver Interactions API migration
 * 3. CMD-to-Development-Environment Continuity across follow-up CMDs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import http from 'node:http';
import { createAppBuilderRouter } from '../../server/appBuilderApi.ts';
import { createSupportDeskRouter } from '../../server/supportDesk.ts';
import { M2ChatTaskExtractionEngine } from '../core/builder/M2ChatTaskExtractionEngine.js';
import { UnifiedStudioEngine } from '../core/builder/UnifiedStudioEngine.js';
import { DevEnvironmentBus } from '../core/builder/DevEnvironmentBus.js';
import { EditorWorkspaceStore } from '../core/builder/EditorWorkspaceStore.js';
import { TaskContinuityEngine } from '../core/builder/TaskContinuityEngine.js';
import { sanitizeCmdInstructionPayload } from '../utils/cmdSanitizer.js';
import { LocalNeuralSynthesizer } from '../core/neural/LocalNeuralSynthesizer.js';

function mintTestMasterBearerToken(): string {
  const secret = process.env.M2_SESSION_SECRET || 'm2-test-session-secret-001';
  process.env.M2_SESSION_SECRET = secret;
  const key = crypto.createHash('sha256').update(secret).digest();
  const now = Date.now();
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'M2-MASTER-AUTH' })).toString('base64url');
  const payloadB64 = Buffer.from(
    JSON.stringify({
      jti: `m2m_test_${now}`,
      sub: 'M2 Master',
      scope: 'master',
      iat: now,
      exp: now + 600_000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', key).update(`${headerB64}.${payloadB64}`).digest('base64url');
  return `${headerB64}.${payloadB64}.${sig}`;
}

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(idx: number) {
      return Array.from(map.keys())[idx] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
  };
}

async function withServer(app: express.Express, fn: (baseUrl: string) => Promise<void>) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function main() {
  (globalThis as { localStorage?: Storage }).localStorage = createMemoryStorage();
  const masterToken = mintTestMasterBearerToken();

  // --- TEST 1: AppBuilder Interactions API + Fallback + Continuation ---
  const recordedCalls: Array<{
    model: string;
    store: unknown;
    response_format: unknown;
    generation_config: unknown;
    input: string;
  }> = [];
  const fakeAi = {
    interactions: {
      create: async (params: any) => {
        recordedCalls.push({
          model: params.model,
          store: params.store,
          response_format: params.response_format,
          generation_config: params.generation_config,
          input: String(params.input || ''),
        });
        if (params.model === 'gemini-3.5-flash-lite') {
          return {
            output_text: JSON.stringify({
              summary: 'M2 Report Incremental Update',
              developingArchitecture: '# Developing Architecture\nAdded CSV Export.',
              module000Summary: 'Module 000 preserved and extended.',
              previewHtml: '<!DOCTYPE html><html><body><h1>M2 Report Updated</h1></body></html>',
              files: [
                {
                  path: 'modules/001_domain_features/csv_exporter.ts',
                  content: 'export function exportCsv() { return "id,name"; }',
                },
              ],
            }),
          };
        }
        return {
          output_text: JSON.stringify({
            summary: 'Fallback hydrogen summary',
            files: [{ path: 'modules/001_domain_features/hydrogen_feature.ts', content: 'export const ok = true;' }],
          }),
        };
      },
    },
  };

  const app = express();
  app.use(express.json());
  app.use('/api/builder', createAppBuilderRouter(() => fakeAi as any));

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/builder/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterToken}`,
      },
      body: JSON.stringify({
        appName: 'M2 Report',
        platform: 'web_pwa',
        version: '0.2.0',
        isContinuation: true,
        existingSummary: 'Established Summary',
        existingStartArchitecture: '# Start Architecture Fixed',
        existingDevelopingArchitecture: '# Initial Dev Arch',
        existingModule000Summary: 'Existing Module 000 Summary',
        previousCommands: ['CMD-01 Base Ledger'],
        instructions: 'Add CSV export button and filter view.',
        existingFilePaths: ['modules/000_core_foundation/core_000_spec.json', 'modules/001_domain_features/domain_service.ts'],
        preservePaths: [],
        masterConfirmed: true,
      }),
    });
    const body = (await res.json()) as any;
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.aiApplied, true);
    assert.equal(body.modelUsed, 'gemini-3.5-flash-lite');
    assert.equal(recordedCalls.length, 1);
    assert.equal(recordedCalls[0].model, 'gemini-3.5-flash-lite');
    assert.equal(recordedCalls[0].store, false);
    assert.deepEqual(recordedCalls[0].response_format, {
      type: 'text',
      mime_type: 'application/json',
    });
    assert.deepEqual(recordedCalls[0].generation_config, {
      thinking_level: 'minimal',
    });
    assert.ok(recordedCalls[0].input.includes('CONTINUATION MODE'));
    assert.ok(recordedCalls[0].input.includes('CMD-01 Base Ledger'));

    // Established Start Architecture must be preserved in continuation mode!
    assert.equal(body.project.startArchitecture, '# Start Architecture Fixed');
    assert.equal(
      body.project.files.some((f: any) => f.path === 'modules/001_domain_features/csv_exporter.ts'),
      true
    );
    assert.equal(
      body.project.files.some((f: any) => f.path === 'modules/000_core_foundation/core_000_spec.json'),
      false,
      'Continuation mode should not overwrite established Module 000 foundation file'
    );
  });

  // --- TEST 2: Fallback from 3.5-flash-lite & 3.1-flash-lite -> gemini-4-hydrogen ---
  const fallbackCalls: Array<{ model: string; generation_config: unknown }> = [];
  const fallbackAi = {
    interactions: {
      create: async (params: any) => {
        fallbackCalls.push({
          model: params.model,
          generation_config: params.generation_config,
        });
        if (params.model === 'gemini-3.5-flash-lite' || params.model === 'gemini-3.1-flash-lite') {
          throw new Error('429 busy');
        }
        return {
          output_text: JSON.stringify({
            summary: 'Built with Hydrogen fallback',
            files: [{ path: 'modules/001_domain_features/fallback_mod.ts', content: 'export const x = 1;' }],
          }),
        };
      },
    },
  };
  const fallbackApp = express();
  fallbackApp.use(express.json());
  fallbackApp.use('/api/builder', createAppBuilderRouter(() => fallbackAi as any));

  await withServer(fallbackApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/builder/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterToken}`,
      },
      body: JSON.stringify({
        appName: 'Fallback App',
        platform: 'web_pwa',
        instructions: 'Create basic dashboard',
        masterConfirmed: true,
      }),
    });
    const body = (await res.json()) as any;
    assert.equal(res.status, 200);
    assert.equal(body.aiApplied, true);
    assert.equal(body.modelUsed, 'gemini-4-hydrogen');
    const hydrogenCall = fallbackCalls.find((c) => c.model === 'gemini-4-hydrogen');
    assert.deepEqual(hydrogenCall?.generation_config, { thinking_level: 'low' });
  });

  // --- TEST 3: SupportDesk Alpha AI Resolver Interactions API ---
  const supportCalls: any[] = [];
  const supportApp = express();
  supportApp.use(express.json());
  supportApp.use(
    '/api/support',
    createSupportDeskRouter(() => ({
      interactions: {
        create: async (p: any) => {
          supportCalls.push(p);
          return { output_text: 'Ok Master, fixed cleanly.' };
        },
      },
    } as any))
  );

  await withServer(supportApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/support/alpha-resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        issue: 'How do I check sync?',
        sessionId: 'sess-1',
        history: [{ role: 'user', text: 'Hi' }],
      }),
    });
    const body = (await res.json()) as any;
    assert.equal(res.status, 200);
    assert.equal(body.liveAi, true);
    assert.equal(body.reply, 'Ok Master, fixed cleanly.');
    assert.equal(supportCalls[0].model, 'gemini-3.5-flash-lite');
    assert.equal(supportCalls[0].store, false);
    assert.ok(typeof supportCalls[0].input === 'string' && supportCalls[0].input.includes('How do I check sync?'));
  });

  // --- TEST 4: CMD Continuity across successive pushes ---
  UnifiedStudioEngine.resetForTests();
  DevEnvironmentBus.resetForTests();
  EditorWorkspaceStore.resetForTests();
  TaskContinuityEngine.resetForTests();

  const projA = UnifiedStudioEngine.createNewProject({
    name: 'M2 Report',
    version: '0.1.0',
    platform: 'web_pwa',
  });
  const projB = UnifiedStudioEngine.createNewProject({
    name: 'Another App',
    version: '0.1.0',
    platform: 'web_pwa',
  });
  // Make M2 Report the active project even with 2 projects in workspace
  UnifiedStudioEngine.setActiveProjectId(projA.id);
  assert.notEqual(projA.id, projB.id);

  // Execute CMD #1 inside M2 Report
  EditorWorkspaceStore.setCmdDraft(projA, 'M2-CMD-001: Build invoice table', 'CMD 001 Invoice Table', {
    startNewEntry: true,
  });
  EditorWorkspaceStore.recordCmdExecutionStatus(projA, {
    command: 'M2-CMD-001: Build invoice table',
    title: 'CMD 001 Invoice Table',
    status: 'executed',
    filesAffected: ['modules/001_domain_features/invoice.ts'],
  });

  // Push CMD #2 from Chat that says "Create app settings screen and new app bar" (previously triggered new_app_required!)
  const pkg2 = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: [{ id: 'm1', role: 'user', content: 'M2-CMD-002: Create app settings screen and new app bar', timestamp: Date.now() }],
    focusedContent: 'M2-CMD-002: Create app settings screen and new app bar',
    titleHint: 'CMD 002 App Settings',
    explicitLanguage: 'cmd',
    activeProject: UnifiedStudioEngine.getActiveProject(),
    projects: UnifiedStudioEngine.getProjects(),
  });

  assert.equal(pkg2.projectResolution, 'resolved', 'Follow-up CMD must resolve to currently active project');
  assert.equal(pkg2.projectId, projA.id, 'Follow-up CMD must continue M2 Report, not reset or switch');

  // Apply CMD #2 via intake and execute it -> both CMD #1 and CMD #2 must remain in history
  EditorWorkspaceStore.setCmdDraft(projA, pkg2.executableInstruction, pkg2.taskTitle, {
    startNewEntry: true,
  });
  EditorWorkspaceStore.recordCmdExecutionStatus(projA, {
    command: pkg2.executableInstruction,
    title: pkg2.taskTitle,
    status: 'executed',
    filesAffected: ['modules/001_domain_features/settings.ts'],
  });

  const ws = EditorWorkspaceStore.ensureProjectState(projA);
  assert.equal(ws.cmdState.history.length, 2, 'CMD #2 must NOT overwrite executed CMD #1 in history');
  assert.equal(ws.cmdState.history[0].title, 'CMD 002 App Settings');
  assert.equal(ws.cmdState.history[1].title, 'CMD 001 Invoice Table');

  // --- TEST 5: Pure CMD Copy & Push-to-Dev Sanitizer + LocalNeuralSynthesizer Purity ---
  const noisyCmd = [
    'Ok Master, ga CMD:',
    'Here is the CMD instruction:',
    '---',
    '**M2-CMD-EXPORT-CSV-001**',
    '1. Add CSV export utility to reports module.',
    '2. Wire export button into header toolbar.',
    '---',
    'Let me know if you need any changes.',
    'Sai ka duba sannan ka tura.',
  ].join('\n');

  const sanitized = sanitizeCmdInstructionPayload(noisyCmd);
  assert.equal(
    sanitized,
    [
      '**M2-CMD-EXPORT-CSV-001**',
      '1. Add CSV export utility to reports module.',
      '2. Wire export button into header toolbar.',
    ].join('\n'),
    'sanitizeCmdInstructionPayload must strip greetings/intros and trailing side notes while preserving pure instruction'
  );

  const pkgCmdCleaned = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: [{ id: 'm_cmd', role: 'assistant', content: noisyCmd, timestamp: Date.now() }],
    focusedContent: noisyCmd,
    titleHint: 'Export CSV CMD',
    explicitLanguage: 'cmd',
    activeProject: UnifiedStudioEngine.getActiveProject(),
    projects: UnifiedStudioEngine.getProjects(),
  });
  assert.equal(
    pkgCmdCleaned.executableInstruction,
    sanitized,
    'Push-to-Dev executableInstruction must contain ONLY pure instruction without greetings or side notes'
  );

  const synthHausaCmd = LocalNeuralSynthesizer.synthesize('Bani cmd akan invoice export');
  const cmdMatch = synthHausaCmd.match(/```cmd\n([\s\S]*?)```/);
  assert.ok(cmdMatch, 'LocalNeuralSynthesizer should emit a fenced ```cmd``` block when CMD mode is requested');
  const innerCmd = cmdMatch[1];
  assert.ok(!/Core Engineering Rules|Read-Only Verification|Version:|Summary:/i.test(innerCmd));
  assert.ok(!/Ok Master/i.test(innerCmd));

  console.log('ALL_APPBUILDER_CONTINUITY_AND_GEMINI_FIX_TESTS_PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
