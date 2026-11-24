/**
 * M2 INTELLIGENCE AI — M2-INTELLIGENCE-REPAIR-RC1
 * Phase 7 Complete Verification Suite (18 Scenarios)
 */

import fs from 'node:fs';
import path from 'node:path';
import { bootstrapM2System } from '../core/bootstrap.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { AccountManager } from '../core/auth/AccountManager.js';
import { IdentityAuthManager } from '../core/security/IdentityAuthManager.js';
import { PermissionsPolicyEngine } from '../core/engines/PermissionsPolicyEngine.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';
import { CoreOrchestratorEngine } from '../core/engines/CoreOrchestratorEngine.js';
import { GeminiModelAdapter, AIProviderError } from '../core/adapters/GeminiModelAdapter.js';
import {
  NotesSearchStore,
  MAX_NOTE_CHARS,
  MAX_SEARCH_QUERY_CHARS,
  highlightPassageSegments,
} from '../core/knowledge/NotesSearchStore.js';
import { ConversationStore } from '../core/chat/ConversationStore.js';

// Lightweight localStorage polyfill for Node verification
const memoryStorage = new Map<string, string>();
if (typeof (globalThis as any).window === 'undefined') {
  (globalThis as any).window = globalThis;
}
if (typeof (globalThis as any).localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => (memoryStorage.has(k) ? memoryStorage.get(k)! : null),
    setItem: (k: string, v: string) => {
      memoryStorage.set(k, String(v));
    },
    removeItem: (k: string) => {
      memoryStorage.delete(k);
    },
    clear: () => {
      memoryStorage.clear();
    },
  };
}

interface TestOutcome {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

const outcomes: TestOutcome[] = [];
function record(id: number, name: string, passed: boolean, detail: string) {
  outcomes.push({ id, name, passed, detail });
  const icon = passed ? 'PASS' : 'FAIL';
  console.log(`[${icon}] #${id} ${name}: ${detail}`);
}

const SERVER_URL = 'http://127.0.0.1:3000';

function createSseResponse(events: Array<Record<string, unknown>>, status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(': stream-open\n\n'));
      for (const evt of events) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(evt)}\n\n`));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

function createInterruptedSseResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  let idx = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (idx === 0) {
        controller.enqueue(encoder.encode(': stream-open\n\ndata: {"status":"thinking"}\n\n'));
      }
      if (idx < chunks.length) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ chunk: chunks[idx], modelId: 'gemini-test' })}\n\n`)
        );
        idx++;
        return;
      }
      controller.error(new TypeError('network connection lost mid-stream'));
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

