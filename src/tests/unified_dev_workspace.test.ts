/**
 * Verification Suite for Unified, Persistent, Context-Aware M2 Development Environment
 * Validates all 10 Part-6 scenarios with zero mock source files or false execution claims.
 */

import assert from 'node:assert/strict';
import {
  UnifiedStudioEngine,
} from '../core/builder/UnifiedStudioEngine.js';
import {
  EditorWorkspaceStore,
  validateJsonWithPosition,
  validateSourceCode,
  isProtectedProjectFile,
} from '../core/builder/EditorWorkspaceStore.js';
import {
  attemptCompleteLifecycleStage,
  evaluateProjectLifecycle,
} from '../core/builder/LifecycleEngine.js';
import { TaskContinuityEngine } from '../core/builder/TaskContinuityEngine.js';
import { DevEnvironmentBus } from '../core/builder/DevEnvironmentBus.js';
import { M2ChatTaskExtractionEngine } from '../core/builder/M2ChatTaskExtractionEngine.js';
import type { ChatMessage } from '../core/contracts/layers.js';

function installMemoryStorage(): { store: Map<string, string> } {
  const store = new Map<string, string>();
  const storageShim: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: storageShim,
    configurable: true,
    writable: true,
  });
  return { store };
}

function resetAllEngines(): void {
  UnifiedStudioEngine.resetForTests();
  EditorWorkspaceStore.resetForTests();
  TaskContinuityEngine.resetForTests();
  DevEnvironmentBus.resetForTests();
}

