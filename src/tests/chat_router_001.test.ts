/**
 * Verification Suite for CMD: CHAT-ROUTER-001
 * Validates Acceptance Tests 1-10 against M2ChatTaskExtractionEngine & UnifiedStudioEngine.
 */

import assert from 'node:assert/strict';
import { M2ChatTaskExtractionEngine } from '../core/builder/M2ChatTaskExtractionEngine.js';
import { UnifiedStudioEngine } from '../core/builder/UnifiedStudioEngine.js';
import type { ChatMessage } from '../core/contracts/layers.js';

function runChatRouterAcceptanceTests() {
  // Clean slate projects for deterministic isolated verification
  for (const p of UnifiedStudioEngine.getProjects()) {
    UnifiedStudioEngine.deleteProject(p.id);
  }

  const reportApp = UnifiedStudioEngine.createNewProject({
    name: 'M2 Report',
    version: '0.1.0',
    platform: 'web_pwa',
  });
  // Add an existing offline invoice export module to test duplicate avoidance (TEST 8)
  UnifiedStudioEngine.updateProject(reportApp.id, (cur) => ({
    ...cur,
    files: [
      ...cur.files,
      {
        path: 'modules/001_domain_features/csv_export.ts',
        language: 'typescript',
        category: 'module_feature',
        content: 'export function exportInvoiceCsv(rows: any[]) { return rows.join("\\n"); }',
      },
    ],
  }));

  const shopApp = UnifiedStudioEngine.createNewProject({
    name: 'Kano Shop',
    version: '1.0.0',
    platform: 'fullstack_react_node',
  });

  // Reset active project back to M2 Report for primary tests
  UnifiedStudioEngine.setActiveProjectId(reportApp.id);

  // TEST 1: User says "Okay, thank you." -> Normal conversation. No CMD. No transfer.
  const t1 = M2ChatTaskExtractionEngine.classifyConversationIntent('Okay, thank you.');
  assert.equal(t1.intent, 'CASUAL_CONVERSATION');
  assert.equal(t1.shouldTransferToDev, false);
  assert.equal(t1.shouldOfferTaskCard, false);
  assert.equal(t1.shouldExecuteImmediately, false);

  // TEST 2: User discusses a proposed feature -> Discussion / Planning only.
  const t2 = M2ChatTaskExtractionEngine.classifyConversationIntent(
    'What do you think about adding an offline sync workflow architecture for M2 Report?'
  );
  assert.ok(t2.intent === 'PLANNING' || t2.intent === 'DISCUSSION');
  assert.equal(t2.shouldTransferToDev, false);
  assert.equal(t2.shouldExecuteImmediately, false);

  // TEST 3: User approves a requirement -> Saved with USER_DECISION provenance; AI recommendation NOT promoted automatically.
  const aiRecRes = UnifiedStudioEngine.recordTrackedItem(reportApp.id, {
    text: 'AI recommends IndexedDB queue for offline storage',
    provenance: 'AI_RECOMMENDATION',
  });
  assert.ok(aiRecRes);
  assert.ok(!aiRecRes.decisions.some((d) => d.includes('IndexedDB')));

  const t3 = M2ChatTaskExtractionEngine.classifyConversationIntent(
    'Approved: use IndexedDB offline sync for M2 Report'
  );
  assert.equal(t3.intent, 'DECISION');
  assert.equal(t3.provenanceToRecord, 'USER_DECISION');
  assert.equal(t3.shouldExecuteImmediately, false);
  const updatedWithDecision = UnifiedStudioEngine.recordTrackedItem(reportApp.id, {
    text: 'Approved: use IndexedDB offline sync for M2 Report',
    provenance: t3.provenanceToRecord!,
  });
  assert.ok(
    updatedWithDecision?.trackedItems?.some(
      (i) => i.provenance === 'USER_DECISION' && i.text.includes('IndexedDB')
    )
  );

  // TEST 4: User requests a feature -> Task Package generated cleanly without casual noise.
  const chatHistory: ChatMessage[] = [
    { id: '1', role: 'user', content: 'Good morning!', timestamp: 1 },
    { id: '2', role: 'assistant', content: 'Ok Master, good morning! How can I help?', timestamp: 2 },
    {
      id: '3',
      role: 'user',
      content: 'Unrelated earlier task: change header font weight on Kano Shop dashboard',
      timestamp: 3,
    },
    { id: '4', role: 'assistant', content: 'Ok Master, noted about Kano Shop.', timestamp: 4 },
    { id: '5', role: 'user', content: 'Thank you.', timestamp: 5 },
    {
      id: '6',
      role: 'user',
      content: 'Add an offline dark-mode invoice filter button to M2 Report',
      timestamp: 6,
    },
  ];

  const t4 = M2ChatTaskExtractionEngine.classifyConversationIntent(chatHistory[5].content);
  assert.equal(t4.intent, 'FEATURE_REQUEST');
  assert.equal(t4.shouldOfferTaskCard, true);
  assert.equal(t4.shouldExecuteImmediately, false);

  const pkg4 = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: chatHistory,
    focusedContent: chatHistory[5].content,
    activeProject: UnifiedStudioEngine.getActiveProject(),
    projects: UnifiedStudioEngine.getProjects(),
  });
  assert.equal(pkg4.projectId, reportApp.id);
  assert.equal(pkg4.projectName, 'M2 Report');
  assert.ok(!pkg4.executableInstruction.includes('Good morning'));
  assert.ok(!pkg4.executableInstruction.includes('Thank you'));

  // TEST 5: User says "Send this to Development." -> Extract relevant task and route to correct project.
  const t5 = M2ChatTaskExtractionEngine.classifyConversationIntent('Send this to Development.');
  assert.equal(t5.intent, 'EXECUTION_REQUEST');
  assert.equal(t5.shouldTransferToDev, true);

  // TEST 6: User says "Execute." -> Requires confirmation in Stage 2 (never runs blindly without confirmation).
  const t6 = M2ChatTaskExtractionEngine.classifyConversationIntent('Execute.');
  assert.equal(t6.intent, 'EXECUTION_REQUEST');
  assert.equal(t6.requiresConfirmation, true);
  assert.equal(t6.shouldExecuteImmediately, false);

  // TEST 7: User says "I will continue tomorrow." -> Checkpoint saved. No execution.
  const t7 = M2ChatTaskExtractionEngine.classifyConversationIntent('I will continue tomorrow.');
  assert.equal(t7.intent, 'PAUSE_OR_RESUME');
  assert.equal(t7.pauseOrResumeAction, 'pause');
  assert.equal(t7.shouldTransferToDev, false);
  const pausedProj = UnifiedStudioEngine.savePauseCheckpoint(reportApp.id, 'Paused by user until tomorrow');
  assert.ok(pausedProj?.checkpoints[0]?.taskSummary.includes('Paused by user'));

  // TEST 8: Existing project already has requested feature -> Reuse existing implementation; do not duplicate.
  const pkg8 = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: [{ id: '8', role: 'user', content: 'Add invoice csv export to M2 Report', timestamp: 8 }],
    focusedContent: 'Add invoice csv export to M2 Report',
    activeProject: UnifiedStudioEngine.getProjectById(reportApp.id),
    projects: UnifiedStudioEngine.getProjects(),
  });
  assert.equal(pkg8.existingImplementation.reuseExisting, true);
  assert.ok(pkg8.existingImplementation.matchedFiles.includes('modules/001_domain_features/csv_export.ts'));
  assert.ok(pkg8.constraints.some((c) => /duplicate/i.test(c)));

  // TEST 9: Multiple unrelated tasks exist -> Extract only selected/relevant task (exclude Kano Shop header task).
  const pkg9 = M2ChatTaskExtractionEngine.extractTaskPackage({
    messages: chatHistory,
    focusedContent: 'Add an offline dark-mode invoice filter button to M2 Report',
    activeProject: UnifiedStudioEngine.getProjectById(reportApp.id),
    projects: UnifiedStudioEngine.getProjects(),
  });
  assert.ok(!pkg9.requirements.some((r) => r.includes('Kano Shop')));
  assert.equal(pkg9.projectId, reportApp.id);

  // TEST 10: User resumes development -> Restore correct project & verified checkpoint (strict isolation).
  const t10 = M2ChatTaskExtractionEngine.classifyConversationIntent('Resume Kano Shop project', {
    projects: UnifiedStudioEngine.getProjects(),
    activeProject: UnifiedStudioEngine.getActiveProject(),
  });
  assert.equal(t10.intent, 'PAUSE_OR_RESUME');
  assert.equal(t10.pauseOrResumeAction, 'resume');
  assert.equal(t10.matchedProjectId, shopApp.id);
  const resumed = UnifiedStudioEngine.resumeProjectCheckpoint(t10.matchedProjectId!);
  assert.equal(resumed.project?.id, shopApp.id);
  assert.ok(resumed.latestVerifiedCheckpoint?.verified);

  console.log('ALL_10_CHAT_ROUTER_ACCEPTANCE_TESTS_PASSED');
}

runChatRouterAcceptanceTests();