async function main() {
  console.log('================================================================');
  console.log(' M2-INTELLIGENCE-REPAIR-RC1 — 18-SCENARIO VERIFICATION SUITE');
  console.log('================================================================');

  await bootstrapM2System();
  const registry = EngineRegistry.getInstance();
  const orchestrator = registry.getEngine<CoreOrchestratorEngine>('core_orchestrator')!;
  const chatEngine = registry.getEngine<ChatUIEngine>('chat_ui_interface')!;
  const policyEngine = new PermissionsPolicyEngine();
  await policyEngine.initialize({} as any);

  const realFetch = globalThis.fetch;

  // Check if live local dev server is reachable on port 3000
  let serverUp = false;
  try {
    const ping = await realFetch(`${SERVER_URL}/api/ai/status`);
    serverUp = ping.ok;
  } catch {
    serverUp = false;
  }

  // -------------------------------------------------------------------------
  // #1. Normal AI text response (GeminiModelAdapter + live endpoint or mock SSE)
  // -------------------------------------------------------------------------
  try {
    const adapter = new GeminiModelAdapter();
    let liveDetail = '';
    if (serverUp) {
      const statusRes = await realFetch(`${SERVER_URL}/api/ai/status`);
      const statusJson = (await statusRes.json()) as { geminiConfigured?: boolean };
      if (statusJson.geminiConfigured) {
        const genRes = await realFetch(`${SERVER_URL}/api/ai/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: 'Reply concisely with the word READY.', thinkHarder: false }),
        });
        const genJson = (await genRes.json()) as { success?: boolean; text?: string; code?: string };
        if (genRes.ok && genJson.success && genJson.text?.trim()) {
          liveDetail = `Live Gemini HTTP 200 response (${genJson.text.trim().slice(0, 50)})`;
        } else {
          liveDetail = `Live server answered HTTP ${genRes.status} (${genJson.code || 'notice'})`;
        }
      }
    }

    // Always validate adapter SSE assembly end-to-end
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url.includes('/api/ai/stream')) {
        return createSseResponse([
          { status: 'thinking', modelId: 'gemini-3-flash-preview' },
          { chunk: 'Hello! ', modelId: 'gemini-3-flash-preview' },
          { chunk: 'M2 Intelligence is ready.', modelId: 'gemini-3-flash-preview' },
          { done: true, modelId: 'gemini-3-flash-preview' },
        ]);
      }
      return realFetch(input);
    };
    const streamedPieces: string[] = [];
    const res = await adapter.executeInference({
      prompt: 'Hello',
      history: [],
      onStreamChunk: (c) => {
        if (c.text) streamedPieces.push(c.text);
      },
    });
    globalThis.fetch = realFetch;
    const passed =
      res.text === 'Hello! M2 Intelligence is ready.' && streamedPieces.length >= 2;
    record(1, 'Normal AI text response', passed, `${liveDetail ? liveDetail + '; ' : ''}SSE chunks=${streamedPieces.length}`);
  } catch (err: any) {
    globalThis.fetch = realFetch;
    record(1, 'Normal AI text response', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #2. Fast response initiation (stage overhead & concurrent agent/neural prep)
  // -------------------------------------------------------------------------
  try {
    const adapter = new GeminiModelAdapter();
    globalThis.fetch = async (input) => {
      if (String(input).includes('/api/ai/stream')) {
        return createSseResponse([
          { status: 'thinking' },
          { chunk: 'Immediate start.' },
          { done: true },
        ]);
      }
      return realFetch(input);
    };
    let liveStreamInitMs = -1;
    if (serverUp) {
      const t0 = Date.now();
      const sRes = await realFetch(`${SERVER_URL}/api/ai/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Say ok', thinkHarder: false }),
      });
      const reader = sRes.body?.getReader();
      if (reader) {
        await reader.read();
        liveStreamInitMs = Date.now() - t0;
        await reader.cancel().catch(() => {});
      }
    }

    // Measure orchestrator with Gemini adapter stubbed on AI Core
    const tStart = Date.now();
    const res = await adapter.executeInference({
      prompt: 'Quick check',
      history: [],
      onStreamChunk: () => {},
    });
    const elapsed = Date.now() - tStart;
    globalThis.fetch = realFetch;

    const coordSource = fs.readFileSync(
      path.resolve('src/core/orchestration/PipelineStageCoordinator.ts'),
      'utf8'
    );
    const hasConcurrentStages = coordSource.includes('Promise.all') && !coordSource.includes('await multimodal.processMultimodalInput');
    const passed =
      res.text.includes('Immediate start.') &&
      hasConcurrentStages &&
      (liveStreamInitMs === -1 || liveStreamInitMs < 1500);
    record(
      2,
      'Fast response initiation',
      passed,
      `Concurrent neural/agent prep=${hasConcurrentStages}, adapterMs=${elapsed}, liveTTFB=${liveStreamInitMs}ms`
    );
  } catch (err: any) {
    globalThis.fetch = realFetch;
    record(2, 'Fast response initiation', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #3. Long conversation (30 turns preserved cleanly)
  // -------------------------------------------------------------------------
  try {
    const convStore = ConversationStore.getInstance();
    const conv = convStore.createConversation('Long Chat Benchmark');
    const longMsgs = Array.from({ length: 30 }, (_, idx) => ({
      id: `long-m-${idx}`,
      role: (idx % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      content: `Turn ${idx + 1}: Discussing clinical immunization and Excel VLOOKUP formulas.`,
      timestamp: Date.now() + idx,
    }));
    convStore.updateActiveMessages(longMsgs);
    (chatEngine as any).loadConversation(longMsgs);
    const loaded = chatEngine.getConversationHistory();
    const passed =
      loaded.length === 30 &&
      loaded[0].content.includes('Turn 1:') &&
      loaded[29].content.includes('Turn 30:') &&
      convStore.getActiveConversation().messages.length === 30;
    record(3, 'Long conversation', passed, `Preserved ${loaded.length}/30 turns in engine & store`);
  } catch (err: any) {
    record(3, 'Long conversation', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #4. Streaming interruption (preserves partial text cleanly)
  // -------------------------------------------------------------------------
  try {
    globalThis.fetch = async (input) => {
      if (String(input).includes('/api/ai/stream')) {
        return createInterruptedSseResponse([
          'First partial paragraph preserved.\n\n',
          'Second partial line',
        ]);
      }
      return createSseResponse([]);
    };

    const testChat = new ChatUIEngine();
    await testChat.initialize({
      getEngine: (id: any) => registry.getEngine(id),
      emitEvent: () => {},
      environment: 'test',
      log: () => {},
    } as any);
    await testChat.clearConversation();
    await testChat.postUserMessage('Explain cellular respiration in detail');
    const hist = testChat.getConversationHistory();
    const assistant = hist.filter((m) => m.role === 'assistant').pop();
    globalThis.fetch = realFetch;

    const passed = Boolean(
      assistant &&
        assistant.content.includes('First partial paragraph preserved.') &&
        assistant.content.includes('Second partial line') &&
        !assistant.content.startsWith('Error:') &&
        assistant.metadata?.interrupted === true &&
        assistant.metadata?.partialPreserved === true &&
        assistant.metadata?.isError === false &&
        assistant.metadata?.retryable === true
    );
    record(
      4,
      'Streaming interruption',
      passed,
      `Partial preserved=${Boolean(assistant?.metadata?.partialPreserved)}, interrupted=${Boolean(assistant?.metadata?.interrupted)}, text="${assistant?.content.slice(0, 60)}..."`
    );
  } catch (err: any) {
    globalThis.fetch = realFetch;
    record(4, 'Streaming interruption', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #5. Network disconnection & bounded recovery
  // -------------------------------------------------------------------------
  try {
    const adapter = new GeminiModelAdapter();
    let callCount = 0;
    globalThis.fetch = async (input) => {
      if (String(input).includes('/api/ai/stream')) {
        callCount++;
        if (callCount === 1) {
          throw new TypeError('Failed to fetch');
        }
        return createSseResponse([
          { chunk: 'Recovered cleanly after transient drop.' },
          { done: true },
        ]);
      }
      return realFetch(input);
    };
    const res = await adapter.executeInference({
      prompt: 'Test network recovery',
      history: [],
      onStreamChunk: () => {},
    });
    globalThis.fetch = realFetch;
    const passed = callCount === 2 && res.text === 'Recovered cleanly after transient drop.';
    record(5, 'Network disconnection & recovery', passed, `Recovered on attempt=${callCount}`);
  } catch (err: any) {
    globalThis.fetch = realFetch;
    record(5, 'Network disconnection & recovery', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #6. Guest AI access
  // -------------------------------------------------------------------------
  try {
    const identityMgr = IdentityAuthManager.getInstance();
    identityMgr.logout();
    const defaultSession = identityMgr.getCurrentSession();
    const acc = AccountManager.getInstance().continueAsGuest();
    const evalAi = policyEngine.evaluate('EXECUTE', 'ai_core', { role: 'guest' });
    const evalMem = policyEngine.evaluate('EXECUTE', 'memory_engine', { role: 'guest' });
    const evalMm = policyEngine.evaluate('EXECUTE', 'multimodal:pipeline', { role: 'guest' });
    const evalOrch = policyEngine.evaluate('execute_orchestrated_task', 'ai_core', { role: 'guest' });
    const passed =
      defaultSession === null &&
      acc.provider === 'guest' &&
      acc.tier === 'Free' &&
      evalAi.permitted &&
      evalMem.permitted &&
      evalMm.permitted &&
      evalOrch.permitted;
    record(
      6,
      'Guest AI access',
      passed,
      `defaultSession=${defaultSession}, guest ai_core=${evalAi.permitted}, memory=${evalMem.permitted}, multimodal=${evalMm.permitted}`
    );
  } catch (err: any) {
    record(6, 'Guest AI access', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #7. Authenticated AI access
  // -------------------------------------------------------------------------
  try {
    const accMgr = AccountManager.getInstance();
    const otp = accMgr.requestEmailOtp('rc1-user@example.com');
    const verified = await accMgr.verifyEmailOtp('rc1-user@example.com', otp.testCode || '');
    const evalAuth = policyEngine.evaluate('EXECUTE', 'ai_core', { role: verified.profile?.role || 'authenticated' });
    const restoredGuest = accMgr.continueAsGuest();
    const passed =
      Boolean(otp.success && verified.success && verified.profile?.provider === 'email' && evalAuth.permitted) &&
      restoredGuest.provider === 'guest';
    record(7, 'Authenticated AI access', passed, `OTP email verified=${verified.success}, role=${verified.profile?.role}`);
  } catch (err: any) {
    record(7, 'Authenticated AI access', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #8. API timeout handling (bounded retry + structured AI_TIMEOUT error)
  // -------------------------------------------------------------------------
  try {
    const adapter = new GeminiModelAdapter();
    let attempts = 0;
    globalThis.fetch = async (input) => {
      if (String(input).includes('/api/ai/stream')) {
        attempts++;
        const err = new Error('The operation was aborted due to timeout');
        err.name = 'AbortError';
        throw err;
      }
      return realFetch(input);
    };
    let capturedErr: AIProviderError | null = null;
    try {
      await adapter.executeInference({
        prompt: 'Timeout test',
        history: [],
        onStreamChunk: () => {},
      });
    } catch (e: any) {
      capturedErr = e;
    }
    globalThis.fetch = realFetch;
    const passed =
      attempts === 3 &&
      capturedErr instanceof AIProviderError &&
      capturedErr.code === 'AI_TIMEOUT' &&
      capturedErr.statusCode === 504;
    record(8, 'API timeout handling', passed, `Attempts=${attempts} (max 3), code=${capturedErr?.code}`);
  } catch (err: any) {
    globalThis.fetch = realFetch;
    record(8, 'API timeout handling', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #9. Clipboard paste preservation & unobstructed composer input
  // -------------------------------------------------------------------------
  try {
    const chatUiSource = fs.readFileSync(path.resolve('src/components/ChatInterface.tsx'), 'utf8');
    const notesUiSource = fs.readFileSync(path.resolve('src/components/NotesSearchDrawer.tsx'), 'utf8');
    const textareaMatch = chatUiSource.match(/<textarea[\s\S]*?id="input-chat-prompt"[\s\S]*?\/>/);
    const textareaEnabledDuringProcessing = Boolean(
      textareaMatch &&
        textareaMatch[0].includes('disabled={isTranscribing}') &&
        !textareaMatch[0].includes('disabled={isProcessing || isTranscribing}')
    );
    const pasteNotPrevented =
      chatUiSource.includes('onPaste={handleComposerPaste}') &&
      chatUiSource.includes('// Never preventDefault');
    const noteStore = NotesSearchStore.getInstance();
    const multiParagraphClip = 'Paragraph 1: Line A\n\nParagraph 2: Line B\tTabbed\n   Indented line';
    const saved = noteStore.saveNote({ title: 'Clipboard Format Check', content: multiParagraphClip });
    const passed =
      textareaEnabledDuringProcessing &&
      pasteNotPrevented &&
      notesUiSource.includes('select-text') &&
      Boolean(saved.success && saved.note?.content === multiParagraphClip);
    record(9, 'Clipboard paste', passed, `Unblocked composer=${textareaEnabledDuringProcessing}, newlines preserved=${saved.note?.content === multiParagraphClip}`);
  } catch (err: any) {
    record(9, 'Clipboard paste', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #10. Long note paste & explicit processing limit feedback
  // -------------------------------------------------------------------------
  try {
    const noteStore = NotesSearchStore.getInstance();
    const longValid = ('Section paragraph discussing Excel SUMIFS and pediatric immunization.\n\n').repeat(320);
    const validRes = noteStore.saveNote({ title: 'Long Valid Note', content: longValid });
    const tooLong = 'A'.repeat(MAX_NOTE_CHARS + 500);
    const overLimitRes = noteStore.saveNote({ title: 'Oversized Note', content: tooLong });
    const overSearchRes = await noteStore.searchUniversal({
      query: 'B'.repeat(MAX_SEARCH_QUERY_CHARS + 50),
    });

    const passed =
      Boolean(validRes.success && validRes.note?.content.length === longValid.length) &&
      !overLimitRes.success &&
      Boolean(overLimitRes.exceedsLimit && /exceed/i.test(overLimitRes.limitNotice || '')) &&
      overSearchRes.exceedsLimit &&
      Boolean(/exceed/i.test(overSearchRes.limitNotice || ''));
    record(
      10,
      'Long note paste & limits',
      passed,
      `23k note saved untouched=${validRes.success}; >80k flagged without silent truncation=${Boolean(overLimitRes.exceedsLimit)}`
    );
  } catch (err: any) {
    record(10, 'Long note paste & limits', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #11. Unicode and multilingual text
  // -------------------------------------------------------------------------
  try {
    const noteStore = NotesSearchStore.getInstance();
    const unicodeNote =
      "Barka da zuwa M2: ɓarawo, ɗaki, ƙofa, ƴanci — rigakafi ga jarirai.\n\nالسلام عليكم ورحمة الله — 📊 Excel VLOOKUP & XLOOKUP.";
    const saved = noteStore.saveNote({ title: 'Multilingual Unicode Note', content: unicodeNote });
    const searchHausa = await noteStore.searchUniversal({
      query: 'ƙofa rigakafi',
      includeKnowledgeDocs: false,
      recordHistory: false,
    });
    const searchArabic = await noteStore.searchUniversal({
      query: 'السلام عليكم',
      includeKnowledgeDocs: false,
      recordHistory: false,
    });
    const segments = highlightPassageSegments(unicodeNote, ['ƙofa'], 'ƙofa');
    const hasMatchSeg = segments.some((s) => s.match && s.text.includes('ƙofa'));

    const passed =
      Boolean(saved.success && saved.note?.content.includes('ɓarawo') && saved.note?.content.includes('السلام عليكم')) &&
      searchHausa.results.length > 0 &&
      searchArabic.results.length > 0 &&
      hasMatchSeg;
    record(
      11,
      'Unicode & multilingual text',
      passed,
      `Hausa hits=${searchHausa.results.length}, Arabic hits=${searchArabic.results.length}, highlightSeg=${hasMatchSeg}`
    );
  } catch (err: any) {
    record(11, 'Unicode & multilingual text', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #12. Search pasted notes directly
  // -------------------------------------------------------------------------
  try {
    const noteStore = NotesSearchStore.getInstance();
    const draftPasted =
      'Quarterly Budget Spreadsheet Notes\n\nUse =XLOOKUP(A2, Sheet2!A:A, Sheet2!C:C) for dynamic lookup.\n\nMaternal PMTCT checklist requires early infant HIV PCR at 6 weeks.';
    const res = await noteStore.searchUniversal({
      query: 'XLOOKUP dynamic lookup',
      pastedNoteText: draftPasted,
      includeKnowledgeDocs: false,
      recordHistory: true,
    });
    const pastedHit = res.results.find((r) => r.sourceType === 'pasted_note');
    const passed =
      Boolean(pastedHit && pastedHit.passages.length > 0 && pastedHit.score > 0.3);
    record(12, 'Search pasted notes', passed, `Pasted hit score=${pastedHit?.score}, passages=${pastedHit?.passages.length}`);
  } catch (err: any) {
    record(12, 'Search pasted notes', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #13. Search saved notes & history preservation
  // -------------------------------------------------------------------------
  try {
    const noteStore = NotesSearchStore.getInstance();
    noteStore.saveNote({
      title: 'Immunization Schedule Summary',
      content: 'BCG and OPV-0 are administered at birth, followed by Pentavalent 1 at 6 weeks.',
    });
    const res = await noteStore.searchUniversal({
      query: 'Pentavalent 6 weeks',
      includeKnowledgeDocs: true,
      recordHistory: true,
    });
    const savedHit = res.results.find((r) => r.sourceType === 'saved_note');
    const hist = noteStore.getSearchHistory();
    const passed =
      Boolean(savedHit && savedHit.passages.length > 0) &&
      hist.includes('Pentavalent 6 weeks');
    record(13, 'Search saved notes', passed, `Saved hits=${res.results.length}, historyCount=${hist.length}`);
  } catch (err: any) {
    record(13, 'Search saved notes', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #14. Send selected notes / passages to AI
  // -------------------------------------------------------------------------
  try {
    globalThis.fetch = async (input) => {
      if (String(input).includes('/api/ai/stream')) {
        return createSseResponse([
          { chunk: 'Summary of selected note passage received.' },
          { done: true },
        ]);
      }
      return realFetch(input);
    };
    const testChat = new ChatUIEngine();
    await testChat.initialize({
      getEngine: (id: any) => registry.getEngine(id),
      emitEvent: () => {},
      environment: 'test',
      log: () => {},
    } as any);
    await testChat.clearConversation();
    await testChat.postUserMessage(
      'Regarding "Immunization Schedule Summary" (Saved Note):\n\nBCG and OPV-0 are administered at birth.'
    );
    const msgs = testChat.getConversationHistory();
    const assistant = msgs.filter((m) => m.role === 'assistant').pop();
    globalThis.fetch = realFetch;

    const drawerSource = fs.readFileSync(path.resolve('src/components/NotesSearchDrawer.tsx'), 'utf8');
    const chatSource = fs.readFileSync(path.resolve('src/components/ChatInterface.tsx'), 'utf8');
    const passed =
      Boolean(assistant?.content.includes('Summary of selected note passage')) &&
      drawerSource.includes('onSendToAI(payloadText') &&
      chatSource.includes('onSendToAI={(text) => {');
    record(14, 'Send selected notes to AI', passed, `Sent passage & received assistant reply`);
  } catch (err: any) {
    globalThis.fetch = realFetch;
    record(14, 'Send selected notes to AI', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #15. Conversation restoration (tombstones + pins + partial preservation)
  // -------------------------------------------------------------------------
  try {
    const store = ConversationStore.getInstance();
    const pinnedConv = store.createConversation('Pinned Clinical Chat');
    store.setPinned(pinnedConv.id, true);
    store.updateActiveMessages([
      { id: 'u1', role: 'user', content: 'Keep this message', timestamp: Date.now() },
      { id: 'a1', role: 'assistant', content: 'Preserved reply', timestamp: Date.now() + 1 },
    ]);
    const deletedConv = store.createConversation('Deleted Temp Chat');
    store.deleteConversation(deletedConv.id);
    const deletedMap = store.getDeletedIds();
    const isTombstoned = Number(deletedMap[deletedConv.id]) > 0;
    const rawSaved = localStorage.getItem('m2_conversations_v1') || '';
    const rawTomb = localStorage.getItem('m2_deleted_conversations_v1') || '';
    const pinnedStillPinned =
      store.getAllConversations().find((c) => c.id === pinnedConv.id)?.pinned === true;
    const deletedStillGone =
      store.getAllConversations().find((c) => c.id === deletedConv.id) === undefined;
    const passed =
      isTombstoned &&
      pinnedStillPinned &&
      deletedStillGone &&
      rawSaved.includes('Preserved reply') &&
      rawTomb.includes(deletedConv.id);
    record(
      15,
      'Conversation restoration & tombstones',
      passed,
      `Pinned=${pinnedStillPinned}, DeletedTombstoned=${isTombstoned && deletedStillGone}`
    );
  } catch (err: any) {
    record(15, 'Conversation restoration & tombstones', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #16. Duplicate request prevention
  // -------------------------------------------------------------------------
  try {
    const chatUiSource = fs.readFileSync(path.resolve('src/components/ChatInterface.tsx'), 'utf8');
    const guardsSendPrompt = chatUiSource.includes('(!promptText.trim() && attachmentsToSend.length === 0) || isProcessingRef.current');
    const guardsHandleSend = chatUiSource.includes('(!input.trim() && stagedAttachments.length === 0) || isProcessingRef.current');
    const guardsRegen = chatUiSource.includes('const handleRegenerateMessage') && chatUiSource.includes('if (isProcessingRef.current) return;');
    const resetsOnCancel =
      chatUiSource.includes('const handleCancelProcessing') &&
      chatUiSource.includes('abortController.abort();\n      isProcessingRef.current = false;');
    const passed = guardsSendPrompt && guardsHandleSend && guardsRegen && resetsOnCancel;
    record(16, 'Duplicate request prevention', passed, `Sync ref guards active on send/regen/edit + cancel reset=${passed}`);
  } catch (err: any) {
    record(16, 'Duplicate request prevention', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #17. Mobile responsiveness & UI accessibility checks
  // -------------------------------------------------------------------------
  try {
    const drawerSrc = fs.readFileSync(path.resolve('src/components/NavigationDrawer.tsx'), 'utf8');
    const notesSrc = fs.readFileSync(path.resolve('src/components/NotesSearchDrawer.tsx'), 'utf8');
    const headerSrc = fs.readFileSync(path.resolve('src/components/Header.tsx'), 'utf8');
    const chatSrc = fs.readFileSync(path.resolve('src/components/ChatInterface.tsx'), 'utf8');
    const passed =
      drawerSrc.includes('w-[88vw]') &&
      notesSrc.includes('grid-cols-3') &&
      notesSrc.includes('md:grid-cols-12') &&
      headerSrc.includes('min-h-[34px]') &&
      chatSrc.includes('sm:px-6');
    record(17, 'Mobile responsiveness', passed, `Responsive drawer, 3-pane mobile notes switcher, adaptive paddings verified`);
  } catch (err: any) {
    record(17, 'Mobile responsiveness', false, err?.message || String(err));
  }

  // -------------------------------------------------------------------------
  // #18. Backend permission enforcement (policy + live HTTP route barriers)
  // -------------------------------------------------------------------------
  try {
    const adminDenied = !policyEngine.evaluateHardened('ADMIN', 'system_root_config', 'guest').permitted;
    const deleteDenied = !policyEngine.evaluateHardened('DELETE', 'system_database', 'guest').permitted;
    const deployDenied = !policyEngine.evaluateHardened('DEPLOY', 'core_firmware_upgrade', 'guest').permitted;
    const installDenied = !policyEngine.evaluateHardened('INSTALL', 'package_installer', 'guest').permitted;

    let liveStatus = 'server offline';
    let liveProtectedEnforced = true;
    if (serverUp) {
      const secRes = await realFetch(`${SERVER_URL}/api/security/status`);
      const auditRes = await realFetch(`${SERVER_URL}/api/master/audit`);
      const rotateRes = await realFetch(`${SERVER_URL}/api/master/rotate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPasscode: '0000', newPasscode: '123456' }),
      });
      const rollbackRes = await realFetch(`${SERVER_URL}/api/autonomy/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId: 'test' }),
      });
      const secBody = await secRes.text();
      const leaksKey = secBody.includes('AIza') || secBody.includes('GEMINI_API_KEY=');
      liveProtectedEnforced =
        secRes.ok &&
        !leaksKey &&
        (auditRes.status === 401 || auditRes.status === 403) &&
        (rotateRes.status === 401 || rotateRes.status === 403) &&
        (rollbackRes.status === 401 || rollbackRes.status === 403);
      liveStatus = `sec=${secRes.status}, audit=${auditRes.status}, rotate=${rotateRes.status}, rollback=${rollbackRes.status}`;
    }

    const passed = adminDenied && deleteDenied && deployDenied && installDenied && liveProtectedEnforced;
    record(18, 'Backend permission enforcement', passed, `RBAC barriers hold (${liveStatus})`);
  } catch (err: any) {
    record(18, 'Backend permission enforcement', false, err?.message || String(err));
  }

  console.log('================================================================');
  const passedCount = outcomes.filter((o) => o.passed).length;
  console.log(`RC1 VERIFICATION SUMMARY: ${passedCount}/${outcomes.length} PASSED`);
  console.log('================================================================');

  if (passedCount !== outcomes.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('RC1 verification fatal error:', err);
  process.exit(1);
});
