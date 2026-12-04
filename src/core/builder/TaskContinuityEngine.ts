/**
 * M2 Intelligence AI — Persistent Task Continuity Engine
 * Tracks full lifecycle task continuity across Chat, CMD, JSON, Code, and File modes:
 * taskId, projectId, lifecycleStage, sourceRef, destinationRef, associatedFiles,
 * changes, executionHistory, pendingActions, completionStatus, recoveryCheckpoint,
 * and dependency-ordered executionPlan steps.
 */

import type { DevIntakeKind } from './DevEnvironmentBus.js';
import type { StructuredTaskPackage } from './M2ChatTaskExtractionEngine.js';
import {
  mapLegacyToLifecycleStage,
  type LifecycleStageId,
} from './LifecycleEngine.js';
import type { StudioStage, UnifiedStudioProject } from './UnifiedStudioEngine.js';

export type TaskCompletionStatus = 'staged' | 'in_progress' | 'paused' | 'blocked' | 'completed';
export type PlanStepStatus = 'pending' | 'completed' | 'blocked';

export interface TaskSourceRef {
  kind: 'chat' | 'manual' | 'cmd' | 'code' | 'json' | 'file';
  chatId?: string;
  chatTitle?: string;
  messageId?: string;
  initiator: 'user' | 'ai';
  createdAt: number;
}

export interface TaskDestinationRef {
  projectId: string | null;
  projectName: string;
  targetStage: StudioStage;
  targetLifecycleStage: LifecycleStageId;
  targetFiles: string[];
}

export interface TaskAssociatedFile {
  path: string;
  role: 'primary' | 'dependency' | 'config';
  versionAtStart?: number;
}

export interface TaskFileChangeRecord {
  path: string;
  changeType: 'created' | 'updated' | 'deleted' | 'pending';
  summary: string;
  timestamp: number;
}

export interface TaskExecutionLogEntry {
  id: string;
  action: string;
  actor: 'user' | 'ai' | 'system';
  status: 'ok' | 'blocked' | 'failed' | 'paused';
  detail: string;
  timestamp: number;
}

export interface TaskPlanStep {
  id: string;
  title: string;
  stage: LifecycleStageId;
  status: PlanStepStatus;
  dependsOn?: string[];
  detail?: string;
}

export interface TaskRecoveryCheckpoint {
  checkpointId?: string;
  stage: StudioStage;
  lifecycleStage: LifecycleStageId;
  snapshotNotes: string;
  savedAt: number;
  draftSnapshot?: {
    activeMode?: 'cmd' | 'json' | 'code' | 'file';
    cmdDraft?: string;
    jsonPath?: string;
    codePath?: string;
  };
}

export interface DevelopmentTaskRecord {
  taskId: string;
  projectId: string | null;
  title: string;
  objective: string;
  executionMode: string;
  payloadKind: DevIntakeKind | 'manual';
  executableInstruction: string;
  lifecycleStage: LifecycleStageId;
  sourceRef: TaskSourceRef;
  destinationRef: TaskDestinationRef;
  associatedFiles: TaskAssociatedFile[];
  changes: TaskFileChangeRecord[];
  executionHistory: TaskExecutionLogEntry[];
  pendingActions: string[];
  executionPlan: TaskPlanStep[];
  completionStatus: TaskCompletionStatus;
  recoveryCheckpoint: TaskRecoveryCheckpoint;
  dedupeFingerprint: string;
  requirements: string[];
  acceptedDecisions: string[];
  createdAt: number;
  updatedAt: number;
}

const TASK_STORAGE_KEY = 'm2_dev_task_continuity_v1';
const MAX_TASKS = 80;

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

