/**
 * M2 Intelligence AI — Unified Per-Account Shared Chat Memory
 *
 * Links every non-deleted conversation belonging to the currently signed-in account
 * into one unified memory index so the user can open any new chat (Chart B), ask
 * about an earlier chat's heading/title (Chart A), receive an accurate summary, and
 * continue right where it stopped without duplicating work already done.
 *
 * Privacy guarantee: only receives conversations already scoped to the active account
 * from ConversationStore. Deleted chats and the Development Environment workspace are
 * strictly excluded.
 */

import type { SavedConversation } from './ConversationStore.js';
import { DEV_ENVIRONMENT_CONV_ID } from './ConversationStore.js';

export interface SharedChatDigest {
  id: string;
  title: string;
  updatedAt: number;
  messageCount: number;
  headings: string[];
  cmdTitles: string[];
  summary: string;
  recentExcerpt: string;
  isCurrent: boolean;
}

const MAX_INDEX_CHATS = 28;
const MAX_MATCHED_CHATS = 2;
const MAX_TOTAL_CHARS = 3800;
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'what', 'when', 'where', 'which',
  'have', 'has', 'had', 'are', 'was', 'were', 'will', 'would', 'could', 'should', 'about',
  'into', 'your', 'our', 'their', 'can', 'how', 'why', 'who', 'all', 'just', 'like', 'some',
  'more', 'very', 'been', 'also', 'then', 'than', 'them', 'they', 'there', 'here', 'make',
  'give', 'tell', 'show', 'summary', 'summarize', 'continue', 'resume', 'chat', 'chart',
  'history', 'project', 'work', 'task', 'previous', 'earlier', 'last', 'new',
  // Common Hausa stopwords
  'kuma', 'amma', 'wannan', 'waccan', 'wancan', 'abinda', 'akan', 'acikin', 'cikin', 'zuwa',
  'daga', 'cema', 'cewa', 'muke', 'muka', 'mukayi', 'nawa', 'nace', 'nayi', 'zanyi', 'zani',
  'kawai', 'dole', 'domin', 'shine', 'sannan', 'kowane', 'koma', 'kokuwa', 'baki', 'daya',
  'fara', 'cigaba', 'ci', 'gaba', 'bani', 'ban', 'banyi', 'aikin', 'aiki', 'sabo', 'sabon',
  'heading', 'tsohon', 'dama', 'inda', 'tsaya',
]);