function runUnifiedWorkspaceTests(): void {
  const { store } = installMemoryStorage();
  resetAllEngines();

  // Bootstrap real project with protected core_000_spec.json and initial source file
  const project = UnifiedStudioEngine.createNewProject({
    name: 'M2 Ledger',
    version: '0.2.0',
    platform: 'fullstack_react_node',
  });
  const createdModule = EditorWorkspaceStore.createProjectFile(
    project,
    'modules/001_domain_features/invoice_service.ts',
    'export function computeTotal(items: number[]): number {\n  return items.reduce((a, b) => a + b, 0);\n}\n'
  );
  assert.equal(createdModule.ok, true);

  let currentProj = UnifiedStudioEngine.getProjectById(project.id)!;

  // TEST 1: Switching between CMD, JSON, Code, and File modes without losing another mode's buffer
  EditorWorkspaceStore.setActiveMode(currentProj, 'cmd');
  EditorWorkspaceStore.setCmdDraft(currentProj, 'Add tax calculation helper to invoice_service.ts', 'Tax Helper CMD');
  EditorWorkspaceStore.setActiveMode(currentProj, 'json');
  EditorWorkspaceStore.setJsonDraft(
    currentProj,
    JSON.stringify({ appName: 'M2 Ledger', taxRate: 0.075, currency: 'NGN' }, null, 2)
  );
  EditorWorkspaceStore.setActiveMode(currentProj, 'code');
  EditorWorkspaceStore.setCodeDraft(
    currentProj,
    'modules/001_domain_features/invoice_service.ts',
    'export function computeTotal(items: number[]): number {\n  return items.reduce((a, b) => a + b, 0) * 1.075;\n}\n'
  );
  EditorWorkspaceStore.setActiveMode(currentProj, 'file');

  let ws = EditorWorkspaceStore.ensureProjectState(currentProj);
  assert.equal(ws.activeMode, 'file');
  assert.equal(ws.cmdState.draftCommand, 'Add tax calculation helper to invoice_service.ts');
  assert.ok(ws.jsonState.draftText.includes('"taxRate": 0.075'));
  assert.ok(
    EditorWorkspaceStore.getCodeEditorContent(currentProj, 'modules/001_domain_features/invoice_service.ts').includes('* 1.075')
  );

  // TEST 2: Loading an actual project file into Code mode loads exact file path and content
  const coreJsonBefore = currentProj.files.find((f) => f.path === 'modules/000_core_foundation/core_000_spec.json')!;
  const openCore = EditorWorkspaceStore.openFileInCodeMode(currentProj, coreJsonBefore.path, true);
  assert.equal(openCore.ok, true);
  assert.equal(openCore.state.codeState.selectedFilePath, coreJsonBefore.path);
  assert.equal(EditorWorkspaceStore.getCodeEditorContent(currentProj, coreJsonBefore.path), coreJsonBefore.content);

  // Switch back to invoice_service.ts and verify unsaved * 1.075 draft was preserved across file switch
  EditorWorkspaceStore.openFileInCodeMode(currentProj, 'modules/001_domain_features/invoice_service.ts', true);
  assert.ok(
    EditorWorkspaceStore.getCodeEditorContent(currentProj, 'modules/001_domain_features/invoice_service.ts').includes('* 1.075')
  );

  // TEST 3: Saving Code changes updates actual project.files directly with version increment & user attribution
  const saveCodeRes = EditorWorkspaceStore.saveCodeFile(currentProj, 'modules/001_domain_features/invoice_service.ts');
  assert.equal(saveCodeRes.ok, true);
  assert.equal(saveCodeRes.version, 2);

  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  const savedFileObj = currentProj.files.find((f) => f.path === 'modules/001_domain_features/invoice_service.ts')!;
  assert.equal(savedFileObj.version, 2);
  assert.equal(savedFileObj.modifiedBy, 'user');
  assert.ok(savedFileObj.content.includes('* 1.075'));
  assert.ok(EditorWorkspaceStore.ensureProjectState(currentProj).fileRevisions.some((r) => r.path === savedFileObj.path && r.version === 2));

  // TEST 4: Unsaved edits across CMD, JSON, and Code survive mode switches AND simulated page reload
  EditorWorkspaceStore.setCmdDraft(currentProj, 'Unsaved CMD draft after reload', 'Reload CMD');
  EditorWorkspaceStore.setJsonDraft(currentProj, '{\n  "unsavedReload": true\n}');
  EditorWorkspaceStore.setCodeDraft(
    currentProj,
    'modules/001_domain_features/invoice_service.ts',
    savedFileObj.content + '\nexport const draftMarker = 42;\n'
  );

  // Simulate browser refresh: reload all in-memory stores directly from localStorage
  assert.ok(store.size >= 2);
  UnifiedStudioEngine.reloadFromStorage();
  EditorWorkspaceStore.reloadFromStorage();
  TaskContinuityEngine.reloadFromStorage();
  DevEnvironmentBus.reloadFromStorage();

  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  ws = EditorWorkspaceStore.ensureProjectState(currentProj);
  assert.equal(ws.cmdState.draftCommand, 'Unsaved CMD draft after reload');
  assert.ok(ws.jsonState.draftText.includes('"unsavedReload": true'));
  assert.ok(
    EditorWorkspaceStore.getCodeEditorContent(currentProj, 'modules/001_domain_features/invoice_service.ts').includes('draftMarker = 42')
  );

  // Revert Code buffer restores saved v2 file
  EditorWorkspaceStore.revertBuffer(currentProj, 'code', 'modules/001_domain_features/invoice_service.ts');
  assert.ok(
    !EditorWorkspaceStore.getCodeEditorContent(currentProj, 'modules/001_domain_features/invoice_service.ts').includes('draftMarker')
  );

  // TEST 5: File create, rename, delete + critical config protection
  const newTemp = EditorWorkspaceStore.createProjectFile(currentProj, 'modules/001_domain_features/temp_note.ts', 'export const tmp = 1;\n');
  assert.equal(newTemp.ok, true);
  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  assert.ok(currentProj.files.some((f) => f.path === 'modules/001_domain_features/temp_note.ts'));

  const renamedTemp = EditorWorkspaceStore.renameProjectFile(
    currentProj,
    'modules/001_domain_features/temp_note.ts',
    'modules/001_domain_features/billing_note.ts'
  );
  assert.equal(renamedTemp.ok, true);
  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  assert.ok(!currentProj.files.some((f) => f.path === 'modules/001_domain_features/temp_note.ts'));
  assert.ok(currentProj.files.some((f) => f.path === 'modules/001_domain_features/billing_note.ts'));

  // Protected critical files cannot be renamed or deleted
  assert.equal(isProtectedProjectFile('modules/000_core_foundation/core_000_spec.json').protected, true);
  const blockedDeleteCore = EditorWorkspaceStore.deleteProjectFile(currentProj, 'modules/000_core_foundation/core_000_spec.json');
  assert.equal(blockedDeleteCore.ok, false);
  const blockedRenameCore = EditorWorkspaceStore.renameProjectFile(
    currentProj,
    'modules/000_core_foundation/core_000_spec.json',
    'modules/001_domain_features/moved.json'
  );
  assert.equal(blockedRenameCore.ok, false);

  // Unprotected file can be deleted
  const deletedNote = EditorWorkspaceStore.deleteProjectFile(currentProj, 'modules/001_domain_features/billing_note.ts');
  assert.equal(deletedNote.ok, true);
  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  assert.ok(!currentProj.files.some((f) => f.path === 'modules/001_domain_features/billing_note.ts'));

  // TEST 6: Manual task & Chat-to-Dev task transfer capture full Task Continuity fields
  const manualRes = TaskContinuityEngine.registerManualTask({
    project: currentProj,
    title: 'Manual Invoice Rounding Fix',
    objective: 'Ensure half-up rounding in invoice_service.ts',
    mode: 'code',
    instruction: 'Update invoice_service.ts rounding',
    associatedFiles: ['modules/001_domain_features/invoice_service.ts'],
  });
  assert.equal(manualRes.deduplicated, false);
  assert.ok(manualRes.task.taskId.startsWith('manual_task_'));
  assert.equal(manualRes.task.projectId, currentProj.id);
  assert.equal(manualRes.task.sourceRef.kind, 'code');
  assert.equal(manualRes.task.destinationRef.projectId, currentProj.id);
  assert.equal(manualRes.task.associatedFiles.length, 1);
  assert.ok(manualRes.task.executionPlan.length >= 3);
  assert.ok(manualRes.task.recoveryCheckpoint.lifecycleStage);

  const msgs: ChatMessage[] = [
    { id: 'm1', role: 'user', content: 'Add VAT summary export endpoint to M2 Ledger', timestamp: 100 },
  ];
  const pkg = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: msgs,
    focusedContent: 'Add VAT summary export endpoint to M2 Ledger',
    activeProject: currentProj,
    projects: UnifiedStudioEngine.getProjects(),
  });
  const pushed1 = DevEnvironmentBus.pushTaskPackage({
    sourceChatId: 'chat_vat_1',
    sourceChatTitle: 'VAT Export Chat',
    sourceMessageId: 'm1',
    taskPackage: pkg,
  });
  assert.equal(pushed1.deduplicated, false);
  assert.equal(pushed1.task.projectId, currentProj.id);
  assert.equal(pushed1.task.sourceRef.kind, 'chat');
  assert.equal(pushed1.task.sourceRef.chatId, 'chat_vat_1');
  assert.equal(pushed1.task.sourceRef.messageId, 'm1');
  assert.equal(pushed1.task.destinationRef.projectId, currentProj.id);

  // TEST 7: Partially completed project resumes at actual lifecycle stage without reset + rejects false stage completion
  UnifiedStudioEngine.updateProject(currentProj.id, (cur) => ({
    ...cur,
    currentStage: 'preview',
    executionHistory: [
      {
        id: 'exec_real_1',
        taskCategory: 'EXISTING_PROJECT_DEVELOPMENT',
        kind: 'code',
        title: 'Built invoice module',
        summary: 'Saved invoice module',
        timestamp: Date.now(),
        status: 'executed',
        filesChanged: ['modules/001_domain_features/invoice_service.ts'],
      },
    ],
    previewState: {
      ...cur.previewState,
      lastReloadAt: Date.now(),
      lastVerifiedOk: true,
      detectedErrors: [],
    },
  }));
  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  const evalState = evaluateProjectLifecycle(currentProj, { hasSavedCmdOrCode: true, unsavedCount: 0, syntaxErrorCount: 0 });
  // Because BUILD & TEST have evidence, lifecycle must be beyond PLAN (must NEVER reset back to PLAN)
  assert.notEqual(evalState.currentStage, 'PLAN');
  assert.equal(evalState.stages.DEVELOP.status, 'completed');

  // Sending another chat task to this project must NOT reset its stage back to PLAN
  const pushedSameProj = DevEnvironmentBus.pushTaskPackage({
    sourceChatId: 'chat_vat_2',
    sourceChatTitle: 'Follow-up Chat',
    sourceMessageId: 'm2',
    taskPackage: M2ChatTaskExtractionEngine.extractTaskPackage({
      messages: [{ id: 'm2', role: 'user', content: 'Add audit log to M2 Ledger', timestamp: 200 }],
      focusedContent: 'Add audit log to M2 Ledger',
      activeProject: currentProj,
      projects: UnifiedStudioEngine.getProjects(),
    }),
  });
  assert.notEqual(pushedSameProj.task.lifecycleStage, 'PLAN');

  // Trying to falsely complete GO_LIVE or PACKAGE without HTTPS/backend probe or ZIP archive MUST be rejected
  const falseGoLive = attemptCompleteLifecycleStage(currentProj, 'GO_LIVE', 'user');
  assert.equal(falseGoLive.ok, false);
  assert.ok((falseGoLive.error || '').includes('HTTPS') || (falseGoLive.error || '').includes('unmet'));

  // TEST 8: Task continuity, Pause/Resume, and Checkpoints survive simulated page reload
  TaskContinuityEngine.pauseTask(pushed1.task.taskId, 'Waiting for VAT rate confirmation', {
    activeMode: 'cmd',
    cmdDraft: 'Add VAT summary export endpoint to M2 Ledger',
  });
  TaskContinuityEngine.reloadFromStorage();
  const reloadedTask = TaskContinuityEngine.getTaskById(pushed1.task.taskId)!;
  assert.equal(reloadedTask.completionStatus, 'paused');
  assert.equal(reloadedTask.recoveryCheckpoint.snapshotNotes, 'Waiting for VAT rate confirmation');
  assert.equal(reloadedTask.recoveryCheckpoint.draftSnapshot?.activeMode, 'cmd');
  const resumedTask = TaskContinuityEngine.resumeTask(pushed1.task.taskId)!;
  assert.equal(resumedTask.completionStatus, 'in_progress');

  // TEST 9: Duplicate task prevention & AI merge protection preserving manual edits
  const duplicatePush = DevEnvironmentBus.pushTaskPackage({
    sourceChatId: 'chat_vat_1',
    sourceChatTitle: 'VAT Export Chat',
    sourceMessageId: 'm1',
    taskPackage: pkg,
  });
  assert.equal(duplicatePush.deduplicated, true);
  assert.equal(duplicatePush.task.taskId, pushed1.task.taskId);
  assert.equal(
    DevEnvironmentBus.getItems().filter((i) => i.taskId === pushed1.task.taskId).length,
    1
  );

  // AI tries to overwrite manually modified `invoice_service.ts` (v2, modifiedBy: 'user') AND adds a brand new file
  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  const safeMerge = EditorWorkspaceStore.mergeAiGeneratedFilesSafe(currentProj, [
    {
      path: 'modules/001_domain_features/invoice_service.ts',
      language: 'typescript',
      category: 'module_feature',
      content: 'export function computeTotal() { return 0; } // AI overwrite attempt',
    },
    {
      path: 'modules/001_domain_features/vat_helper.ts',
      language: 'typescript',
      category: 'module_feature',
      content: 'export function calcVat(v: number) { return v * 0.075; }\n',
    },
  ]);

  assert.equal(safeMerge.conflicts.length, 1);
  assert.equal(safeMerge.conflicts[0].path, 'modules/001_domain_features/invoice_service.ts');
  assert.ok(safeMerge.appliedPaths.includes('modules/001_domain_features/vat_helper.ts'));
  const protectedFileAfterMerge = safeMerge.mergedFiles.find(
    (f) => f.path === 'modules/001_domain_features/invoice_service.ts'
  )!;
  assert.ok(protectedFileAfterMerge.content.includes('* 1.075')); // Manual edit preserved!

  // Resolving via save_copy saves `.proposed.ts` without touching manual file
  const conflictCopy = EditorWorkspaceStore.resolveFileConflict(
    currentProj,
    safeMerge.conflicts[0].id,
    'save_copy'
  );
  assert.equal(conflictCopy.ok, true);
  assert.equal(conflictCopy.path, 'modules/001_domain_features/invoice_service.proposed.ts');

  // TEST 10: Invalid JSON error line/col, Code syntax diagnostics, blocked plan dependency, and saveAllDirty partial failure
  const badJsonRes = validateJsonWithPosition('{\n  "valid": true,\n  "broken": \n}');
  assert.equal(badJsonRes.valid, false);
  assert.ok(typeof badJsonRes.line === 'number' && badJsonRes.line >= 1);
  assert.ok(typeof badJsonRes.column === 'number' && badJsonRes.column >= 1);

  const badCodeRes = validateSourceCode('modules/001_domain_features/broken.ts', 'export function x() {\n  return 1;\n', 'typescript');
  assert.equal(badCodeRes.ok, false);
  assert.ok(badCodeRes.diagnostics.some((d) => d.message.includes('Unclosed delimiter')));

  // Attempt to mark a dependent plan step completed when its prerequisite isn't complete -> marked blocked
  const stepTest = TaskContinuityEngine.recordTaskActivity(reloadedTask.taskId, {
    action: 'Premature Step Attempt',
    actor: 'system',
    status: 'ok',
    detail: 'Attempting step_test_verify before step_integrate_sync',
    markStepsCompleted: ['step_test_verify'],
  })!;
  const blockedStep = stepTest.executionPlan.find((s) => s.id === 'step_test_verify')!;
  assert.equal(blockedStep.status, 'blocked');
  assert.notEqual(stepTest.completionStatus, 'completed');

  // saveAllDirty partial failure: invalid JSON refuses save while valid Code saves cleanly
  currentProj = UnifiedStudioEngine.getProjectById(project.id)!;
  EditorWorkspaceStore.setJsonDraft(currentProj, '{ invalid json');
  EditorWorkspaceStore.setCodeDraft(
    currentProj,
    'modules/001_domain_features/vat_helper.ts',
    'export function calcVat(v: number) { return v * 0.08; }\n'
  );
  const saveAll = EditorWorkspaceStore.saveAllDirty(currentProj);
  assert.ok(saveAll.failedItems.some((f) => f.target === 'JSON Editor'));
  assert.ok(saveAll.savedItems.some((s) => s.includes('vat_helper.ts')));

  // Undo & Redo per mode work cleanly
  EditorWorkspaceStore.setCmdDraft(currentProj, 'First CMD text');
  EditorWorkspaceStore.setCmdDraft(currentProj, 'Second CMD text');
  EditorWorkspaceStore.undo(currentProj, 'cmd');
  assert.equal(EditorWorkspaceStore.ensureProjectState(currentProj).cmdState.draftCommand, 'First CMD text');
  EditorWorkspaceStore.redo(currentProj, 'cmd');
  assert.equal(EditorWorkspaceStore.ensureProjectState(currentProj).cmdState.draftCommand, 'Second CMD text');

  console.log('ALL_10_UNIFIED_DEV_WORKSPACE_TESTS_PASSED');
}

runUnifiedWorkspaceTests();
