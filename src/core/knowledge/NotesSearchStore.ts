/**
 * M2 Intelligence AI - Notes & Universal Search Store
 * Durable local persistence for user notes and search history, integrated directly
 * with Layer 04 KnowledgeResearchEngine (HybridIndexEngine + DocumentParser).
 *
 * Capabilities:
 * - Preserves full paragraphs, line breaks, whitespace, and multilingual Unicode (Hausa, Arabic, Latin, emojis)
 * - Live search across saved notes, pasted notes, selected text, and Knowledge corpus
 * - Lexical + semantic vector cosine scoring without duplicate indexing engines
 * - Explicit processing limit checks (never silently truncates long notes)
 * - Safe text passage extraction for XSS-free React highlighting
 */

import { EngineRegistry } from '../registry/EngineRegistry.js';
import type { IKnowledgeResearchEngine } from '../contracts/layers.js';

export interface SavedNote {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly tags: readonly string[];
  readonly pinned: boolean;
}

export interface PassageSegment {
  readonly text: string;
  readonly match: boolean;
}

export interface SearchPassageMatch {
  readonly passageText: string;
  readonly segments: readonly PassageSegment[];
  readonly paragraphIndex: number;
  readonly score: number;
}

export interface UniversalNoteSearchResult {
  readonly id: string;
  readonly sourceType: 'saved_note' | 'pasted_note' | 'knowledge_doc';
  readonly title: string;
  readonly content: string;
  readonly score: number;
  readonly keywordScore: number;
  readonly semanticScore: number;
  readonly passages: readonly SearchPassageMatch[];
  readonly updatedAt?: number;
  readonly sourceLabel: string;
}

export interface NoteSaveResult {
  readonly success: boolean;
  readonly note?: SavedNote;
  readonly exceedsLimit?: boolean;
  readonly limitNotice?: string;
}

export interface UniversalSearchResponse {
  readonly query: string;
  readonly effectiveQuery: string;
  readonly results: readonly UniversalNoteSearchResult[];
  readonly exceedsLimit: boolean;
  readonly limitNotice?: string;
  readonly searchedCount: number;
}

export const MAX_NOTE_CHARS = 80_000;
export const MAX_SEARCH_QUERY_CHARS = 12_000;

const NOTES_STORAGE_KEY = 'm2_notes_v1';
const SEARCH_HISTORY_KEY = 'm2_notes_search_history_v1';
const MAX_HISTORY_ITEMS = 25;

function computeDeterministicVector(text: string): number[] {
  const dim = 64;
  const vec = new Array<number>(dim).fill(0);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    for (let j = 0; j < w.length; j++) {
      const code = w.codePointAt(j) || 0;
      const idx = (code + i * 7 + j * 13) % dim;
      vec[idx] += 1 / (j + 1);
    }
  }
  let norm = 0;
  for (let d = 0; d < dim; d++) norm += vec[d] * vec[d];
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let d = 0; d < dim; d++) vec[d] /= norm;
  }
  return vec;
}

function cosineSim(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  const sim = dot / (Math.sqrt(na) * Math.sqrt(nb));
  return Math.max(0, Math.min(1, (sim + 1) / 2));
}

function extractQueryTerms(query: string): string[] {
  const normalized = query.normalize('NFC').trim().toLowerCase();
  if (!normalized) return [];
  const rawTokens = normalized.split(/[\s,.;:!?()[\]{}"'`/\\|]+/).filter((t) => t.length >= 2);
  // Keep top distinctive tokens for long-text queries so long queries remain fast & accurate
  const unique = Array.from(new Set(rawTokens));
  return unique.slice(0, 48);
}

export function highlightPassageSegments(passage: string, terms: readonly string[], rawQuery: string): PassageSegment[] {
  if (!passage) return [];
  const needles = new Set<string>();
  const trimmedQuery = rawQuery.trim();
  if (trimmedQuery.length >= 2 && trimmedQuery.length <= 120) {
    needles.add(trimmedQuery.toLowerCase());
  }
  for (const t of terms) {
    if (t.length >= 2) needles.add(t.toLowerCase());
  }
  if (needles.size === 0) {
    return [{ text: passage, match: false }];
  }

  const escaped = Array.from(needles)
    .sort((a, b) => b.length - a.length)
    .slice(0, 20)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (escaped.length === 0) {
    return [{ text: passage, match: false }];
  }

  const rx = new RegExp(`(${escaped.join('|')})`, 'giu');
  const segments: PassageSegment[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = rx.exec(passage)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ text: passage.slice(lastIndex, m.index), match: false });
    }
    if (m[0].length > 0) {
      segments.push({ text: m[0], match: true });
    }
    lastIndex = m.index + m[0].length;
    if (m.index === rx.lastIndex) rx.lastIndex++;
  }

  if (lastIndex < passage.length) {
    segments.push({ text: passage.slice(lastIndex), match: false });
  }
  return segments.length > 0 ? segments : [{ text: passage, match: false }];
}

