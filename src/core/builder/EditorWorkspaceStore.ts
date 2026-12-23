/**
 * M2 Intelligence AI — Shared Authoritative Editor State & File Registry Store
 * Maintains persistent per-project buffers for CMD, JSON, Code, and File modes:
 * - Independent mode buffers (switching tabs NEVER erases another mode's edits)
 * - Direct integration with UnifiedStudioProject.files (real edits, versioning, save/revert/saveAll)
 * - JSON syntax validation with exact line/column error positioning & formatting
 * - Static Code syntax validation & delimiter diagnostics
 * - Protected critical configuration file guards & conflict-safe AI merges
 */

import type { AppBuilderFile } from '../../components/InChatAppBuilder.js';
import {
  UnifiedStudioEngine,
  computeIntegrityDigest,
  type StudioExecutionRecord,
  type UnifiedStudioProject,
} from './UnifiedStudioEngine.js';
import {
  detectDuplicateCmd,
  type CmdDuplicateResult,
  type CmdQueuedCandidate,
} from './cmdDuplicateDetector.js';

export { detectDuplicateCmd, type CmdDuplicateResult };

export type EditorMode = 'cmd' | 'json' | 'code' | 'file';

export type CmdEntryStatus = 'draft' | 'saved' | 'running' | 'executed' | 'failed' | 'cancelled';

export interface CmdHistoryEntry {
  id: string;
  title: string;
  command: string;
  status: CmdEntryStatus;
  createdAt: number;
  updatedAt: number;
  executedAt?: number;
  linkedTaskId?: string;
  filesAffected?: string[];
  error?: string;
}

export interface JsonValidationResult {
  valid: boolean;
  formatted?: string;
  error?: string;
  line?: number;
  column?: number;
  position?: number;
}

export interface EditorDiagnostic {
  line: number;
  column: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface PendingFileConflict {
  id: string;
  path: string;
  reason: string;
  existingContent: string;
  incomingContent: string;
  incomingLanguage: string;
  incomingCategory: AppBuilderFile['category'];
  createdAt: number;
}

export interface FileRevisionEntry {
  id: string;
  path: string;
  version: number;
  action: 'created' | 'saved' | 'renamed' | 'deleted' | 'reverted' | 'conflict_resolved';
  actor: 'user' | 'ai' | 'system';
  checksum: string;
  timestamp: number;
  note?: string;
}

export interface DirectoryTreeNode {
  name: string;
  path: string;
  kind: 'folder' | 'file';
  children?: DirectoryTreeNode[];
  file?: AppBuilderFile;
  version: number;
  isDirty: boolean;
  isProtected: boolean;
  protectionReason?: string;
}

export interface ProjectEditorWorkspaceState {
  projectId: string;
  activeMode: EditorMode;
  cmdState: {
    draftCommand: string;
    savedCommand: string;
    activeCommandId: string | null;
    draftTitle: string;
    history: CmdHistoryEntry[];
    undoStack: string[];
    redoStack: string[];
  };
  jsonState: {
    selectedJsonPath: string;
    draftText: string;
    savedText: string;
    validation: JsonValidationResult;
    undoStack: string[];
    redoStack: string[];
  };
  codeState: {
    selectedFilePath: string | null;
    draftsByPath: Record<string, string>;
    undoByPath: Record<string, string[]>;
    redoByPath: Record<string, string[]>;
    openTabs: string[];
  };
  fileState: {
    selectedPath: string | null;
    expandedFolders: string[];
    searchQuery: string;
  };
  conflicts: PendingFileConflict[];
  fileRevisions: FileRevisionEntry[];
  updatedAt: number;
}

export interface EditorDirtySummary {
  hasUnsavedChanges: boolean;
  cmdDirty: boolean;
  jsonDirty: boolean;
  jsonInvalid: boolean;
  dirtyCodePaths: string[];
  dirtyCount: number;
}

const EDITOR_STORAGE_KEY = 'm2_unified_editor_state_v1';
const MAX_UNDO = 40;
const MAX_CMD_HISTORY = 50;
const MAX_REVISIONS = 80;

function readStorage(key: string): string | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls ? ls.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (ls) ls.setItem(key, value);
  } catch {}
}

export function normalizeProjectRelativePath(raw: string): { valid: boolean; path: string; error?: string } {
  const cleaned = (raw || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/{2,}/g, '/');

  if (!cleaned) {
    return { valid: false, path: '', error: 'File path cannot be empty.' };
  }
  if (cleaned.includes('..') || cleaned.startsWith('.git/') || /[\0<>:"|?*]/.test(cleaned)) {
    return { valid: false, path: '', error: 'File path contains unsupported or unsafe characters.' };
  }
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((p) => p === '.' || p === '..')) {
    return { valid: false, path: '', error: 'Invalid relative file path.' };
  }
  return { valid: true, path: parts.join('/') };
}

export function inferLanguageFromFilePath(filePath: string): string {
  const lower = (filePath || '').toLowerCase();
  if (lower.endsWith('.json') || lower.endsWith('.webmanifest')) return 'json';
  if (lower.endsWith('.tsx')) return 'tsx';
  if (lower.endsWith('.ts')) return 'typescript';
  if (lower.endsWith('.jsx') || lower.endsWith('.js') || lower.endsWith('.mjs')) return 'javascript';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.css') || lower.endsWith('.scss')) return 'css';
  if (lower.endsWith('.md')) return 'markdown';
  if (lower.endsWith('.py')) return 'python';
  if (lower.endsWith('.kt')) return 'kotlin';
  if (lower.endsWith('.dart')) return 'dart';
  if (lower.endsWith('.swift')) return 'swift';
  if (lower.endsWith('.sql')) return 'sql';
  if (lower.endsWith('.yml') || lower.endsWith('.yaml')) return 'yaml';
  if (lower.endsWith('.sh') || lower.endsWith('.cmd')) return 'shell';
  return 'text';
}

export function inferCategoryFromFilePath(filePath: string): AppBuilderFile['category'] {
  const lower = (filePath || '').toLowerCase();
  if (lower.startsWith('modules/000_') || lower.includes('core_000_spec.json')) return 'module_000';
  if (lower.startsWith('architecture/')) return 'architecture';
  if (lower.startsWith('.env') || lower.includes('env_schema')) return 'environment';
  if (lower.includes('deploy') || lower.endsWith('manifest.webmanifest') || lower === 'install_on_device.md') {
    return 'deploy';
  }
  if (lower.startsWith('modules/')) return 'module_feature';
  return 'source';
}

export function isProtectedProjectFile(filePath: string): { protected: boolean; reason?: string } {
  const norm = (filePath || '').trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!norm) return { protected: false };

  if (norm.startsWith('modules/000_core_foundation/')) {
    return { protected: true, reason: 'Core Module 000 foundation files are protected against deletion or rename.' };
  }
  const criticalExact = new Set([
    'package.json',
    'tsconfig.json',
    '.env.example',
    '.env.production',
    'env_schema.json',
    'DEPLOY_CONNECTION_MANIFEST.json',
    'M2_MASTER_INTEGRATION.json',
  ]);
  if (criticalExact.has(norm)) {
    return { protected: true, reason: `"${norm}" is a critical project configuration file.` };
  }
  return { protected: false };
}

function offsetToLineColumn(text: string, pos: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(pos, text.length));
  let line = 1;
  let lastNl = -1;
  for (let i = 0; i < clamped; i++) {
    if (text.charCodeAt(i) === 10) {
      line += 1;
      lastNl = i;
    }
  }
  return { line, column: clamped - lastNl };
}

