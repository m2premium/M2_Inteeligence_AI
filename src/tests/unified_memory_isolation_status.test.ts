import assert from 'node:assert/strict';

// Minimal in-memory localStorage mock for Node test execution
const memStorage = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => (memStorage.has(k) ? memStorage.get(k)! : null),
  setItem: (k: string, v: string) => {
    memStorage.set(k, String(v));
  },
  removeItem: (k: string) => {
    memStorage.delete(k);
  },
  clear: () => {
    memStorage.clear();
  },
  key: (i: number) => Array.from(memStorage.keys())[i] ?? null,
  get length() {
    return memStorage.size;
  },
};

import { ConversationStore, DEV_ENVIRONMENT_CONV_ID } from '../core/chat/ConversationStore.js';
import { buildSharedChatMemoryContext } from '../core/chat/SharedChatMemory.js';
import { CmdActionStatusStore } from '../core/chat/CmdActionStatusStore.js';
import { DevEnvironmentBus } from '../core/builder/DevEnvironmentBus.js';
import { M2ChatTaskExtractionEngine } from '../core/builder/M2ChatTaskExtractionEngine.js';
import { shouldRunAgenticToolLoop } from '../../server/agenticToolFramework.js';
import { shouldEnableWebGrounding } from '../../server/continuousIntelligence.js';

// 1. Account isolation & forever auto-save
const store = ConversationStore.getInstance();
store.switchAccount('alpha@example.com');
const chatA = store.createConversation('Payment Ledger Setup');
store.updateActiveMessages([
  {
    id: 'm1',
    role: 'user',
    content: 'Please design the Payment Ledger Setup with automatic receipts.',
    timestamp: Date.now() - 2000,
  },
  {
    id: 'm2',
    role: 'assistant',
    content: 'Ok Master! Here is the plan.\n\n```m2cmd\nPayment Ledger Core\nVersion: v1.0.0\n\n1. Create ledger table.\n```',
    timestamp: Date.now() - 1000,
  },
]);
const chatSecretId = chatA.id;
const chatB = store.createConversation('New Chart B');

// Shared memory from Chart B must include Chart A's heading, summary, and CMD title
const memB = buildSharedChatMemoryContext({
  conversations: store.getAllConversations(),
  currentChatId: chatB.id,
  prompt: 'Give me a summary of Payment Ledger Setup so we can continue without duplicate work',
});
assert.ok(memB.includes('Payment Ledger Setup'), 'Shared memory should include Chart A title');
assert.ok(memB.includes('Payment Ledger Core'), 'Shared memory should include Chart A CMD title');
assert.ok(memB.includes('MATCHED PRIOR CHAT CONTEXT'), 'Shared memory should attach matched prior chat context');

// Deleting Chart A must remove it from shared memory immediately
store.deleteConversation(chatSecretId);
const memAfterDelete = buildSharedChatMemoryContext({
  conversations: store.getAllConversations(),
  currentChatId: chatB.id,
  prompt: 'Payment Ledger Setup',
});
assert.ok(!memAfterDelete.includes('Payment Ledger Setup'), 'Deleted chat must be excluded from shared memory');

// Re-create a private chat on Account A, then switch to Account B
const privA = store.createConversation('Alpha Private Secret');
store.updateActiveMessages([
  { id: 'pa1', role: 'user', content: 'Top secret API architecture for Alpha only', timestamp: Date.now() },
]);

store.switchAccount('beta@example.com');
const betaTitles = store.getAllConversations().map((c) => c.title);
assert.ok(!betaTitles.includes('Alpha Private Secret'), 'Account B must NEVER see Account A private chat');
assert.ok(!betaTitles.includes('New Chart B'), 'Account B must NEVER see Account A Chart B');

// Switch back to Account A and confirm forever persistence
store.switchAccount('alpha@example.com');
const alphaTitlesAgain = store.getAllConversations().map((c) => c.title);
assert.ok(alphaTitlesAgain.includes('Alpha Private Secret'), 'Account A chats must persist forever after switching back');
assert.ok(alphaTitlesAgain.includes('New Chart B'), 'Account A Chart B must persist forever after switching back');

// Ensure DEV_ENVIRONMENT_CONV_ID always exists
assert.ok(store.getAllConversations().some((c) => c.id === DEV_ENVIRONMENT_CONV_ID));

// 2. Persistent CMD / Module action status colors (isolated per account)
CmdActionStatusStore.switchAccount('alpha@example.com');
const sampleCmd = 'M2-CMD-001\nBuild login popover';
assert.equal(CmdActionStatusStore.getStatus('cmd', sampleCmd).status, 'pending');
CmdActionStatusStore.markCopied('cmd', sampleCmd, { title: 'Login Popover' });
assert.equal(CmdActionStatusStore.getStatus('cmd', sampleCmd).status, 'copied');
CmdActionStatusStore.markSentToDev('cmd', sampleCmd, { title: 'Login Popover' });
assert.equal(CmdActionStatusStore.getStatus('cmd', sampleCmd).status, 'sent');

// Account B must not inherit Account A's copied/sent state
CmdActionStatusStore.switchAccount('beta@example.com');
assert.equal(CmdActionStatusStore.getStatus('cmd', sampleCmd).status, 'pending');

// Account A keeps it forever
CmdActionStatusStore.switchAccount('alpha@example.com');
assert.equal(CmdActionStatusStore.getStatus('cmd', sampleCmd).status, 'sent');

// 3. Reply speed gates: routine chat & cross-chat memory bypass slow multi-hop / search loops
assert.equal(
  shouldRunAgenticToolLoop({
    prompt: 'What did we discuss in Chart A about Payment Ledger Setup?',
    activePlugins: ['agentic_tools', 'web_search'],
  }),
  false,
  'Cross-chat memory recall must go straight to fast SSE streaming'
);
assert.equal(
  shouldEnableWebGrounding(
    'Give me summary of Chart A so we continue without duplicate work',
    true,
    false
  ),
  false,
  'Cross-chat continuation must skip web grounding latency'
);

// 4. DevEnvironmentBus must not attach false duplicateWarning on pushTaskPackage
DevEnvironmentBus.resetForTests();

const pkg = M2ChatTaskExtractionEngine.extractTaskPackage({
  messages: [
    { id: 'u1', role: 'user', content: 'Build Feature X', timestamp: Date.now() },
  ],
  focusedContent: 'Build Feature X\n1. Add component.\n2. Wire handler.',
  titleHint: 'Build Feature X',
  explicitLanguage: 'cmd',
  activeProject: null,
  projects: [],
});

const pushRes = DevEnvironmentBus.pushTaskPackage({
  sourceChatId: privA.id,
  sourceChatTitle: privA.title,
  taskPackage: pkg,
});
assert.equal(pushRes.duplicateWarning, undefined, 'pushTaskPackage must not emit false duplicate warnings');

console.log('ALL UNIFIED MEMORY, ACCOUNT ISOLATION, ACTION STATUS, SPEED, AND DEV ENV CHECKS PASSED');