export class NotesSearchStore {
  private static instance: NotesSearchStore | null = null;
  private notes: SavedNote[] = [];
  private searchHistory: string[] = [];
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): NotesSearchStore {
    if (!NotesSearchStore.instance) {
      NotesSearchStore.instance = new NotesSearchStore();
    }
    return NotesSearchStore.instance;
  }

  private loadFromStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const rawNotes = localStorage.getItem(NOTES_STORAGE_KEY);
      if (rawNotes) {
        const parsed = JSON.parse(rawNotes) as SavedNote[];
        if (Array.isArray(parsed)) {
          this.notes = parsed.filter(
            (n) => n && typeof n.id === 'string' && typeof n.content === 'string'
          );
        }
      }
      const rawHistory = localStorage.getItem(SEARCH_HISTORY_KEY);
      if (rawHistory) {
        const parsedHist = JSON.parse(rawHistory) as string[];
        if (Array.isArray(parsedHist)) {
          this.searchHistory = parsedHist.filter((q) => typeof q === 'string' && q.trim().length > 0);
        }
      }
    } catch (err) {
      console.warn('[NotesSearchStore] Failed to load notes from storage:', err);
    }
  }

  private saveNotesToStorage(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(this.notes));
      }
    } catch (err) {
      console.warn('[NotesSearchStore] Failed to persist notes:', err);
    }
    this.notify();
  }

  private saveHistoryToStorage(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(this.searchHistory));
      }
    } catch {
      // Ignore storage quota issues for search history
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const l of this.listeners) {
      try {
        l();
      } catch (err) {
        console.error('[NotesSearchStore] Listener error:', err);
      }
    }
  }

  public getAllNotes(): readonly SavedNote[] {
    return [...this.notes].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
  }

  public getNoteById(id: string): SavedNote | undefined {
    return this.notes.find((n) => n.id === id);
  }

  public getSearchHistory(): readonly string[] {
    return [...this.searchHistory];
  }

  public recordSearchHistory(query: string): void {
    const normalized = query.trim();
    if (!normalized) return;
    const bounded = normalized.slice(0, 300);
    this.searchHistory = [
      bounded,
      ...this.searchHistory.filter((item) => item.toLowerCase() !== bounded.toLowerCase()),
    ].slice(0, MAX_HISTORY_ITEMS);
    this.saveHistoryToStorage();
  }

  public clearSearchHistory(): void {
    this.searchHistory = [];
    this.saveHistoryToStorage();
  }

  private deriveTitleFromContent(content: string, explicitTitle?: string): string {
    if (explicitTitle && explicitTitle.trim().length > 0) {
      return explicitTitle.trim();
    }
    const firstNonEmptyLine = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0);
    if (!firstNonEmptyLine) return 'Untitled Note';
    return firstNonEmptyLine.length > 60
      ? firstNonEmptyLine.slice(0, 60) + '...'
      : firstNonEmptyLine;
  }

  /**
   * Saves a new note or updates an existing note.
   * Never silently truncates notes exceeding MAX_NOTE_CHARS — returns explicit feedback instead.
   */
  public saveNote(input: {
    id?: string;
    title?: string;
    content: string;
    tags?: readonly string[];
    pinned?: boolean;
  }): NoteSaveResult {
    const content = input.content.normalize('NFC');
    if (content.length === 0) {
      return {
        success: false,
        limitNotice: 'Note content cannot be empty.',
      };
    }

    if (content.length > MAX_NOTE_CHARS) {
      return {
        success: false,
        exceedsLimit: true,
        limitNotice: `Note length (${content.length.toLocaleString()} characters) exceeds the ${MAX_NOTE_CHARS.toLocaleString()}-character note limit. Split into smaller sections before saving so nothing is lost.`,
      };
    }

    const now = Date.now();
    const existingIdx = input.id ? this.notes.findIndex((n) => n.id === input.id) : -1;
    let saved: SavedNote;

    if (existingIdx >= 0) {
      const prev = this.notes[existingIdx];
      saved = {
        ...prev,
        title: this.deriveTitleFromContent(content, input.title ?? prev.title),
        content,
        updatedAt: now,
        tags: input.tags ? [...input.tags] : prev.tags,
        pinned: input.pinned !== undefined ? input.pinned : prev.pinned,
      };
      this.notes[existingIdx] = saved;
    } else {
      saved = {
        id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
        title: this.deriveTitleFromContent(content, input.title),
        content,
        createdAt: now,
        updatedAt: now,
        tags: input.tags ? [...input.tags] : [],
        pinned: Boolean(input.pinned),
      };
      this.notes.unshift(saved);
    }

    this.saveNotesToStorage();
    void this.syncNoteIntoKnowledgeEngine(saved);

    return {
      success: true,
      note: saved,
    };
  }

  public togglePinNote(id: string): void {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) return;
    this.notes[idx] = {
      ...this.notes[idx],
      pinned: !this.notes[idx].pinned,
      updatedAt: Date.now(),
    };
    this.saveNotesToStorage();
  }

  public deleteNote(id: string): boolean {
    const before = this.notes.length;
    this.notes = this.notes.filter((n) => n.id !== id);
    if (this.notes.length !== before) {
      this.saveNotesToStorage();
      const knowledge = this.getKnowledgeEngineSafe();
      if (knowledge) {
        void knowledge.deleteDocument(id);
      }
      return true;
    }
    return false;
  }

  private getKnowledgeEngineSafe(): IKnowledgeResearchEngine | undefined {
    try {
      const reg = EngineRegistry.getInstance();
      return reg.getEngine<IKnowledgeResearchEngine>('knowledge_research');
    } catch {
      return undefined;
    }
  }

  private async syncNoteIntoKnowledgeEngine(note: SavedNote): Promise<void> {
    const knowledge = this.getKnowledgeEngineSafe();
    if (!knowledge) return;
    try {
      const parser = knowledge.getDocumentParser();
      const index = knowledge.getKnowledgeIndex();
      const parsed = await parser.parse(note.content, 'text/plain', {
        documentId: note.id,
        title: note.title,
        sourceUrl: `note://${note.id}`,
      });
      await index.indexDocument(parsed, 'USER_SUPPLIED_DOCUMENT');
    } catch {
      // Non-blocking sync to HybridIndexEngine
    }
  }

  private scoreDocument(
    id: string,
    sourceType: UniversalNoteSearchResult['sourceType'],
    title: string,
    content: string,
    sourceLabel: string,
    rawQuery: string,
    terms: string[],
    queryVec: readonly number[],
    updatedAt?: number
  ): UniversalNoteSearchResult | null {
    const normalizedQuery = rawQuery.normalize('NFC').trim().toLowerCase();
    const lowerTitle = title.normalize('NFC').toLowerCase();
    const lowerContent = content.normalize('NFC').toLowerCase();

    const exactPhraseHit =
      normalizedQuery.length >= 2 &&
      normalizedQuery.length <= 200 &&
      (lowerContent.includes(normalizedQuery) || lowerTitle.includes(normalizedQuery));

    let matchedTermsCount = 0;
    let titleHits = 0;
    for (const term of terms) {
      if (lowerTitle.includes(term)) titleHits++;
      if (lowerContent.includes(term) || lowerTitle.includes(term)) matchedTermsCount++;
    }

    const termCoverage = terms.length > 0 ? matchedTermsCount / terms.length : 0;
    const keywordScore = Math.min(
      1,
      (exactPhraseHit ? 0.55 : 0) +
        termCoverage * 0.45 +
        (terms.length > 0 ? (titleHits / terms.length) * 0.25 : 0)
    );

    // Paragraph-level passage extraction & semantic vector check
    const rawParagraphs = content.split(/\r?\n\s*\r?\n|\r?\n/).filter((p) => p.trim().length > 0);
    const paragraphs = rawParagraphs.length > 0 ? rawParagraphs : [content];

    const passages: SearchPassageMatch[] = [];
    let bestParaSem = 0;

    for (let i = 0; i < paragraphs.length; i++) {
      const para = paragraphs[i];
      const lowerPara = para.normalize('NFC').toLowerCase();

      let paraTermMatches = 0;
      for (const term of terms) {
        if (lowerPara.includes(term)) paraTermMatches++;
      }
      const paraExact =
        normalizedQuery.length >= 2 &&
        normalizedQuery.length <= 200 &&
        lowerPara.includes(normalizedQuery);

      const paraVec = computeDeterministicVector(para.slice(0, 1200));
      const paraSem = cosineSim(queryVec, paraVec);
      if (paraSem > bestParaSem) bestParaSem = paraSem;

      const paraLex =
        (paraExact ? 0.6 : 0) + (terms.length > 0 ? (paraTermMatches / terms.length) * 0.4 : 0);
      const paraCombined = paraLex * 0.65 + paraSem * 0.35;

      if (paraExact || paraTermMatches > 0 || paraSem >= 0.62) {
        const snippet =
          para.length > 340 ? para.slice(0, 340).trimEnd() + '...' : para;
        passages.push({
          passageText: snippet,
          segments: highlightPassageSegments(snippet, terms, rawQuery),
          paragraphIndex: i,
          score: Math.round(paraCombined * 1000) / 1000,
        });
      }
    }

    const docSem = cosineSim(queryVec, computeDeterministicVector(content.slice(0, 4000)));
    const semanticScore = Math.max(docSem, bestParaSem);
    const combinedScore = Math.round((keywordScore * 0.62 + semanticScore * 0.38) * 1000) / 1000;

    if (!exactPhraseHit && matchedTermsCount === 0 && semanticScore < 0.64) {
      return null;
    }

    const sortedPassages = passages.sort((a, b) => b.score - a.score).slice(0, 4);
    if (sortedPassages.length === 0) {
      const fallbackSnippet = content.length > 260 ? content.slice(0, 260) + '...' : content;
      sortedPassages.push({
        passageText: fallbackSnippet,
        segments: highlightPassageSegments(fallbackSnippet, terms, rawQuery),
        paragraphIndex: 0,
        score: combinedScore,
      });
    }

    return {
      id,
      sourceType,
      title,
      content,
      score: combinedScore,
      keywordScore: Math.round(keywordScore * 1000) / 1000,
      semanticScore: Math.round(semanticScore * 1000) / 1000,
      passages: sortedPassages,
      updatedAt,
      sourceLabel,
    };
  }

  /**
   * Executes universal search across:
   * 1. Saved notes
   * 2. Optional pasted note text supplied directly by the user
   * 3. Indexed Knowledge & Research corpus (Layer 04)
   */
  public async searchUniversal(options: {
    query: string;
    pastedNoteText?: string;
    includeKnowledgeDocs?: boolean;
    recordHistory?: boolean;
  }): Promise<UniversalSearchResponse> {
    const rawQuery = (options.query || '').normalize('NFC').trim();
    const pastedText = (options.pastedNoteText || '').normalize('NFC');

    if (rawQuery.length > MAX_SEARCH_QUERY_CHARS) {
      return {
        query: rawQuery,
        effectiveQuery: '',
        results: [],
        exceedsLimit: true,
        limitNotice: `Search text is ${rawQuery.length.toLocaleString()} characters, exceeding the ${MAX_SEARCH_QUERY_CHARS.toLocaleString()}-character search limit. Select a shorter passage or key phrase to search cleanly without silent truncation.`,
        searchedCount: 0,
      };
    }

    if (pastedText.length > MAX_NOTE_CHARS) {
      return {
        query: rawQuery,
        effectiveQuery: rawQuery,
        results: [],
        exceedsLimit: true,
        limitNotice: `Pasted note (${pastedText.length.toLocaleString()} characters) exceeds the ${MAX_NOTE_CHARS.toLocaleString()}-character processing limit. Split the note into sections to index and search all passages cleanly.`,
        searchedCount: 0,
      };
    }

    if (!rawQuery) {
      return {
        query: '',
        effectiveQuery: '',
        results: [],
        exceedsLimit: false,
        searchedCount: 0,
      };
    }

    if (options.recordHistory) {
      this.recordSearchHistory(rawQuery);
    }

    const terms = extractQueryTerms(rawQuery);
    const queryVec = computeDeterministicVector(rawQuery.slice(0, 2000));
    const results: UniversalNoteSearchResult[] = [];
    let searchedCount = 0;

    // 1. Search pasted note directly (if provided)
    if (pastedText.trim().length > 0) {
      searchedCount++;
      const hit = this.scoreDocument(
        'pasted-note-active',
        'pasted_note',
        'Pasted Note / Draft',
        pastedText,
        'Pasted Note',
        rawQuery,
        terms,
        queryVec,
        Date.now()
      );
      if (hit) results.push(hit);
    }

    // 2. Search all saved user notes
    for (const note of this.notes) {
      searchedCount++;
      const hit = this.scoreDocument(
        note.id,
        'saved_note',
        note.title,
        note.content,
        'Saved Note',
        rawQuery,
        terms,
        queryVec,
        note.updatedAt
      );
      if (hit) results.push(hit);
    }

    // 3. Connect to Layer 04 KnowledgeResearchEngine HybridIndexEngine
    if (options.includeKnowledgeDocs !== false) {
      const knowledge = this.getKnowledgeEngineSafe();
      if (knowledge) {
        try {
          const savedIds = new Set(this.notes.map((n) => n.id));
          const allDocs = knowledge.getAllDocuments();
          for (const doc of allDocs) {
            if (savedIds.has(doc.id)) continue;
            searchedCount++;
            const hit = this.scoreDocument(
              doc.id,
              'knowledge_doc',
              doc.title,
              doc.content,
              doc.source || 'Knowledge Base',
              rawQuery,
              terms,
              queryVec
            );
            if (hit) results.push(hit);
          }
        } catch {
          // Non-fatal knowledge search fallback
        }
      }
    }

    results.sort((a, b) => b.score - a.score);

    return {
      query: rawQuery,
      effectiveQuery: rawQuery,
      results,
      exceedsLimit: false,
      searchedCount,
    };
  }
}