export function validateJsonWithPosition(text: string): JsonValidationResult {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'JSON content is empty.',
      line: 1,
      column: 1,
      position: 0,
    };
  }
  try {
    const parsed = JSON.parse(trimmed);
    return {
      valid: true,
      formatted: JSON.stringify(parsed, null, 2),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';
    let line = 1;
    let column = 1;
    let position: number | undefined;

    const lineColMatch = msg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    if (lineColMatch) {
      line = Math.max(1, parseInt(lineColMatch[1], 10) || 1);
      column = Math.max(1, parseInt(lineColMatch[2], 10) || 1);
    } else {
      const posMatch = msg.match(/position\s+(\d+)/i);
      if (posMatch) {
        position = Math.max(0, parseInt(posMatch[1], 10) || 0);
        const lc = offsetToLineColumn(trimmed, position);
        line = lc.line;
        column = lc.column;
      } else {
        // Fallback scan for likely broken line (trailing comma or unquoted key)
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (/,\s*[}\]]/.test(lines[i]) || /:\s*$/.test(lines[i].trim())) {
            line = i + 1;
            column = Math.max(1, lines[i].length);
            break;
          }
        }
      }
    }

    return {
      valid: false,
      error: msg,
      line,
      column,
      position,
    };
  }
}

export function validateSourceCode(
  filePath: string,
  content: string,
  language?: string
): { ok: boolean; diagnostics: EditorDiagnostic[] } {
  const lang = (language || inferLanguageFromFilePath(filePath)).toLowerCase();
  const diagnostics: EditorDiagnostic[] = [];

  if (lang === 'json' || filePath.toLowerCase().endsWith('.json') || filePath.toLowerCase().endsWith('.webmanifest')) {
    const jsonCheck = validateJsonWithPosition(content);
    if (!jsonCheck.valid) {
      diagnostics.push({
        line: jsonCheck.line || 1,
        column: jsonCheck.column || 1,
        severity: 'error',
        message: jsonCheck.error || 'Invalid JSON syntax.',
      });
    }
    return { ok: diagnostics.length === 0, diagnostics };
  }

  // Merge conflict markers check across any code/config file
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/^(<{7}|={7}|>{7})\s*/.test(lines[i])) {
      diagnostics.push({
        line: i + 1,
        column: 1,
        severity: 'error',
        message: 'Unresolved conflict marker detected.',
      });
    }
  }

  if (['typescript', 'tsx', 'javascript', 'css'].includes(lang)) {
    const stack: Array<{ ch: string; line: number; col: number }> = [];
    const pairs: Record<string, string> = { '{': '}', '(': ')', '[': ']' };
    const closing: Record<string, string> = { '}': '{', ')': '(', ']': '[' };
    let inSingle = false;
    let inDouble = false;
    let inTemplate = false;
    let inLineComment = false;
    let inBlockComment = false;
    let line = 1;
    let col = 0;

    for (let i = 0; i < content.length; i++) {
      const c = content[i];
      const next = content[i + 1] || '';
      const prev = i > 0 ? content[i - 1] : '';

      if (c === '\n') {
        if (inSingle || inDouble) {
          diagnostics.push({
            line,
            column: Math.max(1, col),
            severity: 'error',
            message: 'Unterminated string literal.',
          });
          inSingle = false;
          inDouble = false;
        }
        inLineComment = false;
        line += 1;
        col = 0;
        continue;
      }
      col += 1;

      if (inLineComment) continue;
      if (inBlockComment) {
        if (c === '*' && next === '/') {
          inBlockComment = false;
          i += 1;
          col += 1;
        }
        continue;
      }

      if (!inSingle && !inDouble && !inTemplate) {
        if (c === '/' && next === '/') {
          inLineComment = true;
          continue;
        }
        if (c === '/' && next === '*') {
          inBlockComment = true;
          i += 1;
          col += 1;
          continue;
        }
      }

      const escaped = prev === '\\' && content[i - 2] !== '\\';
      if (!escaped) {
        if (c === "'" && !inDouble && !inTemplate) {
          inSingle = !inSingle;
          continue;
        }
        if (c === '"' && !inSingle && !inTemplate) {
          inDouble = !inDouble;
          continue;
        }
        if (c === '`' && !inSingle && !inDouble && lang !== 'css') {
          inTemplate = !inTemplate;
          continue;
        }
      }

      if (inSingle || inDouble || inTemplate) continue;

      if (pairs[c]) {
        stack.push({ ch: c, line, col });
      } else if (closing[c]) {
        const top = stack[stack.length - 1];
        if (!top || top.ch !== closing[c]) {
          diagnostics.push({
            line,
            column: col,
            severity: 'error',
            message: `Unexpected closing "${c}" without matching "${closing[c]}".`,
          });
        } else {
          stack.pop();
        }
      }
    }

    if (inBlockComment) {
      diagnostics.push({ line, column: Math.max(1, col), severity: 'error', message: 'Unclosed block comment /* ... */.' });
    }
    if (inTemplate) {
      diagnostics.push({ line, column: Math.max(1, col), severity: 'error', message: 'Unclosed template literal `.' });
    }
    for (const unclosed of stack.slice(-3)) {
      diagnostics.push({
        line: unclosed.line,
        column: unclosed.col,
        severity: 'error',
        message: `Unclosed delimiter "${unclosed.ch}".`,
      });
    }
  }

  return {
    ok: diagnostics.every((d) => d.severity !== 'error'),
    diagnostics,
  };
}

function defaultJsonTarget(project: UnifiedStudioProject): { path: string; content: string } {
  const jsonFile =
    project.files.find((f) => f.path === 'modules/000_core_foundation/core_000_spec.json') ||
    project.files.find((f) => f.path.endsWith('.json')) ||
    null;

  if (jsonFile) {
    return { path: jsonFile.path, content: jsonFile.content };
  }
  return {
    path: 'modules/001_domain_features/config_applied.json',
    content: JSON.stringify({ appName: project.name, version: project.version }, null, 2),
  };
}

function defaultCodeTarget(project: UnifiedStudioProject): AppBuilderFile | null {
  return (
    project.files.find(
      (f) => f.category === 'source' || f.category === 'module_feature'
    ) ||
    project.files.find((f) => !f.path.endsWith('.json')) ||
    project.files[0] ||
    null
  );
}

class EditorWorkspaceStoreImpl {
  private states: Map<string, ProjectEditorWorkspaceState> = new Map();
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  public reloadFromStorage(): void {
    this.states.clear();
    this.load();
    this.notify();
  }

  public resetForTests(): void {
    this.states.clear();
    writeStorage(EDITOR_STORAGE_KEY, JSON.stringify({}));
    this.notify();
  }

