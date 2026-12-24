/**
 * M2 Intelligence AI — Gemini-Style Full-Screen Prototype Preview Canvas
 * Fills the entire viewport with nothing but the live sandboxed prototype preview
 * and a clean Gemini-inspired bottom dock containing:
 *   Chat · Code/CMD · Preview · Files · Database · Analysis · Compile →
 *
 * Uses 100% real project data (activeProject.files, previewHtml, envVariables,
 * checkpoints, versionHistory, previewErrors, and chatMessages). Secret values are masked.
 */
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Code2,
  Database,
  FolderTree,
  MessageSquare,
  Monitor,
  PackageCheck,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import type { ChatMessage } from '../../core/contracts/layers.js';
import type { UnifiedStudioProject } from '../../core/builder/UnifiedStudioEngine.js';
import { useHistoryOverlay } from '../../core/navigation/useBackNavigation.js';
import { DevEmbeddedChatPanel } from './DevEmbeddedChatPanel.js';
import { BuilderCloudSync, type RemoteBuildReport } from '../../core/builder/BuilderCloudSync.js';

type DockMode = 'preview' | 'chat' | 'code' | 'files' | 'database' | 'analysis';

interface GeminiPreviewWorkspaceProps {
  project: UnifiedStudioProject;
  previewHtml: string;
  previewKey: number;
  previewViewport: 'desktop' | 'mobile';
  previewErrors: string[];
  chatMessages: readonly ChatMessage[];
  returnChatTitle: string;
  onChangeViewport: (viewport: 'desktop' | 'mobile') => void;
  onReload: () => void;
  onUpdatePreviewHtml: (nextHtml: string) => void;
  onUpdateProjectFile: (filePath: string, nextContent: string) => void;
  onSendPromptToChat?: (prompt: string) => void;
  isChatProcessing?: boolean;
  chatPipelineProgress?: string | null;
  onStopChat?: () => void;
  onRegenerateChatMessage?: (msg: ChatMessage) => void;
  onUseCodeInDev?: (code: string, language: string) => void;
  onBackToChat?: () => void;
  onExitFullscreen: () => void;
  onProceedToCompile: () => void;
}

const PREVIEW_HTML_KEY = '__preview_html__';

