/**
 * M2 Intelligence AI — Duplicate CMD Detection Engine
 * Detects genuine exact, CMD-ID, semantically equivalent, and already-queued duplicate CMDs
 * without false-flagging distinct instructions, failed retries, or the active draft itself.
 */

export type CmdDuplicateMatchType = 'exact' | 'cmd_id' | 'similar' | 'queued';

export interface CmdDuplicateCandidate {
  id: string;
  title: string;
  command: string;
  status: string;
  executedAt?: number;
  updatedAt?: number;
}

export interface CmdQueuedCandidate {
  id: string;
  title: string;
  content: string;
  kind: string;
  targetProjectId?: string | null;
  createdAt?: number;
}

export interface CmdDuplicateResult {
  isDuplicate: boolean;
  severity: 'none' | 'warning' | 'exact';
  matchType?: CmdDuplicateMatchType;
  similarity: number;
  matchedEntry?: {
    id: string;
    title: string;
    command: string;
    status: string;
    executedAt?: number;
    updatedAt?: number;
  };
  reason?: string;
}

const CMD_STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'into',
  'from',
  'that',
  'this',
  'your',
  'will',
  'can',
  'should',
  'must',
  'all',
  'any',
  'are',
  'is',
  'in',
  'on',
  'to',
  'of',
  'by',
  'an',
  'as',
  'be',
  'it',
  'or',
  'at',
  'without',
  'cleanly',
  'existing',
  'active',
  'app',
  'application',
  'module',
  'modules',
  'feature',
  // Template / instructional scaffolding terms that appear across unrelated CMDs
  'inspect',
  'update',
  'place',
  'duplicating',
  'duplicate',
  'files',
  'file',
  'implement',
  'proper',
  'persistence',
  'handling',
  'integrate',
  'flows',
  'flow',
  'preserve',
  'behavior',
  'ensure',
  'modify',
  'step',
  'steps',
  'cmd',
  'm2',
]);