  private load(): void {
    try {
      const raw = readStorage(EDITOR_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, ProjectEditorWorkspaceState>;
      if (parsed && typeof parsed === 'object') {
        for (const [pid, state] of Object.entries(parsed)) {
          if (state && typeof state.projectId === 'string') {
            this.states.set(pid, state);
          }
        }
      }
    } catch {
      this.states.clear();
    }
  }

  private save(notify = true): void {
    const out: Record<string, ProjectEditorWorkspaceState> = {};
    for (const [pid, st] of this.states.entries()) {
      out[pid] = st;
    }
    writeStorage(EDITOR_STORAGE_KEY, JSON.stringify(out));
    if (notify) this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {}
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public ensureProjectState(project: UnifiedStudioProject): ProjectEditorWorkspaceState {
    const existing = this.states.get(project.id);
    if (existing) {
      // Sync valid JSON / Code selection if previously selected file vanished cleanly
      const jsonPaths = new Set(project.files.filter((f) => f.path.endsWith('.json') || f.path.endsWith('.webmanifest')).map((f) => f.path));
      if (!existing.jsonState.selectedJsonPath || (!jsonPaths.has(existing.jsonState.selectedJsonPath) && jsonPaths.size > 0 && existing.jsonState.draftText === existing.jsonState.savedText)) {
        const defJson = defaultJsonTarget(project);
        existing.jsonState.selectedJsonPath = defJson.path;
        existing.jsonState.savedText = defJson.content;
        if (!existing.jsonState.draftText.trim()) {
          existing.jsonState.draftText = defJson.content;
          existing.jsonState.validation = validateJsonWithPosition(defJson.content);
        }
      }
      if (!existing.codeState.selectedFilePath && project.files.length > 0) {
        const defCode = defaultCodeTarget(project);
        existing.codeState.selectedFilePath = defCode?.path || null;
      }
      return existing;
    }

    const now = Date.now();
    const defJson = defaultJsonTarget(project);
    const defCode = defaultCodeTarget(project);
    const initialHistory: CmdHistoryEntry[] = (project.commands || []).slice(-10).map((cmdText, idx) => ({
      id: `cmd_init_${idx}_${now.toString(36)}`,
      title: cmdText.slice(0, 64),
      command: cmdText,
      status: 'executed',
      createdAt: project.createdAt || now,
      updatedAt: project.updatedAt || now,
      executedAt: project.updatedAt || now,
    }));

    const initialState: ProjectEditorWorkspaceState = {
      projectId: project.id,
      activeMode: 'cmd',
      cmdState: {
        draftCommand: '',
        savedCommand: '',
        activeCommandId: null,
        draftTitle: 'Command Instruction',
        history: initialHistory,
        undoStack: [],
        redoStack: [],
      },
      jsonState: {
        selectedJsonPath: defJson.path,
        draftText: defJson.content,
        savedText: defJson.content,
        validation: validateJsonWithPosition(defJson.content),
        undoStack: [],
        redoStack: [],
      },
      codeState: {
        selectedFilePath: defCode?.path || null,
        draftsByPath: {},
        undoByPath: {},
        redoByPath: {},
        openTabs: defCode ? [defCode.path] : [],
      },
      fileState: {
        selectedPath: defCode?.path || project.files[0]?.path || null,
        expandedFolders: ['modules', 'modules/000_core_foundation', 'modules/001_domain_features', 'architecture'],
        searchQuery: '',
      },
      conflicts: [],
      fileRevisions: [],
      updatedAt: now,
    };

    this.states.set(project.id, initialState);
    this.save(false);
    return initialState;
  }

  public getState(projectId: string): ProjectEditorWorkspaceState | null {
    return this.states.get(projectId) || null;
  }

  private mutateState(
    project: UnifiedStudioProject,
    updater: (cur: ProjectEditorWorkspaceState) => ProjectEditorWorkspaceState
  ): ProjectEditorWorkspaceState {
    const base = this.ensureProjectState(project);
    const next = updater({
      ...base,
      cmdState: { ...base.cmdState },
      jsonState: { ...base.jsonState },
      codeState: {
        ...base.codeState,
        draftsByPath: { ...base.codeState.draftsByPath },
        undoByPath: { ...base.codeState.undoByPath },
        redoByPath: { ...base.codeState.redoByPath },
        openTabs: [...base.codeState.openTabs],
      },
      fileState: {
        ...base.fileState,
        expandedFolders: [...base.fileState.expandedFolders],
      },
      conflicts: [...base.conflicts],
      fileRevisions: [...base.fileRevisions],
    });
    next.updatedAt = Date.now();
    this.states.set(project.id, next);
    this.save();
    return next;
  }

  public setActiveMode(project: UnifiedStudioProject, mode: EditorMode): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => ({
      ...cur,
      activeMode: mode,
    }));
  }

