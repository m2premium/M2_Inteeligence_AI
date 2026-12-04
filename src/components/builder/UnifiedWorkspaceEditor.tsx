/**
 * M2 Intelligence AI — Unified Persistent Editing Workspace (CMD · JSON · Code · File)
 * Single authoritative editor state per project synchronized with UnifiedStudioEngine
 * and TaskContinuityEngine. Preserves independent drafts across mode switches & reloads.
 */

import React, { useMemo, useState } from 'react';
import {
  Terminal,
  Braces,
  Code2,
  FolderTree,
  Save,
  RotateCcw,
  Undo2,
  Redo2,
  Upload,
  Pencil,
  Trash2,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  History,
  Sparkles,
  Loader2,
  X,
  BookmarkPlus,
} from 'lucide-react';
import type { AppBuilderFile } from '../InChatAppBuilder.js';
import type { UnifiedStudioProject } from '../../core/builder/UnifiedStudioEngine.js';
import {
  EditorWorkspaceStore,
  inferLanguageFromFilePath,
  isProtectedProjectFile,
  validateSourceCode,
  type DirectoryTreeNode,
  type EditorMode,
  type ProjectEditorWorkspaceState,
} from '../../core/builder/EditorWorkspaceStore.js';
import type { DevIntakeItem } from '../../core/builder/DevEnvironmentBus.js';
import { SyntaxHighlightedEditor } from './CodeHighlighter.js';

export interface UnifiedWorkspaceEditorProps {
  project: UnifiedStudioProject;
  workspaceState: ProjectEditorWorkspaceState;
  intakeItems: readonly DevIntakeItem[];
  stagedItemId: string | null;
  onSelectStagedItem: (item: DevIntakeItem) => void;
  onExecuteCmdOrPlan: () => void;
  onCancelStaged: () => void;
  isExecuting: boolean;
  onUploadLocalFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  fileUploadRef: React.RefObject<HTMLInputElement | null>;
  showExecAppEditor: boolean;
  onToggleExecAppEditor: () => void;
  confirmDeleteApp: boolean;
  onToggleConfirmDeleteApp: () => void;
  onPromoteManualTask: () => void;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
  routingSummary?: {
    label: string;
    summary: string;
    clarificationHint?: string;
    reuseNote?: string;
    pkgDetails?: {
      executionMode: string;
      riskLevel: string;
      affectedModules: string[];
      acceptedDecisions: string[];
      verificationCriteria: string[];
    };
  };
}

