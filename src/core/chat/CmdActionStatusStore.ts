/**
 * M2 Intelligence AI — Persistent CMD & Module Action Status Store
 *
 * Permanently tracks (per signed-in account, scoped in localStorage) which CMD
 * instruction blocks and code/module blocks have been:
 * - pending: never copied and never sent to Development Environment
 * - copied: copied to clipboard by the user
 * - sent: pushed/sent to Development Environment
 *
 * Because keys are deterministic content hashes inside an account-scoped storage
 * bucket, even old chats reopened months or years later accurately preserve their
 * header color indicator without leaking across accounts.
 */

export type CmdActionState = 'pending' | 'copied' | 'sent';

export interface CmdActionRecord {
  copiedAt?: number;
  sentToDevAt?: number;
  title?: string;
  chatId?: string;
}

const BASE_STORAGE_KEY = 'm2_cmd_action_status_v1';
const MAX_RECORDS = 5000;

function getStorage(): Storage | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls || null;
  } catch {
    return null;
  }
}

function normalizeAccountKey(raw?: string | null): string {
  const cleaned = (raw || '').trim().toLowerCase();
  if (!cleaned) return 'guest';
  return cleaned.replace(/[^a-z0-9@._-]/g, '_');
}

function normalizePayloadForHash(content: string): string {
  return (content || '').replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

/**
 * Dual-32-bit FNV-1a fingerprint so keys stay compact, deterministic, and collision-resistant.
 */
export function computeBlockFingerprint(kind: 'cmd' | 'code', content: string): string {
  const input = `${kind}::${normalizePayloadForHash(content)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((h2 << 5) + (h2 >> 2));
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${kind}_${part1}${part2}_${input.length}`;
}

class CmdActionStatusStoreImpl {
  private accountKey = 'guest';
  private records: Map<string, CmdActionRecord> = new Map();
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.accountKey = this.detectInitialAccountKey();
    this.load();
  }

  private detectInitialAccountKey(): string {
    const ls = getStorage();
    if (!ls) return 'guest';
    try {
      const raw = ls.getItem('m2_user_profile_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { email?: string; id?: string; provider?: string };
        if (parsed && parsed.provider !== 'guest') {
          if (parsed.email && parsed.email.includes('@')) {
            return normalizeAccountKey(parsed.email);
          }
          if (parsed.id) {
            return normalizeAccountKey(parsed.id);
          }
        }
      }
    } catch {}
    return 'guest';
  }

  private storageKey(): string {
    return `${BASE_STORAGE_KEY}::${this.accountKey}`;
  }

  private load(): void {
    this.records.clear();
    const ls = getStorage();
    if (!ls) return;
    try {
      const raw = ls.getItem(this.storageKey());
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, CmdActionRecord>;
      if (parsed && typeof parsed === 'object') {
        for (const [key, val] of Object.entries(parsed)) {
          if (!key || !val || typeof val !== 'object') continue;
          this.records.set(key, {
            copiedAt: typeof val.copiedAt === 'number' ? val.copiedAt : undefined,
            sentToDevAt: typeof val.sentToDevAt === 'number' ? val.sentToDevAt : undefined,
            title: typeof val.title === 'string' ? val.title : undefined,
            chatId: typeof val.chatId === 'string' ? val.chatId : undefined,
          });
        }
      }
    } catch {
      this.records.clear();
    }
  }

  private save(): void {
    const ls = getStorage();
    if (ls) {
      try {
        // Keep newest MAX_RECORDS entries if the map ever grows huge
        let entries = Array.from(this.records.entries());
        if (entries.length > MAX_RECORDS) {
          entries = entries
            .sort(
              (a, b) =>
                Math.max(b[1].sentToDevAt || 0, b[1].copiedAt || 0) -
                Math.max(a[1].sentToDevAt || 0, a[1].copiedAt || 0)
            )
            .slice(0, MAX_RECORDS);
          this.records = new Map(entries);
        }
        ls.setItem(this.storageKey(), JSON.stringify(Object.fromEntries(this.records)));
      } catch {}
    }
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {}
    }
  }

  public switchAccount(rawAccountKey?: string | null): void {
    const nextKey = normalizeAccountKey(rawAccountKey);
    if (nextKey === this.accountKey) return;
    this.accountKey = nextKey;
    this.load();
    this.notify();
  }

  public getAccountKey(): string {
    return this.accountKey;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getStatus(kind: 'cmd' | 'code', content: string): {
    status: CmdActionState;
    copiedAt?: number;
    sentToDevAt?: number;
  } {
    const key = computeBlockFingerprint(kind, content);
    const rec = this.records.get(key);
    if (!rec) {
      return { status: 'pending' };
    }
    if (rec.sentToDevAt) {
      return { status: 'sent', copiedAt: rec.copiedAt, sentToDevAt: rec.sentToDevAt };
    }
    if (rec.copiedAt) {
      return { status: 'copied', copiedAt: rec.copiedAt };
    }
    return { status: 'pending' };
  }

  public markCopied(
    kind: 'cmd' | 'code',
    content: string,
    meta?: { title?: string; chatId?: string }
  ): void {
    const normalized = normalizePayloadForHash(content);
    if (!normalized) return;
    const key = computeBlockFingerprint(kind, content);
    const existing = this.records.get(key) || {};
    this.records.set(key, {
      ...existing,
      copiedAt: Date.now(),
      title: meta?.title || existing.title,
      chatId: meta?.chatId || existing.chatId,
    });
    this.save();
  }

  public markSentToDev(
    kind: 'cmd' | 'code',
    content: string,
    meta?: { title?: string; chatId?: string }
  ): void {
    const normalized = normalizePayloadForHash(content);
    if (!normalized) return;
    const key = computeBlockFingerprint(kind, content);
    const existing = this.records.get(key) || {};
    const now = Date.now();
    this.records.set(key, {
      ...existing,
      sentToDevAt: now,
      copiedAt: existing.copiedAt || now,
      title: meta?.title || existing.title,
      chatId: meta?.chatId || existing.chatId,
    });
    this.save();
  }
}

export const CmdActionStatusStore = new CmdActionStatusStoreImpl();