function normalizeText(value: string): string {
  return (value || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function tokenizeKeywords(text: string): string[] {
  const words = normalizeText(text)
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

function extractHeadingsAndCmds(conv: SavedConversation): {
  headings: string[];
  cmdTitles: string[];
} {
  const headings: string[] = [];
  const cmdTitles: string[] = [];
  const seenH = new Set<string>();
  const seenC = new Set<string>();

  for (const msg of conv.messages || []) {
    const content = typeof msg?.content === 'string' ? msg.content : '';
    if (!content) continue;

    // Extract CMD fence block headings
    const cmdRegex = /```(?:m2cmd|cmd-instruction|cmd|command)\s*\n([\s\S]*?)```/gi;
    let cmdMatch: RegExpExecArray | null;
    while ((cmdMatch = cmdRegex.exec(content)) !== null) {
      const firstLine = (cmdMatch[1] || '')
        .split('\n')
        .map((l) => l.replace(/^#{1,6}\s*/, '').replace(/^\*\*|\*\*$/g, '').trim())
        .find((l) => l.length > 2 && !/^(?:target\s+)?version\s*[:\-]/i.test(l));
      if (firstLine) {
        const clean = firstLine.slice(0, 80);
        const key = clean.toLowerCase();
        if (!seenC.has(key)) {
          seenC.add(key);
          cmdTitles.push(clean);
        }
      }
      if (cmdTitles.length >= 6) break;
    }

    // Extract markdown headings from assistant messages
    if (msg.role === 'assistant') {
      const lines = content.split('\n');
      for (const rawLine of lines) {
        const m = rawLine.match(/^#{1,3}\s+(.+)$/);
        if (!m) continue;
        const clean = m[1].replace(/\*\*/g, '').replace(/`/g, '').trim().slice(0, 72);
        const key = clean.toLowerCase();
        if (clean.length >= 3 && !seenH.has(key)) {
          seenH.add(key);
          headings.push(clean);
          if (headings.length >= 6) break;
        }
      }
    }
  }

  return { headings, cmdTitles };
}

function summarizeConversation(conv: SavedConversation): string {
  if (conv.summary && conv.summary.trim().length >= 12) {
    return conv.summary.replace(/\s+/g, ' ').trim().slice(0, 220);
  }
  const userMsgs = (conv.messages || []).filter(
    (m) => m.role === 'user' && typeof m.content === 'string' && m.content.trim().length > 0
  );
  const lastAsst = [...(conv.messages || [])]
    .reverse()
    .find(
      (m) =>
        m.role === 'assistant' &&
        !m.metadata?.isError &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    );

  const firstTopic = userMsgs[0]?.content.replace(/\s+/g, ' ').trim().slice(0, 120) || '';
  const lastTopic =
    userMsgs.length > 1
      ? userMsgs[userMsgs.length - 1].content.replace(/\s+/g, ' ').trim().slice(0, 110)
      : '';
  const lastOutcome = lastAsst
    ? lastAsst.content
        .replace(/```[\s\S]*?```/g, '[CMD/code block]')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 140)
    : '';

  const parts: string[] = [];
  if (firstTopic) parts.push(`Started: ${firstTopic}`);
  if (lastTopic && lastTopic !== firstTopic) parts.push(`Latest request: ${lastTopic}`);
  if (lastOutcome) parts.push(`Last reply: ${lastOutcome}`);
  return parts.join(' | ').slice(0, 260) || 'Empty conversation';
}

function buildRecentExcerpt(conv: SavedConversation): string {
  const usable = (conv.messages || [])
    .filter(
      (m) =>
        !m.metadata?.isError &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0 &&
        m.id !== 'msg-welcome'
    )
    .slice(-6);
  if (usable.length === 0) return '';

  const lines = usable.map((m) => {
    const who = m.role === 'user' ? 'User' : 'M2';
    const compact = m.content
      .replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_all, lang, body) => {
        const firstLine = String(body || '')
          .split('\n')
          .map((l) => l.trim())
          .find(Boolean);
        return `[${lang || 'code'}: ${(firstLine || '').slice(0, 60)}]`;
      })
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);
    return `  ${who}: ${compact}`;
  });

  return lines.join('\n').slice(0, 950);
}

function isCrossChatRecallQuery(prompt: string): boolean {
  return /\b(chart|chat|history|previous|earlier|other\s+chat|another\s+chat|last\s+chat|heading|summary|summarize|continue|resume|repeat|duplicate|remember|tsohon|baya|aikin\s+da|muka\s+fara|mukayi|na\s+fara|na\s+bude|sabon\s+chart|sabon\s+chat|cigaba|ci\s+gaba|takaita|bayanin|bayanan|wani\s+chart|wani\s+chat|maimaita)\b/i.test(
    prompt
  );
}

function scoreConversationMatch(digest: SharedChatDigest, conv: SavedConversation, prompt: string): number {
  if (digest.isCurrent) return -1;
  const normPrompt = normalizeText(prompt);
  if (!normPrompt) return 0;

  let score = 0;
  const normTitle = normalizeText(digest.title);
  if (normTitle.length >= 3 && normTitle !== 'new chat' && normTitle !== 'new conversation') {
    if (normPrompt.includes(normTitle)) {
      score += 50;
    } else {
      const titleTokens = tokenizeKeywords(normTitle);
      for (const tok of titleTokens) {
        if (normPrompt.includes(tok)) score += 10;
      }
    }
  }

  for (const h of digest.headings) {
    const nh = normalizeText(h);
    if (nh.length >= 4 && normPrompt.includes(nh)) score += 28;
  }
  for (const c of digest.cmdTitles) {
    const nc = normalizeText(c);
    if (nc.length >= 4 && normPrompt.includes(nc)) score += 28;
  }

  const promptTokens = tokenizeKeywords(prompt);
  if (promptTokens.length > 0) {
    const hay = normalizeText(
      [digest.title, digest.summary, ...digest.headings, ...digest.cmdTitles].join(' ')
    );
    const bodyHay = normalizeText(
      (conv.messages || [])
        .slice(-10)
        .map((m) => m.content || '')
        .join(' ')
        .slice(0, 3500)
    );
    for (const tok of promptTokens) {
      if (hay.includes(tok)) score += 5;
      else if (bodyHay.includes(tok)) score += 2;
    }
  }

  return score;
}

export function buildSharedChatDigests(
  conversations: readonly SavedConversation[],
  currentChatId?: string | null
): SharedChatDigest[] {
  return [...conversations]
    .filter((c) => c && c.id && c.id !== DEV_ENVIRONMENT_CONV_ID)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .map((conv) => {
      const { headings, cmdTitles } = extractHeadingsAndCmds(conv);
      const realMessages = (conv.messages || []).filter(
        (m) => m.id !== 'msg-welcome' && typeof m.content === 'string' && m.content.trim().length > 0
      );
      return {
        id: conv.id,
        title: conv.title || 'Untitled Chat',
        updatedAt: conv.updatedAt || conv.createdAt || 0,
        messageCount: realMessages.length,
        headings,
        cmdTitles,
        summary: summarizeConversation(conv),
        recentExcerpt: '',
        isCurrent: Boolean(currentChatId && conv.id === currentChatId),
      };
    });
}

export function buildSharedChatMemoryContext(params: {
  conversations: readonly SavedConversation[];
  currentChatId?: string | null;
  prompt: string;
}): string {
  const { conversations, currentChatId, prompt } = params;
  const eligible = [...conversations]
    .filter(
      (c) =>
        c &&
        c.id &&
        c.id !== DEV_ENVIRONMENT_CONV_ID &&
        c.id !== currentChatId &&
        Array.isArray(c.messages) &&
        c.messages.some((m) => m.id !== 'msg-welcome' && (m.content || '').trim().length > 0)
    )
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  if (eligible.length === 0) return '';

  const convById = new Map(eligible.map((c) => [c.id, c]));
  const digests = buildSharedChatDigests(eligible, currentChatId);
  const indexSlice = digests.slice(0, MAX_INDEX_CHATS);

  const indexLines = indexSlice.map((d, idx) => {
    const dateStr = d.updatedAt ? new Date(d.updatedAt).toISOString().slice(0, 10) : 'recent';
    const metaParts = [`${d.messageCount} msgs`, dateStr];
    if (d.cmdTitles.length > 0) {
      metaParts.push(`CMDs: ${d.cmdTitles.slice(0, 3).join('; ')}`);
    } else if (d.headings.length > 0) {
      metaParts.push(`Headings: ${d.headings.slice(0, 3).join('; ')}`);
    }
    const shortSum = d.summary.slice(0, 130);
    return `${idx + 1}. "${d.title}" (${metaParts.join(' | ')}) — ${shortSum}`;
  });

  // Select best matching prior chats for deep continuation context
  const scored = digests
    .map((d) => {
      const conv = convById.get(d.id);
      return conv ? { digest: d, conv, score: scoreConversationMatch(d, conv, prompt) } : null;
    })
    .filter((x): x is { digest: SharedChatDigest; conv: SavedConversation; score: number } => Boolean(x))
    .sort((a, b) => b.score - a.score || b.digest.updatedAt - a.digest.updatedAt);

  const recallIntent = isCrossChatRecallQuery(prompt);
  let matched = scored.filter((x) => x.score >= 8).slice(0, MAX_MATCHED_CHATS);
  if (matched.length === 0 && recallIntent && scored.length > 0) {
    matched = scored.slice(0, MAX_MATCHED_CHATS);
  }

  const sections: string[] = [
    'OTHER SAVED CHATS IN THIS ACCOUNT (ONE UNIFIED MEMORY — chats differ only by name; never repeat or duplicate finished work):',
    indexLines.join('\n'),
  ];

  if (matched.length > 0) {
    const detailBlocks = matched.map(({ digest, conv }) => {
      const excerpt = buildRecentExcerpt(conv);
      const header = `- "${digest.title}"`;
      const cmdLine =
        digest.cmdTitles.length > 0 ? `\n  Completed/Drafted CMDs: ${digest.cmdTitles.join(', ')}` : '';
      const headingLine =
        digest.headings.length > 0 ? `\n  Headings: ${digest.headings.join(', ')}` : '';
      const summaryLine = `\n  Summary: ${digest.summary}`;
      const excerptLine = excerpt ? `\n  Recent turns:\n${excerpt}` : '';
      return `${header}${summaryLine}${headingLine}${cmdLine}${excerptLine}`;
    });
    sections.push(`MATCHED PRIOR CHAT CONTEXT (use this to summarize and continue cleanly without duplicating):\n${detailBlocks.join('\n\n')}`);
  }

  return sections.join('\n\n').slice(0, MAX_TOTAL_CHARS);
}
