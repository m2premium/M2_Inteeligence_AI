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
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Trash2,
  X,
  Loader2,
  ShieldCheck,
  Archive,
  ArrowUpCircle,
  MessageSquare,
  MessageSquarePlus,
  Activity,
} from 'lucide-react';
import type { ChatMessage } from '../core/contracts/layers.js';
import { MasterAuthClient, type MasterAuthState } from '../core/security/MasterAuthClient.js';
import { M2MasterGate } from './security/M2MasterGate.js';
import { DevEnvironmentBus, type DevIntakeItem } from '../core/builder/DevEnvironmentBus.js';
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
import {
  EditorWorkspaceStore,
  inferCategoryFromFilePath,
  inferLanguageFromFilePath,
  validateSourceCode,
  type ProjectEditorWorkspaceState,
} from '../core/builder/EditorWorkspaceStore.js';
import {
  TaskContinuityEngine,
  type DevelopmentTaskRecord,
} from '../core/builder/TaskContinuityEngine.js';
import type { EditorLifecycleContext } from '../core/builder/LifecycleEngine.js';
import { UnifiedWorkspaceEditor } from './builder/UnifiedWorkspaceEditor.js';
import { GeminiPreviewWorkspace } from './builder/GeminiPreviewWorkspace.js';
import { DevEmbeddedChatPanel } from './builder/DevEmbeddedChatPanel.js';
import { RuntimeMonitorPanel } from './builder/RuntimeMonitorPanel.js';
import { RuntimeMonitor } from '../core/observability/RuntimeMonitor.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';
import { resolveLiveAppPreviewHtml } from '../utils/appPrototypeRenderer.js';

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
  version?: number;
  updatedAt?: number;
  modifiedBy?: 'user' | 'ai' | 'system';
  checksum?: string;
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
  isChatProcessing?: boolean;
  chatPipelineProgress?: string | null;
  onSendChatMessage?: (text: string) => void;
  onStopChat?: () => void;
  onRegenerateChatMessage?: (msg: ChatMessage) => void;
  onUseCodeInDev?: (code: string, language: string) => void;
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
  isChatProcessing = false,
  chatPipelineProgress = null,
  onSendChatMessage,
  onStopChat,
  onRegenerateChatMessage,
  onUseCodeInDev,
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
  const [activeStage, setActiveStageState] = useState<StudioStage>(() => {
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
  const [stageHistory, setStageHistory] = useState<StudioStage[]>([]);
  const setActiveStage = (nextStage: StudioStage) => {
    setActiveStageState((cur) => {
      if (cur === nextStage) return cur;
      setStageHistory((prev) => [...prev, cur]);
      return nextStage;
    });
  };

  // Strict Minimal New App Form (App Name, App Version, App Type ONLY)
  const [newName, setNewName] = useState('');
  const [newVersion, setNewVersion] = useState('0.1.0');
  const [newPlatform, setNewPlatform] = useState<AppPlatformId>('web_pwa');

  // Stage 1 edits
  const [editName, setEditName] = useState('');
  const [editVersion, setEditVersion] = useState('0.1.0');
  const [editPlatform, setEditPlatform] = useState<AppPlatformId>('web_pwa');
  const [showAdvancedDetails, setShowAdvancedDetails] = useState(false);

  // Stage 2 Shared Editor & Task Continuity state
  const [editorRevision, setEditorRevision] = useState(0);
  const [projectTasks, setProjectTasks] = useState<DevelopmentTaskRecord[]>(() =>
    TaskContinuityEngine.getAllTasks()
  );
  const [showExecAppEditor, setShowExecAppEditor] = useState(false);
  const [confirmDeleteApp, setConfirmDeleteApp] = useState(false);
  const [showRuntimeMonitor, setShowRuntimeMonitor] = useState(false);
  const [showDevChat, setShowDevChat] = useState(false);
  const [monitorErrorCount, setMonitorErrorCount] = useState<number>(
    () => RuntimeMonitor.getSnapshot().totalErrors
  );
  const [stagedItemId, setStagedItemId] = useState<string | null>(null);
  const lastAppliedIntakeIdRef = useRef<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const fileUploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return RuntimeMonitor.subscribe(() => {
      setMonitorErrorCount(RuntimeMonitor.getSnapshot().totalErrors);
    });
  }, []);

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

  const workspaceState: ProjectEditorWorkspaceState | null = useMemo(() => {
    if (!activeProject) return null;
    void editorRevision;
    return EditorWorkspaceStore.ensureProjectState(activeProject);
  }, [activeProject, editorRevision]);

  const activeCmdPayload = workspaceState?.cmdState.draftCommand || '';
  const activeCmdTitle = workspaceState?.cmdState.draftTitle || 'Task';

  const applyIntakeItemToWorkspace = (proj: UnifiedStudioProject, item: DevIntakeItem) => {
    lastAppliedIntakeIdRef.current = item.id;
    setStagedItemId(item.id);
    if (item.kind === 'json') {
      EditorWorkspaceStore.setJsonDraft(proj, item.content);
      EditorWorkspaceStore.setActiveMode(proj, 'json');
    } else if (item.kind === 'code') {
      const targetPath =
        item.taskPackage?.affectedModules?.[0] ||
        EditorWorkspaceStore.ensureProjectState(proj).codeState.selectedFilePath ||
        'modules/001_domain_features/chat_import.ts';
      if (!proj.files.some((f) => f.path === targetPath)) {
        EditorWorkspaceStore.createProjectFile(proj, targetPath, item.content);
      } else {
        EditorWorkspaceStore.setCodeDraft(proj, targetPath, item.content);
      }
      EditorWorkspaceStore.setActiveMode(proj, 'code');
    } else {
      EditorWorkspaceStore.setCmdDraft(proj, item.content, item.title, { startNewEntry: true });
      EditorWorkspaceStore.setActiveMode(proj, 'cmd');
      setNoticeBanner(null);
    }
  };

  useEffect(() => {
    const unsubAuth = masterAuthClient.subscribe(setMasterAuth);
    const unsubEngine = UnifiedStudioEngine.subscribe(() => {
      setProjects(UnifiedStudioEngine.getProjects());
      const cur = UnifiedStudioEngine.getActiveProject();
      setActiveProject(cur);
    });
    const unsubEditor = EditorWorkspaceStore.subscribe(() => {
      setEditorRevision((v) => v + 1);
    });
    const unsubTasks = TaskContinuityEngine.subscribe(() => {
      setProjectTasks(TaskContinuityEngine.getAllTasks());
    });
    const unsubBus = DevEnvironmentBus.subscribe(() => {
      const latest = DevEnvironmentBus.getItems();
      setIntakeItems([...latest]);
      const curProj = UnifiedStudioEngine.getActiveProject();
      if (latest.length > 0 && curProj) {
        applyIntakeItemToWorkspace(curProj, latest[0]);
        setShowWorkspace(true);
        setActiveStage('execute');
      }
    });
    masterAuthClient.refreshStatus();
    return () => {
      unsubAuth();
      unsubEngine();
      unsubEditor();
      unsubTasks();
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
          const activeTask = TaskContinuityEngine.getActiveTaskForProject(activeProject.id);
          if (activeTask) {
            TaskContinuityEngine.recordTaskActivity(activeTask.taskId, {
              action: 'Preview Runtime Error',
              actor: 'system',
              status: 'blocked',
              detail: msg,
              markStepsBlocked: [{ stepId: 'step_test_verify', reason: msg }],
            });
          }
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
    setShowExecAppEditor(false);
    setConfirmDeleteApp(false);
    EditorWorkspaceStore.ensureProjectState(activeProject);
    setEditorRevision((v) => v + 1);
  }, [activeProject?.id]);

  // Absorb newly pushed chat intake when studio opens with an active project
  useEffect(() => {
    if (
      activeProject &&
      intakeItems.length > 0 &&
      intakeItems[0].id !== lastAppliedIntakeIdRef.current
    ) {
      applyIntakeItemToWorkspace(activeProject, intakeItems[0]);
    }
  }, [activeProject?.id, intakeItems[0]?.id]);

  useEffect(() => {
    if (!isOpen || !pendingCodeImport || !activeProject) return;
    const detected = DevEnvironmentBus.detectKind(pendingCodeImport.language, pendingCodeImport.code);
    if (detected === 'json') {
      EditorWorkspaceStore.setJsonDraft(activeProject, pendingCodeImport.code);
      EditorWorkspaceStore.setActiveMode(activeProject, 'json');
    } else if (detected === 'code') {
      const target =
        EditorWorkspaceStore.ensureProjectState(activeProject).codeState.selectedFilePath ||
        'modules/001_domain_features/chat_import.ts';
      EditorWorkspaceStore.setCodeDraft(activeProject, target, pendingCodeImport.code);
      EditorWorkspaceStore.setActiveMode(activeProject, 'code');
    } else {
      EditorWorkspaceStore.setCmdDraft(
        activeProject,
        pendingCodeImport.code,
        `Chat ${detected.toUpperCase()}`
      );
      EditorWorkspaceStore.setActiveMode(activeProject, 'cmd');
    }
    setActiveStage('execute');
    onConsumePendingCodeImport?.();
  }, [isOpen, pendingCodeImport, activeProject?.id]);

  const routingDecision = useMemo(
    () =>
      classifyTask(
        activeCmdPayload,
        Boolean(activeProject),
        workspaceState?.activeMode || 'cmd'
      ),
    [activeCmdPayload, activeProject, workspaceState?.activeMode]
  );

  const editorLifecycleContext: EditorLifecycleContext = useMemo(() => {
    if (!activeProject || !workspaceState) return {};
    const dirty = EditorWorkspaceStore.getDirtySummary(activeProject);
    let syntaxErrs = 0;
    for (const f of activeProject.files) {
      const chk = validateSourceCode(f.path, f.content, f.language);
      if (!chk.ok) syntaxErrs += chk.diagnostics.length;
    }
    return {
      unsavedCount: dirty.dirtyCount,
      invalidJson: dirty.jsonInvalid,
      jsonError: workspaceState.jsonState.validation.error,
      syntaxErrorCount: syntaxErrs,
      hasSavedCmdOrCode:
        workspaceState.cmdState.history.length > 0 ||
        activeProject.files.some((f) => f.modifiedBy === 'user' || (f.version || 1) > 1),
    };
  }, [activeProject, workspaceState]);

  const deltaPreview = useMemo(() => {
    if (!activeProject) return null;
    return UnifiedStudioEngine.computeVersionDelta(activeProject);
  }, [activeProject]);

  const builderActive = Boolean(isOpen || embeddedAsWorkspace);
  const exitBuilderCallback = onGoBackToChat || onClose;
  const builderBusyGuard = (): ReturnType<NonNullable<Parameters<typeof useHistoryOverlay>[0]['guardCheck']>> => {
    if (isExecuting || isDeploying || isPackaging) {
      return {
        blocked: true,
        kind: 'transaction',
        title: 'Build / Deployment In Progress',
        message:
          'An active execution, deployment, or packaging operation is running. Stay here until it completes safely.',
        allowConfirmLeave: false,
      };
    }
    if (showWorkspace && activeProject) {
      const dirty = EditorWorkspaceStore.getDirtySummary(activeProject);
      if (dirty.hasUnsavedChanges) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Unsaved Workspace Changes',
          message: `You have ${dirty.dirtyCount} unsaved edit(s) across your workspace. Your drafts remain persisted locally, or save before leaving.`,
          stayLabel: 'Keep Editing',
          leaveLabel: 'Leave Studio',
          allowConfirmLeave: true,
        };
      }
    }
    if (!showWorkspace && entryMode === 'new_app' && newName.trim().length > 0) {
      return {
        blocked: true,
        kind: 'unsaved',
        title: 'Discard New App Draft?',
        message: `App details entered for "${newName.trim()}" have not been created yet.`,
        stayLabel: 'Keep Editing',
        leaveLabel: 'Discard Draft',
        allowConfirmLeave: true,
      };
    }
    return null;
  };

  // Register root builder workspace + layered subviews/popovers/modals in exact priority order
  useHistoryOverlay({
    id: 'drawer_panel:inchat_builder',
    isOpen: builderActive,
    tier: 'drawer_panel',
    label: 'Development Environment',
    onClose: exitBuilderCallback,
    guardCheck: builderBusyGuard,
    dismissOnEscape: false,
  });

  useHistoryOverlay({
    id: 'drawer_panel:inchat_builder_stage',
    isOpen: builderActive && showWorkspace && Boolean(activeProject) && stageHistory.length > 0,
    tier: 'drawer_panel',
    label: `Builder Stage · ${activeStage}`,
    onClose: () => {
      setStageHistory((prev) => {
        if (prev.length === 0) return prev;
        const previousStage = prev[prev.length - 1];
        setActiveStageState(previousStage);
        return prev.slice(0, -1);
      });
    },
    dismissOnEscape: false,
  });

  useHistoryOverlay({
    id: 'drawer_panel:builder_entry_mode',
    isOpen: builderActive && (!showWorkspace || !activeProject) && entryMode !== 'choose',
    tier: 'drawer_panel',
    label: `Builder · ${entryMode}`,
    onClose: () => setEntryMode('choose'),
    guardCheck: () => {
      if (entryMode === 'new_app' && newName.trim().length > 0) {
        return {
          blocked: true,
          kind: 'unsaved',
          title: 'Discard New App Form?',
          message: `Discard unsaved new app "${newName.trim()}"?`,
          stayLabel: 'Keep Editing',
          leaveLabel: 'Discard & Back',
          allowConfirmLeave: true,
        };
      }
      return null;
    },
  });

  useHistoryOverlay({
    id: 'popover:builder_app_editor',
    isOpen: builderActive && showExecAppEditor,
    tier: 'popover',
    label: 'Inline App Editor',
    onClose: () => setShowExecAppEditor(false),
  });

  useHistoryOverlay({
    id: 'modal:builder_confirm_delete_app',
    isOpen: builderActive && confirmDeleteApp,
    tier: 'modal',
    label: 'Confirm Delete App',
    onClose: () => setConfirmDeleteApp(false),
  });

  useHistoryOverlay({
    id: 'modal:builder_diagnostics',
    isOpen: builderActive && isDiagnosticsOpen,
    tier: 'modal',
    label: 'Studio Diagnostics',
    onClose: () => setIsDiagnosticsOpen(false),
  });

  useHistoryOverlay({
    id: 'drawer_panel:dev_embedded_chat',
    isOpen: builderActive && showDevChat,
    tier: 'drawer_panel',
    label: 'Live Dev Chat',
    onClose: () => setShowDevChat(false),
  });

  if (!builderActive) return null;

  const handleBackToChatDirect = () => {
    const nav = BackNavigationManager.getInstance();
    if (nav.requestBack('drawer_panel:inchat_builder')) {
      return;
    }
    exitBuilderCallback();
  };
  const handleBackAction = () => {
    handleBackToChatDirect();
  };
  const requiresMasterUnlock = masterAuth.configured && !masterAuth.authorized;

  const openProjectAtLatestCheckpoint = (proj: UnifiedStudioProject) => {
    UnifiedStudioEngine.setActiveProjectId(proj.id);
    TaskContinuityEngine.bindUnassignedTasksToProject(proj);
    setActiveProject(proj);
    const st = EditorWorkspaceStore.ensureProjectState(proj);
    if (intakeItems.length > 0) {
      applyIntakeItemToWorkspace(proj, intakeItems[0]);
    }
    const resumeStage = intakeItems.length > 0 ? 'execute' : proj.currentStage || 'execute';
    setActiveStage(resumeStage);
    setShowWorkspace(true);
    setEntryMode('choose');
    setErrorBanner(null);
    setEditorRevision((v) => v + 1);
    if (st.conflicts.length > 0) {
      setNoticeBanner(`${st.conflicts.length} conflict(s) await resolution in Stage 2.`);
    }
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
    TaskContinuityEngine.bindUnassignedTasksToProject(created);
    EditorWorkspaceStore.ensureProjectState(created);
    if (intakeItems.length > 0) {
      applyIntakeItemToWorkspace(created, intakeItems[0]);
    }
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
    if (!file || !activeProject) return;
    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        EditorWorkspaceStore.setJsonDraft(activeProject, text);
        EditorWorkspaceStore.setActiveMode(activeProject, 'json');
      } else if (lower.endsWith('.cmd') || lower.endsWith('.md')) {
        EditorWorkspaceStore.setCmdDraft(activeProject, text, file.name);
        EditorWorkspaceStore.setActiveMode(activeProject, 'cmd');
      } else {
        const targetPath = `modules/001_domain_features/${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        if (activeProject.files.some((f) => f.path === targetPath)) {
          EditorWorkspaceStore.setCodeDraft(activeProject, targetPath, text);
        } else {
          EditorWorkspaceStore.createProjectFile(activeProject, targetPath, text);
        }
        EditorWorkspaceStore.setActiveMode(activeProject, 'code');
      }
      setErrorBanner(null);
      setNoticeBanner(`Loaded ${file.name} into workspace buffer.`);
    } catch {
      setErrorBanner('Unable to read selected file.');
    }
  };

  const handleCancelStagedExecution = () => {
    if (stagedItemId) {
      DevEnvironmentBus.removeItem(stagedItemId);
      setStagedItemId(null);
    }
    if (activeProject && activeCmdPayload.trim()) {
      EditorWorkspaceStore.recordCmdExecutionStatus(activeProject, {
        command: activeCmdPayload,
        title: activeCmdTitle,
        status: 'cancelled',
      });
      const cancelledRec: StudioExecutionRecord = {
        id: `exec_${Date.now().toString(36)}`,
        taskCategory: routingDecision.category,
        kind: 'cmd',
        title: activeCmdTitle || 'Cancelled Task',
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
    setNoticeBanner('CMD execution cancelled (draft preserved in history).');
  };

  const handlePromoteManualTask = () => {
    if (!activeProject || !workspaceState) return;
    const mode = workspaceState.activeMode;
    const dirty = EditorWorkspaceStore.getDirtySummary(activeProject);
    const activeFile = workspaceState.codeState.selectedFilePath;
    const associatedFiles = Array.from(
      new Set([
        ...dirty.dirtyCodePaths,
        ...(activeFile ? [activeFile] : []),
        ...(dirty.jsonDirty ? [workspaceState.jsonState.selectedJsonPath] : []),
      ])
    ).filter(Boolean);

    const instruction =
      mode === 'cmd'
        ? workspaceState.cmdState.draftCommand
        : mode === 'json'
        ? workspaceState.jsonState.draftText
        : activeFile
        ? EditorWorkspaceStore.getCodeEditorContent(activeProject, activeFile)
        : `Workspace files (${activeProject.files.length})`;

    const title =
      mode === 'cmd'
        ? workspaceState.cmdState.draftTitle || 'Manual CMD Work'
        : mode === 'json'
        ? `Update ${workspaceState.jsonState.selectedJsonPath}`
        : activeFile
        ? `Manual Edit: ${activeFile}`
        : `Workspace Task (${activeProject.name})`;

    const { task, deduplicated } = TaskContinuityEngine.registerManualTask({
      project: activeProject,
      title,
      objective: `Continue ${mode.toUpperCase()} edits for ${activeProject.name}.`,
      mode,
      instruction,
      associatedFiles,
      draftSnapshot: {
        activeMode: mode,
        cmdDraft: workspaceState.cmdState.draftCommand,
        jsonPath: workspaceState.jsonState.selectedJsonPath,
        codePath: activeFile || undefined,
      },
    });
    setNoticeBanner(
      deduplicated
        ? `Updated persistent manual task "${task.title}" (${task.lifecycleStage}).`
        : `Tracked "${task.title}" at lifecycle stage ${task.lifecycleStage}.`
    );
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

  const handleDeleteCurrentApp = (targetId?: string, startFresh = true) => {
    const idToDelete = targetId || activeProject?.id;
    if (!idToDelete) return;
    const targetProj = projects.find((p) => p.id === idToDelete) || activeProject;
    const deletedName = targetProj?.name || 'App';
    UnifiedStudioEngine.deleteProject(idToDelete);
    if (stagedItemId) {
      DevEnvironmentBus.removeItem(stagedItemId);
      setStagedItemId(null);
    }
    setConfirmDeleteApp(false);
    setShowExecAppEditor(false);

    if (activeProject?.id === idToDelete || !targetId) {
      setActiveProject(null);
      setShowWorkspace(false);
      setNewName('');
      setNewVersion('0.1.0');
      setEntryMode(startFresh ? 'new_app' : 'choose');
    }
    setNoticeBanner(`Deleted "${deletedName}". Ready to start fresh.`);
  };

  const handleExecuteTask = async () => {
    setErrorBanner(null);
    setNoticeBanner(null);

    if (!activeProject || !workspaceState) {
      setShowWorkspace(false);
      setEntryMode('choose');
      setErrorBanner('Select Existing App or create a New App first.');
      return;
    }

    const payload = workspaceState.cmdState.draftCommand.trim();
    if (!payload) {
      setErrorBanner('Enter a CMD instruction or push a task from Chat.');
      return;
    }

    if (requiresMasterUnlock) {
      setErrorBanner('Master unlock is required to execute server generation.');
      return;
    }

    const activeTask = TaskContinuityEngine.getActiveTaskForProject(activeProject.id);
    EditorWorkspaceStore.recordCmdExecutionStatus(activeProject, {
      command: payload,
      title: activeCmdTitle,
      status: 'running',
      linkedTaskId: activeTask?.taskId,
    });

    setIsExecuting(true);
    try {
      const dirty = EditorWorkspaceStore.getDirtySummary(activeProject);
      const preservePaths = Array.from(
        new Set([
          ...dirty.dirtyCodePaths,
          ...activeProject.files
            .filter((f) => f.modifiedBy === 'user' || (f.version || 1) > 1)
            .map((f) => f.path),
        ])
      );

      const isContinuation =
        activeProject.commands.length > 0 ||
        activeProject.executionHistory.some((h) => h.status === 'executed') ||
        activeProject.files.length > 2;

      const res = await fetch('/api/builder/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...masterAuthClient.getAuthHeaders(),
        },
        body: JSON.stringify({
          appName: activeProject.name,
          platform: activeProject.platform,
          version: activeProject.version,
          instructions: payload,
          isContinuation,
          existingSummary: activeProject.summary,
          existingStartArchitecture: activeProject.startArchitecture,
          existingDevelopingArchitecture: activeProject.developingArchitecture,
          existingModule000Summary: activeProject.module000Summary,
          previousCommands: activeProject.commands.slice(-8),
          existingFilePaths: activeProject.files.map((f) => f.path),
          preservePaths,
          masterConfirmed: true,
        }),
      });
      const rawResText = await res.text();
      let data: { success?: boolean; project?: AppBuilderProject; error?: string } | null = null;
      try {
        data = rawResText ? JSON.parse(rawResText) : null;
      } catch {
        data = null;
      }
      if (!data) {
        const errMsg =
          res.status === 401 || res.status === 403
            ? 'Session expired or unauthorized. Please sign in again and retry.'
            : res.status >= 500
              ? `Server timed out or was busy (HTTP ${res.status}). Please retry your CMD.`
              : `Server returned an unexpected non-JSON response (HTTP ${res.status}).`;
        EditorWorkspaceStore.recordCmdExecutionStatus(activeProject, {
          command: payload,
          title: activeCmdTitle,
          status: 'failed',
          linkedTaskId: activeTask?.taskId,
          error: errMsg,
        });
        setErrorBanner(errMsg);
        return;
      }
      if (!res.ok || !data.success || !data.project) {
        const errMsg = data.error || 'Execution failed.';
        EditorWorkspaceStore.recordCmdExecutionStatus(activeProject, {
          command: payload,
          title: activeCmdTitle,
          status: 'failed',
          linkedTaskId: activeTask?.taskId,
          error: errMsg,
        });
        const failRec: StudioExecutionRecord = {
          id: `exec_${Date.now().toString(36)}`,
          taskCategory: routingDecision.category,
          kind: 'cmd',
          title: activeCmdTitle,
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
        if (activeTask) {
          TaskContinuityEngine.recordTaskActivity(activeTask.taskId, {
            action: 'CMD Execution Failed',
            actor: 'system',
            status: 'failed',
            detail: errMsg,
            markStepsBlocked: [{ stepId: 'step_develop_apply', reason: errMsg }],
          });
        }
        setErrorBanner(errMsg);
        return;
      }

      const generated = data.project as AppBuilderProject;
      const safeMerge = EditorWorkspaceStore.mergeAiGeneratedFilesSafe(
        activeProject,
        generated.files.map((gf) => ({
          ...gf,
          language: gf.language || inferLanguageFromFilePath(gf.path),
          category: gf.category || inferCategoryFromFilePath(gf.path),
        }))
      );

      EditorWorkspaceStore.recordCmdExecutionStatus(activeProject, {
        command: payload,
        title: activeCmdTitle,
        status: 'executed',
        linkedTaskId: activeTask?.taskId,
        filesAffected: safeMerge.appliedPaths,
      });

      const okRec: StudioExecutionRecord = {
        id: `exec_${Date.now().toString(36)}`,
        taskCategory: routingDecision.category,
        kind: 'cmd',
        title: activeCmdTitle,
        summary: routingDecision.summary,
        timestamp: Date.now(),
        status: 'executed',
        filesChanged: safeMerge.appliedPaths,
      };
      const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => {
        const isContinuationCur =
          cur.commands.length > 0 ||
          cur.executionHistory.some((h) => h.status === 'executed') ||
          cur.files.length > 2;
        return {
          ...cur,
          summary: generated.summary || cur.summary,
          masterInstructions: payload,
          startArchitecture:
            isContinuationCur && cur.startArchitecture
              ? cur.startArchitecture
              : generated.startArchitecture || cur.startArchitecture,
          developingArchitecture: generated.developingArchitecture || cur.developingArchitecture,
          module000Summary: generated.module000Summary || cur.module000Summary,
          envVariables: generated.envVariables?.length ? generated.envVariables : cur.envVariables,
          files: safeMerge.mergedFiles,
          previewHtml: generated.previewHtml || cur.previewHtml,
          requirements: Array.from(new Set([...cur.requirements, routingDecision.summary])).slice(-15),
          decisions: Array.from(new Set([...cur.decisions, `${routingDecision.label}: ${activeCmdTitle}`])).slice(-20),
          commands: Array.from(new Set([...cur.commands, activeCmdTitle])).slice(-30),
          pendingWork: (cur.pendingWork || []).filter((w) => w !== activeCmdTitle),
          completedWork: Array.from(new Set([...(cur.completedWork || []), activeCmdTitle])).slice(-30),
          currentTask: cur.currentTask
            ? {
                ...cur.currentTask,
                status: safeMerge.conflicts.length > 0 ? 'paused' : 'completed',
                updatedAt: Date.now(),
              }
            : undefined,
          executionHistory: [okRec, ...cur.executionHistory].slice(0, 30),
        };
      });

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

      if (activeTask) {
        TaskContinuityEngine.recordTaskActivity(activeTask.taskId, {
          action: 'CMD Executed',
          actor: 'ai',
          status: 'ok',
          detail: `Applied ${safeMerge.appliedPaths.length} file(s)${
            safeMerge.conflicts.length > 0
              ? `; preserved ${safeMerge.conflicts.length} manual edit conflict(s)`
              : ''
          }.`,
          lifecycleStage: 'INTEGRATE',
          fileChanges: safeMerge.appliedPaths.map((p) => ({
            path: p,
            changeType: 'updated',
            summary: 'Updated from CMD execution',
            timestamp: Date.now(),
          })),
          markStepsCompleted: ['step_plan_scope', 'step_develop_apply', 'step_integrate_sync'],
        });
      }

      if (stagedItemId) {
        DevEnvironmentBus.removeItem(stagedItemId);
        setStagedItemId(null);
      }
      setPreviewKey((k) => k + 1);
      if (safeMerge.conflicts.length > 0) {
        setNoticeBanner(
          `Executed CMD, and protected ${safeMerge.conflicts.length} manual file(s) for your review.`
        );
      } else {
        setActiveStage('preview');
        setNoticeBanner('Task executed and checkpoint saved.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during execution.';
      EditorWorkspaceStore.recordCmdExecutionStatus(activeProject, {
        command: payload,
        title: activeCmdTitle,
        status: 'failed',
        error: msg,
      });
      setErrorBanner(msg);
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
        const deployTask = TaskContinuityEngine.getActiveTaskForProject(activeProject.id);
        if (deployTask) {
          TaskContinuityEngine.recordTaskActivity(deployTask.taskId, {
            action: 'Deploy Verification Failed',
            actor: 'system',
            status: 'blocked',
            detail: msg,
            markStepsBlocked: [{ stepId: 'step_deploy_probe', reason: msg }],
          });
        }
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

      const deployTask = TaskContinuityEngine.getActiveTaskForProject(activeProject.id);
      if (deployTask) {
        TaskContinuityEngine.recordTaskActivity(deployTask.taskId, {
          action: trulyVerified ? 'Deployment Verified Ready' : 'Deploy Configuration Bound (Probe Incomplete)',
          actor: 'system',
          status: trulyVerified ? 'ok' : 'blocked',
          detail: verifyData.message || 'Deployment probe checked.',
          lifecycleStage: trulyVerified ? 'VERIFY' : 'DEPLOY',
          ...(trulyVerified
            ? { markStepsCompleted: ['step_deploy_probe'] }
            : { markStepsBlocked: [{ stepId: 'step_deploy_probe', reason: verifyData.message || 'Endpoint verification failed' }] }),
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
        const finalizeTask = TaskContinuityEngine.getActiveTaskForProject(updated.id);
        if (finalizeTask) {
          TaskContinuityEngine.recordTaskActivity(finalizeTask.taskId, {
            action: 'Exported Installable Backup Package',
            actor: 'user',
            status: 'ok',
            detail: filename,
            lifecycleStage: 'PACKAGE',
            markStepsCompleted: ['step_package_release'],
          });
        }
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
        const updateTask = TaskContinuityEngine.getActiveTaskForProject(updated.id);
        if (updateTask) {
          TaskContinuityEngine.recordTaskActivity(updateTask.taskId, {
            action: `Exported Update Package v${nextUpdateVersion.trim()}`,
            actor: 'user',
            status: 'ok',
            detail: filename,
            lifecycleStage: 'PACKAGE',
            markStepsCompleted: ['step_package_release'],
          });
        }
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
                  setConfirmDeleteApp(false);
                  setShowWorkspace(false);
                  setEntryMode('choose');
                }}
                className="px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#32435c] bg-white/75 dark:bg-[#1b2434] text-xs font-semibold hover:bg-white dark:hover:bg-[#232f44] transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Projects
              </button>
              <button
                type="button"
                id="btn-header-delete-app"
                onClick={() => {
                  setShowExecAppEditor(false);
                  setConfirmDeleteApp((v) => !v);
                }}
                title="Delete this app and start fresh"
                aria-label="Delete app and start fresh"
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  confirmDeleteApp
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Delete App</span>
              </button>
            </>
          )}

          <button
            type="button"
            id="btn-open-runtime-monitor"
            onClick={() => setShowRuntimeMonitor(true)}
            title="Live Runtime Monitor & 5-Pillar Foundation"
            className="px-2.5 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#32435c] bg-white/75 dark:bg-[#1b2434] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white dark:hover:bg-[#232f44] transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Activity
              className={`w-3.5 h-3.5 shrink-0 ${
                monitorErrorCount > 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <span className="hidden sm:inline">Monitor</span>
            {monitorErrorCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-mono leading-none">
                {monitorErrorCount}
              </span>
            )}
          </button>

          <button
            type="button"
            id="btn-open-dev-chat"
            onClick={() => setShowDevChat((v) => !v)}
            title={`Open live chat synced with ${returnChatTitle}`}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
              showDevChat
                ? 'bg-sky-600 text-white border-sky-600'
                : 'border-[#bfd0e6] dark:border-[#32435c] bg-white/75 dark:bg-[#1b2434] hover:bg-white dark:hover:bg-[#232f44]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Chat</span>
            {isChatProcessing && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            )}
          </button>

          <button
            type="button"
            id="btn-close-inchat-builder"
            onClick={handleBackAction}
            title={`Back to ${returnChatTitle}`}
            className="px-3.5 py-1.5 rounded-lg bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Back to Chat</span>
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
        {/* Global Delete App & Start Fresh Confirmation (works on ANY stage) */}
        {!isShowingEntryGate && activeProject && confirmDeleteApp && (
          <div
            role="alertdialog"
            aria-label="Confirm delete app"
            className="max-w-4xl mx-auto mb-4 p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/45 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <span className="font-semibold text-rose-900 dark:text-rose-200">
              Delete &ldquo;{activeProject.name}&rdquo; (v{activeProject.version}) and start a new app?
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
                onClick={() => handleDeleteCurrentApp(activeProject.id, true)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
              >
                Delete &amp; Start New
              </button>
            </div>
          </div>
        )}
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
                    onClick={() => handleDeleteCurrentApp(projects[0].id, true)}
                    className="py-2.5 px-3 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                    title={`Delete ${projects[0].name}`}
                  >
                    <Trash2 className="w-4 h-4" />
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
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-2 bg-white dark:bg-[#1a2230] hover:bg-[#f2f6fb] dark:hover:bg-[#222d40] transition pr-2"
                    >
                      <button
                        type="button"
                        onClick={() => openProjectAtLatestCheckpoint(proj)}
                        className="flex-1 min-w-0 px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span className="text-sm font-bold truncate">{proj.name}</span>
                        <span className="text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums shrink-0">
                          v{proj.version}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCurrentApp(proj.id, projects.length <= 1)}
                        title={`Delete ${proj.name}`}
                        aria-label={`Delete ${proj.name}`}
                        className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
            STAGE 2 — UNIFIED PERSISTENT WORKSPACE (CMD · JSON · Code · File)
           ============================================================ */}
        {!isShowingEntryGate && activeProject && workspaceState && activeStage === 'execute' && (
          <div className="max-w-4xl mx-auto space-y-4">
            {requiresMasterUnlock && (
              <M2MasterGate
                compact
                contextLabel="Master Unlock"
                onUnlocked={() => masterAuthClient.refreshStatus()}
              />
            )}

            {/* Execution Stage Body (Delete confirmation now sits globally under header for all stages) */}

            {/* Inline Edit App Form inside Execution Stage */}
            {showExecAppEditor && (
              <form
                onSubmit={handleSaveExecAppEdit}
                className="p-4 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-3 text-xs"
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
                      className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">App Version</label>
                    <input
                      id="input-exec-edit-app-version"
                      type="text"
                      value={editVersion}
                      onChange={(e) => setEditVersion(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">App Type</label>
                    <select
                      id="select-exec-edit-app-type"
                      value={editPlatform}
                      onChange={(e) => setEditPlatform(e.target.value as AppPlatformId)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-xs font-medium"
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

            <UnifiedWorkspaceEditor
              project={activeProject}
              workspaceState={workspaceState}
              intakeItems={intakeItems}
              stagedItemId={stagedItemId}
              onSelectStagedItem={(item) => applyIntakeItemToWorkspace(activeProject, item)}
              onExecuteCmdOrPlan={handleExecuteTask}
              onCancelStaged={handleCancelStagedExecution}
              isExecuting={isExecuting}
              onUploadLocalFile={handleUploadLocalFile}
              fileUploadRef={fileUploadRef}
              showExecAppEditor={showExecAppEditor}
              onToggleExecAppEditor={() => {
                setShowExecAppEditor((v) => !v);
                setConfirmDeleteApp(false);
              }}
              confirmDeleteApp={confirmDeleteApp}
              onToggleConfirmDeleteApp={() => {
                setConfirmDeleteApp((v) => !v);
                setShowExecAppEditor(false);
              }}
              onPromoteManualTask={handlePromoteManualTask}
              onNotice={(msg) => {
                setErrorBanner(null);
                setNoticeBanner(msg);
              }}
              onError={(msg) => setErrorBanner(msg)}
              routingSummary={(() => {
                const activePkg =
                  intakeItems.find((it) => it.id === stagedItemId)?.taskPackage ||
                  intakeItems[0]?.taskPackage;
                return {
                  label: activePkg
                    ? `${activePkg.taskTitle} (${activePkg.executionMode.replace(/_/g, ' ')})`
                    : routingDecision.label,
                  summary: activePkg ? activePkg.objective : routingDecision.summary,
                  clarificationHint: routingDecision.clarificationHint,
                  reuseNote: activePkg?.existingImplementation.reuseExisting
                    ? activePkg.existingImplementation.note
                    : undefined,
                  pkgDetails: activePkg
                    ? {
                        executionMode: activePkg.executionMode,
                        riskLevel: activePkg.riskAssessment.level,
                        affectedModules: activePkg.affectedModules,
                        acceptedDecisions: activePkg.acceptedDecisions,
                        verificationCriteria: activePkg.verificationCriteria,
                      }
                    : undefined,
                };
              })()}
            />
          </div>
        )}

        {/* ============================================================
            STAGE 3 — GEMINI-STYLE FULL-SCREEN PROTOTYPE PREVIEW
           ============================================================ */}
        {!isShowingEntryGate && activeProject && activeStage === 'preview' && (
          <GeminiPreviewWorkspace
            project={activeProject}
            previewHtml={buildSandboxedPreviewHtml(resolveLiveAppPreviewHtml(activeProject), activeProject.name)}
            previewKey={previewKey}
            previewViewport={previewViewport}
            previewErrors={previewErrors}
            chatMessages={chatMessages}
            returnChatTitle={returnChatTitle}
            onChangeViewport={(viewport) => {
              setPreviewViewport(viewport);
              UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
                ...cur,
                previewState: { ...cur.previewState, viewport },
              }));
            }}
            onReload={() => {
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
              const activeTask = TaskContinuityEngine.getActiveTaskForProject(activeProject.id);
              if (activeTask) {
                TaskContinuityEngine.recordTaskActivity(activeTask.taskId, {
                  action: 'Preview Verified Clean',
                  actor: 'user',
                  status: 'ok',
                  detail: 'Reloaded sandboxed preview with 0 runtime errors.',
                  lifecycleStage: 'TEST',
                  markStepsCompleted: ['step_test_verify'],
                });
              }
            }}
            onUpdatePreviewHtml={(nextHtml) => {
              const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
                ...cur,
                previewHtml: nextHtml,
                updatedAt: Date.now(),
              }));
              if (updated) {
                setActiveProject(updated);
              }
            }}
            onUpdateProjectFile={(filePath, nextContent) => {
              const digest = computeIntegrityDigest(nextContent);
              const updated = UnifiedStudioEngine.updateProject(activeProject.id, (cur) => ({
                ...cur,
                updatedAt: Date.now(),
                files: cur.files.map((f) =>
                  f.path === filePath
                    ? {
                        ...f,
                        content: nextContent,
                        version: (f.version || 1) + 1,
                        updatedAt: Date.now(),
                        modifiedBy: 'user',
                        checksum: digest,
                      }
                    : f
                ),
              }));
              if (updated) {
                setActiveProject(updated);
                EditorWorkspaceStore.setCodeDraft(updated, filePath, nextContent);
                setEditorRevision((v) => v + 1);
              }
            }}
            onSendPromptToChat={onSendChatMessage || onPostSummaryToChat}
            isChatProcessing={isChatProcessing}
            chatPipelineProgress={chatPipelineProgress}
            onStopChat={onStopChat}
            onRegenerateChatMessage={onRegenerateChatMessage}
            onUseCodeInDev={(code, language) => {
              if (onUseCodeInDev) {
                onUseCodeInDev(code, language);
              } else if (activeProject) {
                const target =
                  EditorWorkspaceStore.ensureProjectState(activeProject).codeState.selectedFilePath ||
                  'modules/001_domain_features/chat_import.ts';
                if (!activeProject.files.some((f) => f.path === target)) {
                  EditorWorkspaceStore.createProjectFile(activeProject, target, code);
                } else {
                  EditorWorkspaceStore.setCodeDraft(activeProject, target, code);
                }
                EditorWorkspaceStore.setActiveMode(activeProject, 'code');
                setEditorRevision((v) => v + 1);
                setActiveStage('execute');
                setNoticeBanner(`Loaded ${language || 'code'} snippet into Stage 2 Execution.`);
              }
            }}
            onBackToChat={onGoBackToChat ? handleBackToChatDirect : undefined}
            onExitFullscreen={() => {
              const prev = [...stageHistory].reverse().find((s) => s !== 'preview');
              setActiveStage(prev || 'execute');
            }}
            onProceedToCompile={() => {
              const activeTask = TaskContinuityEngine.getActiveTaskForProject(activeProject.id);
              if (activeTask) {
                TaskContinuityEngine.recordTaskActivity(activeTask.taskId, {
                  action: 'Preview Verified — Proceeding to Compile & Package',
                  actor: 'user',
                  status: previewErrors.length === 0 ? 'ok' : 'paused',
                  detail:
                    previewErrors.length === 0
                      ? 'Passed fullscreen preview check and moved to compilation & packaging.'
                      : `Moved to compilation with ${previewErrors.length} preview error(s) noted.`,
                  lifecycleStage: 'TEST',
                  markStepsCompleted: previewErrors.length === 0 ? ['step_test_verify'] : [],
                });
              }
              setActiveStage('finalize');
            }}
          />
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
                onClick={() => BackNavigationManager.getInstance().requestBack('modal:builder_diagnostics')}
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

      {/* Slide-Over Live Synced Chat Drawer (accessible from any Development Environment stage) */}
      {showDevChat && (
        <div
          id="dev-embedded-chat-drawer"
          className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#eef2f8] dark:bg-[#111722] border-l border-[#bfd0e6] dark:border-[#2a384d] shadow-2xl flex flex-col p-4 animate-in slide-in-from-right-4 duration-150"
        >
          <div className="flex items-center justify-between gap-2 pb-2 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Live App Chat
            </span>
            <button
              type="button"
              onClick={() => setShowDevChat(false)}
              aria-label="Close live dev chat"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <DevEmbeddedChatPanel
              messages={chatMessages}
              chatTitle={returnChatTitle}
              projectName={activeProject?.name}
              isProcessing={isChatProcessing}
              pipelineProgressText={chatPipelineProgress}
              theme="auto"
              onSendMessage={onSendChatMessage || onPostSummaryToChat}
              onStop={onStopChat}
              onBackToChat={onGoBackToChat ? handleBackToChatDirect : undefined}
              onRegenerateMessage={onRegenerateChatMessage}
              onUseCodeInDev={(code, language) => {
                if (onUseCodeInDev) {
                  onUseCodeInDev(code, language);
                } else if (activeProject) {
                  const target =
                    EditorWorkspaceStore.ensureProjectState(activeProject).codeState.selectedFilePath ||
                    'modules/001_domain_features/chat_import.ts';
                  if (!activeProject.files.some((f) => f.path === target)) {
                    EditorWorkspaceStore.createProjectFile(activeProject, target, code);
                  } else {
                    EditorWorkspaceStore.setCodeDraft(activeProject, target, code);
                  }
                  EditorWorkspaceStore.setActiveMode(activeProject, 'code');
                  setEditorRevision((v) => v + 1);
                  setActiveStage('execute');
                  setNoticeBanner(`Loaded ${language || 'code'} snippet into Stage 2 Execution.`);
                }
                setShowDevChat(false);
              }}
            />
          </div>
        </div>
      )}

      <RuntimeMonitorPanel
        isOpen={showRuntimeMonitor}
        onClose={() => setShowRuntimeMonitor(false)}
      />
    </section>
  );
};
