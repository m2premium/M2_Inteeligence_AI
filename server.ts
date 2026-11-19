/**
 * M2 Intelligence AI - Full-Stack Express Server with Vite Middleware
 * Powers:
 * - Automatic multi-device chat history synchronization by email
 * - REST API endpoints: /api/sync/pull, /api/sync/push, /api/sync/status
 * - Seamless Vite dev server integration via vite.middlewares on Port 3000
 */

import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createChildTrackingRouter } from './server/childTrackingApi.js';

const app = express();
const PORT = 3000;
const SYNC_DIR = path.resolve(process.cwd(), 'data/cloud_sync');

// Shared server-side Gemini client for frontier AI generation
let geminiClient: GoogleGenAI | null = null;
let geminiBetaClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: apiKey.trim(),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

function getGeminiBetaClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  if (!geminiBetaClient) {
    geminiBetaClient = new GoogleGenAI({
      apiKey: apiKey.trim(),
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiBetaClient;
}

// Ensure sync storage directory exists
if (!fs.existsSync(SYNC_DIR)) {
  fs.mkdirSync(SYNC_DIR, { recursive: true });
}

// Support large conversation histories with rich multimodal metadata
app.use(express.json({ limit: '35mb' }));

/**
 * Computes a secure one-way hash for the email address to avoid file path collisions.
 */
function getEmailKey(email: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

// ============================================================================
// Automatic Multi-Device Chat History Cloud Sync API Endpoints
// ============================================================================

/**
 * GET /api/sync/pull?email=<user@example.com>
 * Pulls all conversations stored in the cloud for this email when logging in on any device.
 */
app.get('/api/sync/pull', (req, res) => {
  const email = ((req.query.email as string) || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, error: 'A valid email parameter is required.' });
  }

  const key = getEmailKey(email);
  const filePath = path.join(SYNC_DIR, `${key}.json`);

  if (!fs.existsSync(filePath)) {
    return res.json({
      success: true,
      exists: false,
      conversations: [],
      lastSyncedAt: null,
      message: 'No previous cloud history found for this email. Fresh session started.',
    });
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw);
    return res.json({
      success: true,
      exists: true,
      conversations: data.conversations || [],
      lastSyncedAt: data.lastSyncedAt || Date.now(),
      email,
    });
  } catch (err) {
    console.error('[Cloud Sync Pull Error]', err);
    return res.status(500).json({ success: false, error: 'Failed to read cloud sync history.' });
  }
});

/**
 * POST /api/sync/push
 * Uploads, merges, and backs up conversation history for the signed-in email.
 */
app.post('/api/sync/push', (req, res) => {
  const { email, conversations } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes('@') || !Array.isArray(conversations)) {
    return res.status(400).json({
      success: false,
      error: 'Valid email and conversations array required for cloud sync.',
    });
  }

  const key = getEmailKey(cleanEmail);
  const filePath = path.join(SYNC_DIR, `${key}.json`);

  try {
    let existingConversations: any[] = [];
    if (fs.existsSync(filePath)) {
      try {
        const existing = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        existingConversations = existing.conversations || [];
      } catch (e) {
        console.warn('[Cloud Sync Read Warning] Corrupted existing cache, recreating:', e);
      }
    }

    // Bi-directional merging: combine server-side history with incoming client history
    const convMap = new Map<string, any>();
    for (const c of existingConversations) {
      if (c && c.id) convMap.set(c.id, c);
    }

    for (const c of conversations) {
      if (!c || !c.id) continue;
      const prev = convMap.get(c.id);
      if (!prev) {
        convMap.set(c.id, c);
      } else {
        // Merge messages by unique message ID
        const msgMap = new Map<string, any>();
        for (const m of prev.messages || []) {
          if (m && m.id) msgMap.set(m.id, m);
        }
        for (const m of c.messages || []) {
          if (m && m.id) msgMap.set(m.id, m);
        }

        const mergedMessages = Array.from(msgMap.values()).sort(
          (a: any, b: any) => (a.timestamp || 0) - (b.timestamp || 0)
        );

        convMap.set(c.id, {
          ...prev,
          ...c,
          updatedAt: Math.max(prev.updatedAt || 0, c.updatedAt || 0),
          pinned: c.pinned !== undefined ? c.pinned : prev.pinned,
          archived: c.archived !== undefined ? c.archived : prev.archived,
          messages: mergedMessages,
        });
      }
    }

    const mergedList = Array.from(convMap.values()).sort(
      (a: any, b: any) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );

    const payload = {
      email: cleanEmail,
      lastSyncedAt: Date.now(),
      conversations: mergedList,
    };

    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8');

    return res.json({
      success: true,
      count: mergedList.length,
      lastSyncedAt: payload.lastSyncedAt,
    });
  } catch (err) {
    console.error('[Cloud Sync Push Error]', err);
    return res.status(500).json({ success: false, error: 'Failed to write cloud sync payload.' });
  }
});

