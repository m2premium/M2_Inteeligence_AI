/**
 * M2 Intelligence AI - Configured Support Center & Instant Channels API
 * Powers:
 * 1. Super Admin Desk (Real-Time 2-Way SSE chat + Admin reply console)
 * 2. M2 Alpha Ai Assistant (Alpha Ai Resolver powered by Gemini + escalation)
 * 3. WhatsApp Support (07063759080 / https://wa.me/2347063759080)
 * 4. Email Support (m2premium.bus@gmail.com + tracked support tickets)
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import type { GoogleGenAI } from '@google/genai';
import { requireM2MasterAuth } from './masterAuth.ts';

const SUPPORT_DIR = path.resolve(process.cwd(), 'data/support');
const SUPPORT_STORE_FILE = path.join(SUPPORT_DIR, 'support_desk.json');

export const SUPPORT_CHANNEL_CONFIG = {
  superAdminDesk: {
    id: 'super_admin_desk',
    name: 'Super Admin Desk',
    badge: 'Real-Time 2-Way',
    active: true,
    transport: 'SSE Real-Time 2-Way Stream',
  },
  m2AlphaAi: {
    id: 'm2_alpha_ai',
    name: 'M2 Alpha Ai Assistant',
    badge: 'Alpha Ai Resolver',
    active: true,
    engine: 'M2 Alpha Diagnostic Resolver',
  },
  whatsappSupport: {
    id: 'whatsapp_support',
    name: 'WhatsApp Support',
    badge: '07063759080',
    phoneLocal: '07063759080',
    phoneIntl: '+2347063759080',
    waUrl: 'https://wa.me/2347063759080',
    active: true,
  },
  emailSupport: {
    id: 'email_support',
    name: 'Email Support',
    badge: 'm2premium.bus@gmail.com',
    email: 'm2premium.bus@gmail.com',
    active: true,
  },
} as const;

export interface SupportChatMessage {
  id: string;
  sender: 'user' | 'admin' | 'system';
  senderName: string;
  text: string;
  timestamp: number;
}

export interface AdminDeskThread {
  sessionId: string;
  ticketCode: string;
  userName: string;
  userEmail: string;
  topic: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: number;
  updatedAt: number;
  messages: SupportChatMessage[];
}

export interface EmailSupportTicket {
  id: string;
  ticketCode: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  category: string;
  subject: string;
  message: string;
  status: 'received' | 'in_review' | 'resolved';
  createdAt: number;
}

export interface ChannelDispatchLog {
  id: string;
  channel: 'whatsapp_support' | 'email_support' | 'm2_alpha_ai' | 'super_admin_desk';
  sessionId: string;
  summary: string;
  timestamp: number;
}

interface SupportStoreData {
  updatedAt: number;
  threads: AdminDeskThread[];
  emailTickets: EmailSupportTicket[];
  channelLogs: ChannelDispatchLog[];
}

function ensureSupportDir(): void {
  if (!fs.existsSync(SUPPORT_DIR)) {
    fs.mkdirSync(SUPPORT_DIR, { recursive: true });
  }
}

function loadSupportStore(): SupportStoreData {
  try {
    ensureSupportDir();
    if (!fs.existsSync(SUPPORT_STORE_FILE)) {
      return {
        updatedAt: Date.now(),
        threads: [],
        emailTickets: [],
        channelLogs: [],
      };
    }
    const raw = fs.readFileSync(SUPPORT_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<SupportStoreData>;
    return {
      updatedAt: Number(parsed?.updatedAt) || Date.now(),
      threads: Array.isArray(parsed?.threads) ? parsed.threads : [],
      emailTickets: Array.isArray(parsed?.emailTickets) ? parsed.emailTickets : [],
      channelLogs: Array.isArray(parsed?.channelLogs) ? parsed.channelLogs : [],
    };
  } catch {
    return {
      updatedAt: Date.now(),
      threads: [],
      emailTickets: [],
      channelLogs: [],
    };
  }
}

function saveSupportStore(store: SupportStoreData): void {
  try {
    ensureSupportDir();
    const bounded: SupportStoreData = {
      updatedAt: Date.now(),
      threads: store.threads.slice(0, 120),
      emailTickets: store.emailTickets.slice(0, 120),
      channelLogs: store.channelLogs.slice(0, 200),
    };
    fs.writeFileSync(SUPPORT_STORE_FILE, JSON.stringify(bounded, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[SupportDesk] Failed to persist support store:', err);
  }
}

function sanitizeSessionId(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 72);
  return cleaned || 'default-session';
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function isValidEmail(raw: string): boolean {
  return raw.length <= 254 && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(raw);
}

function makeTicketCode(prefix: string): string {
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const num = String(Date.now()).slice(-4);
  return `${prefix}-${num}${rand}`;
}

// Active SSE subscribers per user session & global Super Admin listeners
const sessionStreams = new Map<string, Set<Response>>();
const adminInboxStreams = new Set<Response>();

function writeSseEvent(res: Response, event: string, data: unknown): void {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // Ignore broken pipe
  }
}

function broadcastThreadUpdate(thread: AdminDeskThread): void {
  const subscribers = sessionStreams.get(thread.sessionId);
  if (subscribers) {
    for (const res of subscribers) {
      writeSseEvent(res, 'thread_update', { thread });
    }
  }
  for (const adminRes of adminInboxStreams) {
    writeSseEvent(adminRes, 'inbox_update', { thread });
  }
}

function getOrCreateThread(
  store: SupportStoreData,
  sessionId: string,
  meta?: { userName?: string; userEmail?: string; topic?: string }
): AdminDeskThread {
  let thread = store.threads.find((t) => t.sessionId === sessionId);
  if (!thread) {
    const now = Date.now();
    thread = {
      sessionId,
      ticketCode: makeTicketCode('M2-DESK'),
      userName: sanitizeText(meta?.userName, 80) || 'Master User',
      userEmail: sanitizeText(meta?.userEmail, 160),
      topic: sanitizeText(meta?.topic, 120) || 'Real-Time 2-Way Support',
      status: 'open',
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: `sup-welcome-${now}`,
          sender: 'system',
          senderName: 'Super Admin Desk',
          text: 'Ok Master, Real-Time 2-Way Super Admin Desk is live and ready. Send your message below and it reaches the Super Admin console immediately.',
          timestamp: now,
        },
      ],
    };
    store.threads.unshift(thread);
    saveSupportStore(store);
  }
  return thread;
}

const ALPHA_RESOLVER_INSTRUCTION = `You are **M2 Alpha Ai Assistant** (Alpha Ai Resolver), the specialized instant diagnostics & support resolver inside **M2 Intelligence AI** (created by M2 Master).
RULES:
1. Open every response naturally with **"Ok Master"** (or **"Ok M2 my Master"** if an urgent/major issue or escalation comes up). NEVER start with or use "To madalla".
2. Match the user's language faithfully (natural Northern Nigerian Hausa with proper ɓ/ɗ/ƙ/ƴ or crisp English).
3. Diagnose and resolve issues clearly and step-by-step across:
   - **M2 Intelligence AI** (Chat, Voice Mode, Cloud Sync, Settings PIN, M2 Master Brain lock, Attachments & Code Studio)
   - **M2 Ecosystem**: **M2 AI Master** (Central Father App), **M2 Wallet** (VTU), **M2 School**, **M2 Hotel**, **M2 LedgerBook**.
4. Whenever human follow-up is needed, mention our active Instant Support Channels accurately:
   - **Super Admin Desk** (Real-Time 2-Way right in Support Center)
   - **WhatsApp Support**: \`07063759080\`
   - **Email Support**: \`m2premium.bus@gmail.com\`
5. Keep replies concise, practical, and directly actionable.`;

export function createSupportDeskRouter(getGeminiClient: () => GoogleGenAI | null): express.Router {
  const router = express.Router();

  // 1. Live Channel Configuration & Readiness
  router.get('/config', (req: Request, res: Response) => {
    const sessionId = sanitizeSessionId(req.query.sessionId);
    const store = loadSupportStore();
    const userThread = store.threads.find((t) => t.sessionId === sessionId);
    const aiReady = Boolean(getGeminiClient());
    return res.json({
      success: true,
      channels: {
        ...SUPPORT_CHANNEL_CONFIG,
        m2AlphaAi: {
          ...SUPPORT_CHANNEL_CONFIG.m2AlphaAi,
          aiConfigured: aiReady,
        },
      },
      activeTicketCode: userThread?.ticketCode || null,
      openThreadsCount: store.threads.filter((t) => t.status !== 'resolved').length,
      emailTicketsCount: store.emailTickets.length,
    });
  });

  // 2. Super Admin Desk — Fetch or initialize 2-way thread
  router.get('/admin-desk/messages', (req: Request, res: Response) => {
    const sessionId = sanitizeSessionId(req.query.sessionId);
    const userName = sanitizeText(req.query.userName, 80);
    const userEmail = sanitizeText(req.query.userEmail, 160);
    const store = loadSupportStore();
    const thread = getOrCreateThread(store, sessionId, { userName, userEmail });
    return res.json({
      success: true,
      thread,
    });
  });

  // 3. Super Admin Desk — Real-Time 2-Way SSE Stream
  router.get('/admin-desk/stream', (req: Request, res: Response) => {
    const sessionId = sanitizeSessionId(req.query.sessionId);
    const role = req.query.role === 'admin' ? 'admin' : 'user';

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    if (role === 'admin') {
      adminInboxStreams.add(res);
      const store = loadSupportStore();
      writeSseEvent(res, 'inbox_snapshot', { threads: store.threads });
    } else {
      let set = sessionStreams.get(sessionId);
      if (!set) {
        set = new Set();
        sessionStreams.set(sessionId, set);
      }
      set.add(res);
      const store = loadSupportStore();
      const thread = getOrCreateThread(store, sessionId);
      writeSseEvent(res, 'thread_update', { thread });
    }

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        // Closed
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      adminInboxStreams.delete(res);
      const set = sessionStreams.get(sessionId);
      if (set) {
        set.delete(res);
        if (set.size === 0) sessionStreams.delete(sessionId);
      }
    });
  });

  // 4. Super Admin Desk — User sends 2-Way live message
  router.post('/admin-desk/send', (req: Request, res: Response) => {
    const sessionId = sanitizeSessionId(req.body?.sessionId);
    const text = sanitizeText(req.body?.text, 4000);
    const userName = sanitizeText(req.body?.userName, 80) || 'Master User';
    const userEmail = sanitizeText(req.body?.userEmail, 160);
    const topic = sanitizeText(req.body?.topic, 120);

    if (!text) {
      return res.status(400).json({ success: false, error: 'Message text is required.' });
    }

    const store = loadSupportStore();
    const thread = getOrCreateThread(store, sessionId, { userName, userEmail, topic });
    if (userName) thread.userName = userName;
    if (userEmail) thread.userEmail = userEmail;
    if (topic) thread.topic = topic;

    const now = Date.now();
    const msg: SupportChatMessage = {
      id: `u-${now}-${crypto.randomBytes(2).toString('hex')}`,
      sender: 'user',
      senderName: thread.userName,
      text,
      timestamp: now,
    };

    thread.messages.push(msg);
    if (thread.status === 'resolved') {
      thread.status = 'open';
    }
    thread.updatedAt = now;

    // Move updated thread to top
    store.threads = [thread, ...store.threads.filter((t) => t.sessionId !== thread.sessionId)];
    store.channelLogs.unshift({
      id: `log-${now}`,
      channel: 'super_admin_desk',
      sessionId,
      summary: `User message sent on ${thread.ticketCode}`,
      timestamp: now,
    });
    saveSupportStore(store);

    broadcastThreadUpdate(thread);
    return res.json({ success: true, message: msg, thread });
  });

  // 5. Super Admin Desk — Admin Inbox List (Master Auth Required)
  router.get('/admin-desk/tickets', requireM2MasterAuth, (_req: Request, res: Response) => {
    const store = loadSupportStore();
    return res.json({
      success: true,
      threads: store.threads,
      emailTickets: store.emailTickets,
    });
  });

  // 6. Super Admin Desk — Admin sends 2-Way real-time reply (Master Auth Required)
  router.post('/admin-desk/reply', requireM2MasterAuth, (req: Request, res: Response) => {
    const sessionId = sanitizeSessionId(req.body?.sessionId);
    const text = sanitizeText(req.body?.text, 4000);
    const nextStatus =
      req.body?.status === 'resolved' || req.body?.status === 'in_progress' || req.body?.status === 'open'
        ? req.body.status
        : 'in_progress';

    if (!text && !req.body?.statusOnly) {
      return res.status(400).json({ success: false, error: 'Reply text is required.' });
    }

    const store = loadSupportStore();
    const thread = store.threads.find((t) => t.sessionId === sessionId);
    if (!thread) {
      return res.status(404).json({ success: false, error: 'Support thread not found.' });
    }

    const now = Date.now();
    let msg: SupportChatMessage | null = null;
    if (text) {
      msg = {
        id: `adm-${now}-${crypto.randomBytes(2).toString('hex')}`,
        sender: 'admin',
        senderName: 'Super Admin',
        text,
        timestamp: now,
      };
      thread.messages.push(msg);
    }
    thread.status = nextStatus;
    thread.updatedAt = now;

    store.threads = [thread, ...store.threads.filter((t) => t.sessionId !== thread.sessionId)];
    saveSupportStore(store);
    broadcastThreadUpdate(thread);

    return res.json({ success: true, message: msg, thread });
  });

  // 7. M2 Alpha Ai Assistant — Active AI Diagnostic & Resolution Engine
  router.post('/alpha-resolve', async (req: Request, res: Response) => {
    const issue = sanitizeText(req.body?.issue, 4000);
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const sessionId = sanitizeSessionId(req.body?.sessionId);

    if (!issue) {
      return res.status(400).json({ success: false, error: 'Please describe the issue to resolve.' });
    }

    const store = loadSupportStore();
    store.channelLogs.unshift({
      id: `log-${Date.now()}`,
      channel: 'm2_alpha_ai',
      sessionId,
      summary: issue.slice(0, 120),
      timestamp: Date.now(),
    });
    saveSupportStore(store);

    const ai = getGeminiClient();
    if (ai) {
      try {
        const historyLines = history
          .filter((h: any) => h && typeof h.text === 'string' && (h.role === 'user' || h.role === 'model'))
          .map((h: any) => `${h.role === 'model' ? 'Assistant' : 'User'}: ${sanitizeText(h.text, 2000)}`);
        const interactionInput =
          historyLines.length > 0
            ? `Conversation History:\n${historyLines.join('\n')}\n\nLatest User Issue:\n${issue}`
            : issue;

        const envModel = process.env.GEMINI_PRIMARY_MODEL?.trim();
        const safeEnvModel =
          envModel && !/^gemini-(?:1|2)\./i.test(envModel) ? envModel : null;
        const modelCandidates = Array.from(
          new Set([safeEnvModel, 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'].filter((m): m is string => Boolean(m)))
        );
        let replyText = '';
        for (const model of modelCandidates) {
          try {
            const interaction = await ai.interactions.create({
              model,
              input: interactionInput,
              system_instruction: ALPHA_RESOLVER_INSTRUCTION,
              store: false,
            });
            const candidateText = ((interaction as { output_text?: string })?.output_text || '').trim();
            if (candidateText) {
              replyText = candidateText;
              break;
            }
          } catch {
            // Try next model candidate
          }
        }

        if (replyText) {
          return res.json({
            success: true,
            resolver: 'M2 Alpha Ai Assistant',
            reply: replyText,
            liveAi: true,
          });
        }
      } catch (err) {
        console.warn('[AlphaResolver] Falling back after AI error:', err);
      }
    }

    // Deterministic active diagnostic fallback when API key is absent/busy
    const lower = issue.toLowerCase();
    const isHausa = /\b(ina|yaya|menene|minene|tsaya|gyara|taimaka|matsala|bayanai|rubuta|sannu|nagode|kudin|kudi)\b/i.test(lower);
    let fallbackReply = '';
    if (isHausa) {
      fallbackReply =
        'Ok Master, na duba ƙorafinka a M2 Alpha Ai Resolver. Da fari, duba ko haɗin yanar gizonka yana aiki sannan ka yi amfani da **Reload & Opt** ko **Clear Cache** a cikin Nav bar idan matsalar UI ce. Idan kana buƙatar taimakon gaggawa kai tsaye, ka tura saƙo a **Super Admin Desk (Real-Time 2-Way)**, ko WhatsApp **07063759080**, ko Email **m2premium.bus@gmail.com**.';
    } else {
      fallbackReply =
        'Ok Master, I reviewed your request through M2 Alpha Ai Resolver. Please check your network status, verify account sync inside Navigation Drawer → Profile, or run **Reload & Opt** if UI state appears stale. If you need direct human escalation right now, switch to **Super Admin Desk (Real-Time 2-Way)**, WhatsApp **07063759080**, or Email **m2premium.bus@gmail.com**.';
    }

    return res.json({
      success: true,
      resolver: 'M2 Alpha Ai Assistant',
      reply: fallbackReply,
      liveAi: false,
    });
  });

  // 8. Email Support — Submit & track ticket to m2premium.bus@gmail.com
  router.get('/email-tickets', (req: Request, res: Response) => {
    const email = sanitizeText(req.query.email, 160).toLowerCase();
    const store = loadSupportStore();
    const tickets = email
      ? store.emailTickets.filter((t) => t.fromEmail.toLowerCase() === email)
      : store.emailTickets.slice(0, 15);
    return res.json({ success: true, tickets });
  });

  router.post('/email-ticket', (req: Request, res: Response) => {
    const fromEmail = sanitizeText(req.body?.fromEmail, 160) || 'user@m2intelligence.local';
    const fromName = sanitizeText(req.body?.fromName, 80) || 'Master User';
    const category = sanitizeText(req.body?.category, 60) || 'General Support';
    const subject = sanitizeText(req.body?.subject, 160);
    const message = sanitizeText(req.body?.message, 4000);
    const sessionId = sanitizeSessionId(req.body?.sessionId);

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        error: 'Both subject and message are required.',
      });
    }
    if (req.body?.fromEmail && !isValidEmail(fromEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid sender email address.',
      });
    }

    const now = Date.now();
    const ticket: EmailSupportTicket = {
      id: `mail-${now}-${crypto.randomBytes(2).toString('hex')}`,
      ticketCode: makeTicketCode('M2-MAIL'),
      fromEmail,
      fromName,
      toEmail: SUPPORT_CHANNEL_CONFIG.emailSupport.email,
      category,
      subject,
      message,
      status: 'received',
      createdAt: now,
    };

    const store = loadSupportStore();
    store.emailTickets.unshift(ticket);
    store.channelLogs.unshift({
      id: `log-${now}`,
      channel: 'email_support',
      sessionId,
      summary: `Email ticket ${ticket.ticketCode}: ${subject}`,
      timestamp: now,
    });
    saveSupportStore(store);

    return res.json({
      success: true,
      ticket,
      mailtoHref: `mailto:${SUPPORT_CHANNEL_CONFIG.emailSupport.email}?subject=${encodeURIComponent(
        `[${ticket.ticketCode}] ${subject}`
      )}&body=${encodeURIComponent(
        `Ticket ID: ${ticket.ticketCode}\nCategory: ${category}\nFrom: ${fromName} (${fromEmail})\n\n${message}`
      )}`,
    });
  });

  // 9. Channel Dispatch Log (tracks WhatsApp / instant channel launches cleanly)
  router.post('/channel-log', (req: Request, res: Response) => {
    const channelRaw = req.body?.channel;
    const channel: ChannelDispatchLog['channel'] =
      channelRaw === 'whatsapp_support' ||
      channelRaw === 'email_support' ||
      channelRaw === 'm2_alpha_ai' ||
      channelRaw === 'super_admin_desk'
        ? channelRaw
        : 'whatsapp_support';
    const sessionId = sanitizeSessionId(req.body?.sessionId);
    const summary = sanitizeText(req.body?.summary, 240) || `Opened ${channel}`;

    const store = loadSupportStore();
    store.channelLogs.unshift({
      id: `log-${Date.now()}`,
      channel,
      sessionId,
      summary,
      timestamp: Date.now(),
    });
    saveSupportStore(store);
    return res.json({ success: true });
  });

  return router;
}