  public setCmdDraft(
    project: UnifiedStudioProject,
    text: string,
    title?: string,
    options?: { startNewEntry?: boolean }
  ): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => {
      const prev = cur.cmdState.draftCommand;
      const pushUndo = prev !== text;
      const activeEntry = cur.cmdState.activeCommandId
        ? cur.cmdState.history.find((h) => h.id === cur.cmdState.activeCommandId)
        : null;
      const shouldResetActiveId =
        Boolean(options?.startNewEntry) ||
        Boolean(
          activeEntry &&
            (activeEntry.status === 'executed' || activeEntry.status === 'cancelled') &&
            activeEntry.command.trim() !== text.trim()
        );
      return {
        ...cur,
        cmdState: {
          ...cur.cmdState,
          draftCommand: text,
          draftTitle: title !== undefined ? title : cur.cmdState.draftTitle,
          activeCommandId: shouldResetActiveId ? null : cur.cmdState.activeCommandId,
          undoStack: pushUndo ? [...cur.cmdState.undoStack, prev].slice(-MAX_UNDO) : cur.cmdState.undoStack,
          redoStack: pushUndo ? [] : cur.cmdState.redoStack,
        },
      };
    });
  }

  public saveCmdDraft(project: UnifiedStudioProject, title?: string): { state: ProjectEditorWorkspaceState; entry: CmdHistoryEntry } {
    const curState = this.ensureProjectState(project);
    const cmdText = curState.cmdState.draftCommand.trim();
    const now = Date.now();
    const resolvedTitle =
      (title || curState.cmdState.draftTitle || '').trim() ||
      cmdText.split('\n')[0]?.slice(0, 56) ||
      'Command Instruction';

    let savedEntry: CmdHistoryEntry | undefined;
    const nextState = this.mutateState(project, (cur) => {
      const existingIdx = cur.cmdState.activeCommandId
        ? cur.cmdState.history.findIndex((h) => h.id === cur.cmdState.activeCommandId)
        : -1;
      const history = [...cur.cmdState.history];

      if (existingIdx >= 0) {
        savedEntry = {
          ...history[existingIdx],
          title: resolvedTitle,
          command: cur.cmdState.draftCommand,
          status: history[existingIdx].status === 'executed' ? 'saved' : 'saved',
          updatedAt: now,
        };
        history[existingIdx] = savedEntry;
      } else {
        savedEntry = {
          id: `cmd_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          title: resolvedTitle,
          command: cur.cmdState.draftCommand,
          status: 'saved',
          createdAt: now,
          updatedAt: now,
        };
        history.unshift(savedEntry);
      }

      return {
        ...cur,
        cmdState: {
          ...cur.cmdState,
          savedCommand: cur.cmdState.draftCommand,
          activeCommandId: savedEntry.id,
          draftTitle: resolvedTitle,
          history: history.slice(0, MAX_CMD_HISTORY),
        },
      };
    });

    if (cmdText) {
      UnifiedStudioEngine.updateProject(project.id, (p) => ({
        ...p,
        commands: Array.from(new Set([...p.commands, resolvedTitle])).slice(-30),
        masterInstructions: p.masterInstructions || cmdText,
      }));
    }

    return { state: nextState, entry: savedEntry! };
  }

  public reopenCmdHistoryEntry(project: UnifiedStudioProject, cmdId: string): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => {
      const found = cur.cmdState.history.find((h) => h.id === cmdId);
      if (!found) return cur;
      return {
        ...cur,
        activeMode: 'cmd',
        cmdState: {
          ...cur.cmdState,
          draftCommand: found.command,
          savedCommand: found.command,
          draftTitle: found.title,
          activeCommandId: found.id,
        },
      };
    });
  }

  public recordCmdExecutionStatus(
    project: UnifiedStudioProject,
    params: {
      command: string;
      title: string;
      status: CmdEntryStatus;
      linkedTaskId?: string;
      filesAffected?: string[];
      error?: string;
    }
  ): ProjectEditorWorkspaceState {
    const now = Date.now();
    return this.mutateState(project, (cur) => {
      const history = [...cur.cmdState.history];
      const idxById = cur.cmdState.activeCommandId
        ? history.findIndex((h) => h.id === cur.cmdState.activeCommandId)
        : -1;
      const idxByText = history.findIndex((h) => h.command.trim() === params.command.trim());
      const canUpdateActiveEntry =
        idxById >= 0 &&
        (history[idxById].command.trim() === params.command.trim() ||
          history[idxById].status === 'draft' ||
          history[idxById].status === 'saved' ||
          history[idxById].status === 'running');
      const idx = canUpdateActiveEntry ? idxById : idxByText;

      let entryId = cur.cmdState.activeCommandId;
      if (idx >= 0) {
        history[idx] = {
          ...history[idx],
          title: params.title || history[idx].title,
          command: params.command,
          status: params.status,
          updatedAt: now,
          executedAt: params.status === 'executed' ? now : history[idx].executedAt,
          linkedTaskId: params.linkedTaskId || history[idx].linkedTaskId,
          filesAffected: params.filesAffected || history[idx].filesAffected,
          error: params.error,
        };
        entryId = history[idx].id;
      } else {
        entryId = `cmd_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        history.unshift({
          id: entryId,
          title: params.title,
          command: params.command,
          status: params.status,
          createdAt: now,
          updatedAt: now,
          executedAt: params.status === 'executed' ? now : undefined,
          linkedTaskId: params.linkedTaskId,
          filesAffected: params.filesAffected,
          error: params.error,
        });
      }

      return {
        ...cur,
        cmdState: {
          ...cur.cmdState,
          savedCommand: params.status === 'executed' ? params.command : cur.cmdState.savedCommand,
          activeCommandId: entryId,
          history: history.slice(0, MAX_CMD_HISTORY),
        },
      };
    });
  }

  public setJsonDraft(project: UnifiedStudioProject, text: string): ProjectEditorWorkspaceState {
    const validation = validateJsonWithPosition(text);
    return this.mutateState(project, (cur) => {
      const prev = cur.jsonState.draftText;
      const changed = prev !== text;
      return {
        ...cur,
        jsonState: {
          ...cur.jsonState,
          draftText: text,
          validation,
          undoStack: changed ? [...cur.jsonState.undoStack, prev].slice(-MAX_UNDO) : cur.jsonState.undoStack,
          redoStack: changed ? [] : cur.jsonState.redoStack,
        },
      };
    });
  }

  public selectJsonFile(
    project: UnifiedStudioProject,
    filePath: string,
    discardUnsaved = false
  ): { ok: boolean; needsConfirmation?: boolean; state: ProjectEditorWorkspaceState } {
    const st = this.ensureProjectState(project);
    const isDirty = st.jsonState.draftText !== st.jsonState.savedText;
    if (isDirty && st.jsonState.selectedJsonPath !== filePath && !discardUnsaved) {
      return { ok: false, needsConfirmation: true, state: st };
    }
    const targetFile = project.files.find((f) => f.path === filePath);
    if (!targetFile) {
      return { ok: false, state: st };
    }
    const next = this.mutateState(project, (cur) => ({
      ...cur,
      activeMode: 'json',
      jsonState: {
        selectedJsonPath: targetFile.path,
        draftText: targetFile.content,
        savedText: targetFile.content,
        validation: validateJsonWithPosition(targetFile.content),
        undoStack: [],
        redoStack: [],
      },
    }));
    return { ok: true, state: next };
  }

  public formatJsonDraft(project: UnifiedStudioProject): { ok: boolean; error?: string; line?: number; column?: number } {
    const st = this.ensureProjectState(project);
    const check = validateJsonWithPosition(st.jsonState.draftText);
    if (!check.valid || !check.formatted) {
      this.mutateState(project, (cur) => ({
        ...cur,
        jsonState: { ...cur.jsonState, validation: check },
      }));
      return {
        ok: false,
        error: check.error || 'Invalid JSON syntax.',
        line: check.line,
        column: check.column,
      };
    }
    this.setJsonDraft(project, check.formatted);
    return { ok: true };
  }

  public saveJsonBuffer(project: UnifiedStudioProject): {
    ok: boolean;
    savedPath?: string;
    error?: string;
    line?: number;
    column?: number;
  } {
    const st = this.ensureProjectState(project);
    const check = validateJsonWithPosition(st.jsonState.draftText);
    if (!check.valid || !check.formatted) {
      this.mutateState(project, (cur) => ({
        ...cur,
        jsonState: { ...cur.jsonState, validation: check },
      }));
      return {
        ok: false,
        error: `Cannot save invalid JSON (${check.line ? `Ln ${check.line}, Col ${check.column}` : 'syntax error'}): ${check.error}`,
        line: check.line,
        column: check.column,
      };
    }

    const targetPath = st.jsonState.selectedJsonPath || 'modules/001_domain_features/config_applied.json';
    const existing = project.files.find((f) => f.path === targetPath);
    const nextVersion = (existing?.version || 0) + 1;
    const now = Date.now();
    const pretty = check.formatted;
    const parsed = JSON.parse(pretty) as Record<string, unknown>;
    const previewHtml =
      typeof parsed.previewHtml === 'string' && /<html|<body/i.test(parsed.previewHtml)
        ? parsed.previewHtml
        : project.previewHtml;

    const updatedFile: AppBuilderFile = {
      path: targetPath,
      language: 'json',
      category: existing?.category || inferCategoryFromFilePath(targetPath),
      content: pretty,
      version: nextVersion,
      updatedAt: now,
      modifiedBy: 'user',
      checksum: computeIntegrityDigest(pretty),
    };

    const nextFiles = existing
      ? project.files.map((f) => (f.path === targetPath ? updatedFile : f))
      : [...project.files, updatedFile];

    const execRec: StudioExecutionRecord = {
      id: `exec_${now.toString(36)}`,
      taskCategory: 'EXISTING_PROJECT_DEVELOPMENT',
      kind: 'json',
      title: `Saved ${targetPath}`,
      summary: `Validated & saved JSON ${targetPath} (v${nextVersion})`,
      timestamp: now,
      status: 'executed',
      filesChanged: [targetPath],
    };

    UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      files: nextFiles,
      previewHtml,
      executionHistory: [execRec, ...cur.executionHistory].slice(0, 30),
    }));

    this.mutateState(project, (cur) => ({
      ...cur,
      jsonState: {
        ...cur.jsonState,
        selectedJsonPath: targetPath,
        draftText: pretty,
        savedText: pretty,
        validation: check,
      },
      codeState: {
        ...cur.codeState,
        // Keep Code draft synced if same file has no divergent manual draft
        draftsByPath:
          cur.codeState.draftsByPath[targetPath] !== undefined
            ? { ...cur.codeState.draftsByPath, [targetPath]: pretty }
            : cur.codeState.draftsByPath,
      },
      fileRevisions: [
        {
          id: `rev_${now.toString(36)}`,
          path: targetPath,
          version: nextVersion,
          action: existing ? ('saved' as const) : ('created' as const),
          actor: 'user' as const,
          checksum: updatedFile.checksum!,
          timestamp: now,
        },
        ...cur.fileRevisions,
      ].slice(0, MAX_REVISIONS),
    }));

    return { ok: true, savedPath: targetPath };
  }

  public openFileInCodeMode(
    project: UnifiedStudioProject,
    filePath: string,
    switchToCodeMode = true
  ): { ok: boolean; file?: AppBuilderFile; state: ProjectEditorWorkspaceState } {
    const file = project.files.find((f) => f.path === filePath);
    const st = this.ensureProjectState(project);
    if (!file) {
      return { ok: false, state: st };
    }
    const next = this.mutateState(project, (cur) => {
      const openTabs = cur.codeState.openTabs.includes(file.path)
        ? cur.codeState.openTabs
        : [file.path, ...cur.codeState.openTabs].slice(0, 12);
      const nextJson =
        file.path.endsWith('.json') && cur.jsonState.draftText === cur.jsonState.savedText
          ? {
              ...cur.jsonState,
              selectedJsonPath: file.path,
              draftText: file.content,
              savedText: file.content,
              validation: validateJsonWithPosition(file.content),
            }
          : cur.jsonState;

      return {
        ...cur,
        activeMode: switchToCodeMode ? 'code' : cur.activeMode,
        jsonState: nextJson,
        codeState: {
          ...cur.codeState,
          selectedFilePath: file.path,
          openTabs,
        },
        fileState: {
          ...cur.fileState,
          selectedPath: file.path,
        },
      };
    });
    return { ok: true, file, state: next };
  }

  public getCodeEditorContent(project: UnifiedStudioProject, filePath?: string | null): string {
    const st = this.ensureProjectState(project);
    const path = filePath ?? st.codeState.selectedFilePath;
    if (!path) return '';
    if (path in st.codeState.draftsByPath) {
      return st.codeState.draftsByPath[path];
    }
    return project.files.find((f) => f.path === path)?.content || '';
  }

  public setCodeDraft(
    project: UnifiedStudioProject,
    filePath: string,
    content: string
  ): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => {
      const savedContent = project.files.find((f) => f.path === filePath)?.content ?? '';
      const prevContent =
        filePath in cur.codeState.draftsByPath ? cur.codeState.draftsByPath[filePath] : savedContent;
      const draftsByPath = { ...cur.codeState.draftsByPath };
      if (content === savedContent) {
        delete draftsByPath[filePath];
      } else {
        draftsByPath[filePath] = content;
      }

      const prevUndo = cur.codeState.undoByPath[filePath] || [];
      const undoByPath =
        prevContent !== content
          ? { ...cur.codeState.undoByPath, [filePath]: [...prevUndo, prevContent].slice(-MAX_UNDO) }
          : cur.codeState.undoByPath;
      const redoByPath =
        prevContent !== content ? { ...cur.codeState.redoByPath, [filePath]: [] } : cur.codeState.redoByPath;

      return {
        ...cur,
        codeState: {
          ...cur.codeState,
          selectedFilePath: filePath,
          draftsByPath,
          undoByPath,
          redoByPath,
        },
      };
    });
  }

  public saveCodeFile(
    project: UnifiedStudioProject,
    filePath?: string
  ): { ok: boolean; path?: string; version?: number; error?: string; diagnostics?: EditorDiagnostic[] } {
    const st = this.ensureProjectState(project);
    const targetPath = filePath || st.codeState.selectedFilePath;
    if (!targetPath) {
      return { ok: false, error: 'Select a project file to save.' };
    }
    const content = this.getCodeEditorContent(project, targetPath);
    const existing = project.files.find((f) => f.path === targetPath);
    const lang = existing?.language || inferLanguageFromFilePath(targetPath);
    const check = validateSourceCode(targetPath, content, lang);

    // For JSON edited via Code mode, strictly guard against corrupting JSON
    if (lang === 'json' && !check.ok) {
      return {
        ok: false,
        path: targetPath,
        error: check.diagnostics[0]?.message || 'Invalid JSON syntax.',
        diagnostics: check.diagnostics,
      };
    }

    const now = Date.now();
    const nextVersion = (existing?.version || 0) + 1;
    const isHtml = targetPath.toLowerCase().endsWith('.html') || /<!doctype html|<html/i.test(content);
    const updatedFile: AppBuilderFile = {
      path: targetPath,
      language: lang,
      category: existing?.category || inferCategoryFromFilePath(targetPath),
      content,
      version: nextVersion,
      updatedAt: now,
      modifiedBy: 'user',
      checksum: computeIntegrityDigest(content),
    };

    const nextFiles = existing
      ? project.files.map((f) => (f.path === targetPath ? updatedFile : f))
      : [...project.files, updatedFile];

    const execRec: StudioExecutionRecord = {
      id: `exec_${now.toString(36)}`,
      taskCategory: 'EXISTING_PROJECT_DEVELOPMENT',
      kind: 'code',
      title: `${existing ? 'Saved' : 'Created'} ${targetPath}`,
      summary: `Updated ${targetPath} (v${nextVersion})`,
      timestamp: now,
      status: 'executed',
      filesChanged: [targetPath],
    };

    const nextPreviewHtml =
      isHtml && (targetPath === 'index.html' || !project.files.some((f) => f.path === 'index.html'))
        ? content
        : project.previewHtml;

    UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      files: nextFiles,
      previewHtml: nextPreviewHtml,
      executionHistory: [execRec, ...cur.executionHistory].slice(0, 30),
    }));

    UnifiedStudioEngine.recordCheckpoint(project.id, {
      stage: 'execute',
      taskSummary: `Saved ${targetPath} (v${nextVersion})`,
      version: project.version,
      filesCount: nextFiles.length,
      verified: check.ok,
      nextRecommendedStep: check.ok ? 'Run Preview / Test verification.' : 'Fix syntax warnings in Code editor.',
    });

    this.mutateState(project, (cur) => {
      const draftsByPath = { ...cur.codeState.draftsByPath };
      delete draftsByPath[targetPath];
      const nextJsonState =
        cur.jsonState.selectedJsonPath === targetPath
          ? {
              ...cur.jsonState,
              draftText: content,
              savedText: content,
              validation: validateJsonWithPosition(content),
            }
          : cur.jsonState;

      return {
        ...cur,
        jsonState: nextJsonState,
        codeState: {
          ...cur.codeState,
          draftsByPath,
        },
        fileRevisions: [
          {
            id: `rev_${now.toString(36)}`,
            path: targetPath,
            version: nextVersion,
            action: existing ? ('saved' as const) : ('created' as const),
            actor: 'user' as const,
            checksum: updatedFile.checksum!,
            timestamp: now,
          },
          ...cur.fileRevisions,
        ].slice(0, MAX_REVISIONS),
      };
    });

    return { ok: true, path: targetPath, version: nextVersion, diagnostics: check.diagnostics };
  }

  public saveAllDirty(project: UnifiedStudioProject): {
    savedItems: string[];
    failedItems: Array<{ target: string; error: string }>;
  } {
    const savedItems: string[] = [];
    const failedItems: Array<{ target: string; error: string }> = [];
    let currentProj = UnifiedStudioEngine.getProjectById(project.id) || project;
    const summary = this.getDirtySummary(currentProj);

    if (summary.cmdDirty) {
      const { entry } = this.saveCmdDraft(currentProj);
      savedItems.push(`CMD: ${entry.title}`);
      currentProj = UnifiedStudioEngine.getProjectById(project.id) || currentProj;
    }

    if (summary.jsonDirty) {
      const res = this.saveJsonBuffer(currentProj);
      if (res.ok && res.savedPath) {
        savedItems.push(`JSON: ${res.savedPath}`);
        currentProj = UnifiedStudioEngine.getProjectById(project.id) || currentProj;
      } else {
        failedItems.push({
          target: 'JSON Editor',
          error: res.error || 'Invalid JSON syntax.',
        });
      }
    }

    for (const path of summary.dirtyCodePaths) {
      currentProj = UnifiedStudioEngine.getProjectById(project.id) || currentProj;
      const res = this.saveCodeFile(currentProj, path);
      if (res.ok) {
        savedItems.push(`File: ${path} (v${res.version})`);
      } else {
        failedItems.push({ target: path, error: res.error || 'Failed to save file.' });
      }
    }

    return { savedItems, failedItems };
  }

  public revertBuffer(
    project: UnifiedStudioProject,
    mode: 'cmd' | 'json' | 'code',
    filePath?: string
  ): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => {
      if (mode === 'cmd') {
        return {
          ...cur,
          cmdState: {
            ...cur.cmdState,
            draftCommand: cur.cmdState.savedCommand,
          },
        };
      }
      if (mode === 'json') {
        const persisted =
          project.files.find((f) => f.path === cur.jsonState.selectedJsonPath)?.content ??
          cur.jsonState.savedText;
        return {
          ...cur,
          jsonState: {
            ...cur.jsonState,
            draftText: persisted,
            savedText: persisted,
            validation: validateJsonWithPosition(persisted),
          },
        };
      }
      const target = filePath || cur.codeState.selectedFilePath;
      if (!target) return cur;
      const draftsByPath = { ...cur.codeState.draftsByPath };
      delete draftsByPath[target];
      return {
        ...cur,
        codeState: {
          ...cur.codeState,
          draftsByPath,
        },
      };
    });
  }

  public undo(project: UnifiedStudioProject, mode?: EditorMode): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => {
      const targetMode = mode || cur.activeMode;
      if (targetMode === 'cmd') {
        const undoStack = [...cur.cmdState.undoStack];
        if (undoStack.length === 0) return cur;
        const prev = undoStack.pop()!;
        return {
          ...cur,
          cmdState: {
            ...cur.cmdState,
            draftCommand: prev,
            undoStack,
            redoStack: [...cur.cmdState.redoStack, cur.cmdState.draftCommand].slice(-MAX_UNDO),
          },
        };
      }
      if (targetMode === 'json') {
        const undoStack = [...cur.jsonState.undoStack];
        if (undoStack.length === 0) return cur;
        const prev = undoStack.pop()!;
        return {
          ...cur,
          jsonState: {
            ...cur.jsonState,
            draftText: prev,
            validation: validateJsonWithPosition(prev),
            undoStack,
            redoStack: [...cur.jsonState.redoStack, cur.jsonState.draftText].slice(-MAX_UNDO),
          },
        };
      }
      const path = cur.codeState.selectedFilePath;
      if (!path) return cur;
      const stack = [...(cur.codeState.undoByPath[path] || [])];
      if (stack.length === 0) return cur;
      const prev = stack.pop()!;
      const savedContent = project.files.find((f) => f.path === path)?.content ?? '';
      const currentDraft = path in cur.codeState.draftsByPath ? cur.codeState.draftsByPath[path] : savedContent;
      const draftsByPath = { ...cur.codeState.draftsByPath };
      if (prev === savedContent) delete draftsByPath[path];
      else draftsByPath[path] = prev;
      return {
        ...cur,
        codeState: {
          ...cur.codeState,
          draftsByPath,
          undoByPath: { ...cur.codeState.undoByPath, [path]: stack },
          redoByPath: {
            ...cur.codeState.redoByPath,
            [path]: [...(cur.codeState.redoByPath[path] || []), currentDraft].slice(-MAX_UNDO),
          },
        },
      };
    });
  }

  public redo(project: UnifiedStudioProject, mode?: EditorMode): ProjectEditorWorkspaceState {
    return this.mutateState(project, (cur) => {
      const targetMode = mode || cur.activeMode;
      if (targetMode === 'cmd') {
        const redoStack = [...cur.cmdState.redoStack];
        if (redoStack.length === 0) return cur;
        const nextVal = redoStack.pop()!;
        return {
          ...cur,
          cmdState: {
            ...cur.cmdState,
            draftCommand: nextVal,
            redoStack,
            undoStack: [...cur.cmdState.undoStack, cur.cmdState.draftCommand].slice(-MAX_UNDO),
          },
        };
      }
      if (targetMode === 'json') {
        const redoStack = [...cur.jsonState.redoStack];
        if (redoStack.length === 0) return cur;
        const nextVal = redoStack.pop()!;
        return {
          ...cur,
          jsonState: {
            ...cur.jsonState,
            draftText: nextVal,
            validation: validateJsonWithPosition(nextVal),
            redoStack,
            undoStack: [...cur.jsonState.undoStack, cur.jsonState.draftText].slice(-MAX_UNDO),
          },
        };
      }
      const path = cur.codeState.selectedFilePath;
      if (!path) return cur;
      const stack = [...(cur.codeState.redoByPath[path] || [])];
      if (stack.length === 0) return cur;
      const nextVal = stack.pop()!;
      const savedContent = project.files.find((f) => f.path === path)?.content ?? '';
      const currentDraft = path in cur.codeState.draftsByPath ? cur.codeState.draftsByPath[path] : savedContent;
      const draftsByPath = { ...cur.codeState.draftsByPath };
      if (nextVal === savedContent) delete draftsByPath[path];
      else draftsByPath[path] = nextVal;
      return {
        ...cur,
        codeState: {
          ...cur.codeState,
          draftsByPath,
          redoByPath: { ...cur.codeState.redoByPath, [path]: stack },
          undoByPath: {
            ...cur.codeState.undoByPath,
            [path]: [...(cur.codeState.undoByPath[path] || []), currentDraft].slice(-MAX_UNDO),
          },
        },
      };
    });
  }

  public createProjectFile(
    project: UnifiedStudioProject,
    rawPath: string,
    initialContent?: string
  ): { ok: boolean; file?: AppBuilderFile; error?: string } {
    const norm = normalizeProjectRelativePath(rawPath);
    if (!norm.valid) {
      return { ok: false, error: norm.error || 'Invalid path.' };
    }
    if (project.files.some((f) => f.path.toLowerCase() === norm.path.toLowerCase())) {
      return { ok: false, error: `File "${norm.path}" already exists.` };
    }

    const now = Date.now();
    const language = inferLanguageFromFilePath(norm.path);
    const defaultBody =
      initialContent !== undefined
        ? initialContent
        : language === 'json'
        ? JSON.stringify({ name: project.name, version: project.version }, null, 2)
        : language === 'html'
        ? `<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="UTF-8" /><title>${project.name}</title></head>\n<body>\n  <main><h1>${project.name}</h1></main>\n</body>\n</html>\n`
        : language === 'markdown'
        ? `# ${norm.path.split('/').pop()}\n\nCreated inside ${project.name}.\n`
        : `// ${norm.path}\nexport const moduleInfo = {\n  appName: ${JSON.stringify(project.name)},\n  version: ${JSON.stringify(project.version)},\n};\n`;

    const newFile: AppBuilderFile = {
      path: norm.path,
      language,
      category: inferCategoryFromFilePath(norm.path),
      content: defaultBody,
      version: 1,
      updatedAt: now,
      modifiedBy: 'user',
      checksum: computeIntegrityDigest(defaultBody),
    };

    const execRec: StudioExecutionRecord = {
      id: `exec_${now.toString(36)}`,
      taskCategory: 'FEATURE_ADDITION',
      kind: 'file',
      title: `Created ${norm.path}`,
      summary: `Created project file ${norm.path}`,
      timestamp: now,
      status: 'executed',
      filesChanged: [norm.path],
    };

    UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      files: [...cur.files, newFile],
      executionHistory: [execRec, ...cur.executionHistory].slice(0, 30),
    }));

    this.mutateState(project, (cur) => ({
      ...cur,
      codeState: {
        ...cur.codeState,
        selectedFilePath: newFile.path,
        openTabs: [newFile.path, ...cur.codeState.openTabs].slice(0, 12),
      },
      fileState: {
        ...cur.fileState,
        selectedPath: newFile.path,
      },
      fileRevisions: [
        {
          id: `rev_${now.toString(36)}`,
          path: newFile.path,
          version: 1,
          action: 'created' as const,
          actor: 'user' as const,
          checksum: newFile.checksum!,
          timestamp: now,
        },
        ...cur.fileRevisions,
      ].slice(0, MAX_REVISIONS),
    }));

    return { ok: true, file: newFile };
  }

  public renameProjectFile(
    project: UnifiedStudioProject,
    oldPath: string,
    rawNewPath: string
  ): { ok: boolean; newPath?: string; error?: string } {
    const prot = isProtectedProjectFile(oldPath);
    if (prot.protected) {
      return { ok: false, error: prot.reason || 'Protected configuration files cannot be renamed.' };
    }
    const existing = project.files.find((f) => f.path === oldPath);
    if (!existing) {
      return { ok: false, error: `File "${oldPath}" not found.` };
    }
    const norm = normalizeProjectRelativePath(rawNewPath);
    if (!norm.valid) {
      return { ok: false, error: norm.error || 'Invalid target path.' };
    }
    const targetProt = isProtectedProjectFile(norm.path);
    if (targetProt.protected) {
      return { ok: false, error: `Cannot overwrite protected path "${norm.path}".` };
    }
    if (norm.path === oldPath) {
      return { ok: true, newPath: oldPath };
    }
    if (project.files.some((f) => f.path.toLowerCase() === norm.path.toLowerCase())) {
      return { ok: false, error: `A file already exists at "${norm.path}".` };
    }

    const now = Date.now();
    const renamed: AppBuilderFile = {
      ...existing,
      path: norm.path,
      language: inferLanguageFromFilePath(norm.path),
      category: inferCategoryFromFilePath(norm.path),
      version: (existing.version || 1) + 1,
      updatedAt: now,
      modifiedBy: 'user',
    };

    const execRec: StudioExecutionRecord = {
      id: `exec_${now.toString(36)}`,
      taskCategory: 'ARCHITECTURE_CHANGE',
      kind: 'file',
      title: `Renamed ${oldPath} -> ${norm.path}`,
      summary: `Renamed ${oldPath} to ${norm.path}`,
      timestamp: now,
      status: 'executed',
      filesChanged: [oldPath, norm.path],
    };

    UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      files: cur.files.map((f) => (f.path === oldPath ? renamed : f)),
      executionHistory: [execRec, ...cur.executionHistory].slice(0, 30),
    }));

    this.mutateState(project, (cur) => {
      const draftsByPath = { ...cur.codeState.draftsByPath };
      if (oldPath in draftsByPath) {
        draftsByPath[norm.path] = draftsByPath[oldPath];
        delete draftsByPath[oldPath];
      }
      return {
        ...cur,
        jsonState:
          cur.jsonState.selectedJsonPath === oldPath
            ? { ...cur.jsonState, selectedJsonPath: norm.path }
            : cur.jsonState,
        codeState: {
          ...cur.codeState,
          selectedFilePath: cur.codeState.selectedFilePath === oldPath ? norm.path : cur.codeState.selectedFilePath,
          draftsByPath,
          openTabs: cur.codeState.openTabs.map((t) => (t === oldPath ? norm.path : t)),
        },
        fileState: {
          ...cur.fileState,
          selectedPath: cur.fileState.selectedPath === oldPath ? norm.path : cur.fileState.selectedPath,
        },
        fileRevisions: [
          {
            id: `rev_${now.toString(36)}`,
            path: norm.path,
            version: renamed.version || 1,
            action: 'renamed' as const,
            actor: 'user' as const,
            checksum: renamed.checksum || computeIntegrityDigest(renamed.content),
            timestamp: now,
            note: `From ${oldPath}`,
          },
          ...cur.fileRevisions,
        ].slice(0, MAX_REVISIONS),
      };
    });

    return { ok: true, newPath: norm.path };
  }

  public deleteProjectFile(
    project: UnifiedStudioProject,
    filePath: string
  ): { ok: boolean; error?: string } {
    const prot = isProtectedProjectFile(filePath);
    if (prot.protected) {
      return { ok: false, error: prot.reason || 'Protected configuration file cannot be deleted.' };
    }
    const existing = project.files.find((f) => f.path === filePath);
    if (!existing) {
      return { ok: false, error: `File "${filePath}" not found.` };
    }

    const now = Date.now();
    const remainingFiles = project.files.filter((f) => f.path !== filePath);
    const delRec: StudioExecutionRecord = {
      id: `exec_${now.toString(36)}`,
      taskCategory: 'ARCHITECTURE_CHANGE',
      kind: 'file',
      title: `Deleted ${filePath}`,
      summary: `Removed ${filePath} from project`,
      timestamp: now,
      status: 'executed',
      filesChanged: [filePath],
    };

    const updated = UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      files: remainingFiles,
      executionHistory: [delRec, ...cur.executionHistory].slice(0, 30),
    }));
    if (updated) {
      UnifiedStudioEngine.recordCheckpoint(updated.id, {
        stage: 'execute',
        taskSummary: `Deleted file ${filePath}`,
        version: updated.version,
        filesCount: updated.files.length,
        verified: true,
        nextRecommendedStep: 'Verify project imports & Preview.',
      });
    }

    this.mutateState(project, (cur) => {
      const draftsByPath = { ...cur.codeState.draftsByPath };
      delete draftsByPath[filePath];
      const nextOpenTabs = cur.codeState.openTabs.filter((t) => t !== filePath);
      const nextSelectedCode =
        cur.codeState.selectedFilePath === filePath
          ? nextOpenTabs[0] || remainingFiles[0]?.path || null
          : cur.codeState.selectedFilePath;

      return {
        ...cur,
        codeState: {
          ...cur.codeState,
          selectedFilePath: nextSelectedCode,
          draftsByPath,
          openTabs: nextOpenTabs,
        },
        fileState: {
          ...cur.fileState,
          selectedPath: cur.fileState.selectedPath === filePath ? nextSelectedCode : cur.fileState.selectedPath,
        },
        fileRevisions: [
          {
            id: `rev_${now.toString(36)}`,
            path: filePath,
            version: existing.version || 1,
            action: 'deleted' as const,
            actor: 'user' as const,
            checksum: existing.checksum || computeIntegrityDigest(existing.content),
            timestamp: now,
          },
          ...cur.fileRevisions,
        ].slice(0, MAX_REVISIONS),
      };
    });

    return { ok: true };
  }

  /**
   * Conflict-safe merge of AI-generated files:
   * - Never silently overwrites manually edited files (`modifiedBy === 'user'` or `version > 1`)
   *   or files with unsaved drafts in the editor.
   * - Preserves manual files and creates PendingFileConflict items for user resolution.
   */
  public mergeAiGeneratedFilesSafe(
    project: UnifiedStudioProject,
    generatedFiles: readonly AppBuilderFile[]
  ): {
    mergedFiles: AppBuilderFile[];
    appliedPaths: string[];
    skippedPaths: string[];
    conflicts: PendingFileConflict[];
  } {
    const st = this.ensureProjectState(project);
    const now = Date.now();
    const map = new Map<string, AppBuilderFile>(project.files.map((f) => [f.path, f]));
    const appliedPaths: string[] = [];
    const skippedPaths: string[] = [];
    const conflicts: PendingFileConflict[] = [];

    for (const gf of generatedFiles) {
      const existing = map.get(gf.path);
      const hasUnsavedDraft = gf.path in st.codeState.draftsByPath;
      const isManuallyEdited =
        Boolean(existing && (existing.modifiedBy === 'user' || (existing.version || 1) > 1));

      if (existing && existing.content === gf.content) {
        continue;
      }

      if (existing && (isManuallyEdited || hasUnsavedDraft)) {
        skippedPaths.push(gf.path);
        conflicts.push({
          id: `cflt_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          path: gf.path,
          reason: hasUnsavedDraft
            ? 'Unsaved user edits present in Code editor.'
            : `Manually edited file (v${existing.version || 1}) preserved against AI overwrite.`,
          existingContent: hasUnsavedDraft ? st.codeState.draftsByPath[gf.path] : existing.content,
          incomingContent: gf.content,
          incomingLanguage: gf.language,
          incomingCategory: gf.category,
          createdAt: now,
        });
        continue;
      }

      const nextVer = existing ? (existing.version || 1) + 1 : 1;
      map.set(gf.path, {
        ...gf,
        version: nextVer,
        updatedAt: now,
        modifiedBy: 'ai',
        checksum: computeIntegrityDigest(gf.content),
      });
      appliedPaths.push(gf.path);
    }

    if (conflicts.length > 0) {
      this.mutateState(project, (cur) => ({
        ...cur,
        conflicts: [...conflicts, ...cur.conflicts.filter((c) => !conflicts.some((n) => n.path === c.path))].slice(0, 20),
      }));
    }

    return {
      mergedFiles: Array.from(map.values()),
      appliedPaths,
      skippedPaths,
      conflicts,
    };
  }

  public resolveFileConflict(
    project: UnifiedStudioProject,
    conflictId: string,
    resolution: 'keep_manual' | 'accept_ai' | 'save_copy'
  ): { ok: boolean; path?: string; message: string } {
    const st = this.ensureProjectState(project);
    const conflict = st.conflicts.find((c) => c.id === conflictId);
    if (!conflict) return { ok: false, message: 'Conflict entry not found.' };
    const now = Date.now();

    if (resolution === 'keep_manual') {
      this.mutateState(project, (cur) => ({
        ...cur,
        conflicts: cur.conflicts.filter((c) => c.id !== conflictId),
      }));
      return { ok: true, path: conflict.path, message: `Kept manual version of ${conflict.path}.` };
    }

    if (resolution === 'save_copy') {
      const extIdx = conflict.path.lastIndexOf('.');
      const copyPath =
        extIdx > 0
          ? `${conflict.path.slice(0, extIdx)}.proposed${conflict.path.slice(extIdx)}`
          : `${conflict.path}.proposed`;
      const res = this.createProjectFile(project, copyPath, conflict.incomingContent);
      this.mutateState(project, (cur) => ({
        ...cur,
        conflicts: cur.conflicts.filter((c) => c.id !== conflictId),
      }));
      return {
        ok: res.ok,
        path: res.file?.path,
        message: res.ok ? `Saved AI proposal to ${copyPath}.` : res.error || 'Unable to save proposed copy.',
      };
    }

    // accept_ai
    const existing = project.files.find((f) => f.path === conflict.path);
    const nextVersion = (existing?.version || 1) + 1;
    const acceptedFile: AppBuilderFile = {
      path: conflict.path,
      language: conflict.incomingLanguage,
      category: conflict.incomingCategory,
      content: conflict.incomingContent,
      version: nextVersion,
      updatedAt: now,
      modifiedBy: 'user',
      checksum: computeIntegrityDigest(conflict.incomingContent),
    };

    UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      files: cur.files.some((f) => f.path === conflict.path)
        ? cur.files.map((f) => (f.path === conflict.path ? acceptedFile : f))
        : [...cur.files, acceptedFile],
    }));

    this.mutateState(project, (cur) => {
      const draftsByPath = { ...cur.codeState.draftsByPath };
      delete draftsByPath[conflict.path];
      return {
        ...cur,
        conflicts: cur.conflicts.filter((c) => c.id !== conflictId),
        codeState: {
          ...cur.codeState,
          draftsByPath,
        },
        fileRevisions: [
          {
            id: `rev_${now.toString(36)}`,
            path: conflict.path,
            version: nextVersion,
            action: 'conflict_resolved' as const,
            actor: 'user' as const,
            checksum: acceptedFile.checksum!,
            timestamp: now,
            note: 'Accepted incoming AI update',
          },
          ...cur.fileRevisions,
        ].slice(0, MAX_REVISIONS),
      };
    });

    return { ok: true, path: conflict.path, message: `Updated ${conflict.path} (v${nextVersion}).` };
  }

  public getDirtySummary(project: UnifiedStudioProject): EditorDirtySummary {
    const st = this.ensureProjectState(project);
    const cmdDirty = st.cmdState.draftCommand !== st.cmdState.savedCommand;
    const jsonDirty = st.jsonState.draftText !== st.jsonState.savedText;
    const jsonInvalid = !st.jsonState.validation.valid;
    const dirtyCodePaths = Object.keys(st.codeState.draftsByPath).filter((p) => {
      const saved = project.files.find((f) => f.path === p)?.content ?? '';
      return st.codeState.draftsByPath[p] !== saved;
    });
    const dirtyCount = (cmdDirty ? 1 : 0) + (jsonDirty ? 1 : 0) + dirtyCodePaths.length;
    return {
      hasUnsavedChanges: dirtyCount > 0,
      cmdDirty,
      jsonDirty,
      jsonInvalid,
      dirtyCodePaths,
      dirtyCount,
    };
  }

  public buildDirectoryTree(project: UnifiedStudioProject): DirectoryTreeNode[] {
    const st = this.ensureProjectState(project);
    const rootChildren: DirectoryTreeNode[] = [];
    const folderMap = new Map<string, DirectoryTreeNode>();

    for (const file of project.files) {
      const segments = file.path.split('/').filter(Boolean);
      let currentLevel = rootChildren;
      let runningPath = '';

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        runningPath = runningPath ? `${runningPath}/${seg}` : seg;
        const isLeaf = i === segments.length - 1;

        if (isLeaf) {
          const prot = isProtectedProjectFile(file.path);
          const isDirty = file.path in st.codeState.draftsByPath;
          currentLevel.push({
            name: seg,
            path: file.path,
            kind: 'file',
            file,
            version: file.version || 1,
            isDirty,
            isProtected: prot.protected,
            protectionReason: prot.reason,
          });
        } else {
          let folder = folderMap.get(runningPath);
          if (!folder) {
            folder = {
              name: seg,
              path: runningPath,
              kind: 'folder',
              children: [],
              version: 1,
              isDirty: false,
              isProtected: runningPath.startsWith('modules/000_core_foundation'),
            };
            folderMap.set(runningPath, folder);
            currentLevel.push(folder);
          }
          currentLevel = folder.children!;
        }
      }
    }

    const sortNodes = (nodes: DirectoryTreeNode[]): DirectoryTreeNode[] => {
      nodes.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      for (const n of nodes) {
        if (n.children) sortNodes(n.children);
      }
      return nodes;
    };

    return sortNodes(rootChildren);
  }

  public detectProjectDuplicateCmd(
    project: UnifiedStudioProject,
    candidateCommand?: string,
    candidateTitle?: string,
    queuedItems?: readonly CmdQueuedCandidate[],
    excludeQueueItemId?: string | null
  ): CmdDuplicateResult {
    const st = this.ensureProjectState(project);
    const cmdToCheck = candidateCommand !== undefined ? candidateCommand : st.cmdState.draftCommand;
    const titleToCheck = candidateTitle !== undefined ? candidateTitle : st.cmdState.draftTitle;

    return detectDuplicateCmd({
      candidateCommand: cmdToCheck,
      candidateTitle: titleToCheck,
      history: st.cmdState.history,
      activeCommandId: st.cmdState.activeCommandId,
      queuedItems,
      currentProjectId: project.id,
      excludeQueueItemId,
    });
  }
}

export const EditorWorkspaceStore = new EditorWorkspaceStoreImpl();