export function computeTaskFingerprint(params: {
  projectId: string | null;
  title: string;
  objective: string;
  payloadKind: string;
  targetFiles?: string[];
}): string {
  const norm = [
    params.projectId || 'unassigned',
    params.payloadKind.toLowerCase(),
    params.title.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 80),
    params.objective.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120),
    (params.targetFiles || []).slice().sort().join(','),
  ].join('|');

  let hash = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fp_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function buildDefaultExecutionPlan(params: {
  executionMode?: string;
  payloadKind: string;
  targetStage: StudioStage;
  hasProject: boolean;
  currentLifecycleStage: LifecycleStageId;
}): TaskPlanStep[] {
  const steps: TaskPlanStep[] = [];
  const step1Status: PlanStepStatus = params.hasProject ? 'completed' : 'pending';
  steps.push({
    id: 'step_plan_scope',
    title: 'Bind Project Context & Scope',
    stage: 'PLAN',
    status: step1Status,
    detail: params.hasProject
      ? 'Project selected and existing state preserved.'
      : 'Select or create target project.',
  });

  steps.push({
    id: 'step_develop_apply',
    title:
      params.payloadKind === 'json'
        ? 'Validate & Save JSON Configuration'
        : params.payloadKind === 'code' || params.payloadKind === 'manual'
        ? 'Apply & Save Source Changes'
        : 'Execute Instruction Against Project Files',
    stage: 'DEVELOP',
    status: 'pending',
    dependsOn: ['step_plan_scope'],
  });

  steps.push({
    id: 'step_integrate_sync',
    title: 'Synchronize Module Dependencies & Registry',
    stage: 'INTEGRATE',
    status: 'pending',
    dependsOn: ['step_develop_apply'],
  });

  steps.push({
    id: 'step_test_verify',
    title: 'Run Syntax, Validation & Preview Verification',
    stage: 'TEST',
    status: 'pending',
    dependsOn: ['step_integrate_sync'],
  });

  if (
    params.executionMode === 'DEPLOYMENT' ||
    params.targetStage === 'deploy' ||
    params.currentLifecycleStage === 'DEPLOY' ||
    params.currentLifecycleStage === 'GO_LIVE'
  ) {
    steps.push({
      id: 'step_deploy_probe',
      title: 'Verify Backend Endpoint & HTTPS Deployment',
      stage: 'DEPLOY',
      status: 'pending',
      dependsOn: ['step_test_verify'],
    });
  }

  if (
    params.executionMode === 'FINALIZATION' ||
    params.executionMode === 'VERSION_UPDATE' ||
    params.targetStage === 'finalize'
  ) {
    steps.push({
      id: 'step_package_release',
      title: 'Build Verified Release / Backup Package',
      stage: 'PACKAGE',
      status: 'pending',
      dependsOn: ['step_test_verify'],
    });
  }

  return steps;
}

class TaskContinuityEngineImpl {
  private tasks: Map<string, DevelopmentTaskRecord> = new Map();
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  public reloadFromStorage(): void {
    this.tasks.clear();
    this.load();
    this.notify();
  }

  public resetForTests(): void {
    this.tasks.clear();
    writeStorage(TASK_STORAGE_KEY, JSON.stringify([]));
    this.notify();
  }

