/**
 * Verification Suite: Development Environment Duplicate CMD Detection
 */

import assert from 'node:assert/strict';
import { DevEnvironmentBus } from '../core/builder/DevEnvironmentBus.js';
import { EditorWorkspaceStore } from '../core/builder/EditorWorkspaceStore.js';
import { M2ChatTaskExtractionEngine } from '../core/builder/M2ChatTaskExtractionEngine.js';
import { TaskContinuityEngine } from '../core/builder/TaskContinuityEngine.js';
import { UnifiedStudioEngine } from '../core/builder/UnifiedStudioEngine.js';
import { detectDuplicateCmd } from '../core/builder/cmdDuplicateDetector.js';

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

function runDuplicateCmdTests() {
  (globalThis as { localStorage?: Storage }).localStorage = createMemoryStorage();
  UnifiedStudioEngine.resetForTests();
  DevEnvironmentBus.resetForTests();
  EditorWorkspaceStore.resetForTests();
  TaskContinuityEngine.resetForTests();

  const proj = UnifiedStudioEngine.createNewProject({
    name: 'M2 Report',
    version: '0.1.0',
    platform: 'web_pwa',
  });
  UnifiedStudioEngine.setActiveProjectId(proj.id);

  // Execute CMD #1 in project
  const cmd1 = [
    '**M2-CMD-EXPORT-CSV-001**',
    '1. Add CSV export utility to reports module.',
    '2. Add export CSV button to the top toolbar.',
  ].join('\n');

  EditorWorkspaceStore.setCmdDraft(proj, cmd1, 'CMD Export CSV', { startNewEntry: true });
  EditorWorkspaceStore.recordCmdExecutionStatus(proj, {
    command: cmd1,
    title: 'CMD Export CSV',
    status: 'executed',
    filesAffected: ['modules/001_domain_features/csv_export.ts'],
  });

  // 1. Exact duplicate with different formatting (bullets, whitespace, casing)
  const exactVariant = [
    'M2-CMD-EXPORT-CSV-001',
    '- add csv export utility to reports module.',
    '- add export csv button to the top toolbar.',
  ].join('\n');

  const exactRes = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, exactVariant, 'Export CSV Copy');
  assert.equal(exactRes.isDuplicate, true, 'Exact normalized CMD must be detected as duplicate');
  assert.equal(exactRes.severity, 'exact');
  assert.equal(exactRes.matchType, 'exact');
  assert.equal(exactRes.matchedEntry?.title, 'CMD Export CSV');

  // 2. Same M2-CMD tag with slightly modified body -> cmd_id match
  const sameTagVariant = [
    'M2-CMD-EXPORT-CSV-001',
    'Add CSV export utility to reports module and wire button in header toolbar.',
  ].join('\n');
  const tagRes = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, sameTagVariant, 'Export CSV v2');
  assert.equal(tagRes.isDuplicate, true, 'Matching M2-CMD-* tag with overlapping task must be detected');
  assert.ok(tagRes.matchType === 'cmd_id' || tagRes.matchType === 'similar');

  // 3. Semantic near-duplicate without CMD ID tag
  const similarNoTag = 'Add CSV export utility to reports module and add export CSV button to top toolbar';
  const simRes = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, similarNoTag, 'Similar CSV Task');
  assert.equal(simRes.isDuplicate, true, 'High-similarity reworded CMD must be detected as duplicate');
  assert.ok(simRes.similarity >= 0.78);

  // 4. Distinct new CMD must NOT be flagged as duplicate
  const distinctCmd = [
    '**M2-CMD-INVOICE-TAX-002**',
    '1. Implement VAT tax rate calculator for northern states.',
    '2. Persist tax receipts inside local ledger store.',
  ].join('\n');
  const distinctRes = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, distinctCmd, 'Tax Calculator');
  assert.equal(distinctRes.isDuplicate, false, 'Unrelated CMD must NOT be flagged as duplicate');

  // 5. Saving a brand-new draft should NOT flag itself as a duplicate
  EditorWorkspaceStore.setCmdDraft(proj, distinctCmd, 'Tax Calculator', { startNewEntry: true });
  const { entry: savedTaxEntry } = EditorWorkspaceStore.saveCmdDraft(proj, 'Tax Calculator');
  const selfCheck = EditorWorkspaceStore.detectProjectDuplicateCmd(proj);
  assert.equal(selfCheck.isDuplicate, false, 'Active saved (un-executed) CMD must not flag itself as duplicate');
  assert.equal(savedTaxEntry.status, 'saved');

  // 6. Queued intake deduplication in DevEnvironmentBus
  const pkg1 = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: [{ id: 'm1', role: 'user', content: distinctCmd, timestamp: Date.now() }],
    focusedContent: distinctCmd,
    titleHint: 'Tax Calculator',
    explicitLanguage: 'cmd',
    activeProject: proj,
    projects: [proj],
  });
  const pushA = DevEnvironmentBus.pushTaskPackage({
    sourceChatId: 'chat_1',
    sourceChatTitle: 'Tax Chat',
    sourceMessageId: 'm1',
    taskPackage: pkg1,
  });
  const pushB = DevEnvironmentBus.pushTaskPackage({
    sourceChatId: 'chat_1',
    sourceChatTitle: 'Tax Chat',
    sourceMessageId: 'm2',
    taskPackage: {
      ...pkg1,
      taskId: 'task_different_id_retry',
    },
  });
  assert.equal(pushB.deduplicated, true, 'Duplicate push with identical CMD content must deduplicate');
  assert.equal(
    DevEnvironmentBus.getItems().filter((i) => i.targetProjectId === proj.id).length,
    1,
    'Queue must not accumulate duplicate CMD intake items for the same project'
  );

  // 7. Queued item detection when editing a matching CMD in draft
  const queuedCheck = detectDuplicateCmd({
    candidateCommand: distinctCmd,
    history: [],
    queuedItems: DevEnvironmentBus.getItems(),
    currentProjectId: proj.id,
    excludeQueueItemId: 'different_queue_id',
  });
  assert.equal(queuedCheck.isDuplicate, true);
  assert.equal(queuedCheck.matchType, 'queued');

  // 8. REGRESSION: Two different CMDs built with shared template boilerplate MUST NOT trigger false duplicate
  const tplCmdA = [
    '**M2-CMD-DARK-MODE-001**',
    '1. Inspect existing modules for dark mode theme and update in place without duplicating files.',
    '2. Implement dark mode theme with proper validation, state persistence, and error handling.',
    '3. Integrate dark mode theme cleanly into active UI flows and preserve existing behavior.',
  ].join('\n');
  const tplCmdB = [
    '**M2-CMD-USER-LOGIN-001**',
    '1. Inspect existing modules for user login auth and update in place without duplicating files.',
    '2. Implement user login auth with proper validation, state persistence, and error handling.',
    '3. Integrate user login auth cleanly into active UI flows and preserve existing behavior.',
  ].join('\n');

  EditorWorkspaceStore.setCmdDraft(proj, tplCmdA, 'Dark Mode CMD', { startNewEntry: true });
  EditorWorkspaceStore.recordCmdExecutionStatus(proj, {
    command: tplCmdA,
    title: 'Dark Mode CMD',
    status: 'executed',
  });
  const tplCheckB = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, tplCmdB, 'User Login CMD');
  assert.equal(
    tplCheckB.isDuplicate,
    false,
    'Distinct templated CMDs (dark mode vs user login) must NEVER be flagged as duplicate'
  );

  // 9. REGRESSION: A failed/timed-out CMD retry MUST NOT flag itself as a duplicate
  const failedCmd = '1. Add offline sync queue for M2 Report field entries.';
  EditorWorkspaceStore.setCmdDraft(proj, failedCmd, 'Offline Sync CMD', { startNewEntry: true });
  EditorWorkspaceStore.recordCmdExecutionStatus(proj, {
    command: failedCmd,
    title: 'Offline Sync CMD',
    status: 'failed',
    error: 'Timed out',
  });
  const retryCheck = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, failedCmd, 'Offline Sync CMD');
  assert.equal(retryCheck.isDuplicate, false, 'Failed CMD retry must NOT be flagged as duplicate');

  // 10. REGRESSION: Generic sequential M2-CMD-001 tags with different content must NOT false-trigger
  const gen1 = 'M2-CMD-001: Build attendance calendar widget.';
  EditorWorkspaceStore.recordCmdExecutionStatus(proj, {
    command: gen1,
    title: 'CMD 001',
    status: 'executed',
  });
  const gen2 = 'M2-CMD-001: Export PDF salary slips with stamp.';
  const genCheck = EditorWorkspaceStore.detectProjectDuplicateCmd(proj, gen2, 'CMD 001 Export');
  assert.equal(genCheck.isDuplicate, false, 'Generic M2-CMD-001 with unrelated body must NOT flag duplicate');

  console.log('ALL_DUPLICATE_CMD_DETECTION_TESTS_PASSED');
}

runDuplicateCmdTests();
