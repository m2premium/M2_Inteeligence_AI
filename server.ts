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

const app = express();
const PORT = 3000;
const SYNC_DIR = path.resolve(process.cwd(), 'data/cloud_sync');

// Shared server-side Gemini client for frontier AI generation
let geminiClient: GoogleGenAI | null = null;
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
// Frontier AI Inference Proxy (Google Gemini 3.8 Flash via @google/genai)
// ============================================================================

// Upstream circuit breaker: prevents 4-6s stalls when remote API has transient 503/congestion
let upstreamCooldownUntil = 0;

function isUpstreamInCooldown(): boolean {
  return Date.now() < upstreamCooldownUntil;
}

function tripUpstreamCooldown(durationMs = 30000): void {
  upstreamCooldownUntil = Date.now() + durationMs;
}

function buildGeminiContents(prompt: string, history?: any[]) {
  const contents: any[] = [];
  if (Array.isArray(history) && history.length > 0) {
    for (const item of history.slice(-10)) {
      if (item && item.content && typeof item.content === 'string' && item.content.trim()) {
        contents.push({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content.trim() }],
        });
      }
    }
  }
  contents.push({
    role: 'user',
    parts: [{ text: prompt }],
  });
  return contents;
}

const DEFAULT_SYSTEM_INSTRUCTION =
  'You are M2 Intelligence AI, an advanced, intelligent, conversational assistant. Answer user questions directly, thoroughly, and intelligently. Never return canned template messages or generic placeholders. Automatically detect the language used by the user (Hausa, English, Arabic, French, etc.) and reply naturally in that language. If the user communicates in Hausa, answer in natural, fluent Hausa with practical examples. If the user greets (e.g., "hl", "hi", "hello", "sannu"), greet them warmly and ask how you can help. Understand multi-turn conversational context.';

/**
 * GET /api/ai/status
 * Returns whether real frontier Gemini inference is active and operational.
 */
app.get('/api/ai/status', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim().length > 0);
  return res.json({
    operational: true,
    geminiLive: isConfigured && !isUpstreamInCooldown(),
    model: 'gemini-3.8-flash',
  });
});

/**
 * POST /api/ai/stream
 * Ultra-low-latency SSE streaming proxy via Gemini 3.8 Flash / 3.1 Flash Lite.
 * Streams tokens immediately with ThinkingLevel.LOW/MINIMAL and fast circuit-breaker fallback.
 */
app.post('/api/ai/stream', async (req, res) => {
  const { prompt, history, systemInstruction } = req.body;
  const cleanPrompt = (prompt || '').trim();

  if (!cleanPrompt) {
    return res.status(400).json({ success: false, error: 'A prompt string is required.' });
  }

  const ai = getGeminiClient();
  if (!ai || isUpstreamInCooldown()) {
    return res.json({
      success: false,
      fastFallback: true,
      configured: Boolean(ai),
    });
  }

  const contents = buildGeminiContents(cleanPrompt, history);
  const sysInst = systemInstruction || DEFAULT_SYSTEM_INSTRUCTION;

  try {
    // Race stream initialization with tight 1800ms connect budget so user never waits
    const startStream = async (model: string, level: ThinkingLevel) => {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: sysInst,
          thinkingConfig: { thinkingLevel: level },
        },
      });
      return { stream, model };
    };

    const connectRace = Promise.any([
      startStream('gemini-3.8-flash', ThinkingLevel.LOW),
      startStream('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL),
    ]);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Stream connection timeout')), 1800)
    );

    const { stream, model } = await Promise.race([connectRace, timeoutPromise]);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let totalChars = 0;
    for await (const chunk of stream) {
      const textChunk = chunk.text || '';
      if (textChunk.length > 0) {
        totalChars += textChunk.length;
        res.write(`data: ${JSON.stringify({ chunk: textChunk, modelId: model })}\n\n`);
      }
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
    tripUpstreamCooldown(30000);
    console.warn('[Gemini Stream Proxy] Upstream unavailable, fast fallback triggered:', err?.message || err);
    if (!res.headersSent) {
      return res.json({
        success: false,
        fastFallback: true,
        error: err instanceof Error ? err.message : String(err),
      });
    }
    res.write(`data: ${JSON.stringify({ fastFallback: true })}\n\n`);
    return res.end();
  }
});

/**
 * POST /api/ai/generate
 * Fast parallel-race server-side AI proxy with upstream circuit breaker.
 */
app.post('/api/ai/generate', async (req, res) => {
  const { prompt, history, systemInstruction } = req.body;
  const cleanPrompt = (prompt || '').trim();

  if (!cleanPrompt) {
    return res.status(400).json({ success: false, error: 'A prompt string is required.' });
  }

  const ai = getGeminiClient();
  if (!ai || isUpstreamInCooldown()) {
    return res.json({
      success: false,
      fastFallback: true,
      configured: Boolean(ai),
      error: !ai ? 'GEMINI_API_KEY is not configured on the server.' : 'Upstream cooldown active.',
    });
  }

  try {
    const contents = buildGeminiContents(cleanPrompt, history);
    const sysInst = systemInstruction || DEFAULT_SYSTEM_INSTRUCTION;

    const callModel = async (model: string, level: ThinkingLevel) => {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: sysInst,
          thinkingConfig: { thinkingLevel: level },
        },
      });
      const text = response.text || '';
      if (!text.trim()) throw new Error(`Empty response from ${model}`);
      return { text, model };
    };

    const racePromise = Promise.any([
      callModel('gemini-3.8-flash', ThinkingLevel.LOW),
      callModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL),
    ]);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini inference timed out after 2200ms')), 2200)
    );

    const { text, model } = await Promise.race([racePromise, timeoutPromise]);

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
    tripUpstreamCooldown(30000);
    console.warn('[Gemini Server Proxy] Fast fallback activated:', err?.message || err);
    return res.json({
      success: false,
      fastFallback: true,
      error: err instanceof Error ? err.message : String(err),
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