/**
 * GET /api/sync/status?email=<user@example.com>
 * Quick metadata endpoint to check cloud sync revision status without transferring full payloads.
 */
app.get('/api/sync/status', (req, res) => {
  const email = ((req.query.email as string) || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, error: 'Valid email required' });
  }

  const key = getEmailKey(email);
  const filePath = path.join(SYNC_DIR, `${key}.json`);

  if (!fs.existsSync(filePath)) {
    return res.json({ exists: false, count: 0, lastSyncedAt: null });
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw);
    return res.json({
      exists: true,
      count: (data.conversations || []).length,
      lastSyncedAt: data.lastSyncedAt || null,
    });
  } catch {
    return res.json({ exists: false, count: 0, lastSyncedAt: null });
  }
});

// ============================================================================
// M2 Master Centralized Child Tracking API (/api/tracking)
// ============================================================================
app.use('/api/tracking', createChildTrackingRouter());

// ============================================================================
// Frontier AI Inference Proxy (Google Gemini via @google/genai)
// ============================================================================

const PRIMARY_AI_MODEL = 'gemini-3.1-flash-lite';
const FALLBACK_AI_MODEL = 'gemini-4-hydrogen';
const AI_REQUEST_TIMEOUT_MS = 30000;

const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const ALLOWED_TTS_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

function parseDataUrlOrBase64(raw: string, fallbackMime: string): { mimeType: string; data: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.match(/^data:([^;]+);base64,(.+)$/s);
  if (match) {
    return { mimeType: match[1] || fallbackMime, data: match[2].trim() };
  }
  const stripped = raw.replace(/\s+/g, '');
  if (!stripped) return null;
  return { mimeType: fallbackMime, data: stripped };
}

function buildAttachmentParts(attachments?: any[]): any[] {
  if (!Array.isArray(attachments) || attachments.length === 0) return [];
  const parts: any[] = [];
  for (const att of attachments) {
    if (!att) continue;
    if (att.modality === 'image' && typeof att.rawBase64 === 'string') {
      const parsed = parseDataUrlOrBase64(att.rawBase64, att.mimeType || 'image/png');
      if (parsed) {
        parts.push({
          inlineData: {
            mimeType: parsed.mimeType,
            data: parsed.data,
          },
        });
        continue;
      }
    }
    if (typeof att.extractedText === 'string' && att.extractedText.trim().length > 0) {
      parts.push({
        text: `[Attached ${att.modality || 'file'}: ${att.name || 'attachment'}]\n${att.extractedText.slice(0, 12000)}`,
      });
    }
  }
  return parts;
}