function detectSchemaEntities(project: UnifiedStudioProject): Array<{ source: string; entity: string; kind: string }> {
  const found: Array<{ source: string; entity: string; kind: string }> = [];
  const seen = new Set<string>();
  const add = (source: string, entity: string, kind: string) => {
    const key = `${source}:${entity}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ source, entity, kind });
  };

  for (const file of project.files) {
    const content = file.content || '';
    for (const match of content.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"']?([a-zA-Z0-9_]+)[`"']?/gi)) {
      add(file.path, match[1], 'SQL Table');
    }
    for (const match of content.matchAll(/pgTable\(\s*['"]([a-zA-Z0-9_]+)['"]/g)) {
      add(file.path, match[1], 'Drizzle Table');
    }
    for (const match of content.matchAll(/collection\([^,]+,\s*['"]([a-zA-Z0-9_/-]+)['"]/g)) {
      add(file.path, match[1], 'Firestore Collection');
    }
    for (const match of content.matchAll(/match\s+\/([a-zA-Z0-9_]+)\/\{[a-zA-Z0-9_]+\}/g)) {
      add(file.path, `/${match[1]}`, 'Firestore Rule');
    }
    for (const match of content.matchAll(/model\s+([A-Z][a-zA-Z0-9_]+)\s*\{/g)) {
      add(file.path, match[1], 'Schema Model');
    }
  }
  return found.slice(0, 40);
}

function formatSizeKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export const GeminiPreviewWorkspace: React.FC<GeminiPreviewWorkspaceProps> = ({
  project,
  previewHtml,
  previewKey,
  previewViewport,
  previewErrors,
  chatMessages,
  returnChatTitle,
  onChangeViewport,
  onReload,
  onUpdatePreviewHtml,
  onUpdateProjectFile,
  onSendPromptToChat,
  isChatProcessing = false,
  chatPipelineProgress = null,
  onStopChat,
  onRegenerateChatMessage,
  onUseCodeInDev,
  onBackToChat,
  onExitFullscreen,
  onProceedToCompile,
}) => {
  const [dockMode, setDockMode] = useState<DockMode>('preview');
  const [codeSubTab, setCodeSubTab] = useState<'code' | 'cmd'>('code');
  const [selectedFilePath, setSelectedFilePath] = useState<string>(PREVIEW_HTML_KEY);
  const [codeDraft, setCodeDraft] = useState<string>(() => project.previewHtml || '');
  const [codeDirty, setCodeDirty] = useState(false);
  const [cmdText, setCmdText] = useState('');
  const [fileSearch, setFileSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [buildReport, setBuildReport] = useState<RemoteBuildReport | null>(null);
  const [isVerifyingBuild, setIsVerifyingBuild] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);

  const handleRunBuildVerify = async () => {
    setIsVerifyingBuild(true);
    try {
      const res = await BuilderCloudSync.verifyProjectBuild(project);
      if (res.ok && res.report) {
        setBuildReport(res.report);
        setFeedback(
          res.report.passed
            ? `Build verified: 0 errors (${res.report.warningCount} warnings).`
            : `Build check found ${res.report.errorCount} error(s).`
        );
      } else {
        setFeedback(res.error || 'Build verification failed.');
      }
    } finally {
      setIsVerifyingBuild(false);
      window.setTimeout(() => setFeedback(null), 2800);
    }
  };

  const handlePushCloudSync = async () => {
    setIsCloudSyncing(true);
    try {
      const res = await BuilderCloudSync.pushProject(project);
      setFeedback(
        res.ok
          ? 'Project synced to cloud account.'
          : res.reason || 'Cloud sync unavailable.'
      );
    } finally {
      setIsCloudSyncing(false);
      window.setTimeout(() => setFeedback(null), 2800);
    }
  };

  // Phone Back closes any open bottom panel back to pure fullscreen Preview first
  useHistoryOverlay({
    id: 'preview:gemini_dock_panel',
    isOpen: dockMode !== 'preview',
    tier: 'preview',
    label: `Preview · ${dockMode}`,
    onClose: () => setDockMode('preview'),
  });

  const openFileInEditor = (path: string) => {
    setSelectedFilePath(path);
    if (path === PREVIEW_HTML_KEY) {
      setCodeDraft(project.previewHtml || '');
    } else {
      const f = project.files.find((item) => item.path === path);
      setCodeDraft(f?.content || '');
    }
    setCodeDirty(false);
    setCodeSubTab('code');
    setDockMode('code');
  };

  const handleSaveCode = () => {
    if (selectedFilePath === PREVIEW_HTML_KEY) {
      onUpdatePreviewHtml(codeDraft);
      setFeedback('Preview HTML saved & reloaded.');
    } else {
      onUpdateProjectFile(selectedFilePath, codeDraft);
      setFeedback(`Saved ${selectedFilePath}.`);
    }
    setCodeDirty(false);
    onReload();
    window.setTimeout(() => setFeedback(null), 2200);
  };

  const handleSendCmd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cmdText.trim();
    if (!trimmed) return;
    if (onSendPromptToChat) {
      onSendPromptToChat(trimmed);
      setCmdText('');
      setDockMode('chat');
      setFeedback('Running command in live Chat…');
      window.setTimeout(() => setFeedback(null), 2200);
    }
  };

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    if (!q) return project.files;
    return project.files.filter(
      (f) => f.path.toLowerCase().includes(q) || f.language.toLowerCase().includes(q)
    );
  }, [project.files, fileSearch]);

  const dbEntities = useMemo(() => detectSchemaEntities(project), [project]);

  const analysis = useMemo(() => {
    let totalLines = 0;
    let totalBytes = 0;
    for (const f of project.files) {
      const content = f.content || '';
      totalLines += content.split('\n').length;
      totalBytes += content.length;
    }
    const htmlBytes = (project.previewHtml || '').length;
    totalBytes += htmlBytes;
    const htmlLines = (project.previewHtml || '').split('\n').length;
    totalLines += htmlLines;

    const checks = [
      { label: 'Prototype HTML ready', ok: (project.previewHtml || '').trim().length > 0 },
      { label: 'Zero preview runtime errors', ok: previewErrors.length === 0 },
      { label: 'Project files generated', ok: project.files.length > 0 },
      { label: 'Environment variables declared', ok: project.envVariables.length > 0 },
      { label: 'Version checkpoints saved', ok: project.checkpoints.length > 0 || project.versionHistory.length > 0 },
    ];
    const passedChecks = checks.filter((c) => c.ok).length;
    return { totalLines, totalBytes, checks, passedChecks, scorePct: Math.round((passedChecks / checks.length) * 100) };
  }, [project, previewErrors.length]);

  const dockItems: Array<{
    id: DockMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'chat', label: 'Chat', icon: MessageSquare, badge: chatMessages.length > 0 ? chatMessages.length : undefined },
    { id: 'code', label: 'Code/CMD', icon: Code2 },
    { id: 'preview', label: 'Preview', icon: Play },
    { id: 'files', label: 'Files', icon: FolderTree, badge: project.files.length },
    { id: 'database', label: 'Database', icon: Database, badge: dbEntities.length || undefined },
    {
      id: 'analysis',
      label: 'Analysis',
      icon: BarChart3,
      badge: previewErrors.length > 0 ? previewErrors.length : undefined,
    },
  ];

  const content = (
    <div
      id="gemini-fullscreen-preview"
      className="fixed inset-0 z-[100] flex flex-col bg-[#0b1120] text-stone-100 overflow-hidden"
    >
      {/* Ultra-Minimal Non-Overlapping Top Bar (keeps the previewed app header 100% visible) */}
      <div className="shrink-0 h-11 px-2.5 flex items-center justify-between gap-2 bg-stone-950/95 border-b border-white/10">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            id="btn-gemini-exit-preview"
            onClick={onExitFullscreen}
            title="Exit Full-Screen Preview"
            className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold truncate">{project.name}</span>
          <span className="hidden sm:inline text-[10px] font-mono text-stone-400">v{project.version}</span>
        </div>

        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeViewport('desktop')}
            title="Desktop Viewport"
            className={`p-1.5 rounded-full transition cursor-pointer ${
              previewViewport === 'desktop' ? 'bg-white text-stone-950' : 'text-stone-300 hover:bg-white/15'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeViewport('mobile')}
            title="Mobile Viewport"
            className={`p-1.5 rounded-full transition cursor-pointer ${
              previewViewport === 'mobile' ? 'bg-white text-stone-950' : 'text-stone-300 hover:bg-white/15'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onReload}
            title="Reload Preview"
            className="p-1.5 rounded-full text-stone-300 hover:bg-white/15 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Transient Feedback Toast */}
      {feedback && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-lg pointer-events-none">
          {feedback}
        </div>
      )}

      {/* Main Full-Screen Prototype Viewport */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center relative bg-[#0b1120]">
        <iframe
          key={`${project.id}-${previewKey}`}
          title={`${project.name} Full-Screen Prototype Preview`}
          sandbox="allow-scripts"
          srcDoc={previewHtml}
          className={`bg-white transition-all duration-200 ${
            previewViewport === 'mobile'
              ? 'w-[390px] max-w-full h-full sm:h-[calc(100%-16px)] sm:rounded-2xl sm:border sm:border-white/20 shadow-2xl'
              : 'w-full h-full border-0'
          }`}
        />

        {/* Slide-Over Workspace Drawer for Chat, Code/CMD, Files, Database & Analysis */}
        {dockMode !== 'preview' && (
          <div
            id={`gemini-preview-panel-${dockMode}`}
            className="absolute inset-0 z-20 flex flex-col bg-[#111722]/96 backdrop-blur-xl text-stone-100 shadow-2xl animate-in slide-in-from-bottom-4 duration-150"
          >
            {/* Panel Header */}
            <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  {dockMode === 'code' ? 'Code & CMD' : dockMode}
                </span>
                {dockMode === 'code' && (
                  <div className="flex items-center gap-1 ml-2">
                    <button
                      type="button"
                      onClick={() => setCodeSubTab('code')}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                        codeSubTab === 'code' ? 'bg-sky-600 text-white' : 'bg-white/10 text-stone-300'
                      }`}
                    >
                      Editor
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeSubTab('cmd')}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 ${
                        codeSubTab === 'cmd' ? 'bg-sky-600 text-white' : 'bg-white/10 text-stone-300'
                      }`}
                    >
                      <Terminal className="w-3 h-3" />
                      CMD
                    </button>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDockMode('preview')}
                aria-label="Back to full-screen preview"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4">
              {/* CHAT PANEL — Full Live Synced Chat */}
              {dockMode === 'chat' && (
                <div className="max-w-3xl mx-auto h-full">
                  <DevEmbeddedChatPanel
                    messages={chatMessages}
                    chatTitle={returnChatTitle}
                    projectName={project.name}
                    isProcessing={isChatProcessing}
                    pipelineProgressText={chatPipelineProgress}
                    theme="dark"
                    onSendMessage={onSendPromptToChat}
                    onStop={onStopChat}
                    onBackToChat={onBackToChat}
                    onRegenerateMessage={onRegenerateChatMessage}
                    onUseCodeInDev={onUseCodeInDev}
                  />
                </div>
              )}

              {/* CODE / CMD PANEL */}
              {dockMode === 'code' && codeSubTab === 'code' && (
                <div className="h-full flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={selectedFilePath}
                      onChange={(e) => openFileInEditor(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-[#1a2232] border border-white/15 text-xs font-mono text-white max-w-full"
                    >
                      <option value={PREVIEW_HTML_KEY}>preview.html (Live Prototype)</option>
                      {project.files.map((f) => (
                        <option key={f.path} value={f.path}>
                          {f.path}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleSaveCode}
                      disabled={!codeDirty && selectedFilePath !== PREVIEW_HTML_KEY}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Save &amp; Reload Preview</span>
                    </button>
                  </div>

                  <textarea
                    value={codeDraft}
                    onChange={(e) => {
                      setCodeDraft(e.target.value);
                      setCodeDirty(true);
                    }}
                    spellCheck={false}
                    className="flex-1 min-h-[240px] w-full p-3.5 rounded-xl bg-[#090d16] border border-white/15 font-mono text-xs text-emerald-100 leading-relaxed resize-none focus:outline-hidden focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              )}

              {dockMode === 'code' && codeSubTab === 'cmd' && (
                <div className="max-w-3xl mx-auto space-y-4">
                  <div className="p-4 rounded-xl bg-[#090d16] border border-white/15 space-y-3">
                    <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                      <Terminal className="w-4 h-4" />
                      <span>Run CMD / Build Instruction</span>
                    </div>
                    <form onSubmit={handleSendCmd} className="space-y-2.5">
                      <textarea
                        value={cmdText}
                        onChange={(e) => setCmdText(e.target.value)}
                        rows={5}
                        placeholder="Paste CMD, JSON config, or feature request to execute on this prototype…"
                        className="w-full p-3 rounded-xl bg-white/5 border border-white/15 font-mono text-xs text-white placeholder:text-stone-500 focus:outline-hidden focus:ring-1 focus:ring-sky-400"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="submit"
                          disabled={!cmdText.trim() || !onSendPromptToChat}
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send CMD to Chat</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {project.commands.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                        Recent Project Commands
                      </div>
                      {project.commands.slice(0, 8).map((cmd, i) => (
                        <div
                          key={i}
                          className="p-2.5 rounded-lg bg-white/5 border border-white/10 font-mono text-[11px] text-stone-200 truncate"
                        >
                          {cmd}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* FILES PANEL */}
              {dockMode === 'files' && (
                <div className="max-w-4xl mx-auto space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={fileSearch}
                      onChange={(e) => setFileSearch(e.target.value)}
                      placeholder="Filter project files…"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/5 border border-white/15 text-xs text-white placeholder:text-stone-400 focus:outline-hidden focus:ring-1 focus:ring-sky-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => openFileInEditor(PREVIEW_HTML_KEY)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-bold text-sky-200 truncate">
                          preview.html
                        </div>
                        <div className="text-[10px] text-sky-300/80">Live Prototype Entry</div>
                      </div>
                      <span className="text-[10px] font-mono text-sky-200 shrink-0">
                        {formatSizeKb((project.previewHtml || '').length)}
                      </span>
                    </button>

                    {filteredFiles.map((file) => (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => openFileInEditor(file.path)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-mono font-semibold text-white truncate">
                            {file.path}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {file.language} · {file.category} · {(file.content || '').split('\n').length} lines
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-stone-300 shrink-0">
                          {formatSizeKb((file.content || '').length)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* DATABASE PANEL */}
              {dockMode === 'database' && (
                <div className="max-w-4xl mx-auto space-y-4">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                      <Database className="w-4 h-4" />
                      <span>Detected Schemas &amp; Collections ({dbEntities.length})</span>
                    </div>
                    {dbEntities.length === 0 ? (
                      <p className="text-xs text-stone-400">
                        No SQL tables, Drizzle schemas, or Firestore collections detected in project files yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {dbEntities.map((item) => (
                          <div
                            key={`${item.source}:${item.entity}`}
                            className="p-2.5 rounded-lg bg-[#0b1120] border border-white/10 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-mono font-bold text-white truncate">
                                {item.entity}
                              </div>
                              <div className="text-[10px] text-stone-400 truncate">{item.source}</div>
                            </div>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 shrink-0">
                              {item.kind}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Environment Variables ({project.envVariables.length}) — Values Masked</span>
                    </div>
                    {project.envVariables.length === 0 ? (
                      <p className="text-xs text-stone-400">No environment variables configured in this project.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {project.envVariables.map((env) => (
                          <div
                            key={env.key}
                            className="px-3 py-2 rounded-lg bg-[#0b1120] border border-white/10 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-mono text-white truncate">{env.key}</span>
                            <span className="text-[10px] font-mono text-stone-400 shrink-0">
                              {env.value ? '•••••• (Set)' : 'Not set'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-stone-400 text-[10px] uppercase">Checkpoints</div>
                      <div className="text-lg font-bold font-mono mt-0.5">{project.checkpoints.length}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-stone-400 text-[10px] uppercase">Versions</div>
                      <div className="text-lg font-bold font-mono mt-0.5">{project.versionHistory.length}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* ANALYSIS PANEL */}
              {dockMode === 'analysis' && (
                <div className="max-w-4xl mx-auto space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] uppercase text-stone-400">Files</div>
                      <div className="text-xl font-bold font-mono mt-0.5">{project.files.length + 1}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] uppercase text-stone-400">Lines</div>
                      <div className="text-xl font-bold font-mono mt-0.5">{analysis.totalLines}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] uppercase text-stone-400">Size</div>
                      <div className="text-xl font-bold font-mono mt-0.5">{formatSizeKb(analysis.totalBytes)}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] uppercase text-stone-400">Readiness</div>
                      <div className="text-xl font-bold font-mono mt-0.5 text-emerald-400">{analysis.scorePct}%</div>
                    </div>
                  </div>

                  {previewErrors.length > 0 && (
                    <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/15 space-y-2">
                      <div className="text-xs font-bold text-rose-200 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          Runtime Errors ({previewErrors.length})
                        </span>
                        <button
                          type="button"
                          onClick={onReload}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Reload &amp; Clear
                        </button>
                      </div>
                      {previewErrors.map((err, i) => (
                        <div key={i} className="text-[11px] font-mono text-rose-100 break-words">
                          {err}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-white">Compilation &amp; Release Readiness</div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          id="btn-analysis-verify-build"
                          onClick={() => void handleRunBuildVerify()}
                          disabled={isVerifyingBuild}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {isVerifyingBuild ? 'Checking…' : 'Verify Build (esbuild)'}
                        </button>
                        <button
                          type="button"
                          id="btn-analysis-cloud-sync"
                          onClick={() => void handlePushCloudSync()}
                          disabled={isCloudSyncing}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {isCloudSyncing ? 'Syncing…' : 'Cloud Sync'}
                        </button>
                      </div>
                    </div>

                    {buildReport && (
                      <div
                        className={`p-3 rounded-lg border text-[11px] space-y-1.5 ${
                          buildReport.passed
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-100'
                        }`}
                      >
                        <div className="font-bold">
                          {buildReport.passed
                            ? `Real esbuild Check PASSED — ${buildReport.totalFiles} files (${formatSizeKb(buildReport.totalBytes)})`
                            : `Real esbuild Check FAILED — ${buildReport.errorCount} error(s), ${buildReport.warningCount} warning(s)`}
                        </div>
                        {buildReport.diagnostics.length > 0 && (
                          <div className="space-y-1 font-mono text-[10px] max-h-36 overflow-y-auto">
                            {buildReport.diagnostics.map((d, idx) => (
                              <div key={idx} className={d.severity === 'error' ? 'text-rose-200' : 'text-amber-200'}>
                                [{d.severity.toUpperCase()}] {d.file}:{d.line}:{d.column} — {d.message}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      {analysis.checks.map((chk) => (
                        <div key={chk.label} className="flex items-center gap-2 text-xs">
                          {chk.ok ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                          )}
                          <span className={chk.ok ? 'text-stone-200' : 'text-amber-200'}>{chk.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Gemini-Style Bottom Dock Bar */}
      <nav
        id="gemini-preview-bottom-dock"
        aria-label="Preview tools"
        className="shrink-0 px-2 py-2 border-t border-white/15 bg-stone-950/92 backdrop-blur-lg flex items-center justify-between gap-1.5 overflow-x-auto"
      >
        <div className="flex items-center gap-1 shrink-0">
          {dockItems.map((item) => {
            const Icon = item.icon;
            const active = dockMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`btn-preview-dock-${item.id}`}
                onClick={() => setDockMode(item.id)}
                className={`px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[9px] font-mono px-1 py-0.5 rounded leading-none ${
                      item.id === 'analysis' && previewErrors.length > 0
                        ? 'bg-rose-600 text-white'
                        : active
                          ? 'bg-stone-900/15 text-stone-900'
                          : 'bg-white/15 text-stone-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          id="btn-preview-proceed-compile"
          onClick={onProceedToCompile}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
        >
          <PackageCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Compile &amp; Package</span>
        </button>
      </nav>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