export const UnifiedWorkspaceEditor: React.FC<UnifiedWorkspaceEditorProps> = ({
  project,
  workspaceState,
  intakeItems,
  stagedItemId,
  onSelectStagedItem,
  onExecuteCmdOrPlan,
  onCancelStaged,
  isExecuting,
  onUploadLocalFile,
  fileUploadRef,
  showExecAppEditor,
  onToggleExecAppEditor,
  confirmDeleteApp,
  onToggleConfirmDeleteApp,
  onPromoteManualTask,
  onNotice,
  onError,
  routingSummary,
}) => {
  const mode = workspaceState.activeMode;
  const dirtySummary = useMemo(
    () => EditorWorkspaceStore.getDirtySummary(project),
    [project, workspaceState]
  );
  const directoryTree = useMemo(
    () => EditorWorkspaceStore.buildDirectoryTree(project),
    [project, workspaceState]
  );

  // Local transient UI states (confirmations, forms, collapsible technical card)
  const [showTechnicalPackage, setShowTechnicalPackage] = useState(false);
  const [showCreateFile, setShowCreateFile] = useState(false);
  const [newFilePathInput, setNewFilePathInput] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameTargetInput, setRenameTargetInput] = useState('');
  const [confirmDeleteFilePath, setConfirmDeleteFilePath] = useState<string | null>(null);
  const [confirmDiscardAction, setConfirmDiscardAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [fileSearch, setFileSearch] = useState('');
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [showRevisions, setShowRevisions] = useState(false);

  const selectedCodePath = workspaceState.codeState.selectedFilePath;
  const selectedCodeFile = useMemo(
    () => project.files.find((f) => f.path === selectedCodePath) || null,
    [project.files, selectedCodePath]
  );
  const codeContent = EditorWorkspaceStore.getCodeEditorContent(project, selectedCodePath);
  const codeIsDirty = Boolean(
    selectedCodePath && selectedCodePath in workspaceState.codeState.draftsByPath
  );
  const codeLang = selectedCodeFile?.language || inferLanguageFromFilePath(selectedCodePath || '');
  const codeValidation = useMemo(
    () =>
      selectedCodePath
        ? validateSourceCode(selectedCodePath, codeContent, codeLang)
        : { ok: true, diagnostics: [] },
    [selectedCodePath, codeContent, codeLang]
  );

  const jsonFiles = useMemo(
    () =>
      project.files.filter(
        (f) => f.path.toLowerCase().endsWith('.json') || f.path.toLowerCase().endsWith('.webmanifest')
      ),
    [project.files]
  );
  const jsonValidation = workspaceState.jsonState.validation;
  const jsonIsDirty = workspaceState.jsonState.draftText !== workspaceState.jsonState.savedText;
  const cmdIsDirty = workspaceState.cmdState.draftCommand !== workspaceState.cmdState.savedCommand;

  const canUndo =
    mode === 'cmd'
      ? workspaceState.cmdState.undoStack.length > 0
      : mode === 'json'
      ? workspaceState.jsonState.undoStack.length > 0
      : mode === 'code' && selectedCodePath
      ? (workspaceState.codeState.undoByPath[selectedCodePath]?.length || 0) > 0
      : false;

  const canRedo =
    mode === 'cmd'
      ? workspaceState.cmdState.redoStack.length > 0
      : mode === 'json'
      ? workspaceState.jsonState.redoStack.length > 0
      : mode === 'code' && selectedCodePath
      ? (workspaceState.codeState.redoByPath[selectedCodePath]?.length || 0) > 0
      : false;

  const handleModeSwitch = (nextMode: EditorMode) => {
    EditorWorkspaceStore.setActiveMode(project, nextMode);
  };

  const handleSaveCurrentMode = () => {
    onError('');
    if (mode === 'cmd') {
      const { entry } = EditorWorkspaceStore.saveCmdDraft(project);
      onNotice(`Saved CMD draft: ${entry.title}`);
      return;
    }
    if (mode === 'json') {
      const res = EditorWorkspaceStore.saveJsonBuffer(project);
      if (!res.ok) {
        onError(res.error || 'Invalid JSON syntax.');
        return;
      }
      onNotice(`Validated & saved ${res.savedPath}.`);
      return;
    }
    if (mode === 'code') {
      const res = EditorWorkspaceStore.saveCodeFile(project);
      if (!res.ok) {
        onError(res.error || 'Failed to save file.');
        return;
      }
      onNotice(`Saved ${res.path} (v${res.version}).`);
      return;
    }
    const allRes = EditorWorkspaceStore.saveAllDirty(project);
    if (allRes.failedItems.length > 0) {
      onError(allRes.failedItems.map((f) => `${f.target}: ${f.error}`).join(' | '));
      return;
    }
    onNotice(
      allRes.savedItems.length > 0
        ? `Saved ${allRes.savedItems.length} change(s).`
        : 'All project files are up to date.'
    );
  };

  const handleSaveAll = () => {
    const res = EditorWorkspaceStore.saveAllDirty(project);
    if (res.failedItems.length > 0) {
      onError(
        `Saved ${res.savedItems.length} item(s), failed ${res.failedItems.length}: ${res.failedItems[0].target} — ${res.failedItems[0].error}`
      );
      return;
    }
    if (res.savedItems.length === 0) {
      onNotice('No unsaved changes to save.');
      return;
    }
    onNotice(`Saved all (${res.savedItems.length}): ${res.savedItems.join(', ')}`);
  };

  const handleRequestRevert = () => {
    if (mode === 'file') return;
    const isDirty = mode === 'cmd' ? cmdIsDirty : mode === 'json' ? jsonIsDirty : codeIsDirty;
    if (!isDirty) return;
    setConfirmDiscardAction({
      title: `Revert ${mode.toUpperCase()} Changes?`,
      message:
        mode === 'code' && selectedCodePath
          ? `Discard unsaved edits to "${selectedCodePath}" and restore saved version?`
          : `Discard unsaved edits in ${mode.toUpperCase()} editor?`,
      onConfirm: () => {
        EditorWorkspaceStore.revertBuffer(project, mode, selectedCodePath || undefined);
        setConfirmDiscardAction(null);
        onNotice(`Reverted ${mode.toUpperCase()} buffer to last saved state.`);
      },
    });
  };

  const handleCreateFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = EditorWorkspaceStore.createProjectFile(project, newFilePathInput);
    if (!res.ok || !res.file) {
      onError(res.error || 'Could not create file.');
      return;
    }
    setNewFilePathInput('');
    setShowCreateFile(false);
    EditorWorkspaceStore.openFileInCodeMode(project, res.file.path, true);
    onNotice(`Created ${res.file.path} (v1) and opened in Code editor.`);
  };

  const handleRenameSubmit = (oldPath: string) => {
    const res = EditorWorkspaceStore.renameProjectFile(project, oldPath, renameTargetInput);
    if (!res.ok) {
      onError(res.error || 'Unable to rename file.');
      return;
    }
    setRenamingPath(null);
    setRenameTargetInput('');
    onNotice(`Renamed ${oldPath} → ${res.newPath}.`);
  };

  const handleDeleteFile = (filePath: string) => {
    const res = EditorWorkspaceStore.deleteProjectFile(project, filePath);
    if (!res.ok) {
      onError(res.error || 'Unable to delete file.');
      setConfirmDeleteFilePath(null);
      return;
    }
    setConfirmDeleteFilePath(null);
    onNotice(`Deleted ${filePath}.`);
  };

  const renderTreeNode = (node: DirectoryTreeNode, depth = 0): React.ReactNode => {
    if (fileSearch.trim() && node.kind === 'file') {
      if (!node.path.toLowerCase().includes(fileSearch.trim().toLowerCase())) return null;
    }

    if (node.kind === 'folder') {
      const isCollapsed = Boolean(collapsedFolders[node.path]) && !fileSearch.trim();
      const childNodes = (node.children || [])
        .map((c) => renderTreeNode(c, depth + 1))
        .filter(Boolean);
      if (fileSearch.trim() && childNodes.length === 0) return null;

      return (
        <div key={node.path}>
          <button
            type="button"
            onClick={() =>
              setCollapsedFolders((prev) => ({ ...prev, [node.path]: !isCollapsed }))
            }
            style={{ paddingLeft: `${8 + depth * 12}px` }}
            className="w-full py-1.5 pr-2 flex items-center gap-1.5 text-left text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-[#eef2f8] dark:hover:bg-[#232f44] rounded cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
            {isCollapsed ? (
              <Folder className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            ) : (
              <FolderOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            )}
            <span className="truncate">{node.name}</span>
          </button>
          {!isCollapsed && <div>{childNodes}</div>}
        </div>
      );
    }

    const file = node.file!;
    const isSelected = workspaceState.fileState.selectedPath === file.path;
    const isRenaming = renamingPath === file.path;
    const isDeleting = confirmDeleteFilePath === file.path;

    return (
      <div
        key={file.path}
        style={{ paddingLeft: `${12 + depth * 12}px` }}
        className={`py-1.5 pr-2 rounded flex flex-wrap items-center justify-between gap-2 text-xs ${
          isSelected
            ? 'bg-[#e4ecf8] dark:bg-[#1e2c42] text-stone-950 dark:text-white'
            : 'hover:bg-[#f2f6fb] dark:hover:bg-[#1e2839]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <FileCode2 className="w-3.5 h-3.5 text-stone-500 shrink-0" />
          {isRenaming ? (
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <input
                type="text"
                aria-label="New file path"
                value={renameTargetInput}
                onChange={(e) => setRenameTargetInput(e.target.value)}
                className="flex-1 min-w-0 px-2 py-0.5 rounded border border-[#7ca2d6] bg-white dark:bg-[#0f1520] font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() => handleRenameSubmit(file.path)}
                className="px-2 py-0.5 rounded bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-[10px] font-semibold cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setRenamingPath(null)}
                className="px-1.5 py-0.5 rounded border border-[#bfd0e6] dark:border-[#2a384d] text-[10px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => EditorWorkspaceStore.openFileInCodeMode(project, file.path, true)}
              className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer flex-1"
              title={`Open ${file.path} in Code editor`}
            >
              <span className="font-mono text-[11px] truncate">{node.name}</span>
              {node.isDirty && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-semibold shrink-0">
                  unsaved
                </span>
              )}
              {node.isProtected && (
                <span
                  title={node.protectionReason}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-[10px] font-semibold shrink-0"
                >
                  <Lock className="w-2.5 h-2.5" />
                  <span>core</span>
                </span>
              )}
            </button>
          )}
        </div>

        {!isRenaming && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
              {file.language} · v{node.version}
            </span>
            {(file.path.endsWith('.json') || file.path.endsWith('.webmanifest')) && (
              <button
                type="button"
                onClick={() => {
                  const res = EditorWorkspaceStore.selectJsonFile(project, file.path, false);
                  if (res.needsConfirmation) {
                    setConfirmDiscardAction({
                      title: 'Unsaved JSON Edits',
                      message: `Discard unsaved JSON changes in "${workspaceState.jsonState.selectedJsonPath}" and open "${file.path}"?`,
                      onConfirm: () => {
                        EditorWorkspaceStore.selectJsonFile(project, file.path, true);
                        setConfirmDiscardAction(null);
                      },
                    });
                  }
                }}
                className="px-1.5 py-0.5 rounded border border-[#bfd0e6] dark:border-[#2a384d] text-[10px] font-semibold hover:bg-white dark:hover:bg-[#232f44] cursor-pointer"
                title="Open in JSON Editor"
              >
                JSON
              </button>
            )}
            <button
              type="button"
              onClick={() => EditorWorkspaceStore.openFileInCodeMode(project, file.path, true)}
              className="px-2 py-0.5 rounded border border-[#bfd0e6] dark:border-[#2a384d] text-[10px] font-semibold hover:bg-white dark:hover:bg-[#232f44] cursor-pointer"
            >
              Code
            </button>
            {isDeleting ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFilePath(null)}
                  className="px-1.5 py-0.5 rounded border border-[#bfd0e6] text-[10px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFile(file.path)}
                  className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={node.isProtected}
                  onClick={() => {
                    const prot = isProtectedProjectFile(file.path);
                    if (prot.protected) {
                      onError(prot.reason || 'Protected file cannot be renamed.');
                      return;
                    }
                    setRenamingPath(file.path);
                    setRenameTargetInput(file.path);
                  }}
                  title={node.isProtected ? node.protectionReason : 'Rename file'}
                  className="p-1 rounded hover:bg-white dark:hover:bg-[#232f44] disabled:opacity-35 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={node.isProtected}
                  onClick={() => {
                    const prot = isProtectedProjectFile(file.path);
                    if (prot.protected) {
                      onError(prot.reason || 'Protected file cannot be deleted.');
                      return;
                    }
                    setConfirmDeleteFilePath(file.path);
                  }}
                  title={node.isProtected ? node.protectionReason : 'Delete file'}
                  className="p-1 rounded text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-35 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Pushed Chat Intake Strip */}
      {intakeItems.length > 0 && (
        <div className="p-3 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">
              Chat Task Linked ({intakeItems[0].sourceChatTitle}): {intakeItems[0].title}
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400">
              Kind: {intakeItems[0].kind.toUpperCase()}
              {intakeItems[0].deduplicated ? ' · Merged into active task' : ''}
            </div>
          </div>
          {intakeItems.length > 1 && (
            <select
              aria-label="Select pushed item"
              value={stagedItemId || intakeItems[0].id}
              onChange={(e) => {
                const found = intakeItems.find((i) => i.id === e.target.value);
                if (found) onSelectStagedItem(found);
              }}
              className="px-2.5 py-1 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-medium max-w-[210px]"
            >
              {intakeItems.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.title}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Conflict Protection Banner (Prevents AI overwrite of manual edits) */}
      {workspaceState.conflicts.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/35 space-y-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-amber-950 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {workspaceState.conflicts.length} Manual Edit Conflict(s) Protected From Overwrite
            </span>
          </div>
          <div className="space-y-2">
            {workspaceState.conflicts.map((c) => (
              <div
                key={c.id}
                className="p-2.5 rounded-lg bg-white/90 dark:bg-[#141a24] border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-mono font-bold truncate">{c.path}</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">{c.reason}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const res = EditorWorkspaceStore.resolveFileConflict(project, c.id, 'keep_manual');
                      onNotice(res.message);
                    }}
                    className="px-2.5 py-1 rounded bg-stone-950 dark:bg-white text-white dark:text-stone-950 font-semibold text-[11px] cursor-pointer"
                  >
                    Keep Mine
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = EditorWorkspaceStore.resolveFileConflict(project, c.id, 'save_copy');
                      onNotice(res.message);
                    }}
                    className="px-2.5 py-1 rounded border border-[#bfd0e6] dark:border-[#2a384d] font-semibold text-[11px] cursor-pointer"
                  >
                    Save AI Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = EditorWorkspaceStore.resolveFileConflict(project, c.id, 'accept_ai');
                      onNotice(res.message);
                    }}
                    className="px-2.5 py-1 rounded border border-amber-500 text-amber-800 dark:text-amber-300 font-semibold text-[11px] cursor-pointer"
                  >
                    Accept AI
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline Unsaved Confirmation Bar (Replaces window.confirm safely) */}
      {confirmDiscardAction && (
        <div
          role="alertdialog"
          aria-label={confirmDiscardAction.title}
          className="p-3.5 rounded-xl border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div>
            <div className="font-bold text-amber-950 dark:text-amber-100">
              {confirmDiscardAction.title}
            </div>
            <div className="text-amber-900 dark:text-amber-200">{confirmDiscardAction.message}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDiscardAction(null)}
              className="px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] font-semibold cursor-pointer"
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={confirmDiscardAction.onConfirm}
              className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold cursor-pointer"
            >
              Discard Changes
            </button>
          </div>
        </div>
      )}

      {/* Shared Authoritative Workspace Card */}
      <div className="p-4 sm:p-5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-4">
        {/* Top Row: Unified Mode Tabs + Authoritative Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eef2f8] dark:bg-[#111722]">
            {(
              [
                ['cmd', 'CMD', Terminal, cmdIsDirty, false],
                ['json', 'JSON', Braces, jsonIsDirty, !jsonValidation.valid],
                ['code', 'Code', Code2, dirtySummary.dirtyCodePaths.length > 0, !codeValidation.ok],
                ['file', `File (${project.files.length})`, FolderTree, false, false],
              ] as const
            ).map(([id, label, Icon, isDirty, hasErr]) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  id={`btn-editor-mode-${id}`}
                  onClick={() => handleModeSwitch(id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#243044] text-stone-950 dark:text-white shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {hasErr ? (
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" title="Validation error" />
                  ) : isDirty ? (
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Unsaved changes" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Shared Undo / Redo / Save / Save All / Revert / Load / App Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {dirtySummary.hasUnsavedChanges && (
              <span className="px-2 py-1 rounded-md bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] font-semibold">
                {dirtySummary.dirtyCount} unsaved
              </span>
            )}

            {mode !== 'file' && (
              <>
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={() => EditorWorkspaceStore.undo(project, mode)}
                  title="Undo"
                  className="p-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] disabled:opacity-35 hover:bg-[#f2f6fb] dark:hover:bg-[#232f44] cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  onClick={() => EditorWorkspaceStore.redo(project, mode)}
                  title="Redo"
                  className="p-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] disabled:opacity-35 hover:bg-[#f2f6fb] dark:hover:bg-[#232f44] cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  id="btn-editor-save"
                  onClick={handleSaveCurrentMode}
                  className="px-2.5 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  disabled={mode === 'cmd' ? !cmdIsDirty : mode === 'json' ? !jsonIsDirty : !codeIsDirty}
                  onClick={handleRequestRevert}
                  title="Revert current buffer"
                  className="px-2 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Revert</span>
                </button>
              </>
            )}

            {dirtySummary.dirtyCount > 0 && (
              <button
                type="button"
                id="btn-editor-save-all"
                onClick={handleSaveAll}
                className="px-2.5 py-1.5 rounded-lg border border-[#7ca2d6] dark:border-[#3c5980] bg-[#edf3fb] dark:bg-[#192334] text-xs font-semibold cursor-pointer"
              >
                Save All ({dirtySummary.dirtyCount})
              </button>
            )}

            <button
              type="button"
              id="btn-promote-manual-task"
              onClick={onPromoteManualTask}
              title="Track current manual edits as a persistent Continuity Task"
              className="px-2.5 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f2f6fb] dark:hover:bg-[#232f44] cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Track Task</span>
            </button>

            <input
              ref={fileUploadRef}
              type="file"
              accept=".json,.txt,.md,.cmd,.html,.ts,.tsx,.js,.py,.kt,.dart,.swift"
              onChange={onUploadLocalFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileUploadRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#f2f6fb] dark:hover:bg-[#232f44] cursor-pointer"
              title="Load local file"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              id="btn-exec-edit-app"
              onClick={onToggleExecAppEditor}
              title="Edit App Details"
              className={`px-2 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                showExecAppEditor
                  ? 'border-stone-950 dark:border-white bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                  : 'border-[#bfd0e6] dark:border-[#2a384d]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              id="btn-exec-delete-app"
              onClick={onToggleConfirmDeleteApp}
              title="Delete App"
              className={`px-2 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                confirmDeleteApp
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ============================================================
            MODE 1 — CMD WORKSPACE
           ============================================================ */}
        {mode === 'cmd' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <span className="font-semibold text-stone-600 dark:text-stone-400 shrink-0">
                  CMD Title:
                </span>
                <input
                  type="text"
                  value={workspaceState.cmdState.draftTitle}
                  onChange={(e) =>
                    EditorWorkspaceStore.setCmdDraft(
                      project,
                      workspaceState.cmdState.draftCommand,
                      e.target.value
                    )
                  }
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-medium"
                  placeholder="Command or task title"
                />
              </div>
              <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                {cmdIsDirty ? 'Unsaved CMD draft' : 'Synced'}
              </span>
            </div>

            <textarea
              id="textarea-dev-exec-payload"
              rows={8}
              spellCheck={false}
              value={workspaceState.cmdState.draftCommand}
              onChange={(e) => EditorWorkspaceStore.setCmdDraft(project, e.target.value)}
              placeholder="Enter M2 CMD instruction or continue a saved command — edits stay preserved when switching to JSON, Code, or File."
              className="w-full rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-stone-950 text-stone-100 font-mono text-xs p-3 leading-relaxed focus:outline-hidden resize-y"
            />

            {/* Execution Confirmation Bar */}
            {(workspaceState.cmdState.draftCommand.trim().length > 0 || intakeItems[0]?.taskPackage) && (
              <div className="p-3.5 rounded-lg border border-[#d6e1f0] dark:border-[#263449] bg-[#f7f9fc] dark:bg-[#111722] space-y-2">
                {routingSummary && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-stone-900 dark:text-white">
                        {routingSummary.label}
                      </span>
                      <span className="text-stone-500 dark:text-stone-400">
                        Target: {project.name} (v{project.version})
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                      {routingSummary.summary}
                    </p>
                    {routingSummary.reuseNote && (
                      <div className="text-xs text-sky-800 dark:text-sky-300 font-medium">
                        {routingSummary.reuseNote}
                      </div>
                    )}
                    {routingSummary.clarificationHint && (
                      <div className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        {routingSummary.clarificationHint}
                      </div>
                    )}
                    {routingSummary.pkgDetails && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowTechnicalPackage((v) => !v)}
                          className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {showTechnicalPackage ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                          <span>Technical Package Details</span>
                        </button>
                        {showTechnicalPackage && (
                          <div className="mt-2 p-2.5 rounded-md bg-white dark:bg-[#0d121b] border border-[#d6e1f0] dark:border-[#263449] text-[11px] space-y-1 font-mono">
                            <div>
                              Mode: {routingSummary.pkgDetails.executionMode} · Risk:{' '}
                              {routingSummary.pkgDetails.riskLevel}
                            </div>
                            <div>Modules: {routingSummary.pkgDetails.affectedModules.join(', ')}</div>
                            {routingSummary.pkgDetails.acceptedDecisions.length > 0 && (
                              <div>
                                Decisions: {routingSummary.pkgDetails.acceptedDecisions.join(' | ')}
                              </div>
                            )}
                            <div>
                              Verify: {routingSummary.pkgDetails.verificationCriteria.join(' | ')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    id="btn-cancel-task"
                    onClick={onCancelStaged}
                    disabled={isExecuting}
                    className="px-3.5 py-2 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold hover:bg-stone-100 dark:hover:bg-[#1d2738] cursor-pointer"
                  >
                    CANCEL
                  </button>
                  <button
                    type="button"
                    id="btn-execute-and-preview"
                    onClick={onExecuteCmdOrPlan}
                    disabled={isExecuting}
                    className="px-4 py-2 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {isExecuting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isExecuting ? 'Executing...' : 'EXECUTE CMD'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Project CMD Command History Ledger */}
            <div className="pt-2 border-t border-[#e3eaf4] dark:border-[#263449] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold inline-flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  <span>Project CMD History ({workspaceState.cmdState.history.length})</span>
                </span>
              </div>
              {workspaceState.cmdState.history.length === 0 ? (
                <div className="text-xs text-stone-500 italic">
                  No commands saved or executed yet for {project.name}.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {workspaceState.cmdState.history.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-2.5 rounded-lg border border-[#d6e1f0] dark:border-[#263449] bg-[#f7f9fc] dark:bg-[#111722] flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">{entry.title}</div>
                        <div className="text-[11px] font-mono text-stone-500 truncate">
                          {entry.command.replace(/\s+/g, ' ').slice(0, 96)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            entry.status === 'executed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : entry.status === 'failed'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                          }`}
                        >
                          {entry.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            EditorWorkspaceStore.reopenCmdHistoryEntry(project, entry.id);
                            onNotice(`Loaded "${entry.title}" into CMD editor.`);
                          }}
                          className="px-2 py-1 rounded border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] text-[11px] font-semibold cursor-pointer"
                        >
                          Reopen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            MODE 2 — JSON WORKSPACE (Highlight, Format, Line:Col Validation)
           ============================================================ */}
        {mode === 'json' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                <span className="font-semibold text-stone-600 dark:text-stone-400 shrink-0">
                  JSON File:
                </span>
                <select
                  aria-label="Select project JSON file"
                  value={workspaceState.jsonState.selectedJsonPath}
                  onChange={(e) => {
                    const nextPath = e.target.value;
                    const res = EditorWorkspaceStore.selectJsonFile(project, nextPath, false);
                    if (res.needsConfirmation) {
                      setConfirmDiscardAction({
                        title: 'Unsaved JSON Changes',
                        message: `Discard unsaved JSON changes in "${workspaceState.jsonState.selectedJsonPath}" and load "${nextPath}"?`,
                        onConfirm: () => {
                          EditorWorkspaceStore.selectJsonFile(project, nextPath, true);
                          setConfirmDiscardAction(null);
                        },
                      });
                    }
                  }}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] font-mono text-[11px]"
                >
                  {jsonFiles.map((f) => (
                    <option key={f.path} value={f.path}>
                      {f.path} (v{f.version || 1})
                    </option>
                  ))}
                  {!jsonFiles.some((f) => f.path === workspaceState.jsonState.selectedJsonPath) && (
                    <option value={workspaceState.jsonState.selectedJsonPath}>
                      {workspaceState.jsonState.selectedJsonPath}
                    </option>
                  )}
                </select>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                    !jsonValidation.valid
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      : jsonIsDirty
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {!jsonValidation.valid ? (
                    <>
                      <AlertTriangle className="w-3 h-3" />
                      <span>
                        Invalid{jsonIsDirty ? ' · Unsaved' : ''} (Ln {jsonValidation.line || 1}:Col{' '}
                        {jsonValidation.column || 1})
                      </span>
                    </>
                  ) : jsonIsDirty ? (
                    <span>Valid · Unsaved</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Valid & Saved</span>
                    </>
                  )}
                </span>

                <button
                  type="button"
                  id="btn-format-json"
                  onClick={() => {
                    const fmt = EditorWorkspaceStore.formatJsonDraft(project);
                    if (!fmt.ok) {
                      onError(`JSON syntax error at Ln ${fmt.line || 1}, Col ${fmt.column || 1}: ${fmt.error}`);
                    } else {
                      onNotice('Formatted JSON cleanly.');
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#f2f6fb] dark:hover:bg-[#232f44]"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Format</span>
                </button>
              </div>
            </div>

            {!jsonValidation.valid && (
              <div className="p-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span className="font-mono text-[11px]">
                  Ln {jsonValidation.line || 1}, Col {jsonValidation.column || 1}: {jsonValidation.error}
                </span>
              </div>
            )}

            <SyntaxHighlightedEditor
              id="textarea-json-editor"
              ariaLabel="JSON Editor"
              language="json"
              value={workspaceState.jsonState.draftText}
              onChange={(val) => EditorWorkspaceStore.setJsonDraft(project, val)}
              errorLine={!jsonValidation.valid ? jsonValidation.line : undefined}
              placeholder='{\n  "key": "value"\n}'
            />
          </div>
        )}

        {/* ============================================================
            MODE 3 — CODE WORKSPACE (Registry-Linked Highlighted Editor)
           ============================================================ */}
        {mode === 'code' && (
          <div className="space-y-3">
            {/* Open Code Tabs */}
            {workspaceState.codeState.openTabs.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {workspaceState.codeState.openTabs.map((tabPath) => {
                  const isActiveTab = tabPath === selectedCodePath;
                  const tabDirty = tabPath in workspaceState.codeState.draftsByPath;
                  const shortName = tabPath.split('/').pop() || tabPath;
                  return (
                    <div
                      key={tabPath}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs shrink-0 ${
                        isActiveTab
                          ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950 border-stone-950 dark:border-white'
                          : 'bg-[#f7f9fc] dark:bg-[#111722] border-[#d6e1f0] dark:border-[#263449] text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => EditorWorkspaceStore.openFileInCodeMode(project, tabPath, true)}
                        className="font-mono text-[11px] cursor-pointer inline-flex items-center gap-1"
                        title={tabPath}
                      >
                        <span>{shortName}</span>
                        {tabDirty && <span className="text-amber-400 font-bold">•</span>}
                      </button>
                      {workspaceState.codeState.openTabs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const closeTab = () => {
                              EditorWorkspaceStore.revertBuffer(project, 'code', tabPath);
                              const remaining = workspaceState.codeState.openTabs.filter((t) => t !== tabPath);
                              if (remaining[0]) {
                                EditorWorkspaceStore.openFileInCodeMode(project, remaining[0], true);
                              }
                            };
                            if (tabDirty) {
                              setConfirmDiscardAction({
                                title: 'Close Unsaved File?',
                                message: `"${tabPath}" has unsaved edits. Discard and close?`,
                                onConfirm: () => {
                                  closeTab();
                                  setConfirmDiscardAction(null);
                                },
                              });
                            } else {
                              closeTab();
                            }
                          }}
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                          aria-label={`Close ${tabPath}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedCodeFile ? (
              <>
                <div className="p-2.5 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-mono font-bold truncate">{selectedCodeFile.path}</span>
                    {isProtectedProjectFile(selectedCodeFile.path).protected && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-[10px] font-semibold shrink-0">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Core</span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono shrink-0">
                    <span className="text-stone-500">
                      {selectedCodeFile.language} · v{selectedCodeFile.version || 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-sans font-bold ${
                        !codeValidation.ok
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : codeIsDirty
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {!codeValidation.ok
                        ? `${codeValidation.diagnostics.length} error(s)`
                        : codeIsDirty
                        ? 'Unsaved edits'
                        : 'Saved'}
                    </span>
                  </div>
                </div>

                {!codeValidation.ok && (
                  <div className="p-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-900 dark:text-rose-200 space-y-1">
                    {codeValidation.diagnostics.slice(0, 3).map((d, i) => (
                      <div key={i} className="font-mono text-[11px]">
                        Ln {d.line}, Col {d.column}: {d.message}
                      </div>
                    ))}
                  </div>
                )}

                <SyntaxHighlightedEditor
                  id="textarea-code-editor"
                  ariaLabel={`Code editor for ${selectedCodeFile.path}`}
                  language={codeLang}
                  value={codeContent}
                  onChange={(val) => EditorWorkspaceStore.setCodeDraft(project, selectedCodeFile.path, val)}
                  diagnostics={codeValidation.diagnostics}
                  placeholder="// Edit source file directly..."
                />
              </>
            ) : (
              <div className="p-6 rounded-lg border border-dashed border-[#bfd0e6] dark:border-[#2a384d] text-center text-xs text-stone-500 space-y-2">
                <div>No file selected yet. Pick a file from File Explorer to edit.</div>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('file')}
                  className="px-3 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 font-semibold cursor-pointer"
                >
                  Open File Explorer
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            MODE 4 — FILE REGISTRY & DIRECTORY TREE
           ============================================================ */}
        {mode === 'file' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder="Filter project files by path..."
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  id="btn-new-project-file"
                  onClick={() => setShowCreateFile((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRevisions((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Revisions ({workspaceState.fileRevisions.length})</span>
                </button>
              </div>
            </div>

            {showCreateFile && (
              <form
                onSubmit={handleCreateFileSubmit}
                className="p-3 rounded-lg border border-[#7ca2d6] dark:border-[#3c5980] bg-[#f7f9fc] dark:bg-[#111722] flex flex-wrap items-center gap-2 text-xs"
              >
                <input
                  id="input-new-file-path"
                  type="text"
                  required
                  value={newFilePathInput}
                  onChange={(e) => setNewFilePathInput(e.target.value)}
                  placeholder="modules/001_domain_features/my_module.ts"
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] font-mono text-[11px]"
                />
                <button
                  type="submit"
                  id="btn-create-file-submit"
                  className="px-3 py-1.5 rounded bg-stone-950 dark:bg-white text-white dark:text-stone-950 font-semibold cursor-pointer"
                >
                  Create & Open
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateFile(false)}
                  className="px-2.5 py-1.5 rounded border border-[#bfd0e6] dark:border-[#2a384d] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </form>
            )}

            <div className="p-2 rounded-lg border border-[#d6e1f0] dark:border-[#263449] bg-[#f7f9fc] dark:bg-[#111722] max-h-72 overflow-y-auto space-y-0.5">
              {directoryTree.map((node) => renderTreeNode(node, 0))}
            </div>

            {showRevisions && (
              <div className="p-3 rounded-lg border border-[#d6e1f0] dark:border-[#263449] bg-[#f7f9fc] dark:bg-[#111722] space-y-1.5 text-xs">
                <div className="font-bold">Recent File Revisions</div>
                {workspaceState.fileRevisions.length === 0 ? (
                  <div className="text-stone-500 italic">No saved file revisions yet.</div>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {workspaceState.fileRevisions.slice(0, 15).map((rev) => (
                      <div key={rev.id} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="truncate">
                          {rev.action.toUpperCase()} · {rev.path} (v{rev.version})
                        </span>
                        <span className="text-stone-500 shrink-0">{rev.checksum.slice(0, 8)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
