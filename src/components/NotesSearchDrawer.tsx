/**
 * M2 Intelligence AI - Notes & Universal Search Workspace Drawer
 * Supports:
 * - Unobstructed Android & desktop clipboard copy/cut/paste/select-all
 * - Long multi-paragraph note editing & durable storage with Unicode preservation
 * - Universal hybrid search across pasted notes, selected text, saved notes & Knowledge corpus
 * - Search history, safe highlighted passages, explicit size-limit alerts (zero silent truncation)
 * - Direct "Send to AI" and "Insert in Composer" actions
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Search,
  StickyNote,
  Plus,
  Pin,
  Trash2,
  Copy,
  Check,
  ClipboardPaste,
  Send,
  CornerDownLeft,
  History,
  AlertTriangle,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  NotesSearchStore,
  MAX_NOTE_CHARS,
  MAX_SEARCH_QUERY_CHARS,
  type SavedNote,
  type UniversalSearchResponse,
  type UniversalNoteSearchResult,
} from '../core/knowledge/NotesSearchStore.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

interface NotesSearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialDraftContent?: string;
  initialSearchQuery?: string;
  onSendToAI: (text: string, label?: string) => void;
  onInsertToComposer: (text: string) => void;
}

export const NotesSearchDrawer: React.FC<NotesSearchDrawerProps> = ({
  isOpen,
  onClose,
  initialDraftContent,
  initialSearchQuery,
  onSendToAI,
  onInsertToComposer,
}) => {
  const store = NotesSearchStore.getInstance();

  const [notes, setNotes] = useState<readonly SavedNote[]>(() => store.getAllNotes());
  const [searchHistory, setSearchHistory] = useState<readonly string[]>(() => store.getSearchHistory());
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResponse, setSearchResponse] = useState<UniversalSearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [activeMobilePane, setActiveMobilePane] = useState<'editor' | 'search' | 'saved'>('editor');

  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setNotes(store.getAllNotes());
      setSearchHistory(store.getSearchHistory());
    });
    return () => unsub();
  }, [store]);

  const runSearch = useCallback(
    async (queryToRun: string, recordHist = true) => {
      const q = queryToRun.trim();
      if (!q) {
        setSearchResponse(null);
        return;
      }
      setIsSearching(true);
      try {
        const res = await store.searchUniversal({
          query: queryToRun,
          pastedNoteText: noteContent,
          includeKnowledgeDocs: true,
          recordHistory: recordHist,
        });
        setSearchResponse(res);
      } finally {
        setIsSearching(false);
      }
    },
    [store, noteContent]
  );

  // Sync incoming pasted note / search trigger when drawer opens
  useEffect(() => {
    if (!isOpen) return;
    if (typeof initialDraftContent === 'string' && initialDraftContent.trim().length > 0) {
      setSelectedNoteId(null);
      setNoteTitle('');
      setNoteContent(initialDraftContent);
      setActiveMobilePane('editor');
    }
    if (typeof initialSearchQuery === 'string' && initialSearchQuery.trim().length > 0) {
      setSearchQuery(initialSearchQuery);
      setActiveMobilePane('search');
      void store
        .searchUniversal({
          query: initialSearchQuery,
          pastedNoteText: initialDraftContent ?? noteContent,
          includeKnowledgeDocs: true,
          recordHistory: true,
        })
        .then(setSearchResponse);
    }
  }, [isOpen, initialDraftContent, initialSearchQuery]);

  const isNoteDraftDirty = (() => {
    if (!noteTitle.trim() && !noteContent.trim()) return false;
    if (selectedNoteId) {
      const saved = notes.find((n) => n.id === selectedNoteId);
      if (!saved) return Boolean(noteContent.trim());
      return saved.title !== noteTitle || saved.content !== noteContent;
    }
    if (initialDraftContent && noteContent === initialDraftContent && !noteTitle.trim()) {
      return false;
    }
    return true;
  })();

  useHistoryOverlay({
    id: 'drawer:notes_search',
    isOpen,
    tier: 'drawer',
    label: 'Notes & Universal Search',
    onClose,
    guardCheck: () => {
      if (isNoteDraftDirty) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Unsaved Note Changes',
          message: 'Your current note has unsaved changes. Discard draft and close Notes?',
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard & Close',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'subview:notes_mobile_pane',
    isOpen: isOpen && activeMobilePane !== 'editor',
    tier: 'drawer_panel',
    label: `Notes · ${activeMobilePane}`,
    onClose: () => setActiveMobilePane('editor'),
    dismissOnEscape: false,
  });

  const handleRequestClose = () => {
    BackNavigationManager.getInstance().requestBack('drawer:notes_search');
  };

  const showTempFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((cur) => (cur?.message === message ? null : cur));
    }, 4500);
  };

  const handleSelectSavedNote = (note: SavedNote) => {
    setSelectedNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setSelectedSnippet('');
    setActiveMobilePane('editor');
  };

  const handleNewNote = () => {
    setSelectedNoteId(null);
    setNoteTitle('');
    setNoteContent('');
    setSelectedSnippet('');
    setActiveMobilePane('editor');
    setTimeout(() => noteTextareaRef.current?.focus(), 30);
  };

  const handleSaveCurrentNote = () => {
    const res = store.saveNote({
      id: selectedNoteId || undefined,
      title: noteTitle || undefined,
      content: noteContent,
    });
    if (!res.success) {
      showTempFeedback('error', res.limitNotice || 'Could not save note.');
      return;
    }
    if (res.note) {
      setSelectedNoteId(res.note.id);
      setNoteTitle(res.note.title);
      showTempFeedback('success', 'Note saved cleanly with full formatting preserved.');
    }
  };

  const handleDeleteNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    store.deleteNote(id);
    if (selectedNoteId === id) {
      setSelectedNoteId(null);
      setNoteTitle('');
      setNoteContent('');
    }
    showTempFeedback('success', 'Note deleted.');
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
        showTempFeedback('error', 'Tap inside the note box and use your device Paste menu directly.');
        noteTextareaRef.current?.focus();
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (!clipText) {
        showTempFeedback('error', 'Clipboard is currently empty.');
        return;
      }
      const el = noteTextareaRef.current;
      if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const nextVal = noteContent.slice(0, start) + clipText + noteContent.slice(end);
        setNoteContent(nextVal);
        setTimeout(() => {
          el.focus();
          const pos = start + clipText.length;
          el.setSelectionRange(pos, pos);
        }, 0);
      } else {
        setNoteContent((prev) => (prev ? `${prev}\n${clipText}` : clipText));
      }
      showTempFeedback('success', `Pasted ${clipText.length.toLocaleString()} characters.`);
    } catch {
      showTempFeedback('error', 'Clipboard access blocked — long-press or Ctrl+V inside the note editor.');
      noteTextareaRef.current?.focus();
    }
  };

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      showTempFeedback('error', 'Unable to copy automatically — select text and copy directly.');
    }
  };

  const handleEditorSelectionChange = () => {
    const el = noteTextareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end > start) {
      setSelectedSnippet(el.value.slice(start, end));
    } else {
      setSelectedSnippet('');
    }
  };

  const handleSearchSelectedText = () => {
    const el = noteTextareaRef.current;
    let selected = selectedSnippet.trim();
    if (!selected && el && el.selectionEnd > el.selectionStart) {
      selected = el.value.slice(el.selectionStart, el.selectionEnd).trim();
    }
    if (!selected && typeof window !== 'undefined') {
      selected = window.getSelection()?.toString().trim() || '';
    }
    if (!selected) {
      showTempFeedback('error', 'Select or highlight a phrase inside your note first.');
      return;
    }
    setSearchQuery(selected);
    setActiveMobilePane('search');
    void runSearch(selected, true);
  };

  const handleSearchEntireNote = () => {
    const trimmed = noteContent.trim();
    if (!trimmed) {
      showTempFeedback('error', 'Paste or write a note first before searching.');
      return;
    }
    setSearchQuery(trimmed);
    setActiveMobilePane('search');
    void runSearch(trimmed, true);
  };

  const handleSendNoteResultToAI = (result: UniversalNoteSearchResult, passageOnly?: string) => {
    const payloadText = passageOnly
      ? `Regarding "${result.title}" (${result.sourceLabel}):\n\n${passageOnly}`
      : `Note Title: ${result.title}\n\n${result.content}`;
    onSendToAI(payloadText, result.title);
    onClose();
  };

  if (!isOpen) return null;

  const isOverNoteLimit = noteContent.length > MAX_NOTE_CHARS;
  const isOverQueryLimit = searchQuery.length > MAX_SEARCH_QUERY_CHARS;

  return (
    <div
      role="dialog"
      aria-label="Notes and Universal Search"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="m2-skin-modal w-full h-full sm:h-[88vh] sm:max-w-5xl bg-stone-100 dark:bg-[#141414] text-stone-900 dark:text-stone-100 sm:rounded-2xl border border-stone-300 dark:border-stone-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="m2-skin-modal-bar px-4 py-3 border-b border-stone-300 dark:border-stone-800 bg-stone-200/90 dark:bg-[#111111] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center shrink-0">
              <StickyNote className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold truncate">Notes &amp; Universal Search</h2>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 truncate">
                Paste notes, search passages &amp; saved records, and send directly to M2
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close Notes and Search"
            className="p-2 rounded-xl hover:bg-stone-300/75 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 cursor-pointer transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="grid grid-cols-3 border-b border-stone-300 dark:border-stone-800 bg-stone-200/60 dark:bg-[#181818] md:hidden shrink-0 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveMobilePane('editor')}
            className={`py-2.5 text-center cursor-pointer transition ${
              activeMobilePane === 'editor'
                ? 'bg-stone-100 dark:bg-[#141414] text-stone-950 dark:text-white border-b-2 border-stone-900 dark:border-white'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Note Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveMobilePane('search')}
            className={`py-2.5 text-center cursor-pointer transition ${
              activeMobilePane === 'search'
                ? 'bg-stone-100 dark:bg-[#141414] text-stone-950 dark:text-white border-b-2 border-stone-900 dark:border-white'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Search ({searchResponse?.results.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveMobilePane('saved')}
            className={`py-2.5 text-center cursor-pointer transition ${
              activeMobilePane === 'saved'
                ? 'bg-stone-100 dark:bg-[#141414] text-stone-950 dark:text-white border-b-2 border-stone-900 dark:border-white'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Saved ({notes.length})
          </button>
        </div>

        {/* Feedback / Explicit Size Limit Warning */}
        {(feedback || isOverNoteLimit || isOverQueryLimit) && (
          <div className="px-4 pt-2.5 shrink-0 space-y-1.5">
            {isOverNoteLimit && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Note length ({noteContent.length.toLocaleString()} chars) exceeds the{' '}
                  {MAX_NOTE_CHARS.toLocaleString()} character limit. Please split before saving or searching — your pasted text was preserved without truncation.
                </span>
              </div>
            )}
            {isOverQueryLimit && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Search query ({searchQuery.length.toLocaleString()} chars) exceeds the{' '}
                  {MAX_SEARCH_QUERY_CHARS.toLocaleString()} character search limit. Select a shorter passage to search cleanly.
                </span>
              </div>
            )}
            {feedback && (
              <div
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border ${
                  feedback.type === 'error'
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-800 dark:text-rose-200'
                    : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                <span>{feedback.message}</span>
                <button type="button" onClick={() => setFeedback(null)} className="ml-2 opacity-75 hover:opacity-100 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Main 3-Column Desktop / Pane Mobile Workspace */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Column 1: Saved Notes Sidebar */}
          <div
            className={`m2-skin-panel md:col-span-3 border-r border-stone-300 dark:border-stone-800 flex flex-col min-h-0 bg-stone-200/40 dark:bg-[#111111] ${
              activeMobilePane === 'saved' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="p-3 border-b border-stone-300/80 dark:border-stone-800 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                Saved Notes ({notes.length})
              </span>
              <button
                type="button"
                id="btn-notes-new"
                onClick={handleNewNote}
                className="m2-skin-primary-btn px-2.5 py-1 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {notes.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400 space-y-1">
                  <FileText className="w-6 h-6 mx-auto opacity-50" />
                  <p>No saved notes yet. Paste or type a note and tap Save.</p>
                </div>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => handleSelectSavedNote(n)}
                    className={`group p-2.5 rounded-xl cursor-pointer transition border ${
                      selectedNoteId === n.id
                        ? 'bg-stone-300/90 dark:bg-[#222222] border-stone-400/80 dark:border-stone-700'
                        : 'border-transparent hover:bg-stone-300/50 dark:hover:bg-[#1b1b1b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold truncate">{n.title}</span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            store.togglePinNote(n.id);
                          }}
                          title={n.pinned ? 'Unpin note' : 'Pin note'}
                          className="p-1 rounded hover:bg-stone-400/40 dark:hover:bg-stone-700 cursor-pointer"
                        >
                          <Pin className={`w-3 h-3 ${n.pinned ? 'text-emerald-600 fill-emerald-600' : 'text-stone-500'}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteNote(n.id, e)}
                          title="Delete note"
                          className="p-1 rounded hover:bg-rose-500/20 text-stone-500 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 line-clamp-2 mt-1 whitespace-pre-wrap">
                      {n.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 2: Note Editor & Clipboard Controls */}
          <div
            className={`md:col-span-5 border-r border-stone-300 dark:border-stone-800 flex flex-col min-h-0 p-3.5 space-y-2.5 ${
              activeMobilePane === 'editor' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <input
              type="text"
              id="input-note-title"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title (optional — auto-detected from first line)"
              className="m2-skin-input w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1d1d1d] border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-stone-500"
            />

            {/* Unobstructed Android/Desktop Clipboard-Friendly Textarea */}
            <textarea
              ref={noteTextareaRef}
              id="textarea-note-editor"
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              onSelect={handleEditorSelectionChange}
              onKeyUp={handleEditorSelectionChange}
              onMouseUp={handleEditorSelectionChange}
              placeholder="Paste or type your note here (supports multi-paragraph text, Hausa/Unicode characters ɓ ɗ ƙ ƴ, code snippets, or long documents)..."
              className="m2-skin-input flex-1 min-h-[200px] w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1d1d1d] border border-stone-300 dark:border-stone-700 text-sm leading-relaxed text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-stone-500 resize-none whitespace-pre-wrap select-text"
            />

            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-stone-600 dark:text-stone-400">
              <span>{noteContent.length.toLocaleString()} / {MAX_NOTE_CHARS.toLocaleString()} chars</span>
              {selectedSnippet.trim().length > 0 && (
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  {selectedSnippet.trim().length} chars selected
                </span>
              )}
            </div>

            {/* Editor Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                id="btn-note-save"
                onClick={handleSaveCurrentNote}
                disabled={!noteContent.trim() || isOverNoteLimit}
                className="m2-skin-primary-btn px-3 py-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {selectedNoteId ? 'Update Note' : 'Save Note'}
              </button>

              <button
                type="button"
                id="btn-note-paste"
                onClick={handlePasteFromClipboard}
                className="px-2.5 py-1.5 rounded-xl bg-stone-200 dark:bg-[#222222] border border-stone-300 dark:border-stone-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-stone-300/70 dark:hover:bg-[#2b2b2b] cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyText(noteContent, 'editor')}
                disabled={!noteContent}
                className="px-2.5 py-1.5 rounded-xl bg-stone-200 dark:bg-[#222222] border border-stone-300 dark:border-stone-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-stone-300/70 dark:hover:bg-[#2b2b2b] disabled:opacity-40 cursor-pointer"
              >
                {copiedId === 'editor' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'editor' ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                id="btn-note-search-selected"
                onClick={handleSearchSelectedText}
                disabled={!selectedSnippet.trim()}
                className="px-2.5 py-1.5 rounded-xl bg-stone-200 dark:bg-[#222222] border border-stone-300 dark:border-stone-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-stone-300/70 dark:hover:bg-[#2b2b2b] disabled:opacity-40 cursor-pointer"
                title="Search highlighted text across all notes and knowledge"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Selected</span>
              </button>

              <button
                type="button"
                id="btn-note-search-all"
                onClick={handleSearchEntireNote}
                disabled={!noteContent.trim() || isOverQueryLimit}
                className="px-2.5 py-1.5 rounded-xl bg-stone-200 dark:bg-[#222222] border border-stone-300 dark:border-stone-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-stone-300/70 dark:hover:bg-[#2b2b2b] disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Search Note</span>
              </button>

              <button
                type="button"
                id="btn-note-send-ai"
                onClick={() => {
                  if (!noteContent.trim()) return;
                  const payload = noteTitle.trim()
                    ? `Note: ${noteTitle.trim()}\n\n${noteContent}`
                    : noteContent;
                  onSendToAI(payload, noteTitle.trim() || 'Pasted Note');
                  BackNavigationManager.getInstance().dismissSafely('drawer:notes_search');
                }}
                disabled={!noteContent.trim()}
                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer ml-auto"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send to AI</span>
              </button>
            </div>
          </div>

          {/* Column 3: Universal Search Bar, History & Highlighted Matching Passages */}
          <div
            className={`m2-skin-panel md:col-span-4 flex flex-col min-h-0 p-3.5 space-y-3 bg-stone-50/60 dark:bg-[#171717] ${
              activeMobilePane === 'search' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch(searchQuery, true);
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-500" />
                <input
                  type="text"
                  id="input-universal-notes-search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pasted notes, saved notes & knowledge..."
                  className="m2-skin-input w-full pl-8 pr-7 py-2 rounded-xl bg-white dark:bg-[#202020] border border-stone-300 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-stone-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResponse(null);
                    }}
                    className="absolute right-2 top-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                id="btn-universal-notes-search-submit"
                disabled={!searchQuery.trim() || isSearching || isOverQueryLimit}
                className="m2-skin-primary-btn px-3 py-2 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
              >
                {isSearching ? 'Searching...' : 'Search'}
              </button>
            </form>

            {/* Recent Search History */}
            {searchHistory.length > 0 && (
              <div className="space-y-1 shrink-0">
                <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <History className="w-3 h-3" />
                    Recent searches
                  </span>
                  <button
                    type="button"
                    onClick={() => store.clearSearchHistory()}
                    className="hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {searchHistory.slice(0, 6).map((h, i) => (
                    <button
                      key={`${h}-${i}`}
                      type="button"
                      onClick={() => {
                        setSearchQuery(h);
                        void runSearch(h, false);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-stone-200/80 dark:bg-[#252525] hover:bg-stone-300 dark:hover:bg-[#303030] text-[11px] truncate max-w-[160px] cursor-pointer"
                      title={h}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Matching Passages Results */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
              {searchResponse?.exceedsLimit ? (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-800 dark:text-amber-200">
                  {searchResponse.limitNotice}
                </div>
              ) : !searchResponse ? (
                <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400 space-y-1.5">
                  <Search className="w-6 h-6 mx-auto opacity-45" />
                  <p>
                    Type any phrase, paste a long note, or highlight selected text to search saved notes and indexed knowledge with lexical + semantic matching.
                  </p>
                </div>
              ) : searchResponse.results.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400">
                  No matching passages found across {searchResponse.searchedCount} record(s).
                </div>
              ) : (
                searchResponse.results.map((result) => (
                  <div
                    key={`${result.sourceType}-${result.id}`}
                    className="m2-skin-card p-3 rounded-xl bg-white dark:bg-[#202020] border border-stone-300/80 dark:border-stone-700/80 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold truncate">{result.title}</h4>
                        <span className="text-[10px] text-stone-500 dark:text-stone-400">
                          {result.sourceLabel} · Score {Math.round(result.score * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onInsertToComposer(result.content);
                            onClose();
                          }}
                          className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 cursor-pointer"
                          title="Insert full note into chat composer"
                        >
                          <CornerDownLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendNoteResultToAI(result)}
                          className="px-2 py-1 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-[10px] font-semibold cursor-pointer hover:opacity-90"
                        >
                          Ask AI
                        </button>
                      </div>
                    </div>

                    {/* Matching Passages (XSS-free safe React highlighting) */}
                    <div className="space-y-1.5">
                      {result.passages.map((p, idx) => (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-stone-100/90 dark:bg-[#161616] border border-stone-200 dark:border-stone-800 text-[11.5px] leading-relaxed space-y-1.5"
                        >
                          <p className="whitespace-pre-wrap break-words text-stone-800 dark:text-stone-200">
                            {p.segments.map((seg, sIdx) =>
                              seg.match ? (
                                <mark
                                  key={sIdx}
                                  className="bg-amber-300/70 dark:bg-amber-500/35 text-stone-950 dark:text-amber-100 rounded px-0.5 font-medium"
                                >
                                  {seg.text}
                                </mark>
                              ) : (
                                <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                              )
                            )}
                          </p>
                          <div className="flex items-center justify-end gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                onInsertToComposer(p.passageText);
                                onClose();
                              }}
                              className="text-[10px] text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-white cursor-pointer"
                            >
                              Insert passage
                            </button>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <button
                              type="button"
                              onClick={() => handleSendNoteResultToAI(result, p.passageText)}
                              className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Send passage to AI
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
