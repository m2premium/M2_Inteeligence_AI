/**
 * M2 Intelligence AI — Unified Development Studio (UDS-001)
 * Clean, minimal, icon-first 5-stage persistent workspace integrated with Chat.
 * Reuses UnifiedStudioEngine, DevEnvironmentBus, /api/builder/*, and JSZip without duplicate engines.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowLeft,
  Hammer,
  FolderOpen,
  Plus,
  Play,
  Rocket,
  PackageCheck,
  Terminal,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Monitor,
  Smartphone,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Stethoscope,
  X,
  Loader2,
  ShieldCheck,
  Archive,
  ArrowUpCircle,
  MessageSquarePlus,
  Pencil,
  Trash2,
  FileCode2,
} from 'lucide-react';
import type { ChatMessage } from '../core/contracts/layers.js';
import { MasterAuthClient, type MasterAuthState } from '../core/security/MasterAuthClient.js';
import { M2MasterGate } from './security/M2MasterGate.js';
import { DevEnvironmentBus, type DevIntakeItem, type DevIntakeKind } from '../core/builder/DevEnvironmentBus.js';
import {
  UnifiedStudioEngine,
  APP_TYPE_LABELS,
  classifyTask,
  computeIntegrityDigest,
  bumpSemVer,
  isValidSemVer,
  type StudioStage,
  type StudioExecutionRecord,
  type UnifiedStudioProject,
} from '../core/builder/UnifiedStudioEngine.js';

export type AppPlatformId =
  | 'web_pwa'
  | 'fullstack_react_node'
  | 'android_kotlin'
  | 'flutter_mobile'
  | 'ios_swiftui'
  | 'react_native_expo'
  | 'python_fastapi';

export interface AppBuilderFile {
  path: string;
  language: string;
  category: 'architecture' | 'module_000' | 'module_feature' | 'environment' | 'source' | 'deploy';
  content: string;
}

export interface AppEnvVariable {
  key: string;
  value: string;
  description: string;
  secretPlaceholder?: boolean;
}

export interface AppBuilderProject {
  id: string;
  name: string;
  slug: string;
  platform: AppPlatformId;
  summary: string;
  masterInstructions: string;
  startArchitecture: string;
  developingArchitecture: string;
  module000Summary: string;
  envVariables: AppEnvVariable[];
  files: AppBuilderFile[];
  previewHtml: string;
  deployConfig: {
    domain: string;
    apiBaseUrl: string;
    apiAuthHeader: string;
    deployExplanation: string;
    connected: boolean;
    connectedAt?: number;
  };
  updatedAt: number;
}

interface InChatAppBuilderProps {
  isOpen: boolean;
  embeddedAsWorkspace?: boolean;
  returnChatTitle?: string;
  onGoBackToChat?: () => void;
  onClose: () => void;
  chatMessages: readonly ChatMessage[];
  pendingCodeImport?: { code: string; language: string } | null;
  onConsumePendingCodeImport?: () => void;
  onPostSummaryToChat?: (summaryText: string) => void;
}

type EntryMode = 'choose' | 'new_app' | 'existing_confirm' | 'existing_list';

const STAGE_TABS: ReadonlyArray<{
  id: StudioStage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'details', label: 'App Details', icon: FolderOpen },
  { id: 'execute', label: 'Execution', icon: Terminal },
  { id: 'preview', label: 'Preview', icon: Play },
  { id: 'deploy', label: 'Deploy', icon: Rocket },
  { id: 'finalize', label: 'Finalize', icon: PackageCheck },
];

function escapeHtml(raw: string): string {
  return (raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSandboxedPreviewHtml(rawHtml: string, appName: string): string {
  const base =
    rawHtml && /<html|<body|<!doctype/i.test(rawHtml)
      ? rawHtml
      : `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(appName)}</title></head><body style="font-family:system-ui,sans-serif;padding:24px;"><h2>${escapeHtml(appName)}</h2></body></html>`;

  const errorHook = `<script>window.addEventListener('error',function(e){try{parent.postMessage({type:'m2_preview_error',message:e.message||'Runtime error'},'*');}catch(_){}});</script>`;
  if (base.includes('</head>')) {
    return base.replace('</head>', `${errorHook}</head>`);
  }
  return `${errorHook}${base}`;
}

export const InChatAppBuilder: React.FC<InChatAppBuilderProps> = ({
  isOpen,
  embeddedAsWorkspace = false,
  returnChatTitle = 'Chat',
  onGoBackToChat,
  onClose,
  chatMessages,
  pendingCodeImport,
  onConsumePendingCodeImport,
  onPostSummaryToChat,
}) => {
  const masterAuthClient = MasterAuthClient.getInstance();
  const [masterAuth, setMasterAuth] = useState<MasterAuthState>(() => masterAuthClient.getState());

  const [projects, setProjects] = useState<UnifiedStudioProject[]>(() =>
    UnifiedStudioEngine.getProjects()
  );
  const [activeProject, setActiveProject] = useState<UnifiedStudioProject | null>(() =>
    UnifiedStudioEngine.getActiveProject()
  );
  const [intakeItems, setIntakeItems] = useState<readonly DevIntakeItem[]>(() =>
    DevEnvironmentBus.getItems()
  );

  // Entry selector vs 5-stage Studio view
  const [entryMode, setEntryMode] = useState<EntryMode>(() => {
    const firstPkg = DevEnvironmentBus.getItems()[0]?.taskPackage;
    if (!UnifiedStudioEngine.getActiveProject() && firstPkg) {
      if (firstPkg.projectResolution === 'new_app_required') return 'new_app';
      if (firstPkg.projectResolution === 'ambiguous' && UnifiedStudioEngine.getProjects().length > 1) {
        return 'existing_list';
      }
    }
    return 'choose';
  });
  const [showWorkspace, setShowWorkspace] = useState<boolean>(() =>
    Boolean(UnifiedStudioEngine.getActiveProject())
  );
  const [activeStage, setActiveStage] = useState<StudioStage>(() => {
    const newest = DevEnvironmentBus.getItems()[0];
    if (newest?.taskPackage?.executionMode === 'DEPLOYMENT') return 'deploy';
    if (
      newest?.taskPackage?.executionMode === 'FINALIZATION' ||
      newest?.taskPackage?.executionMode === 'VERSION_UPDATE'
    ) {
      return 'finalize';
    }
    return DevEnvironmentBus.getItems().length > 0
      ? 'execute'
      : UnifiedStudioEngine.getActiveProject()?.currentStage || 'execute';
  });

  // Strict Minimal New App Form (App Name, App Version, App Type ONLY)
  const [newName, setNewName] = useState('');
  const [newVersion, setNewVersion] = useState('0.1.0');
  const [newPlatform, setNewPlatform] = useState<AppPlatformId>('web_pwa');

  // Stage 1 edits
  const [editName, setEditName] = useState('');
  const [editVersion, setEditVersion] = useState('0.1.0');
  const [editPlatform, setEditPlatform] = useState<AppPlatformId>('web_pwa');
  const [showAdvancedDetails, setShowAdvancedDetails] = useState(false);

  // Stage 2 Execution state
  const [execKind, setExecKind] = useState<DevIntakeKind | 'file'>('cmd');
  const [execTitle, setExecTitle] = useState('Task');
  const [execPayload, setExecPayload] = useState('');
  const [editingFilePath, setEditingFilePath] = useState<string | null>(null);
  const [showExecAppEditor, setShowExecAppEditor] = useState(false);
  const [confirmDeleteApp, setConfirmDeleteApp] = useState(false);
  const [showExecFiles, setShowExecFiles] = useState(false);
  const [confirmDeleteFilePath, setConfirmDeleteFilePath] = useState<string | null>(null);
  const [stagedItemId, setStagedItemId] = useState<string | null>(null);
  const [showTechnicalPackage, setShowTechnicalPackage] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const fileUploadRef = useRef<HTMLInputElement>(null);

  // Stage 3 Preview state
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewKey, setPreviewKey] = useState(0);
  const [previewErrors, setPreviewErrors] = useState<string[]>([]);

  // Stage 4 Deploy state
  const [domainInput, setDomainInput] = useState('');
  const [apiUrlInput, setApiUrlInput] = useState('');
  const [authHeaderInput, setAuthHeaderInput] = useState('Authorization');
  const [envModeInput, setEnvModeInput] = useState<'development' | 'staging' | 'production'>('production');
  const [deployNotesInput, setDeployNotesInput] = useState('');
  const [showAdvancedDeploy, setShowAdvancedDeploy] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);

  // Stage 5 Finalize state
  const [nextUpdateVersion, setNextUpdateVersion] = useState('0.1.1');
  const [isPackaging, setIsPackaging] = useState(false);

  // Diagnostics modal & clean feedback alerts (only errors or explicit feedback)
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [selectedDiagnosticFile, setSelectedDiagnosticFile] = useState<string>('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  useEffect(() => {
    const unsubAuth = masterAuthClient.subscribe(setMasterAuth);
    const unsubEngine = UnifiedStudioEngine.subscribe(() => {
      setProjects(UnifiedStudioEngine.getProjects());
      const cur = UnifiedStudioEngine.getActiveProject();
      setActiveProject(cur);
    });
    const unsubBus = DevEnvironmentBus.subscribe(() => {
      const latest = DevEnvironmentBus.getItems();
      setIntakeItems([...latest]);
      if (latest.length > 0) {
        const newest = latest[0];
        setExecKind(newest.kind);
        setExecTitle(newest.title);
        setExecPayload(newest.content);
        setStagedItemId(newest.id);
        setActiveStage('execute');
      }
    });
    masterAuthClient.refreshStatus();
    return () => {
      unsubAuth();
      unsubEngine();
      unsubBus();
    };
  }, [masterAuthClient]);

  // Listen to preview iframe runtime errors cleanly
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'm2_preview_error' && typeof event.data.message === 'string') {
        const msg = event.data.message;
        setPreviewErrors((prev) => Array.from(new Set([...prev, msg])).slice(0, 5));
        if (activeProject) {
          UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
            ...cur,
            previewState: {
              ...cur.previewState,
              detectedErrors: Array.from(new Set([...cur.previewState.detectedErrors, msg])).slice(0, 5),
              lastVerifiedOk: false,
            },
          }));
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activeProject?.id]);

  // Sync stage fields whenever active project changes (strict isolation)
  useEffect(() => {
    if (!activeProject) return;
    setEditName(activeProject.name);
    setEditVersion(activeProject.version);
    setEditPlatform(activeProject.platform);
    setDomainInput(activeProject.deployState.domain || '');
    setApiUrlInput(activeProject.deployState.apiBaseUrl || '');
    setAuthHeaderInput(activeProject.deployState.authHeader || 'Authorization');
    setEnvModeInput(activeProject.deployState.envMode || 'production');
    setDeployNotesInput(activeProject.deployState.deployNotes || '');
    setPreviewViewport(activeProject.previewState.viewport || 'desktop');
    setNextUpdateVersion(bumpSemVer(activeProject.version, 'patch'));
    setSelectedDiagnosticFile(activeProject.files[0]?.path || '');
    setPreviewErrors([]);
    setEditingFilePath(null);
    setShowExecAppEditor(false);
    setConfirmDeleteApp(false);
    setConfirmDeleteFilePath(null);
  }, [activeProject?.id]);

  // Absorb newly pushed chat intake when studio opens
  useEffect(() => {
    if (intakeItems.length > 0 && !execPayload.trim()) {
      const newest = intakeItems[0];
      setExecKind(newest.kind);
      setExecTitle(newest.title);
      setExecPayload(newest.content);
      setStagedItemId(newest.id);
    }
  }, [intakeItems.length]);

  useEffect(() => {
    if (!isOpen || !pendingCodeImport) return;
    const detected = DevEnvironmentBus.detectKind(pendingCodeImport.language, pendingCodeImport.code);
    setExecKind(detected);
    setExecTitle(`Chat ${detected.toUpperCase()}`);
    setExecPayload(pendingCodeImport.code);
    setActiveStage('execute');
    onConsumePendingCodeImport?.();
  }, [isOpen, pendingCodeImport]);

  const routingDecision = useMemo(
    () => classifyTask(execPayload, Boolean(activeProject), execKind),
    [execPayload, activeProject, execKind]
  );

  const deltaPreview = useMemo(() => {
    if (!activeProject) return null;
    return UnifiedStudioEngine.computeVersionDelta(activeProject);
  }, [activeProject]);

  if (!isOpen && !embeddedAsWorkspace) return null;

  const handleBackAction = onGoBackToChat || onClose;
  const requiresMasterUnlock = masterAuth.configured && !masterAuth.authorized;

  const openProjectAtLatestCheckpoint = (proj: UnifiedStudioProject) => {
    UnifiedStudioEngine.setActiveProjectId(proj.id);
    setActiveProject(proj);
    // If a task from chat is waiting, land on Stage 2 (Execution); otherwise resume latest verified stage
    const resumeStage = intakeItems.length > 0 ? 'execute' : proj.currentStage || 'execute';
    setActiveStage(resumeStage);
    setShowWorkspace(true);
    setEntryMode('choose');
    setErrorBanner(null);
  };

  const handleCreateNewApp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    if (!newName.trim()) {
      setErrorBanner('Enter an App Name to continue.');
      return;
    }
    if (!isValidSemVer(newVersion)) {
      setErrorBanner('Enter a valid version such as 0.1.0');
      return;
    }
    const created = UnifiedStudioEngine.createNewProject({
      name: newName.trim(),
      version: newVersion.trim(),
      platform: newPlatform,
    });
    setNewName('');
    setNewVersion('0.1.0');
    setActiveProject(created);
    setActiveStage(intakeItems.length > 0 ? 'execute' : 'details');
    setShowWorkspace(true);
    setEntryMode('choose');
    setNoticeBanner(`Created ${created.name} (v${created.version}).`);
  };

  const handleExistingAppEntry = () => {
    setErrorBanner(null);
    if (projects.length === 0) {
      setEntryMode('new_app');
      setNoticeBanner('No existing projects yet. Create a New App.');
      return;
    }
    if (projects.length === 1) {
      // C: If only ONE existing project is available, automatically select & open after confirmation
      setEntryMode('existing_confirm');
      return;
    }
    setEntryMode('existing_list');
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setErrorBanner(null);
    if (!editName.trim()) {
      setErrorBanner('App Name cannot be empty.');
      return;
    }
    if (!isValidSemVer(editVersion)) {
      setErrorBanner('App Version must match X.Y.Z format.');
      return;
    }
    const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
      ...cur,
      name: editName.trim(),
      version: editVersion.trim(),
      platform: editPlatform,
    }));
    if (updated) {
      UnifiedStudioEngine.recordCheckpoint(updated.id, {
        stage: 'details',
        taskSummary: `Updated App Details (${updated.name} v${updated.version})`,
        version: updated.version,
        filesCount: updated.files.length,
        verified: true,
        nextRecommendedStep: 'Continue to Execution or Preview.',
      });
      setNoticeBanner('App details saved.');
    }
  };

  const handleUploadLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      setExecKind(lower.endsWith('.json') ? 'json' : lower.includes('cmd') ? 'cmd' : 'code');
      setExecTitle(file.name);
      setExecPayload(text);
      setErrorBanner(null);
    } catch {
      setErrorBanner('Unable to read selected file.');
    }
  };

  const handleCancelStagedExecution = () => {
    if (stagedItemId) {
      DevEnvironmentBus.removeItem(stagedItemId);
      setStagedItemId(null);
    }
    if (activeProject && execPayload.trim()) {
      const cancelledRec: StudioExecutionRecord = {
        id: `exec_${Date.now().toString(36)}`,
        taskCategory: routingDecision.category,
        kind: execKind,
        title: execTitle || 'Cancelled Task',
        summary: routingDecision.summary,
        timestamp: Date.now(),
        status: 'cancelled',
        filesChanged: [],
      };
      UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
        ...cur,
        executionHistory: [cancelledRec, ...cur.executionHistory].slice(0, 30),
      }));
    }
    setExecPayload('');
    setExecTitle('Task');
    setEditingFilePath(null);
    setNoticeBanner('Task execution cancelled.');
  };

  const handleSaveExecAppEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setErrorBanner(null);
    if (!editName.trim()) {
      setErrorBanner('App Name cannot be empty.');
      return;
    }
    if (!isValidSemVer(editVersion)) {
      setErrorBanner('App Version must match X.Y.Z format.');
      return;
    }
    const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
      ...cur,
      name: editName.trim(),
      version: editVersion.trim(),
      platform: editPlatform,
    }));
    if (updated) {
      UnifiedStudioEngine.recordCheckpoint(updated.id, {
        stage: 'execute',
        taskSummary: `Edited App (${updated.name} v${updated.version})`,
        version: updated.version,
        filesCount: updated.files.length,
        verified: true,
        nextRecommendedStep: 'Continue building or open Preview.',
      });
      setShowExecAppEditor(false);
      setNoticeBanner(`Updated ${updated.name} (v${updated.version}).`);
    }
  };

  const handleDeleteCurrentApp = () => {
    if (!activeProject) return;
    const deletedName = activeProject.name;
    const deletedId = activeProject.id;
    UnifiedStudioEngine.deleteProject(deletedId);
    if (stagedItemId) {
      DevEnvironmentBus.removeItem(stagedItemId);
      setStagedItemId(null);
    }
    setExecPayload('');
    setExecTitle('Task');
    setEditingFilePath(null);
    setConfirmDeleteApp(false);
    setShowExecAppEditor(false);

    const nextActive = UnifiedStudioEngine.getActiveProject();
    setActiveProject(nextActive);
    setShowWorkspace(false);
    setEntryMode('choose');
    setNoticeBanner(`Deleted ${deletedName}.`);
  };

  const handleEditProjectFile = (file: AppBuilderFile) => {
    setErrorBanner(null);
    setEditingFilePath(file.path);
    setExecTitle(file.path);
    setExecKind(file.path.toLowerCase().endsWith('.json') ? 'json' : 'code');
    setExecPayload(file.content);
    setShowExecFiles(false);
    setNoticeBanner(`Editing ${file.path} — modify below and tap EXECUTE to save.`);
  };

  const handleDeleteProjectFile = (filePath: string) => {
    if (!activeProject) return;
    const remainingFiles = activeProject.files.filter((f) => f.path !== filePath);
    const delRec: StudioExecutionRecord = {
      id: `exec_${Date.now().toString(36)}`,
      taskCategory: 'ARCHITECTURE_CHANGE',
      kind: 'file',
      title: `Deleted ${filePath}`,
      summary: `Removed ${filePath} from project`,
      timestamp: Date.now(),
      status: 'executed',
      filesChanged: [filePath],
    };
    const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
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
        nextRecommendedStep: 'Continue editing or verify Preview.',
      });
    }
    if (editingFilePath === filePath) {
      setEditingFilePath(null);
      setExecPayload('');
      setExecTitle('Task');
    }
    setConfirmDeleteFilePath(null);
    setNoticeBanner(`Deleted ${filePath}.`);
  };

  const handleExecuteTask = async () => {
    setErrorBanner(null);
    setNoticeBanner(null);

    if (!activeProject) {
      setShowWorkspace(false);
      setEntryMode('choose');
      setErrorBanner('Select Existing App or create a New App first.');
      return;
    }

    const payload = execPayload.trim();
    if (!payload) {
      setErrorBanner('Provide a CMD instruction, JSON file, code snippet, or push a task from Chat.');
      return;
    }

    if (execKind === 'json') {
      try {
        const parsed = JSON.parse(payload) as Record<string, unknown>;
        const pretty = JSON.stringify(parsed, null, 2);
        const filePath = 'modules/001_domain_features/config_applied.json';
        const nextFiles: AppBuilderFile[] = [
          ...activeProject.files.filter((f) => f.path !== filePath),
          { path: filePath, language: 'json', category: 'module_feature', content: pretty },
        ];
        const previewHtml =
          typeof parsed.previewHtml === 'string' && /<html|<body/i.test(parsed.previewHtml)
            ? parsed.previewHtml
            : activeProject.previewHtml;

        const execRec: StudioExecutionRecord = {
          id: `exec_${Date.now().toString(36)}`,
          taskCategory: routingDecision.category,
          kind: 'json',
          title: execTitle,
          summary: routingDecision.summary,
          timestamp: Date.now(),
          status: 'executed',
          filesChanged: [filePath],
        };
        const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
          ...cur,
          files: nextFiles,
          previewHtml,
          executionHistory: [execRec, ...cur.executionHistory].slice(0, 30),
        }));
        if (updated) {
          UnifiedStudioEngine.recordCheckpoint(updated.id, {
            stage: 'preview',
            taskSummary: `Executed JSON (${execTitle})`,
            version: updated.version,
            filesCount: updated.files.length,
            verified: true,
            nextRecommendedStep: 'Inspect result in Preview.',
          });
        }
        if (stagedItemId) {
          DevEnvironmentBus.removeItem(stagedItemId);
          setStagedItemId(null);
        }
        setPreviewKey((k) => k + 1);
        setActiveStage('preview');
        setNoticeBanner('Executed JSON configuration.');
      } catch (err) {
        setErrorBanner(
          `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse JSON.'}`
        );
      }
      return;
    }

    if (execKind === 'code' || execKind === 'file') {
      const isHtml = /<!doctype html|<html|<body|<script/i.test(payload);
      const targetPath = editingFilePath
        ? editingFilePath
        : isHtml
        ? 'index.html'
        : execTitle.includes('.')
        ? execTitle.replace(/[^a-zA-Z0-9._/-]/g, '_')
        : 'modules/001_domain_features/executed_module.ts';

      const existingFile = activeProject.files.find((f) => f.path === targetPath);
      const nextFiles: AppBuilderFile[] = [
        ...activeProject.files.filter((f) => f.path !== targetPath),
        {
          path: targetPath,
          language: existingFile?.language || (isHtml ? 'html' : 'typescript'),
          category: existingFile?.category || 'module_feature',
          content: payload,
        },
      ];

      const nextPreviewHtml = isHtml || targetPath === 'index.html' ? payload : activeProject.previewHtml;
      const codeRec: StudioExecutionRecord = {
        id: `exec_${Date.now().toString(36)}`,
        taskCategory: routingDecision.category,
        kind: execKind,
        title: execTitle,
        summary: routingDecision.summary,
        timestamp: Date.now(),
        status: 'executed',
        filesChanged: [targetPath],
      };
      const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
        ...cur,
        files: nextFiles,
        previewHtml: nextPreviewHtml,
        executionHistory: [codeRec, ...cur.executionHistory].slice(0, 30),
      }));
      if (updated) {
        UnifiedStudioEngine.recordCheckpoint(updated.id, {
          stage: 'preview',
          taskSummary: editingFilePath ? `Edited ${targetPath}` : `Executed ${execTitle}`,
          version: updated.version,
          filesCount: updated.files.length,
          verified: true,
          nextRecommendedStep: 'Verify visual output in Preview.',
        });
      }
      if (stagedItemId) {
        DevEnvironmentBus.removeItem(stagedItemId);
        setStagedItemId(null);
      }
      setEditingFilePath(null);
      setPreviewKey((k) => k + 1);
      setActiveStage('preview');
      setNoticeBanner(existingFile ? `Updated ${targetPath}.` : 'Code applied cleanly.');
      return;
    }

    // CMD / Chat Plan execution through /api/builder/generate
    if (requiresMasterUnlock) {
      setErrorBanner('Master unlock is required to execute server generation.');
      return;
    }

    setIsExecuting(true);
    try {
      const res = await fetch('/api/builder/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...masterAuthClient.getAuthHeaders(),
        },
        body: JSON.stringify({
          appName: activeProject.name,
          platform: activeProject.platform,
          instructions: payload,
          masterConfirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.project) {
        const errMsg = data.error || 'Execution failed.';
        const failRec: StudioExecutionRecord = {
          id: `exec_${Date.now().toString(36)}`,
          taskCategory: routingDecision.category,
          kind: execKind,
          title: execTitle,
          summary: routingDecision.summary,
          timestamp: Date.now(),
          status: 'failed',
          filesChanged: [],
          error: errMsg,
        };
        UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
          ...cur,
          executionHistory: [failRec, ...cur.executionHistory].slice(0, 30),
        }));
        setErrorBanner(errMsg);
        return;
      }

      const generated = data.project as AppBuilderProject;
      const mergedMap = new Map<string, AppBuilderFile>(
        activeProject.files.map((f) => [f.path, f])
      );
      const changedPaths: string[] = [];
      for (const gf of generated.files) {
        const prev = mergedMap.get(gf.path);
        if (!prev || prev.content !== gf.content) {
          changedPaths.push(gf.path);
        }
        mergedMap.set(gf.path, gf);
      }

      const okRec: StudioExecutionRecord = {
        id: `exec_${Date.now().toString(36)}`,
        taskCategory: routingDecision.category,
        kind: execKind,
        title: execTitle,
        summary: routingDecision.summary,
        timestamp: Date.now(),
        status: 'executed',
        filesChanged: changedPaths,
      };
      const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
        ...cur,
        summary: generated.summary || cur.summary,
        masterInstructions: payload,
        startArchitecture: generated.startArchitecture || cur.startArchitecture,
        developingArchitecture: generated.developingArchitecture || cur.developingArchitecture,
        module000Summary: generated.module000Summary || cur.module000Summary,
        envVariables: generated.envVariables?.length ? generated.envVariables : cur.envVariables,
        files: Array.from(mergedMap.values()),
        previewHtml: generated.previewHtml || cur.previewHtml,
        requirements: Array.from(new Set([...cur.requirements, routingDecision.summary])).slice(-15),
        decisions: Array.from(new Set([...cur.decisions, `${routingDecision.label}: ${execTitle}`])).slice(-20),
        commands: Array.from(new Set([...cur.commands, execTitle])).slice(-20),
        pendingWork: (cur.pendingWork || []).filter((w) => w !== execTitle),
        completedWork: Array.from(new Set([...(cur.completedWork || []), execTitle])).slice(-30),
        currentTask: cur.currentTask
          ? { ...cur.currentTask, status: 'completed', updatedAt: Date.now() }
          : undefined,
        executionHistory: [okRec, ...cur.executionHistory].slice(0, 30),
      }));

      if (updated) {
        UnifiedStudioEngine.recordCheckpoint(updated.id, {
          stage: 'preview',
          taskSummary: `${routingDecision.label}: ${routingDecision.summary}`,
          version: updated.version,
          filesCount: updated.files.length,
          verified: true,
          nextRecommendedStep: 'Inspect rendered app in Preview.',
        });
      }

      if (stagedItemId) {
        DevEnvironmentBus.removeItem(stagedItemId);
        setStagedItemId(null);
      }
      setPreviewKey((k) => k + 1);
      setActiveStage('preview');
      setNoticeBanner('Task executed and checkpoint saved.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Network error during execution.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleVerifyAndConnectDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setErrorBanner(null);
    setNoticeBanner(null);

    if (requiresMasterUnlock) {
      setErrorBanner('Master unlock is required before verifying and deploying.');
      return;
    }

    if (!domainInput.trim() || !apiUrlInput.trim()) {
      setErrorBanner('Enter both Production Domain and Real API Endpoint.');
      return;
    }

    setIsDeploying(true);
    try {
      // Step 1: Honest real server-side deployment & HTTPS probe verification
      const verifyRes = await fetch('/api/builder/verify-deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...masterAuthClient.getAuthHeaders(),
        },
        body: JSON.stringify({
          domain: domainInput.trim(),
          apiBaseUrl: apiUrlInput.trim(),
          authHeader: authHeaderInput.trim() || 'Authorization',
        }),
      });
      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.success) {
        const msg = verifyData.error || 'Deployment verification failed.';
        UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
          ...cur,
          deployState: {
            ...cur.deployState,
            domain: domainInput.trim(),
            apiBaseUrl: apiUrlInput.trim(),
            authHeader: authHeaderInput.trim() || 'Authorization',
            envMode: envModeInput,
            deployNotes: deployNotesInput.trim(),
            httpsReady: Boolean(verifyData.httpsReady),
            authConfigured: Boolean(verifyData.authConfigured),
            backendVerified: false,
            status: 'failed',
            lastVerifiedAt: Date.now(),
            verificationMessage: msg,
          },
        }));
        setErrorBanner(msg);
        return;
      }

      // Step 2: Wire configuration into project files cleanly
      const legacyProj = UnifiedStudioEngine.toLegacyBuilderProject(activeProject);
      const wireRes = await fetch('/api/builder/connect-deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...masterAuthClient.getAuthHeaders(),
        },
        body: JSON.stringify({
          project: legacyProj,
          domain: verifyData.domain,
          apiBaseUrl: verifyData.apiBaseUrl,
          apiAuthHeader: authHeaderInput.trim() || 'Authorization',
          deployExplanation: deployNotesInput.trim(),
          masterConfirmed: true,
        }),
      });
      const wireData = await wireRes.json();
      if (!wireRes.ok || !wireData.success || !wireData.project) {
        setErrorBanner(wireData.error || 'Failed to bind deploy configuration.');
        return;
      }

      const wired = wireData.project as AppBuilderProject;
      const trulyVerified = Boolean(verifyData.verified);

      const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
        ...cur,
        status: trulyVerified ? 'deployed' : cur.status,
        files: wired.files,
        envVariables: wired.envVariables,
        previewHtml: wired.previewHtml,
        deployState: {
          domain: verifyData.domain,
          apiBaseUrl: verifyData.apiBaseUrl,
          authHeader: authHeaderInput.trim() || 'Authorization',
          envMode: envModeInput,
          deployNotes: deployNotesInput.trim(),
          httpsReady: Boolean(verifyData.httpsReady),
          authConfigured: Boolean(verifyData.authConfigured),
          backendVerified: Boolean(verifyData.apiReachable),
          status: trulyVerified ? 'verified_ready' : 'failed',
          lastVerifiedAt: Date.now(),
          verificationMessage: verifyData.message,
        },
      }));

      if (updated) {
        UnifiedStudioEngine.recordCheckpoint(updated.id, {
          stage: trulyVerified ? 'finalize' : 'deploy',
          taskSummary: verifyData.message || 'Deployment configuration bound',
          version: updated.version,
          filesCount: updated.files.length,
          verified: trulyVerified,
          nextRecommendedStep: trulyVerified
            ? 'Proceed to Finalize to export packages.'
            : 'Resolve endpoint reachability or HTTPS requirement.',
        });
      }

      setPreviewKey((k) => k + 1);
      if (trulyVerified) {
        setNoticeBanner(verifyData.message);
      } else {
        setErrorBanner(verifyData.message || 'Configuration saved, but live endpoint verification did not pass.');
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Network error during deployment check.');
    } finally {
      setIsDeploying(false);
    }
  };

  const triggerZipDownload = async (zip: JSZip, filename: string) => {
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleExportBackupInstallable = async () => {
    if (!activeProject) return;
    setErrorBanner(null);
    setNoticeBanner(null);
    setIsPackaging(true);

    try {
      const zip = new JSZip();
      for (const f of activeProject.files) {
        zip.file(f.path, f.content);
      }

      const rawDigestInput = activeProject.files.map((f) => `${f.path}:${f.content.length}`).join('|');
      const integrityChecksum = computeIntegrityDigest(`${activeProject.id}:${activeProject.version}:${rawDigestInput}`);

      const masterMetadata = UnifiedStudioEngine.buildM2MasterMetadata({
        project: activeProject,
        packageType: 'backup_installable',
        targetVersion: activeProject.version,
        integrityChecksum,
        fileCount: activeProject.files.length + 2,
      });

      const backupManifest = {
        packageType: 'backup_installable',
        appId: activeProject.id,
        appName: activeProject.name,
        version: activeProject.version,
        platform: activeProject.platform,
        deployConfig: activeProject.deployState,
        checkpoints: activeProject.checkpoints,
        requirements: activeProject.requirements,
        decisions: activeProject.decisions,
        createdAt: new Date().toISOString(),
      };

      zip.file('M2_MASTER_INTEGRATION.json', JSON.stringify(masterMetadata, null, 2));
      zip.file('BACKUP_PACKAGE_MANIFEST.json', JSON.stringify(backupManifest, null, 2));

      const filename = `${activeProject.slug}-v${activeProject.version}-installable-backup.zip`;
      await triggerZipDownload(zip, filename);

      const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
        ...cur,
        status: 'finalized',
        finalizationState: {
          releaseStatus: 'finalized',
          lastPackageType: 'backup_installable',
          lastZipName: filename,
          lastPackagedAt: Date.now(),
          packageIntegrityHash: integrityChecksum,
        },
      }));
      if (updated) {
        UnifiedStudioEngine.recordCheckpoint(updated.id, {
          stage: 'finalize',
          taskSummary: `Exported Backup / Installable Package (${filename})`,
          version: updated.version,
          filesCount: updated.files.length,
          verified: true,
          nextRecommendedStep: 'Ready for installation or M2 Master tracking.',
        });
      }
      setNoticeBanner(`Downloaded Backup / Installable Package: ${filename}`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to build installable package.');
    } finally {
      setIsPackaging(false);
    }
  };

  const handleExportUpdatePackage = async () => {
    if (!activeProject) return;
    setErrorBanner(null);
    setNoticeBanner(null);

    if (!isValidSemVer(nextUpdateVersion)) {
      setErrorBanner('Enter a valid target update version (X.Y.Z).');
      return;
    }

    setIsPackaging(true);
    try {
      const delta = UnifiedStudioEngine.computeVersionDelta(activeProject);
      const changedAndAdded = [...delta.addedFiles, ...delta.changedFiles];

      const zip = new JSZip();
      for (const f of changedAndAdded) {
        zip.file(f.path, f.content);
      }

      const deltaHashInput = changedAndAdded.map((f) => `${f.path}:${f.content}`).join('|');
      const integrityChecksum = computeIntegrityDigest(`${activeProject.id}:${nextUpdateVersion}:${deltaHashInput}`);

      const updateManifest = {
        packageType: 'update',
        appId: activeProject.id,
        appName: activeProject.name,
        fromVersion: activeProject.version,
        targetVersion: nextUpdateVersion.trim(),
        platform: activeProject.platform,
        compatibility: {
          minSupportedVersion: delta.fromVersion,
          platform: activeProject.platform,
        },
        addedFiles: delta.addedFiles.map((f) => f.path),
        changedFiles: delta.changedFiles.map((f) => f.path),
        unchangedFilesCount: delta.unchangedCount,
        rollback: {
          supported: true,
          checkpointId: activeProject.checkpoints[0]?.id || null,
          restoreVersion: activeProject.version,
        },
        generatedAt: new Date().toISOString(),
      };

      const masterMetadata = UnifiedStudioEngine.buildM2MasterMetadata({
        project: activeProject,
        packageType: 'update',
        targetVersion: nextUpdateVersion.trim(),
        integrityChecksum,
        fileCount: changedAndAdded.length + 3,
        fromVersion: activeProject.version,
        changedFiles: delta.changedFiles.map((f) => f.path),
        addedFiles: delta.addedFiles.map((f) => f.path),
        unchangedCount: delta.unchangedCount,
      });

      const updateGuide = `# ${activeProject.name} — Update Package (v${activeProject.version} -> v${nextUpdateVersion.trim()})

- **Changed Files**: ${delta.changedFiles.length}
- **Added Files**: ${delta.addedFiles.length}
- **Rollback Checkpoint**: ${activeProject.checkpoints[0]?.id || 'baseline'}

Apply files cleanly over existing installation directory and verify \`M2_MASTER_INTEGRATION.json\`.
`;

      zip.file('UPDATE_MANIFEST.json', JSON.stringify(updateManifest, null, 2));
      zip.file('M2_MASTER_INTEGRATION.json', JSON.stringify(masterMetadata, null, 2));
      zip.file('INSTALL_UPDATE.md', updateGuide);

      const filename = `${activeProject.slug}-v${activeProject.version}-to-v${nextUpdateVersion.trim()}-update.zip`;
      await triggerZipDownload(zip, filename);

      const fileSnapshot: Record<string, string> = {};
      for (const f of activeProject.files) fileSnapshot[f.path] = f.content;

      const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
        ...cur,
        version: nextUpdateVersion.trim(),
        status: 'finalized',
        versionHistory: [
          ...cur.versionHistory,
          {
            version: nextUpdateVersion.trim(),
            timestamp: Date.now(),
            notes: `Update package exported (${changedAndAdded.length} modified/added files)`,
            files: fileSnapshot,
          },
        ].slice(-20),
        finalizationState: {
          releaseStatus: 'finalized',
          lastPackageType: 'update',
          lastZipName: filename,
          lastPackagedAt: Date.now(),
          packageIntegrityHash: integrityChecksum,
          previousVersion: cur.version,
        },
      }));

      if (updated) {
        UnifiedStudioEngine.recordCheckpoint(updated.id, {
          stage: 'finalize',
          taskSummary: `Exported Update Package v${nextUpdateVersion.trim()} (${changedAndAdded.length} changed files)`,
          version: updated.version,
          filesCount: updated.files.length,
          verified: true,
          nextRecommendedStep: 'Track release in M2 Master.',
        });
        setNextUpdateVersion(bumpSemVer(updated.version, 'patch'));
      }
      setNoticeBanner(`Downloaded Update Package: ${filename}`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to build update package.');
    } finally {
      setIsPackaging(false);
    }
  };

  // Determine whether we show Entry Selector (Project Selection) or Active 5-Stage Studio
  const isShowingEntryGate = !showWorkspace || !activeProject;
  const activeDiagnosticFileObj =
    activeProject?.files.find((f) => f.path === selectedDiagnosticFile) || activeProject?.files[0] || null;

  return (
    <section
      id="m2-inchat-app-builder"
      aria-label="Development Environment"
      className={
        embeddedAsWorkspace
          ? 'flex-1 h-full min-h-0 w-full flex flex-col bg-[#edf1f7] dark:bg-[#141923] text-stone-950 dark:text-stone-100 overflow-hidden'
          : 'absolute inset-0 z-30 flex flex-col bg-[#edf1f7] dark:bg-[#141923] text-stone-950 dark:text-stone-100 overflow-hidden'
      }
    >
      {/* Clean Top Studio Header */}
      <header className="px-4 sm:px-6 py-3 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-[linear-gradient(120deg,#dfe4ec_0%,#d0def2_45%,#d4e1f4_100%)] dark:bg-[linear-gradient(120deg,#181c23_0%,#172336_45%,#182438_100%)] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full border-2 border-[#7ca2d6] dark:border-[#6387b8] bg-white/75 dark:bg-[#1e293b] text-stone-950 dark:text-white flex items-center justify-center shrink-0 font-black text-xs">
            M2
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold tracking-tight truncate">
              {!isShowingEntryGate && activeProject ? activeProject.name : 'Development Environment'}
            </h2>
            {!isShowingEntryGate && activeProject && (
              <div className="text-xs text-stone-600 dark:text-stone-300 font-mono tabular-nums flex items-center gap-1.5">
                <span>v{activeProject.version}</span>
                <span aria-hidden="true">·</span>
                <span>{APP_TYPE_LABELS[activeProject.platform] || activeProject.platform}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isShowingEntryGate && activeProject && (
            <>
              <button
                type="button"
                id="btn-switch-project"
                onClick={() => {
                  setShowWorkspace(false);
                  setEntryMode('choose');
                }}
                className="px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#32435c] bg-white/75 dark:bg-[#1b2434] text-xs font-semibold hover:bg-white dark:hover:bg-[#232f44] transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Projects
              </button>
              <button
                type="button"
                id="btn-open-diagnostics"
                onClick={() => setIsDiagnosticsOpen(true)}
                title="Diagnostics"
                aria-label="Open Diagnostics"
                className="p-2 rounded-lg border border-[#bfd0e6] dark:border-[#32435c] bg-white/75 dark:bg-[#1b2434] hover:bg-white dark:hover:bg-[#232f44] transition cursor-pointer shrink-0"
              >
                <Stethoscope className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            id="btn-close-inchat-builder"
            onClick={handleBackAction}
            className="px-3.5 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Go Back to Chat</span>
          </button>
        </div>
      </header>

      {/* Five-Stage Navigation Bar (Shown cleanly only once a project is selected) */}
      {!isShowingEntryGate && activeProject && (
        <nav
          aria-label="Studio stages"
          className="px-4 sm:px-6 py-2 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/80 dark:bg-[#19202d] flex items-center gap-1.5 overflow-x-auto shrink-0"
        >
          {STAGE_TABS.map((stage, idx) => {
            const Icon = stage.icon;
            const isActive = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                id={`tab-builder-${stage.id}`}
                onClick={() => {
                  setActiveStage(stage.id);
                  setErrorBanner(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950 shadow-xs'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-[#dfe6f0] dark:hover:bg-[#243044]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{idx + 1}. {stage.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Actionable Errors or Concise Feedback */}
      {(errorBanner || noticeBanner) && (
        <div className="px-4 sm:px-6 pt-3 shrink-0">
          {errorBanner && (
            <div className="max-w-3xl mx-auto p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 text-xs font-medium flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="p-1 hover:opacity-75 cursor-pointer shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {noticeBanner && !errorBanner && (
            <div className="max-w-3xl mx-auto p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{noticeBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setNoticeBanner(null)}
                className="p-1 hover:opacity-75 cursor-pointer shrink-0"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
        {/* ============================================================
            ENTRY GATE — PROJECT SELECTION & STRICT MINIMAL NEW APP FORM
           ============================================================ */}
        {isShowingEntryGate && (
          <div className="max-w-xl mx-auto pt-4 space-y-5">
            {intakeItems.length > 0 && (
              <div className="p-3.5 rounded-xl border border-[#7ca2d6] dark:border-[#3c5980] bg-white dark:bg-[#1a2230] text-xs space-y-1">
                <div className="font-bold text-stone-900 dark:text-white">
                  Task pushed from Chat ready
                </div>
                <div className="text-stone-600 dark:text-stone-300 truncate">
                  {intakeItems[0].title}
                </div>
              </div>
            )}

            {entryMode === 'choose' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  id="btn-entry-new-app"
                  onClick={() => {
                    setErrorBanner(null);
                    setEntryMode('new_app');
                  }}
                  className="p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] hover:border-[#7ca2d6] transition cursor-pointer text-left space-y-3"
                >
                  <div className="w-10 h-10 rounded-full bg-stone-950 dark:bg-white text-white dark:text-stone-950 flex items-center justify-center">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="text-base font-bold tracking-tight">New App</div>
                </button>

                <button
                  type="button"
                  id="btn-entry-existing-app"
                  onClick={handleExistingAppEntry}
                  className="p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] hover:border-[#7ca2d6] transition cursor-pointer text-left space-y-3"
                >
                  <div className="w-10 h-10 rounded-full bg-[#dce5f2] dark:bg-[#233147] text-stone-950 dark:text-white flex items-center justify-center">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                  <div className="text-base font-bold tracking-tight">
                    Existing App
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    {projects.length} {projects.length === 1 ? 'project' : 'projects'}
                  </div>
                </button>
              </div>
            )}

            {entryMode === 'new_app' && (
              <form
                onSubmit={handleCreateNewApp}
                className="p-5 sm:p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">New App</h3>
                  <button
                    type="button"
                    onClick={() => setEntryMode('choose')}
                    className="text-xs font-semibold text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    Back
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">App Name</label>
                  <input
                    id="input-new-app-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="M2 Report"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">App Version</label>
                  <input
                    id="input-new-app-version"
                    type="text"
                    required
                    value={newVersion}
                    onChange={(e) => setNewVersion(e.target.value)}
                    placeholder="0.1.0"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-mono tabular-nums focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">App Type</label>
                  <select
                    id="select-new-app-type"
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value as AppPlatformId)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                  >
                    {Object.entries(APP_TYPE_LABELS).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  id="btn-new-app-continue"
                  className="w-full py-2.5 px-4 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
                >
                  Continue
                </button>
              </form>
            )}

            {entryMode === 'existing_confirm' && projects.length === 1 && (
              <div className="p-5 sm:p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">Open Existing App</h3>
                  <button
                    type="button"
                    onClick={() => setEntryMode('choose')}
                    className="text-xs font-semibold text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    Back
                  </button>
                </div>

                <div className="p-4 rounded-lg border border-[#d6e1f0] dark:border-[#263449] bg-[#f7f9fc] dark:bg-[#111722] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{projects[0].name}</div>
                    <div className="text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums mt-0.5">
                      v{projects[0].version} · {projects[0].status}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openProjectAtLatestCheckpoint(projects[0])}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    Open Project
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryMode('choose')}
                    className="py-2.5 px-4 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {entryMode === 'existing_list' && (
              <div className="p-5 sm:p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">Select Project</h3>
                  <button
                    type="button"
                    onClick={() => setEntryMode('choose')}
                    className="text-xs font-semibold text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    Back
                  </button>
                </div>

                <div className="divide-y divide-[#e3eaf4] dark:divide-[#263449] border border-[#d6e1f0] dark:border-[#263449] rounded-lg overflow-hidden">
                  {projects.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => openProjectAtLatestCheckpoint(proj)}
                      className="w-full px-4 py-3 text-left bg-white dark:bg-[#1a2230] hover:bg-[#f2f6fb] dark:hover:bg-[#222d40] flex items-center justify-between gap-3 transition cursor-pointer"
                    >
                      <span className="text-sm font-bold truncate">{proj.name}</span>
                      <span className="text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums shrink-0">
                        v{proj.version} · {proj.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            STAGE 1 — APP DETAILS
           ============================================================ */}
        {!isShowingEntryGate && activeProject && activeStage === 'details' && (
          <div className="max-w-xl mx-auto space-y-4">
            <form
              onSubmit={handleSaveDetails}
              className="p-5 sm:p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-4"
            >
              <h3 className="text-base font-bold">App Details</h3>

              <div>
                <label className="block text-xs font-semibold mb-1.5">App Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">App Version</label>
                <input
                  type="text"
                  value={editVersion}
                  onChange={(e) => setEditVersion(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-mono tabular-nums focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">App Type</label>
                <select
                  value={editPlatform}
                  onChange={(e) => setEditPlatform(e.target.value as AppPlatformId)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                >
                  {Object.entries(APP_TYPE_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdvancedDetails((v) => !v)}
                  className="text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  {showAdvancedDetails ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  <span>Advanced Details</span>
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Save Details
                </button>
              </div>
            </form>

            {showAdvancedDetails && (
              <div className="p-5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-3 text-xs">
                <div>
                  <div className="font-bold text-stone-700 dark:text-stone-300 mb-1">Start Architecture</div>
                  <pre className="p-3 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] whitespace-pre-wrap font-mono text-[11px] max-h-40 overflow-auto">
                    {activeProject.startArchitecture || 'Auto-managed'}
                  </pre>
                </div>
                <div>
                  <div className="font-bold text-stone-700 dark:text-stone-300 mb-1">Developing Architecture</div>
                  <pre className="p-3 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] whitespace-pre-wrap font-mono text-[11px] max-h-40 overflow-auto">
                    {activeProject.developingArchitecture || 'Auto-managed'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            STAGE 2 — EXECUTION (CMD · JSON · Code · Files · Push From Chat)
           ============================================================ */}
        {!isShowingEntryGate && activeProject && activeStage === 'execute' && (
          <div className="max-w-3xl mx-auto space-y-4">
            {requiresMasterUnlock && (
              <M2MasterGate
                compact
                contextLabel="Master Unlock"
                onUnlocked={() => masterAuthClient.refreshStatus()}
              />
            )}

            {intakeItems.length > 0 && (
              <div className="p-3.5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    Pushed from {intakeItems[0].sourceChatTitle}: {intakeItems[0].title}
                  </div>
                </div>
                {intakeItems.length > 1 && (
                  <select
                    aria-label="Select pushed item"
                    value={stagedItemId || intakeItems[0].id}
                    onChange={(e) => {
                      const found = intakeItems.find((i) => i.id === e.target.value);
                      if (found) {
                        setStagedItemId(found.id);
                        setExecKind(found.kind);
                        setExecTitle(found.title);
                        setExecPayload(found.content);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-medium max-w-[180px]"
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

            <div className="p-5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eef2f8] dark:bg-[#111722]">
                  {(
                    [
                      ['cmd', 'CMD'],
                      ['json', 'JSON'],
                      ['code', 'Code'],
                      ['file', 'File'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setExecKind(id)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                        execKind === id || (execKind === 'chat_plan' && id === 'cmd')
                          ? 'bg-white dark:bg-[#243044] text-stone-950 dark:text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={fileUploadRef}
                    type="file"
                    accept=".json,.txt,.md,.cmd,.html,.ts,.tsx,.js,.py,.kt,.dart,.swift"
                    onChange={handleUploadLocalFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileUploadRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f2f6fb] dark:hover:bg-[#232f44] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Load File</span>
                  </button>
                  <button
                    type="button"
                    id="btn-exec-toggle-files"
                    onClick={() => {
                      setShowExecFiles((v) => !v);
                      setShowExecAppEditor(false);
                      setConfirmDeleteApp(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      showExecFiles
                        ? 'border-stone-950 dark:border-white bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                        : 'border-[#bfd0e6] dark:border-[#2a384d] hover:bg-[#f2f6fb] dark:hover:bg-[#232f44]'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>Files ({activeProject.files.length})</span>
                  </button>
                  <button
                    type="button"
                    id="btn-exec-edit-app"
                    onClick={() => {
                      setShowExecAppEditor((v) => !v);
                      setShowExecFiles(false);
                      setConfirmDeleteApp(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      showExecAppEditor
                        ? 'border-stone-950 dark:border-white bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                        : 'border-[#bfd0e6] dark:border-[#2a384d] hover:bg-[#f2f6fb] dark:hover:bg-[#232f44]'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit App</span>
                  </button>
                  <button
                    type="button"
                    id="btn-exec-delete-app"
                    onClick={() => {
                      setConfirmDeleteApp((v) => !v);
                      setShowExecAppEditor(false);
                      setShowExecFiles(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete App</span>
                  </button>
                </div>
              </div>

              {/* Inline Delete App Confirmation inside Execution Stage */}
              {confirmDeleteApp && (
                <div className="p-3.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-rose-900 dark:text-rose-200">
                    Delete &ldquo;{activeProject.name}&rdquo; (v{activeProject.version}) permanently?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteApp(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      id="btn-confirm-delete-app"
                      onClick={handleDeleteCurrentApp}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              {/* Inline Edit App Form inside Execution Stage */}
              {showExecAppEditor && (
                <form
                  onSubmit={handleSaveExecAppEdit}
                  className="p-3.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] space-y-3 text-xs"
                >
                  <div className="font-bold text-stone-900 dark:text-white">Edit App</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-semibold mb-1">App Name</label>
                      <input
                        id="input-exec-edit-app-name"
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">App Version</label>
                      <input
                        id="input-exec-edit-app-version"
                        type="text"
                        value={editVersion}
                        onChange={(e) => setEditVersion(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] text-xs font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">App Type</label>
                      <select
                        id="select-exec-edit-app-type"
                        value={editPlatform}
                        onChange={(e) => setEditPlatform(e.target.value as AppPlatformId)}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] text-xs font-medium"
                      >
                        {Object.entries(APP_TYPE_LABELS).map(([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExecAppEditor(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      id="btn-exec-save-app-edit"
                      className="px-3.5 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 font-semibold cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}

              {/* Built App Files List (Edit / Delete individual files) inside Execution Stage */}
              {showExecFiles && (
                <div className="p-3.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] space-y-2 text-xs">
                  <div className="font-bold text-stone-900 dark:text-white">
                    App Files ({activeProject.files.length})
                  </div>
                  {activeProject.files.length === 0 ? (
                    <div className="text-stone-500 italic">No files created yet.</div>
                  ) : (
                    <div className="divide-y divide-[#d6e1f0] dark:divide-[#263449] max-h-48 overflow-auto border border-[#d6e1f0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#1a2230]">
                      {activeProject.files.map((f) => (
                        <div key={f.path} className="px-3 py-2 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] truncate">{f.path}</span>
                          {confirmDeleteFilePath === f.path ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteFilePath(null)}
                                className="px-2 py-1 rounded border border-[#bfd0e6] dark:border-[#2a384d] text-[11px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProjectFile(f.path)}
                                className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleEditProjectFile(f)}
                                className="px-2 py-1 rounded border border-[#bfd0e6] dark:border-[#2a384d] hover:bg-[#eef2f8] dark:hover:bg-[#232f44] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteFilePath(f.path)}
                                className="px-2 py-1 rounded border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {editingFilePath && (
                <div className="px-3 py-1.5 rounded-lg bg-[#e8eff8] dark:bg-[#192334] border border-[#bfd0e6] dark:border-[#2e3e57] text-xs flex items-center justify-between gap-2">
                  <span className="font-mono truncate">Editing: {editingFilePath}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFilePath(null);
                      setExecPayload('');
                      setExecTitle('Task');
                    }}
                    className="text-[11px] font-semibold hover:underline cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                </div>
              )}

              <textarea
                id="textarea-dev-exec-payload"
                rows={8}
                spellCheck={false}
                value={execPayload}
                onChange={(e) => setExecPayload(e.target.value)}
                placeholder="Paste CMD instruction, JSON, or Code — or push directly from Chat."
                className="w-full rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-stone-950 text-stone-100 font-mono text-xs p-3 leading-relaxed focus:outline-hidden resize-y"
              />

              {/* Concise Task Summary & Single-Decision Confirmation Bar */}
              {(execPayload.trim().length > 0 || intakeItems[0]?.taskPackage) && (() => {
                const activePkg =
                  intakeItems.find((it) => it.id === stagedItemId)?.taskPackage ||
                  intakeItems[0]?.taskPackage;
                return (
                  <div className="p-3.5 rounded-lg border border-[#d6e1f0] dark:border-[#263449] bg-[#f7f9fc] dark:bg-[#111722] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-stone-900 dark:text-white">
                        {activePkg ? `${activePkg.taskTitle} (${activePkg.executionMode.replace(/_/g, ' ')})` : routingDecision.label}
                      </span>
                      <span className="text-stone-500 dark:text-stone-400">
                        Target: {activeProject.name} (v{activeProject.version})
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                      {activePkg ? activePkg.objective : routingDecision.summary}
                    </p>
                    {activePkg?.existingImplementation.reuseExisting && (
                      <div className="text-xs text-sky-800 dark:text-sky-300 font-medium">
                        {activePkg.existingImplementation.note}
                      </div>
                    )}
                    {routingDecision.clarificationHint && (
                      <div className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        {routingDecision.clarificationHint}
                      </div>
                    )}

                    {activePkg && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowTechnicalPackage((v) => !v)}
                          className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          {showTechnicalPackage ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                          <span>Technical Package Details</span>
                        </button>
                        {showTechnicalPackage && (
                          <div className="mt-2 p-2.5 rounded-md bg-white dark:bg-[#0d121b] border border-[#d6e1f0] dark:border-[#263449] text-[11px] space-y-1 font-mono">
                            <div>Mode: {activePkg.executionMode} · Risk: {activePkg.riskAssessment.level}</div>
                            <div>Modules: {activePkg.affectedModules.join(', ')}</div>
                            {activePkg.acceptedDecisions.length > 0 && (
                              <div>Decisions: {activePkg.acceptedDecisions.join(' | ')}</div>
                            )}
                            <div>Verify: {activePkg.verificationCriteria.join(' | ')}</div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        id="btn-cancel-task"
                        onClick={handleCancelStagedExecution}
                        disabled={isExecuting}
                        className="px-4 py-2 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] text-xs font-semibold hover:bg-stone-100 dark:hover:bg-[#1d2738] cursor-pointer"
                      >
                        CANCEL
                      </button>
                      <button
                        type="button"
                        id="btn-execute-and-preview"
                        onClick={handleExecuteTask}
                        disabled={isExecuting}
                        className="px-4 py-2 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {isExecuting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{isExecuting ? 'Executing...' : 'EXECUTE'}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ============================================================
            STAGE 3 — PREVIEW (Reused Live Sandbox + Error Detection)
           ============================================================ */}
        {!isShowingEntryGate && activeProject && activeStage === 'preview' && (
          <div className="max-w-4xl mx-auto space-y-3 h-full flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewViewport('desktop');
                    UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
                      ...cur,
                      previewState: { ...cur.previewState, viewport: 'desktop' },
                    }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewViewport === 'desktop'
                      ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                      : 'bg-white dark:bg-[#1a2230] border border-[#bfd0e6] dark:border-[#2a384d]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewViewport('mobile');
                    UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
                      ...cur,
                      previewState: { ...cur.previewState, viewport: 'mobile' },
                    }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                      : 'bg-white dark:bg-[#1a2230] border border-[#bfd0e6] dark:border-[#2a384d]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewErrors([]);
                    setPreviewKey((k) => k + 1);
                    UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
                      ...cur,
                      previewState: {
                        ...cur.previewState,
                        lastReloadAt: Date.now(),
                        detectedErrors: [],
                        lastVerifiedOk: true,
                      },
                    }));
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#1a2230] border border-[#bfd0e6] dark:border-[#2a384d] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reload</span>
                </button>
              </div>

              {onGoBackToChat && (
                <button
                  type="button"
                  id="btn-preview-go-back-chat"
                  onClick={onGoBackToChat}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-950 dark:bg-white text-white dark:text-stone-950 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[180px]">Go Back to {returnChatTitle}</span>
                </button>
              )}
            </div>

            {previewErrors.length > 0 && (
              <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Preview runtime error detected: {previewErrors[0]}</span>
              </div>
            )}

            <div className="flex-1 min-h-[420px] flex justify-center bg-[#dfe5ee] dark:bg-[#0e131c] rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] p-3">
              <iframe
                key={`${activeProject.id}-${previewKey}`}
                title={`${activeProject.name} Preview`}
                sandbox="allow-scripts"
                srcDoc={buildSandboxedPreviewHtml(activeProject.previewHtml, activeProject.name)}
                className={`bg-white rounded-lg border border-stone-300 shadow-sm h-[430px] transition-all ${
                  previewViewport === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
                }`}
              />
            </div>
          </div>
        )}

        {/* ============================================================
            STAGE 4 — DEPLOY (Minimal Primary Form + Honest Verification)
           ============================================================ */}
        {!isShowingEntryGate && activeProject && activeStage === 'deploy' && (
          <div className="max-w-xl mx-auto space-y-4">
            {requiresMasterUnlock && (
              <M2MasterGate
                compact
                contextLabel="Master Unlock"
                onUnlocked={() => masterAuthClient.refreshStatus()}
              />
            )}

            <form
              onSubmit={handleVerifyAndConnectDeploy}
              className="p-5 sm:p-6 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">Deploy</h3>
                <span
                  className={`text-xs font-semibold ${
                    activeProject.deployState.status === 'verified_ready'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : activeProject.deployState.status === 'failed'
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {activeProject.deployState.status === 'verified_ready'
                    ? 'Verified'
                    : activeProject.deployState.status === 'failed'
                    ? 'Verification failed'
                    : 'Not verified'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Production Domain</label>
                <input
                  id="input-deploy-domain"
                  type="text"
                  required
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="https://app.example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Real API Endpoint</label>
                <input
                  id="input-deploy-api"
                  type="text"
                  required
                  value={apiUrlInput}
                  onChange={(e) => setApiUrlInput(e.target.value)}
                  placeholder="https://api.example.com/v1"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-[#7ca2d6]"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAdvancedDeploy((v) => !v)}
                className="text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                {showAdvancedDeploy ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                <span>Advanced Configuration</span>
              </button>

              {showAdvancedDeploy && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Auth Header</label>
                    <input
                      type="text"
                      value={authHeaderInput}
                      onChange={(e) => setAuthHeaderInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Environment Mode</label>
                    <select
                      value={envModeInput}
                      onChange={(e) => setEnvModeInput(e.target.value as 'development' | 'staging' | 'production')}
                      className="w-full px-3 py-2 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-medium"
                    >
                      <option value="production">Production</option>
                      <option value="staging">Staging</option>
                      <option value="development">Development</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Deployment Notes</label>
                    <textarea
                      id="input-deploy-notes"
                      rows={2}
                      value={deployNotesInput}
                      onChange={(e) => setDeployNotesInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs"
                    />
                  </div>
                </div>
              )}

              {activeProject.deployState.verificationMessage && (
                <div className="p-3 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449] text-xs space-y-1">
                  <div className="font-medium">{activeProject.deployState.verificationMessage}</div>
                  <div className="text-stone-500 dark:text-stone-400">
                    HTTPS: {activeProject.deployState.httpsReady ? 'Ready' : 'Missing'} · Backend: {activeProject.deployState.backendVerified ? 'Reachable' : 'Unverified'}
                  </div>
                </div>
              )}

              <button
                type="submit"
                id="btn-connect-download-zip"
                disabled={isDeploying}
                className="w-full py-2.5 px-4 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isDeploying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{isDeploying ? 'Verifying...' : 'Verify & Connect'}</span>
              </button>
            </form>
          </div>
        )}

        {/* ============================================================
            STAGE 5 — FINALIZE (Backup/Installable Package + Update Package)
           ============================================================ */}
        {!isShowingEntryGate && activeProject && activeStage === 'finalize' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Output 1: Backup / Installable Package */}
              <div className="p-5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-full bg-stone-950 dark:bg-white text-white dark:text-stone-950 flex items-center justify-center">
                    <Archive className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold">Backup / Installable Package</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Complete source, manifest, deployment config, and M2 Master metadata for v{activeProject.version}.
                  </p>
                </div>

                <button
                  type="button"
                  id="btn-finalize-installable"
                  disabled={isPackaging}
                  onClick={handleExportBackupInstallable}
                  className="w-full py-2.5 px-4 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {isPackaging ? 'Packaging...' : 'Download Installable ZIP'}
                </button>
              </div>

              {/* Output 2: Update Package */}
              <div className="p-5 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-full bg-[#dce5f2] dark:bg-[#233147] text-stone-950 dark:text-white flex items-center justify-center">
                    <ArrowUpCircle className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold">Update Package</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                    Delta package from v{activeProject.version} ({(deltaPreview?.changedFiles.length || 0) + (deltaPreview?.addedFiles.length || 0)} updated items).
                  </p>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                      Target Update Version
                    </label>
                    <input
                      id="input-next-update-version"
                      type="text"
                      value={nextUpdateVersion}
                      onChange={(e) => setNextUpdateVersion(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-mono tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  id="btn-finalize-update"
                  disabled={isPackaging}
                  onClick={handleExportUpdatePackage}
                  className="w-full py-2.5 px-4 rounded-lg border border-stone-950 dark:border-white text-stone-950 dark:text-white text-xs font-semibold hover:bg-stone-950 hover:text-white dark:hover:bg-white dark:hover:text-stone-950 transition disabled:opacity-50 cursor-pointer"
                >
                  {isPackaging ? 'Packaging...' : 'Download Update ZIP'}
                </button>
              </div>
            </div>

            {activeProject.finalizationState.lastZipName && onPostSummaryToChat && (
              <div className="p-4 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-medium">
                  Last package: {activeProject.finalizationState.lastZipName}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onPostSummaryToChat(
                      `Ok Master, ${activeProject.name} (v${activeProject.version}) finalized into ${activeProject.finalizationState.lastZipName}.`
                    )
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Report in Chat</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Diagnostics Modal (Shown ONLY when explicitly opened by user) */}
      {isDiagnosticsOpen && activeProject && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[82vh] rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#19202d] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-[#bfd0e6] dark:border-[#2a384d] flex items-center justify-between">
              <div className="text-sm font-bold">
                Diagnostics — {activeProject.name} (v{activeProject.version})
              </div>
              <button
                type="button"
                onClick={() => setIsDiagnosticsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="font-bold mb-2">Checkpoints ({activeProject.checkpoints.length})</div>
                  <div className="space-y-1.5 max-h-44 overflow-auto">
                    {activeProject.checkpoints.map((chk) => (
                      <div key={chk.id} className="p-2.5 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449]">
                        <div className="font-semibold">{chk.taskSummary}</div>
                        <div className="text-[11px] text-stone-500 font-mono tabular-nums mt-0.5">
                          Stage: {chk.stage} · v{chk.version} · {chk.filesCount} files
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-bold mb-2">Execution History ({activeProject.executionHistory.length})</div>
                  <div className="space-y-1.5 max-h-44 overflow-auto">
                    {activeProject.executionHistory.length === 0 ? (
                      <div className="text-stone-500 italic">No executions recorded yet.</div>
                    ) : (
                      activeProject.executionHistory.map((ex) => (
                        <div key={ex.id} className="p-2.5 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449]">
                          <div className="font-semibold">{ex.title}</div>
                          <div className="text-[11px] text-stone-500 font-mono mt-0.5">
                            {ex.taskCategory} · {ex.status}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="font-bold mb-2">Project Files ({activeProject.files.length})</div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 space-y-1 max-h-56 overflow-auto border border-[#d6e1f0] dark:border-[#263449] rounded-lg p-2">
                    {activeProject.files.map((f) => (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => setSelectedDiagnosticFile(f.path)}
                        className={`w-full text-left px-2 py-1.5 rounded font-mono text-[11px] truncate cursor-pointer ${
                          activeDiagnosticFileObj?.path === f.path
                            ? 'bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                            : 'hover:bg-[#eef2f8] dark:hover:bg-[#232d3f]'
                        }`}
                      >
                        {f.path}
                      </button>
                    ))}
                  </div>
                  <pre className="md:col-span-7 p-3 rounded-lg bg-stone-950 text-stone-100 font-mono text-[11px] max-h-56 overflow-auto whitespace-pre-wrap">
                    {activeDiagnosticFileObj?.content || ''}
                  </pre>
                </div>
              </div>

              <div>
                <div className="font-bold mb-1">M2 Master Integration Readiness</div>
                <pre className="p-3 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449] font-mono text-[11px] overflow-auto">
                  {JSON.stringify(
                    {
                      applicationId: activeProject.id,
                      appName: activeProject.name,
                      version: activeProject.version,
                      releaseStatus: activeProject.finalizationState.releaseStatus,
                      lastPackageType: activeProject.finalizationState.lastPackageType || null,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