  private load(): void {
    try {
      const raw = readStorage(TASK_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const t of parsed) {
          if (t && typeof t.taskId === 'string') {
            this.tasks.set(t.taskId, t as DevelopmentTaskRecord);
          }
        }
      }
    } catch {
      this.tasks.clear();
    }
  }

  private save(notify = true): void {
    const ordered = Array.from(this.tasks.values())
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_TASKS);
    writeStorage(TASK_STORAGE_KEY, JSON.stringify(ordered));
    if (notify) this.notify();
  }

  private notify(): void {
    for (const l of this.listeners) {
      try {
        l();
      } catch {}
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getAllTasks(): DevelopmentTaskRecord[] {
    return Array.from(this.tasks.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public getTasksForProject(projectId: string | null): DevelopmentTaskRecord[] {
    return this.getAllTasks().filter((t) =>
      projectId === null ? t.projectId === null : t.projectId === projectId
    );
  }

  public getTaskById(taskId: string | null | undefined): DevelopmentTaskRecord | null {
    if (!taskId) return null;
    return this.tasks.get(taskId) || null;
  }

  public getActiveTaskForProject(projectId: string | null): DevelopmentTaskRecord | null {
    const list = this.getTasksForProject(projectId);
    return (
      list.find((t) => t.completionStatus === 'in_progress') ||
      list.find((t) => t.completionStatus === 'staged' || t.completionStatus === 'paused') ||
      list[0] ||
      null
    );
  }

  /**
   * Creates or merges a persistent continuity task without duplicating matching active work
   * and without resetting an existing project's current lifecycle stage back to PLAN.
   */
  public createOrMergeFromTaskPackage(params: {
    taskPackage: StructuredTaskPackage;
    project: UnifiedStudioProject | null;
    sourceChatId?: string;
    sourceChatTitle?: string;
    sourceMessageId?: string;
    initiator?: 'user' | 'ai';
    explicitFiles?: string[];
  }): { task: DevelopmentTaskRecord; deduplicated: boolean } {
    const pkg = params.taskPackage;
    const now = Date.now();
    const projectId = params.project?.id ?? pkg.projectId ?? null;
    const targetFiles =
      params.explicitFiles && params.explicitFiles.length > 0
        ? params.explicitFiles
        : pkg.affectedModules || [];

    const fingerprint = computeTaskFingerprint({
      projectId,
      title: pkg.taskTitle,
      objective: pkg.objective,
      payloadKind: pkg.payloadKind,
      targetFiles,
    });

    const existing = Array.from(this.tasks.values()).find(
      (t) =>
        t.dedupeFingerprint === fingerprint &&
        t.completionStatus !== 'completed'
    );

    const detectedStage = params.project
      ? params.project.lifecycle?.currentStage ||
        mapLegacyToLifecycleStage(params.project.currentStage, params.project)
      : 'PLAN';

    const targetLegacyStage: StudioStage =
      pkg.executionMode === 'DEPLOYMENT'
        ? 'deploy'
        : pkg.executionMode === 'FINALIZATION' || pkg.executionMode === 'VERSION_UPDATE'
        ? 'finalize'
        : params.project?.currentStage || 'execute';

    if (existing) {
      const mergedReqs = Array.from(new Set([...existing.requirements, ...(pkg.requirements || [])]));
      const mergedDecisions = Array.from(
        new Set([...existing.acceptedDecisions, ...(pkg.acceptedDecisions || [])])
      );
      const updated: DevelopmentTaskRecord = {
        ...existing,
        objective: pkg.objective || existing.objective,
        executableInstruction: pkg.executableInstruction || existing.executableInstruction,
        requirements: mergedReqs,
        acceptedDecisions: mergedDecisions,
        lifecycleStage: existing.lifecycleStage || detectedStage,
        executionHistory: [
          {
            id: `tlog_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            action: 'Merged incoming Chat context without duplicating task',
            actor: (params.initiator || 'user') as 'user' | 'ai' | 'system',
            status: 'ok' as const,
            detail: `Updated requirements (${mergedReqs.length}) and decisions (${mergedDecisions.length}) while preserving current stage ${existing.lifecycleStage}.`,
            timestamp: now,
          },
          ...existing.executionHistory,
        ].slice(0, 40),
        updatedAt: now,
      };
      this.tasks.set(updated.taskId, updated);
      this.save();
      return { task: updated, deduplicated: true };
    }

    const associatedFiles: TaskAssociatedFile[] = targetFiles.map((p) => {
      const fileObj = params.project?.files.find((f) => f.path === p);
      return {
        path: p,
        role: p.endsWith('.json') ? 'config' : 'primary',
        versionAtStart: fileObj?.version || 1,
      };
    });

    const plan = buildDefaultExecutionPlan({
      executionMode: pkg.executionMode,
      payloadKind: pkg.payloadKind,
      targetStage: targetLegacyStage,
      hasProject: Boolean(params.project),
      currentLifecycleStage: detectedStage,
    });

    const pendingActions = plan
      .filter((s) => s.status !== 'completed')
      .map((s) => s.title);

    const record: DevelopmentTaskRecord = {
      taskId: pkg.taskId || `task_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      projectId,
      title: pkg.taskTitle,
      objective: pkg.objective,
      executionMode: pkg.executionMode,
      payloadKind: pkg.payloadKind,
      executableInstruction: pkg.executableInstruction,
      lifecycleStage: detectedStage,
      sourceRef: {
        kind: params.sourceChatId ? 'chat' : 'manual',
        chatId: params.sourceChatId,
        chatTitle: params.sourceChatTitle,
        messageId: params.sourceMessageId,
        initiator: params.initiator || 'user',
        createdAt: now,
      },
      destinationRef: {
        projectId,
        projectName: params.project?.name || pkg.projectName,
        targetStage: targetLegacyStage,
        targetLifecycleStage: detectedStage,
        targetFiles,
      },
      associatedFiles,
      changes: targetFiles.map((p) => ({
        path: p,
        changeType: 'pending',
        summary: 'Scheduled for execution',
        timestamp: now,
      })),
      executionHistory: [
        {
          id: `tlog_${now.toString(36)}`,
          action: params.sourceChatId ? 'Received from Chat' : 'Created Manually',
          actor: params.initiator || 'user',
          status: 'ok',
          detail: `Attached to ${params.project?.name || 'project queue'} at lifecycle stage ${detectedStage}.`,
          timestamp: now,
        },
      ],
      pendingActions,
      executionPlan: plan,
      completionStatus: 'staged',
      recoveryCheckpoint: {
        checkpointId: params.project?.checkpoints[0]?.id,
        stage: targetLegacyStage,
        lifecycleStage: detectedStage,
        snapshotNotes: `Initialized task "${pkg.taskTitle}" without resetting project progress.`,
        savedAt: now,
      },
      dedupeFingerprint: fingerprint,
      requirements: pkg.requirements || [],
      acceptedDecisions: pkg.acceptedDecisions || [],
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.set(record.taskId, record);
    this.save();
    return { task: record, deduplicated: false };
  }

  /**
   * Promotes manually started workspace edits (CMD / JSON / Code / File work) into a
   * persistent Task Continuity Record so manual work seamlessly continues in the Dev Env.
   */
  public registerManualTask(params: {
    project: UnifiedStudioProject;
    title: string;
    objective: string;
    mode: 'cmd' | 'json' | 'code' | 'file';
    instruction: string;
    associatedFiles: string[];
    draftSnapshot?: TaskRecoveryCheckpoint['draftSnapshot'];
  }): { task: DevelopmentTaskRecord; deduplicated: boolean } {
    const now = Date.now();
    const detectedStage =
      params.project.lifecycle?.currentStage ||
      mapLegacyToLifecycleStage(params.project.currentStage, params.project);

    const fingerprint = computeTaskFingerprint({
      projectId: params.project.id,
      title: params.title,
      objective: params.objective,
      payloadKind: 'manual',
      targetFiles: params.associatedFiles,
    });

    const existing = Array.from(this.tasks.values()).find(
      (t) =>
        t.dedupeFingerprint === fingerprint &&
        t.completionStatus !== 'completed'
    );

    if (existing) {
      const updated: DevelopmentTaskRecord = {
        ...existing,
        executableInstruction: params.instruction || existing.executableInstruction,
        recoveryCheckpoint: {
          ...existing.recoveryCheckpoint,
          savedAt: now,
          draftSnapshot: params.draftSnapshot || existing.recoveryCheckpoint.draftSnapshot,
          snapshotNotes: `Updated manual draft snapshot in ${params.mode.toUpperCase()} mode.`,
        },
        executionHistory: [
          {
            id: `tlog_${now.toString(36)}`,
            action: 'Updated manual task draft',
            actor: 'user' as const,
            status: 'ok' as const,
            detail: `Preserved ${params.mode.toUpperCase()} edits at stage ${detectedStage}.`,
            timestamp: now,
          },
          ...existing.executionHistory,
        ].slice(0, 40),
        updatedAt: now,
      };
      this.tasks.set(updated.taskId, updated);
      this.save();
      return { task: updated, deduplicated: true };
    }

    const plan = buildDefaultExecutionPlan({
      payloadKind: params.mode === 'cmd' ? 'cmd' : params.mode === 'json' ? 'json' : 'manual',
      targetStage: params.project.currentStage || 'execute',
      hasProject: true,
      currentLifecycleStage: detectedStage,
    });

    const task: DevelopmentTaskRecord = {
      taskId: `manual_task_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      projectId: params.project.id,
      title: params.title.trim() || `Manual ${params.mode.toUpperCase()} Task`,
      objective: params.objective.trim() || 'Continue manually initiated work in Development Environment.',
      executionMode: 'FEATURE_IMPLEMENTATION',
      payloadKind: 'manual',
      executableInstruction: params.instruction,
      lifecycleStage: detectedStage,
      sourceRef: {
        kind: params.mode,
        initiator: 'user',
        createdAt: now,
      },
      destinationRef: {
        projectId: params.project.id,
        projectName: params.project.name,
        targetStage: params.project.currentStage || 'execute',
        targetLifecycleStage: detectedStage,
        targetFiles: params.associatedFiles,
      },
      associatedFiles: params.associatedFiles.map((p) => {
        const fileObj = params.project.files.find((f) => f.path === p);
        return {
          path: p,
          role: p.endsWith('.json') ? 'config' : 'primary',
          versionAtStart: fileObj?.version || 1,
        };
      }),
      changes: [],
      executionHistory: [
        {
          id: `tlog_${now.toString(36)}`,
          action: 'Manual Task Captured',
          actor: 'user',
          status: 'ok',
          detail: `Captured ${params.mode.toUpperCase()} state and ${params.associatedFiles.length} file(s) without resetting stage ${detectedStage}.`,
          timestamp: now,
        },
      ],
      pendingActions: plan.filter((s) => s.status !== 'completed').map((s) => s.title),
      executionPlan: plan,
      completionStatus: 'in_progress',
      recoveryCheckpoint: {
        checkpointId: params.project.checkpoints[0]?.id,
        stage: params.project.currentStage || 'execute',
        lifecycleStage: detectedStage,
        snapshotNotes: `Manual task initialized from ${params.mode.toUpperCase()} editor.`,
        savedAt: now,
        draftSnapshot: params.draftSnapshot,
      },
      dedupeFingerprint: fingerprint,
      requirements: [params.objective.trim()].filter(Boolean),
      acceptedDecisions: [],
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.set(task.taskId, task);
    this.save();
    return { task, deduplicated: false };
  }

  public bindUnassignedTasksToProject(project: UnifiedStudioProject): number {
    let boundCount = 0;
    const now = Date.now();
    const detectedStage =
      project.lifecycle?.currentStage ||
      mapLegacyToLifecycleStage(project.currentStage, project);

    for (const [id, task] of this.tasks.entries()) {
      if (task.projectId === null && task.completionStatus !== 'completed') {
        const updatedPlan = task.executionPlan.map((step) =>
          step.id === 'step_plan_scope'
            ? { ...step, status: 'completed' as const, detail: `Bound to ${project.name}.` }
            : step
        );
        const updated: DevelopmentTaskRecord = {
          ...task,
          projectId: project.id,
          lifecycleStage: detectedStage,
          destinationRef: {
            ...task.destinationRef,
            projectId: project.id,
            projectName: project.name,
            targetLifecycleStage: detectedStage,
          },
          executionPlan: updatedPlan,
          pendingActions: updatedPlan.filter((s) => s.status !== 'completed').map((s) => s.title),
          executionHistory: [
            {
              id: `tlog_${now.toString(36)}`,
              action: 'Attached to Project',
              actor: 'system' as const,
              status: 'ok' as const,
              detail: `Linked to ${project.name} (v${project.version}) at stage ${detectedStage}.`,
              timestamp: now,
            },
            ...task.executionHistory,
          ].slice(0, 40),
          updatedAt: now,
        };
        this.tasks.set(id, updated);
        boundCount += 1;
      }
    }
    if (boundCount > 0) this.save();
    return boundCount;
  }

  public recordTaskActivity(
    taskId: string,
    params: {
      action: string;
      actor: 'user' | 'ai' | 'system';
      status: 'ok' | 'blocked' | 'failed' | 'paused';
      detail: string;
      lifecycleStage?: LifecycleStageId;
      fileChanges?: TaskFileChangeRecord[];
      completionStatus?: TaskCompletionStatus;
      checkpoint?: Partial<TaskRecoveryCheckpoint>;
      markStepsCompleted?: string[];
      markStepsBlocked?: { stepId: string; reason: string }[];
    }
  ): DevelopmentTaskRecord | null {
    const existing = this.tasks.get(taskId);
    if (!existing) return null;
    const now = Date.now();

    let nextPlan = existing.executionPlan.map((step) => {
      if (params.markStepsBlocked?.some((b) => b.stepId === step.id)) {
        const b = params.markStepsBlocked.find((x) => x.stepId === step.id)!;
        return { ...step, status: 'blocked' as const, detail: b.reason };
      }
      if (params.markStepsCompleted?.includes(step.id)) {
        // Respect dependency order: do NOT mark completed if a dependency is pending or blocked (and not also completing now)
        const depsUnmet = (step.dependsOn || []).some((depId) => {
          if (params.markStepsCompleted?.includes(depId)) return false;
          const depStep = existing.executionPlan.find((d) => d.id === depId);
          return depStep && depStep.status !== 'completed';
        });
        if (depsUnmet) {
          return {
            ...step,
            status: 'blocked' as const,
            detail: 'Prerequisite dependency step not yet completed.',
          };
        }
        return { ...step, status: 'completed' as const };
      }
      return step;
    });

    const nextAssociated = [...existing.associatedFiles];
    for (const fc of params.fileChanges || []) {
      if (!nextAssociated.some((a) => a.path === fc.path)) {
        nextAssociated.push({
          path: fc.path,
          role: fc.path.endsWith('.json') ? 'config' : 'primary',
        });
      }
    }

    const pendingActions = nextPlan
      .filter((s) => s.status !== 'completed')
      .map((s) => (s.status === 'blocked' ? `[BLOCKED] ${s.title}` : s.title));

    let nextCompletion: TaskCompletionStatus =
      params.completionStatus || existing.completionStatus;
    if (nextCompletion === 'completed' && pendingActions.length > 0) {
      // Evidence-gated anti-false-completion rule: never mark completed when steps remain pending/blocked
      nextCompletion = nextPlan.some((s) => s.status === 'blocked') ? 'blocked' : 'in_progress';
    } else if (!params.completionStatus && nextPlan.some((s) => s.status === 'blocked')) {
      nextCompletion = 'blocked';
    } else if (!params.completionStatus && pendingActions.length === 0) {
      nextCompletion = 'completed';
    }

    const updated: DevelopmentTaskRecord = {
      ...existing,
      lifecycleStage: params.lifecycleStage || existing.lifecycleStage,
      associatedFiles: nextAssociated,
      changes: [...(params.fileChanges || []), ...existing.changes].slice(0, 60),
      executionHistory: [
        {
          id: `tlog_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          action: params.action,
          actor: params.actor,
          status: params.status,
          detail: params.detail,
          timestamp: now,
        },
        ...existing.executionHistory,
      ].slice(0, 40),
      executionPlan: nextPlan,
      pendingActions,
      completionStatus: nextCompletion,
      recoveryCheckpoint: params.checkpoint
        ? {
            ...existing.recoveryCheckpoint,
            ...params.checkpoint,
            savedAt: now,
          }
        : existing.recoveryCheckpoint,
      updatedAt: now,
    };

    this.tasks.set(taskId, updated);
    this.save();
    return updated;
  }

  public pauseTask(
    taskId: string,
    checkpointNotes: string,
    draftSnapshot?: TaskRecoveryCheckpoint['draftSnapshot']
  ): DevelopmentTaskRecord | null {
    return this.recordTaskActivity(taskId, {
      action: 'Task Paused',
      actor: 'user',
      status: 'paused',
      detail: checkpointNotes,
      completionStatus: 'paused',
      checkpoint: {
        snapshotNotes: checkpointNotes,
        draftSnapshot,
      },
    });
  }

  public resumeTask(taskId: string): DevelopmentTaskRecord | null {
    const existing = this.tasks.get(taskId);
    if (!existing) return null;
    return this.recordTaskActivity(taskId, {
      action: 'Task Resumed',
      actor: 'user',
      status: 'ok',
      detail: `Resumed from checkpoint at stage ${existing.lifecycleStage}.`,
      completionStatus: 'in_progress',
    });
  }
}

export const TaskContinuityEngine = new TaskContinuityEngineImpl();