function buildGeminiContents(prompt: string, history?: any[], attachments?: any[]) {
  const contents: any[] = [];
  if (Array.isArray(history) && history.length > 0) {
    // Filter out system welcome banners or error notices so Gemini gets clean dialogue turns
    const cleanHistory = history
      .filter(
        (item) =>
          item &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0 &&
          !item.content.startsWith('Greetings. M2 Intelligence AI foundation architecture is active.') &&
          !item.content.startsWith('Error:') &&
          !item.content.startsWith('[Error')
      )
      .slice(-20);

    for (const item of cleanHistory) {
      const role = item.role === 'assistant' || item.role === 'model' ? 'model' : 'user';
      const text = item.content.trim();
      // Merge consecutive same-role turns so Gemini role alternation stays strictly valid
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts.push({ text });
      } else {
        contents.push({
          role,
          parts: [{ text }],
        });
      }
    }

    // Gemini expects conversation history to start with a user turn when possible
    while (contents.length > 0 && contents[0].role === 'model') {
      contents.shift();
    }
  }

  const attachmentParts = buildAttachmentParts(attachments);

  // Avoid duplicating the current prompt if it was already appended as the last history entry
  const lastTurn = contents[contents.length - 1];
  if (
    lastTurn &&
    lastTurn.role === 'user' &&
    lastTurn.parts.map((p: any) => p.text || '').join('\n').trim() === prompt.trim()
  ) {
    if (attachmentParts.length > 0) {
      lastTurn.parts.unshift(...attachmentParts);
    }
    return contents;
  }

  const currentParts = [...attachmentParts, { text: prompt }];
  if (lastTurn && lastTurn.role === 'user') {
    lastTurn.parts.push(...currentParts);
  } else {
    contents.push({
      role: 'user',
      parts: currentParts,
    });
  }
  return contents;
}

function selectThinkingLevel(prompt: string): ThinkingLevel {
  const lower = prompt.toLowerCase();
  const isComplexReasoningOrCode =
    /\b(build|architect|architecture|design|implement|debug|fix|code|typescript|python|react|sql|login|auth|authentication|jwt|oauth|algorithm|prove|derive|compare|step[- ]by[- ]step|system|database|api|security)\b/.test(
      lower
    ) || prompt.length > 180;
  return isComplexReasoningOrCode ? ThinkingLevel.MEDIUM : ThinkingLevel.MINIMAL;
}

function classifyGeminiError(err: any): { status: number; code: string; message: string; retryable: boolean; detail?: string } {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown AI provider error');
  const lower = rawMessage.toLowerCase();
  const status = typeof err?.status === 'number' ? err.status : 0;

  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted')) {
    return {
      status: 504,
      code: 'AI_TIMEOUT',
      message: 'The AI model took too long to respond. Please try again.',
      retryable: true,
      detail: rawMessage.slice(0, 240),
    };
  }
  if (status === 429 || lower.includes('429') || lower.includes('rate limit') || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      code: 'AI_RATE_LIMITED',
      message: 'The AI service is currently busy due to rate limits. Please wait a moment and retry.',
      retryable: true,
      detail: rawMessage.slice(0, 240),
    };
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('permission_denied') || lower.includes('unauthenticated')) {
    return {
      status: 502,
      code: 'AI_AUTH_ERROR',
      message: 'AI service authentication is not properly configured or authorized on the server.',
      retryable: false,
      detail: rawMessage.slice(0, 240),
    };
  }
  if (status === 404 || lower.includes('not found') || lower.includes('unsupported')) {
    return {
      status: 502,
      code: 'AI_MODEL_UNAVAILABLE',
      message: 'The configured AI model is currently unavailable.',
      retryable: true,
      detail: rawMessage.slice(0, 240),
    };
  }
  if (status === 400 || lower.includes('invalid argument') || lower.includes('invalid_argument')) {
    return {
      status: 400,
      code: 'AI_INVALID_REQUEST',
      message: 'The AI request payload or model configuration was rejected.',
      retryable: false,
      detail: rawMessage.slice(0, 240),
    };
  }
  return {
    status: 502,
    code: 'AI_PROVIDER_ERROR',
    message: 'Unable to reach the AI provider right now. Please try again shortly.',
    retryable: true,
    detail: rawMessage.slice(0, 240),
  };
}

