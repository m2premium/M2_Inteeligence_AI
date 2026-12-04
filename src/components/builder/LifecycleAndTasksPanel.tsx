/**
 * M2 Intelligence AI — 14-Stage Development Lifecycle & Persistent Task Continuity Panel
 * Reuses LifecycleEngine, TaskContinuityEngine, and UnifiedStudioEngine without duplication.
 */

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Circle,
  PauseCircle,
  PlayCircle,
  ChevronDown,
  ChevronRight,
  Layers,
  ListChecks,
  MessageSquarePlus,
} from 'lucide-react';
import {
  LIFECYCLE_STAGES,
  attemptCompleteLifecycleStage,
  evaluateProjectLifecycle,
  mapLifecycleToLegacyStage,
  type EditorLifecycleContext,
  type LifecycleStageId,
} from '../../core/builder/LifecycleEngine.js';
import {
  TaskContinuityEngine,
  type DevelopmentTaskRecord,
} from '../../core/builder/TaskContinuityEngine.js';
import {
  UnifiedStudioEngine,
  type StudioStage,
  type UnifiedStudioProject,
} from '../../core/builder/UnifiedStudioEngine.js';

export interface LifecycleAndTasksPanelProps {
  project: UnifiedStudioProject;
  tasks: DevelopmentTaskRecord[];
  editorLifecycleContext: EditorLifecycleContext;
  onSelectStudioStage: (stage: StudioStage) => void;
  onSyncTaskToChat?: (summaryText: string) => void;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

export const LifecycleAndTasksPanel: React.FC<LifecycleAndTasksPanelProps> = ({
  project,
  tasks,
  editorLifecycleContext,
  onSelectStudioStage,
  onSyncTaskToChat,
  onNotice,
  onError,
}) => {
  const [selectedInspectStage, setSelectedInspectStage] = useState<LifecycleStageId | null>(null);
  const [tasksExpanded, setTasksExpanded] = useState(false);

  const lifecycle = useMemo(
    () => evaluateProjectLifecycle(project, editorLifecycleContext),
    [project, editorLifecycleContext]
  );

  const inspectedStageId = selectedInspectStage || lifecycle.currentStage;
  const inspectedRecord = lifecycle.stages[inspectedStageId];
  const completedStagesCount = useMemo(
    () => LIFECYCLE_STAGES.filter((s) => lifecycle.stages[s.id].status === 'completed').length,
    [lifecycle]
  );

  const activeTask =
    tasks.find((t) => t.completionStatus === 'in_progress') ||
    tasks.find((t) => t.completionStatus === 'staged' || t.completionStatus === 'paused') ||
    tasks[0] ||
    null;

  const handleStageSelect = (stageId: LifecycleStageId) => {
    setSelectedInspectStage((prev) => (prev === stageId ? null : stageId));
    onSelectStudioStage(mapLifecycleToLegacyStage(stageId));
  };

  const handleCompleteInspectedStage = () => {
    const attempt = attemptCompleteLifecycleStage(
      project,
      inspectedStageId,
      'user',
      editorLifecycleContext
    );
    if (!attempt.ok) {
      onError(attempt.error || `Stage ${inspectedStageId} has unmet requirements.`);
      return;
    }
    UnifiedStudioEngine.updateProject(project.id, (cur) => ({
      ...cur,
      lifecycle: attempt.lifecycle,
    }));
    UnifiedStudioEngine.recordCheckpoint(project.id, {
      stage: mapLifecycleToLegacyStage(inspectedStageId),
      taskSummary: `Verified & Completed Stage ${inspectedStageId}`,
      version: project.version,
      filesCount: project.files.length,
      verified: true,
      nextRecommendedStep: `Continue at ${attempt.lifecycle.currentStage}.`,
    });
    if (activeTask) {
      TaskContinuityEngine.recordTaskActivity(activeTask.taskId, {
        action: `Stage ${inspectedStageId} Verified`,
        actor: 'user',
        status: 'ok',
        detail: `Evidence verified at ${inspectedStageId}; advanced to ${attempt.lifecycle.currentStage}.`,
        lifecycleStage: attempt.lifecycle.currentStage,
      });
    }
    onNotice(`Stage ${inspectedStageId} verified and marked complete.`);
  };

  return (
    <div className="space-y-2.5">
      {/* Compact 14-Stage Development Lifecycle Strip */}
      <div className="p-3 rounded-xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#1a2230] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-white">
            <Layers className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
            <span>
              Lifecycle ({completedStagesCount}/14 Complete · Active: {lifecycle.currentStage})
            </span>
          </div>
          <div className="flex items-center gap-2">
            {tasks.length > 0 && (
              <button
                type="button"
                id="btn-toggle-tasks-continuity"
                onClick={() => setTasksExpanded((v) => !v)}
                className="px-2.5 py-1 rounded-lg border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f7f9fc] dark:bg-[#111722] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ListChecks className="w-3.5 h-3.5" />
                <span>
                  Tasks ({tasks.length}){activeTask ? ` · ${activeTask.completionStatus}` : ''}
                </span>
                {tasksExpanded ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Horizontally Scrollable 14 Stage Chips */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {LIFECYCLE_STAGES.map((stage) => {
            const rec = lifecycle.stages[stage.id];
            const isSelected = inspectedStageId === stage.id;
            const isActive = lifecycle.currentStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                id={`lifecycle-stage-${stage.id}`}
                onClick={() => handleStageSelect(stage.id)}
                title={stage.description}
                className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition cursor-pointer border ${
                  isSelected
                    ? 'border-stone-950 dark:border-white ring-1 ring-stone-950/30 dark:ring-white/30'
                    : 'border-transparent'
                } ${
                  rec.status === 'completed'
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : rec.status === 'blocked'
                    ? 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
                    : rec.status === 'in_progress' || isActive
                    ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                    : 'bg-[#eef2f8] text-stone-600 dark:bg-[#111722] dark:text-stone-400'
                }`}
              >
                {rec.status === 'completed' ? (
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                ) : rec.status === 'blocked' ? (
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                ) : (
                  <Circle className="w-2.5 h-2.5 shrink-0" />
                )}
                <span>
                  {stage.order}.{stage.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Stage Evidence & Gated Completion Box */}
        {selectedInspectStage && inspectedRecord && (
          <div className="p-3 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449] text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold">
                Stage {inspectedRecord.order}: {inspectedRecord.label} —{' '}
                <span className="uppercase">{inspectedRecord.status.replace('_', ' ')}</span>
              </div>
              {inspectedRecord.status !== 'completed' && (
                <button
                  type="button"
                  id="btn-verify-complete-stage"
                  onClick={handleCompleteInspectedStage}
                  className="px-2.5 py-1 rounded bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-[11px] font-semibold cursor-pointer"
                >
                  Verify & Complete Stage
                </button>
              )}
            </div>
            {inspectedRecord.evidence.length > 0 && (
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300 space-y-0.5">
                {inspectedRecord.evidence.map((ev, i) => (
                  <div key={i}>✓ {ev}</div>
                ))}
              </div>
            )}
            {inspectedRecord.missingRequirements.length > 0 && (
              <div className="text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5">
                {inspectedRecord.missingRequirements.map((req, i) => (
                  <div key={i}>• Missing: {req}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Persistent Task Continuity Drawer */}
        {tasksExpanded && activeTask && (
          <div className="p-3 rounded-lg bg-[#f7f9fc] dark:bg-[#111722] border border-[#d6e1f0] dark:border-[#263449] text-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold truncate">
                  {activeTask.title}{' '}
                  <span className="font-mono text-[10px] text-stone-500">({activeTask.taskId})</span>
                </div>
                <div className="text-[11px] text-stone-600 dark:text-stone-400">
                  Source:{' '}
                  {activeTask.sourceRef.chatTitle
                    ? `Chat (${activeTask.sourceRef.chatTitle})`
                    : `Manual (${activeTask.sourceRef.kind.toUpperCase()})`}{' '}
                  · Stage: {activeTask.lifecycleStage} · Status: {activeTask.completionStatus.toUpperCase()}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {activeTask.completionStatus !== 'paused' && activeTask.completionStatus !== 'completed' ? (
                  <button
                    type="button"
                    onClick={() => {
                      TaskContinuityEngine.pauseTask(
                        activeTask.taskId,
                        `Paused manually at ${activeTask.lifecycleStage}.`
                      );
                      onNotice(`Task "${activeTask.title}" paused with recovery checkpoint.`);
                    }}
                    className="px-2.5 py-1 rounded border border-[#bfd0e6] dark:border-[#2a384d] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PauseCircle className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                ) : activeTask.completionStatus === 'paused' ? (
                  <button
                    type="button"
                    onClick={() => {
                      TaskContinuityEngine.resumeTask(activeTask.taskId);
                      onNotice(`Resumed "${activeTask.title}" from ${activeTask.lifecycleStage}.`);
                    }}
                    className="px-2.5 py-1 rounded bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Resume</span>
                  </button>
                ) : null}

                {onSyncTaskToChat && (
                  <button
                    type="button"
                    onClick={() =>
                      onSyncTaskToChat(
                        `Ok Master, task update for ${project.name} (v${project.version}): "${activeTask.title}" is ${activeTask.completionStatus.toUpperCase()} at stage ${activeTask.lifecycleStage}. Pending actions: ${
                          activeTask.pendingActions.length > 0
                            ? activeTask.pendingActions.join(', ')
                            : 'All planned steps verified.'
                        }`
                      )
                    }
                    className="px-2.5 py-1 rounded border border-[#7ca2d6] dark:border-[#3c5980] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3 h-3" />
                    <span>Sync to Chat</span>
                  </button>
                )}
              </div>
            </div>

            {/* Dependency-Ordered Execution Plan */}
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                Execution Plan ({activeTask.executionPlan.filter((s) => s.status === 'completed').length}/
                {activeTask.executionPlan.length})
              </div>
              <div className="space-y-1">
                {activeTask.executionPlan.map((step) => (
                  <div
                    key={step.id}
                    className="px-2.5 py-1.5 rounded bg-white dark:bg-[#1a2230] border border-[#d6e1f0] dark:border-[#263449] flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold">{step.title}</span>
                      {step.detail && (
                        <span className="block text-[10px] text-stone-500 truncate">{step.detail}</span>
                      )}
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase shrink-0 ${
                        step.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : step.status === 'blocked'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      {step.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
