/**
 * M2 Intelligence AI — Instant Support Channels Center
 * Configured & active 4-channel support suite:
 * 1. Super Admin Desk (Real-Time 2-Way via SSE)
 * 2. M2 Alpha Ai Assistant (Alpha Ai Resolver)
 * 3. WhatsApp Support (07063759080)
 * 4. Email Support (m2premium.bus@gmail.com)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Shield,
  Sparkles,
  Phone,
  Mail,
  Send,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  ArrowUpRight,
  Lock,
  CheckCircle2,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import { AccountManager } from '../core/auth/AccountManager.js';
import { useHistoryOverlay, useModuleSubTab } from '../core/navigation/useBackNavigation.js';
import { MasterAuthClient, type MasterAuthState } from '../core/security/MasterAuthClient.js';
import { M2MasterGate } from './security/M2MasterGate.js';

export type SupportChannelId =
  | 'super_admin_desk'
  | 'm2_alpha_ai'
  | 'whatsapp_support'
  | 'email_support';

interface SupportChatMessage {
  id: string;
  sender: 'user' | 'admin' | 'system';
  senderName: string;
  text: string;
  timestamp: number;
}

interface AdminDeskThread {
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

interface AlphaChatItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

interface EmailTicketView {
  id: string;
  ticketCode: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  createdAt: number;
}

interface SupportCenterPanelProps {
  compact?: boolean;
  onBackToChat?: () => void;
}

const SUPPORT_SESSION_STORAGE_KEY = 'm2_support_session_id_v1';
const WHATSAPP_LOCAL = '07063759080';
const WHATSAPP_INTL = '2347063759080';
const SUPPORT_EMAIL = 'm2premium.bus@gmail.com';

function getOrCreateSupportSessionId(): string {
  try {
    const existing = localStorage.getItem(SUPPORT_SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = `m2sup_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SUPPORT_SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return 'm2sup_default';
  }
}

export const SupportCenterPanel: React.FC<SupportCenterPanelProps> = ({
  compact = false,
  onBackToChat,
}) => {
  const userProfile = AccountManager.getInstance().getProfile();
  const sessionId = useMemo(() => getOrCreateSupportSessionId(), []);

  const [activeChannel, setActiveChannel] = useModuleSubTab<SupportChannelId>(
    'support',
    'super_admin_desk',
    'channel'
  );
  const [channelHealth, setChannelHealth] = useState<{
    aiConfigured: boolean;
    openThreadsCount: number;
    emailTicketsCount: number;
  }>({ aiConfigured: true, openThreadsCount: 0, emailTicketsCount: 0 });

  // 1. Super Admin Desk state (Real-Time 2-Way SSE)
  const [deskMode, setDeskMode] = useState<'user' | 'admin'>('user');
  const [userThread, setUserThread] = useState<AdminDeskThread | null>(null);
  const [deskInput, setDeskInput] = useState('');
  const [deskSending, setDeskSending] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [deskError, setDeskError] = useState<string | null>(null);

  // Admin 2-Way Reply Console state
  const [masterAuth, setMasterAuth] = useState<MasterAuthState>(() =>
    MasterAuthClient.getInstance().getState()
  );
  const [adminThreads, setAdminThreads] = useState<AdminDeskThread[]>([]);
  const [selectedAdminSessionId, setSelectedAdminSessionId] = useState<string | null>(null);
  const [adminReplyInput, setAdminReplyInput] = useState('');
  const [adminReplySending, setAdminReplySending] = useState(false);

  // 2. M2 Alpha Ai Assistant state
  const [alphaMessages, setAlphaMessages] = useState<AlphaChatItem[]>([
    {
      id: 'alpha-welcome',
      role: 'model',
      text: 'Ok Master, M2 Alpha Ai Resolver yana aiki kai tsaye. Faɗa min matsalar da kake fuskanta (chat, sync, voice, ko M2 apps) domin mu warware ta nan take.',
      timestamp: Date.now(),
    },
  ]);
  const [alphaInput, setAlphaInput] = useState('');
  const [alphaLoading, setAlphaLoading] = useState(false);

  // 3. WhatsApp Support state
  const [waMessage, setWaMessage] = useState(
    `Hello M2 Support, I need assistance on M2 Intelligence AI (${userProfile.email || userProfile.name}).`
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 4. Email Support state
  const [emailCategory, setEmailCategory] = useState('General Support');
  const [fromEmail, setFromEmail] = useState(userProfile.email || '');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailTicketResult, setEmailTicketResult] = useState<{
    ticketCode: string;
    mailtoHref: string;
  } | null>(null);
  const [emailTickets, setEmailTickets] = useState<EmailTicketView[]>([]);
  const [emailError, setEmailError] = useState<string | null>(null);

  const deskScrollRef = useRef<HTMLDivElement>(null);
  const alphaScrollRef = useRef<HTMLDivElement>(null);

  useHistoryOverlay({
    id: 'subview:support_admin_console',
    isOpen: !compact && activeChannel === 'super_admin_desk' && deskMode === 'admin',
    tier: 'subview',
    label: 'Support · Admin Reply Console',
    onClose: () => {
      setDeskMode('user');
      setSelectedAdminSessionId(null);
    },
    dismissOnEscape: false,
  });

  useHistoryOverlay({
    id: 'subview:support_admin_thread',
    isOpen: !compact && activeChannel === 'super_admin_desk' && deskMode === 'admin' && selectedAdminSessionId !== null,
    tier: 'subview',
    label: 'Support · Ticket Thread',
    onClose: () => setSelectedAdminSessionId(null),
    guardCheck: () => {
      if (adminReplySending) {
        return {
          blocked: true,
          kind: 'transaction',
          title: 'Sending Reply',
          message: 'Please wait for the support reply to send.',
          allowConfirmLeave: false,
        };
      }
      if (adminReplyInput.trim().length > 0) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Reply Draft?',
          message: 'You have an unsent admin reply typed. Discard it?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard Draft',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'subview:support_unsaved_guard',
    isOpen:
      !compact &&
      (emailSending ||
        deskSending ||
        alphaLoading ||
        Boolean(emailSubject.trim() || emailBody.trim() || deskInput.trim())),
    tier: 'subview',
    label: 'Support Draft',
    onClose: () => {
      setEmailSubject('');
      setEmailBody('');
      setDeskInput('');
    },
    dismissOnEscape: false,
    guardCheck: () => {
      if (emailSending || deskSending || alphaLoading) {
        return {
          blocked: true,
          kind: 'transaction',
          title: 'Support Submission In Progress',
          message: 'Please wait for your support message or ticket submission to complete.',
          allowConfirmLeave: false,
        };
      }
      if (emailSubject.trim() || emailBody.trim() || deskInput.trim()) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard Support Draft?',
          message: 'You have unsent text in your support message. Discard it?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard Draft',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useEffect(() => {
    const client = MasterAuthClient.getInstance();
    client.refreshStatus();
    return client.subscribe(setMasterAuth);
  }, []);

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch(`/api/support/config?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success) {
        setChannelHealth({
          aiConfigured: Boolean(data.channels?.m2AlphaAi?.aiConfigured),
          openThreadsCount: Number(data.openThreadsCount || 0),
          emailTicketsCount: Number(data.emailTicketsCount || 0),
        });
      }
    } catch {
      // Non-fatal
    }
  }, [sessionId]);

  const loadEmailTickets = useCallback(async () => {
    try {
      const q = fromEmail.trim() ? `?email=${encodeURIComponent(fromEmail.trim())}` : '';
      const res = await fetch(`/api/support/email-tickets${q}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && Array.isArray(data.tickets)) {
        setEmailTickets(data.tickets);
      }
    } catch {
      // Ignore
    }
  }, [fromEmail]);

  const loadAdminInbox = useCallback(async () => {
    if (!masterAuth.authorized) return;
    try {
      const res = await fetch('/api/support/admin-desk/tickets', {
        headers: { ...MasterAuthClient.getInstance().getAuthHeaders() },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && Array.isArray(data.threads)) {
        setAdminThreads(data.threads);
        setSelectedAdminSessionId((prev) => prev || data.threads[0]?.sessionId || null);
      }
    } catch {
      // Ignore
    }
  }, [masterAuth.authorized]);

  useEffect(() => {
    loadConfig();
    loadEmailTickets();
  }, [loadConfig, loadEmailTickets]);

  // Connect Real-Time 2-Way SSE stream for Super Admin Desk
  useEffect(() => {
    let closed = false;
    const params = new URLSearchParams({
      sessionId,
      userName: userProfile.name || 'Master User',
      userEmail: userProfile.email || '',
    });

    fetch(`/api/support/admin-desk/messages?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!closed && data?.success && data.thread) {
          setUserThread(data.thread);
        }
      })
      .catch(() => {});

    const es = new EventSource(`/api/support/admin-desk/stream?sessionId=${encodeURIComponent(sessionId)}`);
    es.onopen = () => {
      if (!closed) setSseConnected(true);
    };
    es.addEventListener('thread_update', (evt) => {
      if (closed) return;
      try {
        const parsed = JSON.parse((evt as MessageEvent).data);
        if (parsed?.thread) {
          setUserThread(parsed.thread);
          setSseConnected(true);
        }
      } catch {
        // Ignore malformed event
      }
    });
    es.onerror = () => {
      if (!closed) setSseConnected(false);
    };

    return () => {
      closed = true;
      es.close();
    };
  }, [sessionId, userProfile.name, userProfile.email]);

  // Subscribe to Admin Inbox real-time SSE updates when in Admin mode & authorized
  useEffect(() => {
    if (deskMode !== 'admin' || !masterAuth.authorized) return;
    loadAdminInbox();

    const es = new EventSource(`/api/support/admin-desk/stream?role=admin&sessionId=${encodeURIComponent(sessionId)}`);
    es.addEventListener('inbox_snapshot', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data);
        if (Array.isArray(parsed?.threads)) {
          setAdminThreads(parsed.threads);
          setSelectedAdminSessionId((prev) => prev || parsed.threads[0]?.sessionId || null);
        }
      } catch {
        // Ignore
      }
    });
    es.addEventListener('inbox_update', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data);
        if (parsed?.thread) {
          const updated = parsed.thread as AdminDeskThread;
          setAdminThreads((prev) => [updated, ...prev.filter((t) => t.sessionId !== updated.sessionId)]);
        }
      } catch {
        // Ignore
      }
    });

    return () => {
      es.close();
    };
  }, [deskMode, masterAuth.authorized, loadAdminInbox, sessionId]);

  useEffect(() => {
    if (deskScrollRef.current) {
      deskScrollRef.current.scrollTop = deskScrollRef.current.scrollHeight;
    }
  }, [userThread?.messages.length, deskMode, selectedAdminSessionId, adminThreads]);

  useEffect(() => {
    if (alphaScrollRef.current) {
      alphaScrollRef.current.scrollTop = alphaScrollRef.current.scrollHeight;
    }
  }, [alphaMessages.length]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Clipboard fallback not needed
    }
  };

  const handleSendDeskMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const text = (customText ?? deskInput).trim();
    if (!text || deskSending) return;

    setDeskSending(true);
    setDeskError(null);
    if (!customText) setDeskInput('');

    try {
      const res = await fetch('/api/support/admin-desk/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          text,
          userName: userProfile.name || 'Master User',
          userEmail: userProfile.email || '',
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success && data.thread) {
        setUserThread(data.thread);
      } else {
        setDeskError(data?.error || 'Could not deliver message to Super Admin Desk.');
      }
    } catch (err) {
      setDeskError(err instanceof Error ? err.message : 'Connection error');
    } finally {
      setDeskSending(false);
    }
  };

  const handleSendAdminReply = async (e?: React.FormEvent, statusOverride?: 'open' | 'in_progress' | 'resolved') => {
    if (e) e.preventDefault();
    const targetSessionId = selectedAdminSessionId;
    const text = adminReplyInput.trim();
    if (!targetSessionId || (!text && !statusOverride) || adminReplySending) return;

    setAdminReplySending(true);
    try {
      const res = await fetch('/api/support/admin-desk/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...MasterAuthClient.getInstance().getAuthHeaders(),
        },
        body: JSON.stringify({
          sessionId: targetSessionId,
          text,
          status: statusOverride || 'in_progress',
          statusOnly: !text && Boolean(statusOverride),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success && data.thread) {
        setAdminThreads((prev) => [data.thread, ...prev.filter((t) => t.sessionId !== data.thread.sessionId)]);
        if (text) setAdminReplyInput('');
      }
    } finally {
      setAdminReplySending(false);
    }
  };

  const handleSendAlphaQuery = async (e?: React.FormEvent, presetIssue?: string) => {
    if (e) e.preventDefault();
    const issue = (presetIssue ?? alphaInput).trim();
    if (!issue || alphaLoading) return;

    const userItem: AlphaChatItem = {
      id: `alpha-u-${Date.now()}`,
      role: 'user',
      text: issue,
      timestamp: Date.now(),
    };
    const nextHistory = [...alphaMessages, userItem];
    setAlphaMessages(nextHistory);
    if (!presetIssue) setAlphaInput('');
    setAlphaLoading(true);

    try {
      const res = await fetch('/api/support/alpha-resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          issue,
          history: alphaMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      const replyText =
        data?.reply ||
        'Ok Master, na samu saƙonka. Da fari duba haɗin yanar gizo sannan ka yi amfani da Super Admin Desk ko WhatsApp 07063759080 idan matsalar ta ci gaba.';
      setAlphaMessages((prev) => [
        ...prev,
        {
          id: `alpha-m-${Date.now()}`,
          role: 'model',
          text: replyText,
          timestamp: Date.now(),
        },
      ]);
    } catch {
      setAlphaMessages((prev) => [
        ...prev,
        {
          id: `alpha-err-${Date.now()}`,
          role: 'model',
          text: 'Ok Master, haɗin yanar gizo ya samu cikas kaɗan. Za ka iya tura saƙo kai tsaye ta Super Admin Desk, WhatsApp 07063759080, ko Email m2premium.bus@gmail.com.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setAlphaLoading(false);
    }
  };

  const handleSubmitEmailTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailSubject.trim() || !emailBody.trim() || emailSending) return;
    setEmailSending(true);
    setEmailError(null);
    setEmailTicketResult(null);

    try {
      const res = await fetch('/api/support/email-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          fromEmail: fromEmail.trim(),
          fromName: userProfile.name || 'Master User',
          category: emailCategory,
          subject: emailSubject.trim(),
          message: emailBody.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success && data.ticket) {
        setEmailTicketResult({
          ticketCode: data.ticket.ticketCode,
          mailtoHref: data.mailtoHref,
        });
        setEmailSubject('');
        setEmailBody('');
        await loadEmailTickets();
      } else {
        setEmailError(data?.error || 'Could not submit email support ticket.');
      }
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Network error submitting ticket.');
    } finally {
      setEmailSending(false);
    }
  };

  const whatsappHref = useMemo(() => {
    const text = waMessage.trim() || 'Hello M2 Intelligence AI Support, I need assistance.';
    return `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(text)}`;
  }, [waMessage]);

  const mailtoDirectHref = useMemo(() => {
    const subj = emailSubject.trim() || `[${emailCategory}] M2 Intelligence AI Support Request`;
    const body = emailBody.trim() || `Hello M2 Support Team,\n\n`;
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  }, [emailCategory, emailSubject, emailBody]);

  const activeAdminThread =
    adminThreads.find((t) => t.sessionId === selectedAdminSessionId) || adminThreads[0] || null;

  return (
    <div className={compact ? 'space-y-4' : 'max-w-4xl mx-auto space-y-5 pb-8'}>
      {/* Page Title Bar (only in full view) */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-stone-950 dark:text-white tracking-tight">
              Support &amp; Help Center
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              All 4 M2 Instant Channels are configured and active.
            </p>
          </div>
          {onBackToChat && (
            <button
              type="button"
              onClick={onBackToChat}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-900 text-white dark:bg-white dark:text-stone-900 hover:opacity-90 transition cursor-pointer"
            >
              Back to Chat
            </button>
          )}
        </div>
      )}

      {/* INSTANT CHANNELS Header + 2x2 Card Grid (matching uploaded image) */}
      <section className="space-y-2.5" aria-label="Instant Channels">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] sm:text-xs font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
            INSTANT CHANNELS
          </h3>
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            All 4 Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Super Admin Desk */}
          <button
            type="button"
            id="support-channel-super-admin"
            onClick={() => setActiveChannel('super_admin_desk')}
            className={`group p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#192231] text-center flex flex-col items-center justify-center gap-2.5 transition cursor-pointer shadow-xs ${
              activeChannel === 'super_admin_desk'
                ? 'border-2 border-[#7ed3c8] dark:border-teal-400 ring-2 ring-[#7ed3c8]/25'
                : 'border border-slate-200 dark:border-[#2a384d] hover:border-[#7ed3c8] dark:hover:border-teal-500/70'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-[#e6f7f3] dark:bg-teal-950/60 flex items-center justify-center text-[#0f766e] dark:text-teal-300">
              <Shield className="w-5 h-5" />
            </div>
            <div className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white tracking-tight">
              Super Admin Desk
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#e9f8f5] dark:bg-teal-950/70 text-[#0f766e] dark:text-teal-300 text-xs font-semibold">
              Real-Time 2-Way
            </span>
          </button>

          {/* 2. M2 Alpha Ai Assistant */}
          <button
            type="button"
            id="support-channel-alpha-ai"
            onClick={() => setActiveChannel('m2_alpha_ai')}
            className={`group p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#192231] text-center flex flex-col items-center justify-center gap-2.5 transition cursor-pointer shadow-xs ${
              activeChannel === 'm2_alpha_ai'
                ? 'border-2 border-[#7ed3c8] dark:border-teal-400 ring-2 ring-[#7ed3c8]/25'
                : 'border border-slate-200 dark:border-[#2a384d] hover:border-emerald-400 dark:hover:border-emerald-500/70'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-[#eef2f6] dark:bg-slate-800 flex items-center justify-center text-[#1e3a5f] dark:text-sky-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white tracking-tight">
              M2 Alpha Ai Assistant
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#eafbf0] dark:bg-emerald-950/70 text-[#15803d] dark:text-emerald-300 text-xs font-semibold">
              Alpha Ai Resolver
            </span>
          </button>

          {/* 3. WhatsApp Support */}
          <button
            type="button"
            id="support-channel-whatsapp"
            onClick={() => setActiveChannel('whatsapp_support')}
            className={`group p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#192231] text-center flex flex-col items-center justify-center gap-2.5 transition cursor-pointer shadow-xs ${
              activeChannel === 'whatsapp_support'
                ? 'border-2 border-[#7ed3c8] dark:border-teal-400 ring-2 ring-[#7ed3c8]/25'
                : 'border border-slate-200 dark:border-[#2a384d] hover:border-emerald-400 dark:hover:border-emerald-500/70'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-[#e7f8ee] dark:bg-emerald-950/60 flex items-center justify-center text-[#15803d] dark:text-emerald-300">
              <Phone className="w-5 h-5" />
            </div>
            <div className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white tracking-tight">
              WhatsApp Support
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#eafbf0] dark:bg-emerald-950/70 text-[#15803d] dark:text-emerald-300 text-xs font-mono font-semibold tabular-nums">
              {WHATSAPP_LOCAL}
            </span>
          </button>

          {/* 4. Email Support */}
          <button
            type="button"
            id="support-channel-email"
            onClick={() => setActiveChannel('email_support')}
            className={`group p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#192231] text-center flex flex-col items-center justify-center gap-2.5 transition cursor-pointer shadow-xs ${
              activeChannel === 'email_support'
                ? 'border-2 border-[#7ed3c8] dark:border-teal-400 ring-2 ring-[#7ed3c8]/25'
                : 'border border-slate-200 dark:border-[#2a384d] hover:border-sky-400 dark:hover:border-sky-500/70'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-[#eef2f6] dark:bg-slate-800 flex items-center justify-center text-[#1e3a5f] dark:text-sky-300">
              <Mail className="w-5 h-5" />
            </div>
            <div className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white tracking-tight">
              Email Support
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#475569] dark:text-slate-300 text-xs font-mono font-medium max-w-full truncate">
              {SUPPORT_EMAIL}
            </span>
          </button>
        </div>
      </section>

      {/* ACTIVE CHANNEL WORKSPACE */}
      <section className="rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_38%,#dde3ec_68%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_38%,#191d25_68%,#182438_100%)] p-3.5 sm:p-4 shadow-sm">
        {/* 1. SUPER ADMIN DESK WORKSPACE */}
        {activeChannel === 'super_admin_desk' && (
          <div className="space-y-3" id="workspace-super-admin-desk">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#b8cae2] dark:border-[#2b3b52]">
              <div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#0f766e] dark:text-teal-300" />
                  <h4 className="font-bold text-xs sm:text-sm text-stone-950 dark:text-white">
                    Super Admin Desk · Real-Time 2-Way
                  </h4>
                </div>
                <div className="text-[11px] text-stone-700 dark:text-stone-300 mt-0.5 flex items-center gap-2 flex-wrap">
                  <span>{sseConnected ? 'Live 2-Way Stream Connected' : 'Syncing Channel...'}</span>
                  {userThread?.ticketCode && (
                    <span className="font-mono font-semibold text-stone-900 dark:text-white">
                      · Ticket {userThread.ticketCode}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 bg-white/60 dark:bg-[#141c28] p-1 rounded-lg border border-[#b8cae2] dark:border-[#2b3b52]">
                <button
                  type="button"
                  onClick={() => setDeskMode('user')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                    deskMode === 'user'
                      ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900'
                      : 'text-stone-700 dark:text-stone-300'
                  }`}
                >
                  Live Chat
                </button>
                <button
                  type="button"
                  onClick={() => setDeskMode('admin')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer inline-flex items-center gap-1 ${
                    deskMode === 'admin'
                      ? 'bg-[#0f766e] text-white'
                      : 'text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  Admin Reply ({channelHealth.openThreadsCount})
                </button>
              </div>
            </div>

            {deskMode === 'user' ? (
              <>
                <div
                  ref={deskScrollRef}
                  className="max-h-64 overflow-y-auto space-y-2 pr-1"
                >
                  {(userThread?.messages || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-2.5 rounded-xl text-xs leading-relaxed ${
                        msg.sender === 'user'
                          ? 'ml-6 bg-stone-900 text-white dark:bg-white dark:text-stone-950 font-medium'
                          : msg.sender === 'admin'
                          ? 'mr-6 bg-[#e9f8f5] dark:bg-teal-950/70 border border-[#7ed3c8] dark:border-teal-700 text-stone-950 dark:text-teal-50 font-medium'
                          : 'bg-white/65 dark:bg-[#1c2636] border border-[#bfd0e6] dark:border-[#2d3e57] text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5 text-[10px] opacity-80 font-semibold">
                        <span>{msg.senderName}</span>
                        <span className="font-mono tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="whitespace-pre-wrap">{msg.text}</div>
                    </div>
                  ))}
                </div>

                {deskError && (
                  <div className="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                    {deskError}
                  </div>
                )}

                <form onSubmit={(e) => handleSendDeskMessage(e)} className="flex items-center gap-2">
                  <input
                    type="text"
                    id="input-super-admin-desk"
                    value={deskInput}
                    onChange={(e) => setDeskInput(e.target.value)}
                    placeholder="Message Super Admin Desk in real-time..."
                    className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs font-medium text-stone-950 dark:text-white placeholder:text-stone-500 focus:outline-hidden focus:ring-2 focus:ring-[#0f766e]/40"
                  />
                  <button
                    type="submit"
                    disabled={deskSending || !deskInput.trim()}
                    className="px-3.5 py-2 rounded-xl bg-[#0f766e] hover:bg-[#0d625b] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition cursor-pointer shrink-0"
                  >
                    {deskSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Send</span>
                  </button>
                </form>
              </>
            ) : !masterAuth.authorized ? (
              <M2MasterGate
                compact
                contextLabel="Super Admin 2-Way Reply Console"
                onUnlocked={() => loadAdminInbox()}
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    Active User Threads ({adminThreads.length})
                  </span>
                  <button
                    type="button"
                    onClick={loadAdminInbox}
                    className="text-[11px] font-medium px-2 py-1 rounded-lg bg-white/70 dark:bg-[#1a2434] border border-[#b8cae2] dark:border-[#2d3d54] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Refresh
                  </button>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {adminThreads.map((t) => (
                    <button
                      key={t.sessionId}
                      type="button"
                      onClick={() => setSelectedAdminSessionId(t.sessionId)}
                      className={`px-2.5 py-1.5 rounded-lg text-left text-[11px] border whitespace-nowrap transition cursor-pointer ${
                        activeAdminThread?.sessionId === t.sessionId
                          ? 'bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-stone-900'
                          : 'bg-white/75 dark:bg-[#1a2434] border-[#b8cae2] dark:border-[#2d3d54] text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <span className="font-bold">{t.ticketCode}</span> · {t.userName} ({t.status})
                    </button>
                  ))}
                </div>

                {activeAdminThread ? (
                  <div className="space-y-2.5">
                    <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-white/55 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54]">
                      {activeAdminThread.messages.map((m) => (
                        <div key={m.id} className="text-xs">
                          <span className="font-bold text-stone-950 dark:text-white">{m.senderName}: </span>
                          <span className="text-stone-800 dark:text-stone-200">{m.text}</span>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={(e) => handleSendAdminReply(e)} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={adminReplyInput}
                        onChange={(e) => setAdminReplyInput(e.target.value)}
                        placeholder={`Reply to ${activeAdminThread.userName}...`}
                        className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs text-stone-950 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={adminReplySending || !adminReplyInput.trim()}
                        className="px-3 py-2 rounded-xl bg-[#0f766e] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Reply 2-Way
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendAdminReply(undefined, 'resolved')}
                        className="px-2.5 py-2 rounded-xl bg-stone-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Resolve
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="text-xs text-stone-600 dark:text-stone-400 p-3 bg-white/50 dark:bg-[#131b26] rounded-xl">
                    No active threads yet.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. M2 ALPHA AI ASSISTANT WORKSPACE */}
        {activeChannel === 'm2_alpha_ai' && (
          <div className="space-y-3" id="workspace-alpha-ai">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#b8cae2] dark:border-[#2b3b52]">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#15803d] dark:text-emerald-400" />
                  <h4 className="font-bold text-xs sm:text-sm text-stone-950 dark:text-white">
                    M2 Alpha Ai Assistant · Alpha Ai Resolver
                  </h4>
                </div>
                <p className="text-[11px] text-stone-700 dark:text-stone-300 mt-0.5">
                  Instant automated diagnostics {channelHealth.aiConfigured ? '· Gemini Live Active' : '· Fast Local Resolver Active'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'How do I sync my chats across devices?',
                'Voice Mode or mic troubleshooting',
                'Tell me about M2 Wallet & M2 Apps',
                'How to escalate to Super Admin Desk?',
              ].map((quickPrompt) => (
                <button
                  key={quickPrompt}
                  type="button"
                  onClick={() => handleSendAlphaQuery(undefined, quickPrompt)}
                  className="px-2.5 py-1 rounded-lg bg-white/75 dark:bg-[#192334] hover:bg-white dark:hover:bg-[#223047] border border-[#b8cae2] dark:border-[#2c3c54] text-[11px] font-medium text-stone-800 dark:text-stone-200 transition cursor-pointer"
                >
                  {quickPrompt}
                </button>
              ))}
            </div>

            <div ref={alphaScrollRef} className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {alphaMessages.map((m) => (
                <div
                  key={m.id}
                  className={`p-2.5 rounded-xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-6 bg-stone-900 text-white dark:bg-white dark:text-stone-950 font-medium'
                      : 'mr-4 bg-white/85 dark:bg-[#192334] border border-[#b8cae2] dark:border-[#2d3e57] text-stone-900 dark:text-stone-100'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>
                  {m.role === 'model' && m.id !== 'alpha-welcome' && (
                    <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChannel('super_admin_desk');
                          handleSendDeskMessage(undefined, `Escalated from Alpha AI: ${m.text.slice(0, 240)}`);
                        }}
                        className="text-[11px] font-semibold text-[#0f766e] dark:text-teal-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                        Escalate to Super Admin Desk
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {alphaLoading && (
                <div className="p-2.5 rounded-xl bg-white/75 dark:bg-[#192334] text-xs text-stone-700 dark:text-stone-300 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#15803d]" />
                  <span>M2 Alpha Ai Resolver is analyzing...</span>
                </div>
              )}
            </div>

            <form onSubmit={(e) => handleSendAlphaQuery(e)} className="flex items-center gap-2">
              <input
                type="text"
                id="input-alpha-ai-resolver"
                value={alphaInput}
                onChange={(e) => setAlphaInput(e.target.value)}
                placeholder="Ask M2 Alpha Ai Resolver to diagnose or fix an issue..."
                className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs font-medium text-stone-950 dark:text-white placeholder:text-stone-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-600/40"
              />
              <button
                type="submit"
                disabled={alphaLoading || !alphaInput.trim()}
                className="px-3.5 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Resolve</span>
              </button>
            </form>
          </div>
        )}

        {/* 3. WHATSAPP SUPPORT WORKSPACE */}
        {activeChannel === 'whatsapp_support' && (
          <div className="space-y-3" id="workspace-whatsapp-support">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#b8cae2] dark:border-[#2b3b52]">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#15803d] dark:text-emerald-400" />
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-stone-950 dark:text-white">
                    WhatsApp Support · Direct Line Active
                  </h4>
                  <p className="text-[11px] text-stone-700 dark:text-stone-300 font-mono tabular-nums">
                    Official Line: {WHATSAPP_LOCAL} (+234 706 375 9080)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy('whatsapp', WHATSAPP_LOCAL)}
                className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#1a2434] border border-[#b8cae2] dark:border-[#2d3d54] text-xs font-semibold text-stone-900 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'whatsapp' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'whatsapp' ? 'Copied' : 'Copy Number'}</span>
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Pre-filled WhatsApp Message
              </label>
              <textarea
                rows={3}
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs font-medium text-stone-950 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-600/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  fetch('/api/support/channel-log', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      channel: 'whatsapp_support',
                      sessionId,
                      summary: waMessage.slice(0, 120),
                    }),
                  }).catch(() => {});
                }}
                className="px-4 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Open WhatsApp Chat ({WHATSAPP_LOCAL})</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <a
                href={`tel:+${WHATSAPP_INTL}`}
                className="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-[#1a2434] hover:bg-white dark:hover:bg-[#233146] border border-[#b8cae2] dark:border-[#2c3c54] text-stone-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <Phone className="w-3.5 h-3.5 text-[#15803d] dark:text-emerald-400" />
                <span>Call {WHATSAPP_LOCAL}</span>
              </a>
            </div>
          </div>
        )}

        {/* 4. EMAIL SUPPORT WORKSPACE */}
        {activeChannel === 'email_support' && (
          <div className="space-y-3" id="workspace-email-support">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#b8cae2] dark:border-[#2b3b52]">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#1e3a5f] dark:text-sky-300" />
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-stone-950 dark:text-white">
                    Email Support · {SUPPORT_EMAIL}
                  </h4>
                  <p className="text-[11px] text-stone-700 dark:text-stone-300">
                    Submit a tracked ticket or open directly in your mail app
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy('email', SUPPORT_EMAIL)}
                className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#1a2434] border border-[#b8cae2] dark:border-[#2d3d54] text-xs font-semibold text-stone-900 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'email' ? 'Copied' : 'Copy Email'}</span>
              </button>
            </div>

            <form onSubmit={handleSubmitEmailTicket} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-800 dark:text-stone-200 mb-1">
                    Category
                  </label>
                  <select
                    value={emailCategory}
                    onChange={(e) => setEmailCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs text-stone-950 dark:text-white"
                  >
                    <option value="General Support">General Support</option>
                    <option value="Account & Cloud Sync">Account &amp; Cloud Sync</option>
                    <option value="Technical / Bug Report">Technical / Bug Report</option>
                    <option value="M2 Ecosystem & Business">M2 Ecosystem &amp; Business</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-800 dark:text-stone-200 mb-1">
                    Your Reply Email
                  </label>
                  <input
                    type="email"
                    value={fromEmail}
                    onChange={(e) => setFromEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full px-2.5 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs text-stone-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-800 dark:text-stone-200 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Brief summary of your support request..."
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs text-stone-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-800 dark:text-stone-200 mb-1">
                  Message
                </label>
                <textarea
                  rows={3}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Describe what happened or how M2 Support can assist..."
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-[#131b26] border border-[#b8cae2] dark:border-[#2c3c54] text-xs text-stone-950 dark:text-white"
                />
              </div>

              {emailError && (
                <div className="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                  {emailError}
                </div>
              )}

              {emailTicketResult && (
                <div className="p-2.5 rounded-xl bg-[#eafbf0] dark:bg-emerald-950/60 border border-emerald-400/50 text-emerald-900 dark:text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Ticket logged: <strong className="font-mono">{emailTicketResult.ticketCode}</strong>
                  </span>
                  <a
                    href={emailTicketResult.mailtoHref}
                    className="font-semibold underline inline-flex items-center gap-1"
                  >
                    Open in Mail App
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={emailSending || !emailSubject.trim() || !emailBody.trim()}
                  className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-white dark:text-stone-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition cursor-pointer"
                >
                  {emailSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Submit Support Ticket</span>
                </button>

                <a
                  href={mailtoDirectHref}
                  className="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-[#1a2434] hover:bg-white dark:hover:bg-[#233146] border border-[#b8cae2] dark:border-[#2c3c54] text-stone-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Open Email App</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </form>

            {emailTickets.length > 0 && (
              <div className="pt-2 border-t border-[#b8cae2] dark:border-[#2b3b52] space-y-1.5">
                <div className="text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                  Recent Support Tickets ({emailTickets.length})
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {emailTickets.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="px-2.5 py-1.5 rounded-lg bg-white/70 dark:bg-[#161f2e] border border-[#b8cae2] dark:border-[#2b3b52] flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="truncate font-medium text-stone-900 dark:text-stone-100">
                        <span className="font-mono font-bold mr-1.5">{t.ticketCode}</span>
                        {t.subject}
                      </span>
                      <span className="font-mono uppercase text-[10px] text-emerald-700 dark:text-emerald-400 shrink-0">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