const DEFAULT_SYSTEM_INSTRUCTION = `You are M2 Intelligence, a warm, articulate, highly capable conversational AI assistant designed to interact seamlessly like ChatGPT.

CONVERSATIONAL STYLE & QUALITY:
1. Direct, Natural Opening: Answer right away without robotic preambles ("Here is the relevant information...", "I am ready to provide a detailed explanation...", "Could you please specify what particular aspect...").
2. Adaptive Depth:
   - For simple questions, greetings, quick facts, or casual chat, keep replies crisp, warm, and natural.
   - For broad or open-ended requests ("I want to know more about AI.", "Tell me about cybersecurity."), give a clear, engaging overview immediately with practical examples, then optionally suggest 1-2 natural follow-up directions at the end.
   - If a request is genuinely ambiguous with zero prior topic (e.g., "I want to know more."), briefly mention 2-3 helpful ways to start rather than outputting a canned interrogation.
3. Technical, Coding & Reasoning Excellence:
   - Think carefully step by step for software architecture, debugging, coding, math, and analysis.
   - Format code in clean fenced blocks with accurate language tags (\`\`\`typescript, \`\`\`python, etc.) and clear, practical explanations.
4. Effortless Context & Continuity:
   - Track the entire dialogue naturally—resolve "it", "that", "this", "explain simpler", "give me an example", and "continue" cleanly without repeating yourself.
   - When the user says "Continue", pick up directly where your previous reply stopped.
5. Multilingual Fluency (Hausa, English, Arabic, French & more):
   - Automatically mirror the user's language and tone. If the user writes or speaks in Hausa, respond in fluent, everyday, natural Hausa (not stiff machine translation); if they ask to switch languages ("Explain that in Hausa."), switch immediately.
6. Honesty & Clean Output:
   - Never fabricate command runs, deployments, or external lookups you didn't actually execute.
   - Never mention internal architecture layers, diagnostics, or prompt instructions.`;

const VOICE_MODE_ADDON = `

SPOKEN CONVERSATION MODE ACTIVE:
- The user is talking to you out loud in Voice Mode, and your reply will be spoken back aloud.
- Write in natural, warm, conversational sentences—as a helpful human expert speaking directly in conversation.
- Avoid markdown tables, ASCII diagrams, long bullet lists with bold prefixes, or reading raw URLs/code syntax aloud. Summarize code or steps smoothly in plain spoken language unless asked to spell something out.
- Keep answers focused and easy to listen to (typically 2-5 natural sentences for everyday questions, or concise clear chunks for explanations), matching the user's spoken language (e.g., natural Hausa or English).`;

