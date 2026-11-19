/**
 * Verification Suite: ChatGPT-style Chat & Speech (Magana) Pipeline
 * Tests live /api/ai/tts, /api/ai/transcribe, voiceMode, regenerateAssistantMessage, and editUserMessageAndResubmit.
 */

import { bootstrapM2System } from '../core/bootstrap.js';
import { EngineRegistry } from '../core/registry/EngineRegistry.js';
import { ChatUIEngine } from '../core/engines/ChatUIEngine.js';
import { GeminiModelAdapter } from '../core/adapters/GeminiModelAdapter.js';
import { cleanTextForSpeech } from '../core/multimodal/AudioVoiceService.js';

const BASE_URL = 'http://127.0.0.1:3000';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

async function main() {
  console.log('================================================================');
  console.log(' CHATGPT-STYLE CHAT & SPEECH (MAGANA) LIVE VERIFICATION');
  console.log('================================================================\n');

  // 1. Speech text cleanup
  const dirtyMarkdown =
    '### Explanation\nHere is code:\n```ts\nconst x = 1;\n```\nVisit [docs](https://example.com) for **more details**.';
  const cleaned = cleanTextForSpeech(dirtyMarkdown);
  assert(!cleaned.includes('```') && !cleaned.includes('https://'), `cleanTextForSpeech failed: ${cleaned}`);
  assert(cleaned.includes('I have included the code snippet in the chat.'), 'Code summary missing from cleanTextForSpeech');
  console.log('✓ PASS [1] Speech text cleanup strips code fences, markdown & raw URLs');

  // 2. Live TTS (/api/ai/tts via gemini-3.8-flash-lite-tts)
  const ttsRes = await fetch(`${BASE_URL}/api/ai/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'Sannu! Yaya zan iya taimaka maka a yau?',
      voiceName: 'Kore',
    }),
  });
  const ttsJson = await ttsRes.json();
  assert(ttsRes.ok && ttsJson.success && typeof ttsJson.audioBase64 === 'string', `TTS failed: ${JSON.stringify(ttsJson)}`);
  const wavBuf = Buffer.from(ttsJson.audioBase64, 'base64');
  const riffHeader = wavBuf.subarray(0, 4).toString('ascii');
  assert(riffHeader === 'RIFF' && wavBuf.byteLength > 2000, `Invalid WAV output: header=${riffHeader}, bytes=${wavBuf.byteLength}`);
  console.log(`✓ PASS [2] Live Gemini TTS generated ${wavBuf.byteLength} bytes WAV (${ttsJson.modelId}, voice=${ttsJson.voiceName})`);

  // 3. Live Transcribe (/api/ai/transcribe via gemini-3.5-transcribe)
  const transRes = await fetch(`${BASE_URL}/api/ai/transcribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audioBase64: ttsJson.audioBase64,
      mimeType: 'audio/wav',
      languageHint: 'auto',
    }),
  });
  const transJson = await transRes.json();
  assert(transRes.ok && transJson.success && transJson.transcript.trim().length > 5, `Transcribe failed: ${JSON.stringify(transJson)}`);
  console.log(`✓ PASS [3] Live Gemini Transcribe recognized speech (${transJson.modelId}): "${transJson.transcript}"`);

  // 4. Voice Mode spoken conversation response (/api/ai/generate with voiceMode: true)
  const voiceGenRes = await fetch(`${BASE_URL}/api/ai/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Menene Artificial Intelligence a takaice?',
      voiceMode: true,
    }),
  });
  const voiceGenJson = await voiceGenRes.json();
  assert(voiceGenRes.ok && voiceGenJson.success && voiceGenJson.text.trim().length > 20, `VoiceMode generate failed: ${JSON.stringify(voiceGenJson)}`);
  assert(!voiceGenJson.text.includes('| :--- |'), 'VoiceMode response should avoid markdown tables');
  console.log(`✓ PASS [4] VoiceMode conversational Hausa answer: "${voiceGenJson.text.slice(0, 120)}..."`);

  // 5. ChatUIEngine clean start, Edit & Resubmit, and Regenerate
  await bootstrapM2System();
  const registry = EngineRegistry.getInstance();
  const aiCore = registry.getEngine<any>('ai_core');
  const geminiAdapter = aiCore?.getAdapters?.().find((a: any) => a instanceof GeminiModelAdapter) as GeminiModelAdapter | undefined;
  geminiAdapter?.setApiBaseUrl(BASE_URL);

  const chatEngine = registry.getEngine<ChatUIEngine>('chat_ui_interface')!;
  const initialHistory = chatEngine.getConversationHistory();
  assert(initialHistory.length === 0, `Expected empty initial history like ChatGPT, got ${initialHistory.length}`);
  console.log('✓ PASS [5] ChatUIEngine initializes cleanly with 0 robotic welcome messages');

  const userMsg = await chatEngine.postUserMessage('What is the capital of Kano State in Nigeria?');
  const histAfterFirst = chatEngine.getConversationHistory();
  assert(histAfterFirst.length === 2, `Expected 2 messages after first turn, got ${histAfterFirst.length}`);
  const firstAsst = histAfterFirst[1];
  assert(firstAsst.content.toLowerCase().includes('kano'), `Expected Kano in answer, got: ${firstAsst.content}`);
  console.log(`✓ PASS [6] First chat turn answered: "${firstAsst.content.slice(0, 90)}..."`);

  await chatEngine.regenerateAssistantMessage(firstAsst.id);
  const histAfterRegen = chatEngine.getConversationHistory();
  assert(histAfterRegen.length === 2, `Expected 2 messages after regenerate, got ${histAfterRegen.length}`);
  assert(histAfterRegen[1].id !== firstAsst.id, 'Regenerate should create a fresh assistant message');
  assert(histAfterRegen[1].content.toLowerCase().includes('kano'), `Expected Kano after regenerate, got: ${histAfterRegen[1].content}`);
  console.log(`✓ PASS [7] Regenerate produced fresh reply: "${histAfterRegen[1].content.slice(0, 90)}..."`);

  await chatEngine.editUserMessageAndResubmit(userMsg.id, 'What is 15 * 3?');
  const histAfterEdit = chatEngine.getConversationHistory();
  assert(histAfterEdit.length === 2, `Expected 2 messages after edit, got ${histAfterEdit.length}`);
  assert(histAfterEdit[0].content === 'What is 15 * 3?' && histAfterEdit[1].content.includes('45'), `Edit & resubmit failed: ${histAfterEdit[1].content}`);
  console.log(`✓ PASS [8] Edit & resubmit updated turn cleanly: "${histAfterEdit[1].content.trim()}"`);

  console.log('\n================================================================');
  console.log(' ALL 8/8 CHATGPT CHAT & VOICE VERIFICATION TESTS PASSED');
  console.log('================================================================');
}

main().catch((err) => {
  console.error('Verification suite failed:', err);
  process.exit(1);
});