export function normalizeCmdForMatch(raw: string): string {
  return (raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/```[a-z0-9_-]*/gi, ' ')
    .replace(/```/g, ' ')
    .split('\n')
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,6}\s*/, '')
        .replace(/^(?:\d+[.)]|[-*+])\s+/, '')
        .replace(/[*_`~]/g, '')
        .trim()
    )
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractCmdIdTag(raw: string): string | null {
  const match = (raw || '').match(/\b(M2-CMD-[A-Z0-9-]{2,})\b/i);
  return match ? match[1].toUpperCase() : null;
}

function isGenericSequentialCmdTag(tag: string | null): boolean {
  if (!tag) return true;
  return /^M2-CMD-(?:\d+|FEATURE-UPGRADE(?:-\d+)?|UPGRADE(?:-\d+)?|TASK(?:-\d+)?)$/i.test(tag);
}

function stripCmdBoilerplate(normalized: string): string {
  return normalized
    .replace(/\bm2-cmd-[a-z0-9-]+\b/gi, ' ')
    .replace(/\binspect existing modules for\b/gi, ' ')
    .replace(/\band update in place without duplicating files\b/gi, ' ')
    .replace(/\bwith proper validation state persistence and error handling\b/gi, ' ')
    .replace(/\bcleanly into active ui flows and preserve existing behavior\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeCmdMeaningful(normalized: string): Set<string> {
  const tokens = normalized
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !CMD_STOPWORDS.has(t));
  return new Set(tokens);
}

function bigramDice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const counts = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    counts.set(bg, (counts.get(bg) || 0) + 1);
  }
  let hits = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const n = counts.get(bg) || 0;
    if (n > 0) {
      counts.set(bg, n - 1);
      hits += 1;
    }
  }
  return (2 * hits) / (a.length - 1 + (b.length - 1));
}

function pairMetrics(na: string, nb: string): { jaccard: number; combined: number; sharedTokens: number } {
  if (!na || !nb) return { jaccard: 0, combined: 0, sharedTokens: 0 };
  if (na === nb) return { jaccard: 1, combined: 1, sharedTokens: 999 };

  const ta = tokenizeCmdMeaningful(na);
  const tb = tokenizeCmdMeaningful(nb);
  let jaccard = 0;
  let sharedTokens = 0;
  if (ta.size > 0 && tb.size > 0) {
    for (const tok of ta) {
      if (tb.has(tok)) sharedTokens += 1;
    }
    const union = ta.size + tb.size - sharedTokens;
    jaccard = union > 0 ? sharedTokens / union : 0;
  }

  const dice = bigramDice(na, nb);
  const shorter = Math.min(na.length, nb.length);
  const longer = Math.max(na.length, nb.length);
  if (shorter >= 14 && (na.includes(nb) || nb.includes(na)) && shorter / longer >= 0.78 && jaccard >= 0.72) {
    const combined = Math.max(0.88, dice, jaccard);
    return { jaccard, combined, sharedTokens };
  }

  // Never let bigram overlap override low domain-token similarity
  const combined = jaccard >= 0.55 ? 0.65 * jaccard + 0.35 * dice : jaccard;
  return { jaccard, combined, sharedTokens };
}

export function computeCmdSimilarity(rawA: string, rawB: string): number {
  const na = normalizeCmdForMatch(rawA);
  const nb = normalizeCmdForMatch(rawB);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const full = pairMetrics(na, nb);
  const bodyA = stripCmdBoilerplate(na);
  const bodyB = stripCmdBoilerplate(nb);
  const body = bodyA && bodyB ? pairMetrics(bodyA, bodyB) : { jaccard: 0, combined: 0, sharedTokens: 0 };

  // Check exact body equality when one has an M2-CMD-* tag and the other doesn't
  if (bodyA && bodyB && bodyA === bodyB && bodyA.length >= 12) {
    return 1;
  }
  return Math.max(full.combined, body.combined);
}

function measureCmdSimilarityDetail(rawA: string, rawB: string): {
  exact: boolean;
  jaccard: number;
  combined: number;
  sharedTokens: number;
} {
  const na = normalizeCmdForMatch(rawA);
  const nb = normalizeCmdForMatch(rawB);
  if (!na || !nb) return { exact: false, jaccard: 0, combined: 0, sharedTokens: 0 };
  if (na === nb) return { exact: true, jaccard: 1, combined: 1, sharedTokens: 999 };

  const full = pairMetrics(na, nb);
  const bodyA = stripCmdBoilerplate(na);
  const bodyB = stripCmdBoilerplate(nb);
  if (bodyA && bodyB && bodyA === bodyB && bodyA.length >= 12) {
    return { exact: true, jaccard: 1, combined: 1, sharedTokens: 999 };
  }
  const body = bodyA && bodyB ? pairMetrics(bodyA, bodyB) : { jaccard: 0, combined: 0, sharedTokens: 0 };
  if (body.combined >= full.combined) {
    return { exact: false, ...body };
  }
  return { exact: false, ...full };
}

export function detectDuplicateCmd(params: {
  candidateCommand: string;
  candidateTitle?: string;
  history: readonly CmdDuplicateCandidate[];
  activeCommandId?: string | null;
  queuedItems?: readonly CmdQueuedCandidate[];
  currentProjectId?: string | null;
  excludeQueueItemId?: string | null;
}): CmdDuplicateResult {
  const normCandidate = normalizeCmdForMatch(params.candidateCommand);
  if (!normCandidate || normCandidate.length < 10) {
    return { isDuplicate: false, severity: 'none', similarity: 0 };
  }

  const candidateIdTag =
    extractCmdIdTag(params.candidateCommand) ||
    (params.candidateTitle ? extractCmdIdTag(params.candidateTitle) : null);

  let bestMatch: CmdDuplicateResult | null = null;

  const considerMatch = (candidateResult: CmdDuplicateResult) => {
    if (!candidateResult.isDuplicate) return;
    if (!bestMatch) {
      bestMatch = candidateResult;
      return;
    }
    const rank = (m: CmdDuplicateResult) => {
      const typeScore =
        m.matchType === 'exact'
          ? 4
          : m.matchType === 'cmd_id'
          ? 3
          : m.matchType === 'similar'
          ? 2
          : 1;
      const execBoost = m.matchedEntry?.status === 'executed' ? 0.25 : 0;
      return typeScore + m.similarity + execBoost;
    };
    if (rank(candidateResult) > rank(bestMatch)) {
      bestMatch = candidateResult;
    }
  };

  for (const entry of params.history) {
    if (!entry || !entry.command?.trim()) continue;
    // Only warn against successfully executed (or explicitly saved other) CMDs — never failed/running/cancelled retries
    if (entry.status === 'cancelled' || entry.status === 'failed' || entry.status === 'running') {
      continue;
    }
    // Never flag an active draft/saved entry against itself while editing or saving
    if (params.activeCommandId && entry.id === params.activeCommandId && entry.status !== 'executed') {
      continue;
    }

    const normEntry = normalizeCmdForMatch(entry.command);
    if (!normEntry) continue;

    const entryIdTag = extractCmdIdTag(entry.command) || extractCmdIdTag(entry.title);
    const detail = measureCmdSimilarityDetail(params.candidateCommand, entry.command);

    if (detail.exact) {
      considerMatch({
        isDuplicate: true,
        severity: 'exact',
        matchType: 'exact',
        similarity: 1,
        matchedEntry: {
          id: entry.id,
          title: entry.title,
          command: entry.command,
          status: entry.status,
          executedAt: entry.executedAt,
          updatedAt: entry.updatedAt,
        },
        reason:
          entry.status === 'executed'
            ? `Exact match with already executed CMD "${entry.title}".`
            : `Exact match with existing ${entry.status} CMD "${entry.title}".`,
      });
      continue;
    }

    if (
      candidateIdTag &&
      entryIdTag &&
      candidateIdTag === entryIdTag &&
      !isGenericSequentialCmdTag(candidateIdTag) &&
      detail.jaccard >= 0.62 &&
      detail.sharedTokens >= 2
    ) {
      considerMatch({
        isDuplicate: true,
        severity: detail.combined >= 0.9 ? 'exact' : 'warning',
        matchType: 'cmd_id',
        similarity: detail.combined,
        matchedEntry: {
          id: entry.id,
          title: entry.title,
          command: entry.command,
          status: entry.status,
          executedAt: entry.executedAt,
          updatedAt: entry.updatedAt,
        },
        reason: `Duplicate CMD ID (${candidateIdTag}) matches "${entry.title}" (${entry.status}).`,
      });
      continue;
    }

    if (detail.jaccard >= 0.78 && detail.combined >= 0.8 && detail.sharedTokens >= 3) {
      considerMatch({
        isDuplicate: true,
        severity: 'warning',
        matchType: 'similar',
        similarity: detail.combined,
        matchedEntry: {
          id: entry.id,
          title: entry.title,
          command: entry.command,
          status: entry.status,
          executedAt: entry.executedAt,
          updatedAt: entry.updatedAt,
        },
        reason: `${Math.round(detail.combined * 100)}% similar to ${entry.status} CMD "${entry.title}".`,
      });
    }
  }

  for (const qItem of params.queuedItems || []) {
    if (!qItem || qItem.kind !== 'cmd' || !qItem.content?.trim()) continue;
    if (params.excludeQueueItemId && qItem.id === params.excludeQueueItemId) continue;
    if (
      params.currentProjectId &&
      qItem.targetProjectId &&
      qItem.targetProjectId !== params.currentProjectId
    ) {
      continue;
    }
    const detail = measureCmdSimilarityDetail(params.candidateCommand, qItem.content);
    if (detail.exact || (detail.jaccard >= 0.82 && detail.combined >= 0.85 && detail.sharedTokens >= 3)) {
      considerMatch({
        isDuplicate: true,
        severity: detail.exact ? 'exact' : 'warning',
        matchType: 'queued',
        similarity: detail.exact ? 1 : detail.combined,
        matchedEntry: {
          id: qItem.id,
          title: qItem.title,
          command: qItem.content,
          status: 'queued',
          updatedAt: qItem.createdAt,
        },
        reason: `Matches already queued CMD "${qItem.title}".`,
      });
    }
  }

  return bestMatch || { isDuplicate: false, severity: 'none', similarity: 0 };
}