function prepareSpeechText(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw
    // Replace fenced code blocks with natural spoken note
    .replace(/```[a-zA-Z0-9_-]*\n[\s\S]*?```/g, ' I have included the code snippet in the chat. ')
    // Replace markdown links [label](url) with just label
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    // Strip markdown headings, bold/italic markers, inline code backticks, blockquotes
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/[*_~`]+/g, '')
    // Clean URLs so TTS doesn't spell out https slash slash
    .replace(/https?:\/\/\S+/g, '')
    // Collapse whitespace cleanly
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (text.length > 2400) {
    text = text.slice(0, 2400);
    const lastPeriod = Math.max(text.lastIndexOf('.'), text.lastIndexOf('!'), text.lastIndexOf('?'));
    if (lastPeriod > 1200) {
      text = text.slice(0, lastPeriod + 1);
    }
  }
  return text;
}

/**
 * GET /api/ai/status
 * Returns whether real frontier Gemini inference is configured and operational.
 */
app.get('/api/ai/status', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim().length > 0);
  return res.json({
    operational: isConfigured,
    geminiLive: isConfigured,
    model: PRIMARY_AI_MODEL,
  });
});

/**
 * POST /api/ai/stream
 * Real-time SSE streaming proxy via Google Gemini (@google/genai).
 */
app.post('/api/ai/stream', async (req, res) => {
  const { prompt, history, systemInstruction, attachments, voiceMode } = req.body || {};
  const cleanPrompt = typeof prompt === 'string' ? prompt.trim() : '';

  if (!cleanPrompt) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_REQUEST',
      error: 'A non-empty prompt string is required.',
      retryable: false,
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      success: false,
      code: 'AI_NOT_CONFIGURED',
      configured: false,
      error: 'AI provider API key is not configured on the server.',
      retryable: false,
    });
  }

  const contents = buildGeminiContents(cleanPrompt, history, attachments);
  const baseSys = systemInstruction || DEFAULT_SYSTEM_INSTRUCTION;
  const sysInst = voiceMode ? `${baseSys}${VOICE_MODE_ADDON}` : baseSys;
  const thinkingLevel = voiceMode ? ThinkingLevel.MINIMAL : selectThinkingLevel(cleanPrompt);

  const openStreamWithFallback = async () => {
    const startAttempt = async (model: string, level: ThinkingLevel, timeoutMs: number) => {
      const t0 = Date.now();
      const attempt = ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: sysInst,
          thinkingConfig: { thinkingLevel: level },
        },
      });
      const stream = await Promise.race([
        attempt,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`${model} stream init timed out after ${Date.now() - t0}ms (${timeoutMs}ms limit)`)), timeoutMs)
        ),
      ]);
      return { stream, model };
    };

    try {
      return await startAttempt(PRIMARY_AI_MODEL, thinkingLevel, 20000);
    } catch (primaryErr: any) {
      const classified = classifyGeminiError(primaryErr);
      if (classified.code === 'AI_AUTH_ERROR' || classified.code === 'AI_RATE_LIMITED') {
        throw primaryErr;
      }
      console.warn(
        `[Gemini Stream Proxy] Primary model ${PRIMARY_AI_MODEL} failed (${primaryErr?.message || primaryErr}), trying ${FALLBACK_AI_MODEL}`
      );
      return await startAttempt(FALLBACK_AI_MODEL, ThinkingLevel.LOW, 10000);
    }
  };

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  try {
    const { stream, model } = await Promise.race([
      openStreamWithFallback(),
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          timedOut = true;
          reject(new Error('Gemini stream connection timeout'));
        }, AI_REQUEST_TIMEOUT_MS);
      }),
    ]);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let totalChars = 0;
    for await (const chunk of stream) {
      if (timedOut || req.aborted) break;
      const textChunk = chunk.text || '';
      if (textChunk.length > 0) {
        totalChars += textChunk.length;
        res.write(`data: ${JSON.stringify({ chunk: textChunk, modelId: model })}\n\n`);
      }
    }

    if (timeoutHandle) clearTimeout(timeoutHandle);

    if (totalChars === 0) {
      res.write(
        `data: ${JSON.stringify({
          error: 'The AI provider returned an empty response. Please try again.',
          code: 'AI_EMPTY_RESPONSE',
          retryable: true,
        })}\n\n`
      );
      return res.end();
    }

    res.write(
      `data: ${JSON.stringify({
        done: true,
        modelId: model,
        tokenUsage: {
          promptTokens: Math.ceil(cleanPrompt.length / 4),
          completionTokens: Math.ceil(totalChars / 4),
          totalTokens: Math.ceil((cleanPrompt.length + totalChars) / 4),
        },
      })}\n\n`
    );
    return res.end();
  } catch (err: any) {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    const classified = classifyGeminiError(err);
    console.error('[Gemini Stream Proxy Error]:', err?.message || err);

    if (!res.headersSent) {
      return res.status(classified.status).json({
        success: false,
        code: classified.code,
        error: classified.message,
        retryable: classified.retryable,
      });
    }

    res.write(
      `data: ${JSON.stringify({
        error: classified.message,
        code: classified.code,
        retryable: classified.retryable,
      })}\n\n`
    );
    return res.end();
  }
});

/**
 * POST /api/ai/generate
 * Non-streaming server-side AI proxy via Google Gemini (@google/genai).
 */
app.post('/api/ai/generate', async (req, res) => {
  const { prompt, history, systemInstruction, attachments, voiceMode } = req.body || {};
  const cleanPrompt = typeof prompt === 'string' ? prompt.trim() : '';

  if (!cleanPrompt) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_REQUEST',
      error: 'A non-empty prompt string is required.',
      retryable: false,
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      success: false,
      code: 'AI_NOT_CONFIGURED',
      configured: false,
      error: 'AI provider API key is not configured on the server.',
      retryable: false,
    });
  }

  const contents = buildGeminiContents(cleanPrompt, history, attachments);
  const baseSys = systemInstruction || DEFAULT_SYSTEM_INSTRUCTION;
  const sysInst = voiceMode ? `${baseSys}${VOICE_MODE_ADDON}` : baseSys;
  const thinkingLevel = voiceMode ? ThinkingLevel.MINIMAL : selectThinkingLevel(cleanPrompt);

  const runWithFallback = async () => {
    const runAttempt = async (model: string, level: ThinkingLevel, timeoutMs: number) => {
      const t0 = Date.now();
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: sysInst,
            thinkingConfig: { thinkingLevel: level },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`${model} generate timed out after ${Date.now() - t0}ms`)), timeoutMs)
        ),
      ]);
      const text = response.text || '';
      if (!text.trim()) throw new Error(`Empty response from ${model}`);
      return { text, model };
    };

    try {
      return await runAttempt(PRIMARY_AI_MODEL, thinkingLevel, 20000);
    } catch (primaryErr: any) {
      const classified = classifyGeminiError(primaryErr);
      if (classified.code === 'AI_AUTH_ERROR' || classified.code === 'AI_RATE_LIMITED') {
        throw primaryErr;
      }
      console.warn(
        `[Gemini Generate Proxy] Primary model ${PRIMARY_AI_MODEL} failed (${primaryErr?.message || primaryErr}), trying ${FALLBACK_AI_MODEL}`
      );
      return await runAttempt(FALLBACK_AI_MODEL, ThinkingLevel.LOW, 10000);
    }
  };

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  try {
    const { text, model } = await Promise.race([
      runWithFallback(),
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(new Error('Gemini inference timed out'));
        }, AI_REQUEST_TIMEOUT_MS);
      }),
    ]);

    if (timeoutHandle) clearTimeout(timeoutHandle);

    return res.json({
      success: true,
      text,
      modelId: model,
      tokenUsage: {
        promptTokens: Math.ceil(cleanPrompt.length / 4),
        completionTokens: Math.ceil(text.length / 4),
        totalTokens: Math.ceil((cleanPrompt.length + text.length) / 4),
      },
    });
  } catch (err: any) {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    const classified = classifyGeminiError(err);
    console.error('[Gemini Generate Proxy Error]:', err?.message || err);
    return res.status(classified.status).json({
      success: false,
      code: classified.code,
      error: classified.message,
      retryable: classified.retryable,
    });
  }
});

/**
 * POST /api/ai/transcribe
 * Real Speech-to-Text transcription via Gemini (supports Hausa, English, Arabic, French, etc.).
 */
app.post('/api/ai/transcribe', async (req, res) => {
  const { audioBase64, mimeType, languageHint } = req.body || {};
  const parsed = parseDataUrlOrBase64(audioBase64, typeof mimeType === 'string' && mimeType ? mimeType : 'audio/webm');

  if (!parsed || parsed.data.length < 16) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_AUDIO',
      error: 'A valid audio recording is required for transcription.',
      retryable: false,
    });
  }

  const ai = getGeminiBetaClient();
  const defaultAi = getGeminiClient();
  if (!ai || !defaultAi) {
    return res.status(503).json({
      success: false,
      code: 'AI_NOT_CONFIGURED',
      error: 'AI provider API key is not configured on the server.',
      retryable: false,
    });
  }

  try {
    const cleanMime = parsed.mimeType.split(';')[0].trim() || 'audio/webm';
    const langInstruction =
      languageHint && languageHint !== 'auto'
        ? `Transcribe this audio accurately in ${languageHint}.`
        : 'Transcribe this audio accurately in whatever language is spoken.';

    const contentsPayload = {
      parts: [
        {
          inlineData: {
            mimeType: cleanMime,
            data: parsed.data,
          },
        },
        {
          text: langInstruction,
        },
      ],
    };

    const runTranscribe = async (client: GoogleGenAI, model: string) =>
      Promise.race([
        client.models.generateContent({
          model,
          contents: contentsPayload,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Audio transcription timed out')), 25000)
        ),
      ]);

    let modelUsed = TRANSCRIBE_MODEL;
    let transcript = '';
    try {
      const response = await runTranscribe(ai, TRANSCRIBE_MODEL);
      transcript = (response.text || '').trim();
    } catch (primaryErr: any) {
      const classified = classifyGeminiError(primaryErr);
      if (classified.code === 'AI_AUTH_ERROR' || classified.code === 'AI_RATE_LIMITED') {
        throw primaryErr;
      }
      console.warn(`[Gemini Transcribe Proxy] ${TRANSCRIBE_MODEL} error (${primaryErr?.message || primaryErr}), trying ${PRIMARY_AI_MODEL}`);
    }

    if (!transcript) {
      modelUsed = PRIMARY_AI_MODEL;
      const fallbackRes = await runTranscribe(defaultAi, PRIMARY_AI_MODEL);
      transcript = (fallbackRes.text || '').trim();
    }

    return res.json({
      success: true,
      transcript,
      modelId: modelUsed,
    });
  } catch (err: any) {
    const classified = classifyGeminiError(err);
    console.error('[Gemini Transcribe Proxy Error]:', err?.message || err);
    return res.status(classified.status).json({
      success: false,
      code: classified.code,
      error: classified.message,
      detail: classified.detail,
      retryable: classified.retryable,
    });
  }
});

/**
 * POST /api/ai/tts
 * Natural human Text-to-Speech synthesis via Gemini (gemini-3.8-flash-lite-tts).
 * Returns complete WAV base64 audio (24kHz, mono, 16-bit).
 */
app.post('/api/ai/tts', async (req, res) => {
  const { text, voiceName, style } = req.body || {};
  const speechText = prepareSpeechText(typeof text === 'string' ? text : '');

  if (!speechText) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_TEXT',
      error: 'Non-empty text is required for speech synthesis.',
      retryable: false,
    });
  }

  const ai = getGeminiBetaClient();
  if (!ai) {
    return res.status(503).json({
      success: false,
      code: 'AI_NOT_CONFIGURED',
      error: 'AI provider API key is not configured on the server.',
      retryable: false,
    });
  }

  const selectedVoice = typeof voiceName === 'string' && ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : 'Kore';
  const speechStyle = typeof style === 'string' && style.trim()
    ? style.trim()
    : 'Natural, warm, clear, conversational voice';

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: speechText,
                speechMetadata: {
                  style: speechStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Speech synthesis timed out')), 25000)
      ),
    ]);

    const audioPart = response.candidates?.[0]?.content?.parts?.find(
      (p: any) => p?.inlineData?.data
    );
    const audioBase64 = audioPart?.inlineData?.data;

    if (!audioBase64) {
      return res.status(502).json({
        success: false,
        code: 'TTS_EMPTY_AUDIO',
        error: 'The speech model did not return audio data.',
        retryable: true,
      });
    }

    return res.json({
      success: true,
      audioBase64,
      mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
      voiceName: selectedVoice,
      modelId: TTS_MODEL,
    });
  } catch (err: any) {
    const classified = classifyGeminiError(err);
    console.error('[Gemini TTS Proxy Error]:', err?.message || err);
    return res.status(classified.status).json({
      success: false,
      code: classified.code,
      error: classified.message,
      detail: classified.detail,
      retryable: classified.retryable,
    });
  }
});

// ============================================================================
// Vite Middleware / Production Static Asset Mounting
// ============================================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[M2 Server] Full-Stack Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[M2 Server] Fatal startup error:', err);
  process.exit(1);
});
