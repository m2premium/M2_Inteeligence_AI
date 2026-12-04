/**
 * M2 Intelligence AI — 14-Stage Evidence-Gated Development Lifecycle Engine
 * Enforces deterministic, checkpointed progression across all 14 stages without
 * resetting completed work or falsely marking unverified stages as completed.
 */

import type { StudioStage, UnifiedStudioProject } from './UnifiedStudioEngine.js';

export type LifecycleStageId =
  | 'PLAN'
  | 'DEVELOP'
  | 'INTEGRATE'
  | 'TEST'
  | 'BUILD'
  | 'PACKAGE'
  | 'BACKEND'
  | 'DATABASE'
  | 'DEPLOY'
  | 'INSTALL'
  | 'VERIFY'
  | 'GO_LIVE'
  | 'MONITOR'
  | 'BACKUP_RECOVER';

export type LifecycleStageStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';

export interface LifecycleStageDefinition {
  id: LifecycleStageId;
  order: number;
  label: string;
  legacyStage: StudioStage;
  description: string;
}

export interface LifecycleStageRecord {
  id: LifecycleStageId;
  order: number;
  label: string;
  legacyStage: StudioStage;
  status: LifecycleStageStatus;
  evidence: string[];
  missingRequirements: string[];
  updatedAt?: number;
  completedAt?: number;
  completedBy?: 'user' | 'system' | 'ai';
  checkpointId?: string;
}

export interface LifecycleState {
  currentStage: LifecycleStageId;
  stages: Record<LifecycleStageId, LifecycleStageRecord>;
  lastEvaluatedAt: number;
}

export interface EditorLifecycleContext {
  unsavedCount?: number;
  invalidJson?: boolean;
  jsonError?: string;
  syntaxErrorCount?: number;
  syntaxErrorsSummary?: string[];
  hasSavedCmdOrCode?: boolean;
}

export const LIFECYCLE_STAGES: ReadonlyArray<LifecycleStageDefinition> = [
  { id: 'PLAN', order: 1, label: 'PLAN', legacyStage: 'details', description: 'Define app details, scope, requirements & decisions.' },
  { id: 'DEVELOP', order: 2, label: 'DEVELOP', legacyStage: 'execute', description: 'Write & save real project files, CMD, JSON, and source code.' },
  { id: 'INTEGRATE', order: 3, label: 'INTEGRATE', legacyStage: 'execute', description: 'Wire Chat tasks, environment keys, and cross-module state.' },
  { id: 'TEST', order: 4, label: 'TEST', legacyStage: 'preview', description: 'Run syntax, JSON, and preview runtime verification checks.' },
  { id: 'BUILD', order: 5, label: 'BUILD', legacyStage: 'preview', description: 'Verify entry HTML, Module 000, and runnable app scaffold.' },
  { id: 'PACKAGE', order: 6, label: 'PACKAGE', legacyStage: 'finalize', description: 'Assemble release / delta package manifest and integrity hash.' },
  { id: 'BACKEND', order: 7, label: 'BACKEND', legacyStage: 'deploy', description: 'Configure and validate backend API base URL & auth header.' },
  { id: 'DATABASE', order: 8, label: 'DATABASE', legacyStage: 'deploy', description: 'Verify persistent storage / schema configuration files.' },
  { id: 'DEPLOY', order: 9, label: 'DEPLOY', legacyStage: 'deploy', description: 'Confirm HTTPS domain & deployment connection manifest.' },
  { id: 'INSTALL', order: 10, label: 'INSTALL', legacyStage: 'finalize', description: 'Verify device install manifest & installable instructions.' },
  { id: 'VERIFY', order: 11, label: 'VERIFY', legacyStage: 'preview', description: 'Confirm end-to-end diagnostics & runtime error-free check.' },
  { id: 'GO_LIVE', order: 12, label: 'GO LIVE', legacyStage: 'deploy', description: 'Live server endpoint probe & HTTPS readiness confirmed.' },
  { id: 'MONITOR', order: 13, label: 'MONITOR', legacyStage: 'deploy', description: 'Track preview diagnostics, execution logs, and errors.' },
  { id: 'BACKUP_RECOVER', order: 14, label: 'BACKUP/RECOVER', legacyStage: 'finalize', description: 'Maintain version snapshots, checkpoints, and rollback archive.' },
];

export function mapLifecycleToLegacyStage(stageId: LifecycleStageId): StudioStage {
  const def = LIFECYCLE_STAGES.find((s) => s.id === stageId);
  return def ? def.legacyStage : 'execute';
}

export function mapLegacyToLifecycleStage(
  legacyStage: StudioStage,
  project?: Pick<UnifiedStudioProject, 'lifecycle' | 'deployState' | 'finalizationState' | 'files'> | null
): LifecycleStageId {
  if (project?.lifecycle?.currentStage) {
    const curDef = LIFECYCLE_STAGES.find((s) => s.id === project.lifecycle!.currentStage);
    if (curDef && curDef.legacyStage === legacyStage) {
      return curDef.id;
    }
  }
  switch (legacyStage) {
    case 'details':
      return 'PLAN';
    case 'execute':
      return 'DEVELOP';
    case 'preview':
      return 'TEST';
    case 'deploy':
      return project?.deployState?.status === 'verified_ready' ? 'GO_LIVE' : 'DEPLOY';
    case 'finalize':
      return project?.finalizationState?.releaseStatus === 'finalized' ? 'BACKUP_RECOVER' : 'PACKAGE';
    default:
      return 'DEVELOP';
  }
}

export function computeStageEvidence(
  project: UnifiedStudioProject,
  stageId: LifecycleStageId,
  editorCtx?: EditorLifecycleContext
): { evidence: string[]; missing: string[]; blocked: boolean } {
  const evidence: string[] = [];
  const missing: string[] = [];
  let blocked = false;

  const files = project.files || [];
  const hasCore000 = files.some((f) => f.category === 'module_000' || f.path.includes('core_000_spec.json'));
  const hasNonCoreCode = files.some(
    (f) => f.category === 'module_feature' || f.category === 'source' || f.path.endsWith('.ts') || f.path.endsWith('.tsx') || f.path.endsWith('.html')
  );
  const hasJsonFiles = files.some((f) => f.path.endsWith('.json'));
  const syntaxErrors = editorCtx?.syntaxErrorCount ?? 0;
  const invalidJson = Boolean(editorCtx?.invalidJson);
  const unsavedCount = editorCtx?.unsavedCount ?? 0;

  if (invalidJson && ['DEVELOP', 'INTEGRATE', 'TEST', 'BUILD'].includes(stageId)) {
    blocked = true;
    missing.push(editorCtx?.jsonError ? `JSON error: ${editorCtx.jsonError}` : 'Invalid JSON in editor.');
  }
  if (syntaxErrors > 0 && ['TEST', 'BUILD', 'VERIFY', 'PACKAGE'].includes(stageId)) {
    blocked = true;
    missing.push(`${syntaxErrors} source validation error(s) detected.`);
  }

  switch (stageId) {
    case 'PLAN': {
      if (project.name.trim()) evidence.push(`Project "${project.name}" v${project.version} defined.`);
      else missing.push('Project name missing.');
      if (hasCore000) evidence.push('Module 000 core spec present.');
      if (project.requirements.length > 0 || project.decisions.length > 0 || Boolean(project.masterInstructions.trim())) {
        evidence.push(`${project.requirements.length} requirement(s), ${project.decisions.length} decision(s) recorded.`);
      } else {
        missing.push('Record at least one requirement, decision, or master instruction.');
      }
      break;
    }

    case 'DEVELOP': {
      if (files.length >= 2) evidence.push(`${files.length} project file(s) in registry.`);
      else missing.push('Create or load project files.');
      if (hasNonCoreCode || project.executionHistory.some((r) => r.status === 'executed') || editorCtx?.hasSavedCmdOrCode) {
        evidence.push('Development edits or executed build artifacts saved.');
      } else {
        missing.push('Save at least one source edit, JSON config, or CMD execution.');
      }
      if (unsavedCount > 0) {
        evidence.push(`${unsavedCount} unsaved draft buffer(s) preserved in editor.`);
      }
      break;
    }

    case 'INTEGRATE': {
      if (hasCore000 && hasJsonFiles) {
        evidence.push('Core foundation & JSON configuration wired.');
      } else {
        missing.push('Missing core foundation or JSON integration files.');
      }
      if (project.envVariables.length > 0) {
        evidence.push(`${project.envVariables.length} environment binding(s) configured.`);
      }
      if (project.commands.length > 0 || (project.trackedItems && project.trackedItems.length > 0)) {
        evidence.push('Chat/CMD context integrated with project workspace.');
      } else {
        missing.push('Sync or save a CMD / feature task integration.');
      }
      break;
    }

    case 'TEST': {
      if (syntaxErrors === 0 && !invalidJson) {
        evidence.push(`Static syntax & JSON validation clean across ${files.length} file(s).`);
      }
      if (project.previewState.detectedErrors.length > 0) {
        blocked = true;
        missing.push(`Preview runtime errors: ${project.previewState.detectedErrors[0]}`);
      } else if (project.previewState.lastVerifiedOk && project.previewState.lastReloadAt) {
        evidence.push('Live Preview verified without runtime errors.');
      } else {
        missing.push('Run Live Preview or Test verification check cleanly.');
      }
      break;
    }

    case 'BUILD': {
      const hasPreviewOrEntry =
        Boolean(project.previewHtml && project.previewHtml.trim().length > 40) ||
        files.some((f) => f.path === 'index.html' || f.path.startsWith('architecture/'));
      if (hasPreviewOrEntry && hasCore000) {
        evidence.push('Architecture, Module 000, and runnable build entry present.');
      } else {
        missing.push('Missing architecture spec or runnable entry HTML.');
      }
      if (project.executionHistory.some((r) => r.status === 'executed')) {
        evidence.push('Build execution receipt recorded.');
      } else {
        missing.push('Execute build/code application before marking BUILD complete.');
      }
      break;
    }

    case 'PACKAGE': {
      if (project.finalizationState.lastZipName && project.finalizationState.packageIntegrityHash) {
        evidence.push(
          `Packaged ${project.finalizationState.lastZipName} (checksum ${project.finalizationState.packageIntegrityHash.slice(0, 12)}...).`
        );
      } else {
        missing.push('Export a verified Installable or Update ZIP package in Finalize.');
      }
      break;
    }

    case 'BACKEND': {
      if (project.deployState.apiBaseUrl.trim()) {
        evidence.push(`API endpoint configured: ${project.deployState.apiBaseUrl}`);
      } else {
        missing.push('Configure Real API Base URL.');
      }
      if (project.deployState.backendVerified) {
        evidence.push('Server endpoint probe reachable.');
      } else {
        missing.push('Verify backend API endpoint reachability via server probe.');
      }
      break;
    }

    case 'DATABASE': {
      const hasSchemaOrStorage = files.some(
        (f) => /schema|db|sql|storage|core_000_spec\.json|env_schema\.json/i.test(f.path)
      );
      if (hasSchemaOrStorage) {
        evidence.push('Persistent schema / storage configuration file verified in project registry.');
      } else {
        missing.push('Add a verified schema, storage, or configuration file.');
      }
      break;
    }

    case 'DEPLOY': {
      if (project.deployState.domain.trim()) {
        evidence.push(`Domain configured: ${project.deployState.domain}`);
      } else {
        missing.push('Configure Production Domain.');
      }
      if (project.deployState.httpsReady) {
        evidence.push('HTTPS configuration verified.');
      } else {
        missing.push('Domain & API URL must use HTTPS.');
      }
      if (project.deployState.status !== 'verified_ready') {
        missing.push('Run Verify & Connect in Deploy stage.');
      } else {
        evidence.push('Deploy manifest bound cleanly.');
      }
      break;
    }

    case 'INSTALL': {
      const hasInstallArtifact =
        files.some((f) => f.path.endsWith('manifest.webmanifest') || f.path === 'INSTALL_ON_DEVICE.md') ||
        Boolean(project.finalizationState.lastZipName);
      if (hasInstallArtifact) {
        evidence.push('Device install guide / PWA manifest present.');
      } else {
        missing.push('Generate install manifest or Installable ZIP package.');
      }
      break;
    }

    case 'VERIFY': {
      if (syntaxErrors === 0 && !invalidJson && project.previewState.detectedErrors.length === 0) {
        evidence.push('Zero syntax, JSON, or runtime errors reported.');
      }
      if (project.checkpoints.some((c) => c.verified)) {
        evidence.push(`${project.checkpoints.filter((c) => c.verified).length} verified checkpoint(s) recorded.`);
      } else {
        missing.push('Record at least one verified checkpoint.');
      }
      break;
    }

    case 'GO_LIVE': {
      if (
        project.deployState.status === 'verified_ready' &&
        project.deployState.httpsReady &&
        project.deployState.backendVerified
      ) {
        evidence.push(`Live readiness verified: ${project.deployState.verificationMessage || project.deployState.domain}`);
      } else {
        missing.push('Requires verified HTTPS domain AND live API probe reachability.');
      }
      break;
    }

    case 'MONITOR': {
      const totalLogs = project.executionHistory.length + project.checkpoints.length;
      if (totalLogs > 0) {
        evidence.push(`Monitoring active: ${project.executionHistory.length} execution log(s), ${project.checkpoints.length} checkpoint(s).`);
      } else {
        missing.push('No runtime logs or checkpoints recorded yet.');
      }
      if (project.previewState.detectedErrors.length > 0) {
        blocked = true;
        missing.push(`Active runtime error detected: ${project.previewState.detectedErrors[0]}`);
      }
      break;
    }

    case 'BACKUP_RECOVER': {
      if (project.versionHistory.length > 0 && project.checkpoints.length > 0) {
        evidence.push(
          `${project.versionHistory.length} version snapshot(s) and ${project.checkpoints.length} recovery checkpoint(s) saved.`
        );
      } else {
        missing.push('Create at least one version snapshot or backup checkpoint.');
      }
      if (project.finalizationState.lastPackageType === 'backup_installable' || project.finalizationState.lastZipName) {
        evidence.push(`Backup archive recorded: ${project.finalizationState.lastZipName}`);
      }
      break;
    }
  }

  return { evidence, missing, blocked };
}

/**
 * Evaluates and preserves lifecycle progress without EVER resetting previously
 * completed stages unless their underlying artifact became invalid/corrupted.
 */
export function evaluateProjectLifecycle(
  project: UnifiedStudioProject,
  editorCtx?: EditorLifecycleContext
): LifecycleState {
  const now = Date.now();
  const prevStages = project.lifecycle?.stages;
  const stages = {} as Record<LifecycleStageId, LifecycleStageRecord>;

  for (const def of LIFECYCLE_STAGES) {
    const prev = prevStages?.[def.id];
    const check = computeStageEvidence(project, def.id, editorCtx);

    let status: LifecycleStageStatus = prev?.status || 'pending';
    let completedAt = prev?.completedAt;
    let completedBy = prev?.completedBy;

    if (check.blocked) {
      status = 'blocked';
    } else if (check.missing.length === 0) {
      status = 'completed';
      completedAt = completedAt || now;
      completedBy = completedBy || 'system';
    } else if (prev?.status === 'completed' && check.evidence.length > 0 && check.missing.length === 0) {
      status = 'completed';
    } else if (prev?.status === 'completed' && check.missing.length > 0) {
      // Evidence regressed (e.g., user edited/invalidated or added new unmet check) -> honest in_progress
      status = 'in_progress';
    } else if (check.evidence.length > 0) {
      status = 'in_progress';
    } else if (project.lifecycle?.currentStage === def.id) {
      status = 'in_progress';
    } else {
      status = 'pending';
    }

    stages[def.id] = {
      id: def.id,
      order: def.order,
      label: def.label,
      legacyStage: def.legacyStage,
      status,
      evidence: check.evidence,
      missingRequirements: check.missing,
      updatedAt: now,
      completedAt: status === 'completed' ? completedAt : undefined,
      completedBy: status === 'completed' ? completedBy : undefined,
      checkpointId: prev?.checkpointId,
    };
  }

  // Resume logic: never reset backwards to PLAN when later stages already have work!
  let currentStage: LifecycleStageId = project.lifecycle?.currentStage || mapLegacyToLifecycleStage(project.currentStage, project);

  const curRecord = stages[currentStage];
  if (!curRecord || (curRecord.status === 'completed' && !project.lifecycle?.currentStage)) {
    const firstActive = LIFECYCLE_STAGES.find((d) => stages[d.id].status !== 'completed');
    currentStage = firstActive ? firstActive.id : 'BACKUP_RECOVER';
  }

  // If project already progressed (e.g., completed PLAN or later checkpoints), ensure currentStage never falls back to PLAN unnecessarily
  if (currentStage === 'PLAN' && stages.PLAN.status === 'completed') {
    const firstNonCompleted = LIFECYCLE_STAGES.find((d) => stages[d.id].status !== 'completed');
    if (firstNonCompleted) {
      currentStage = firstNonCompleted.id;
    }
  }

  return {
    currentStage,
    stages,
    lastEvaluatedAt: now,
  };
}

export function attemptCompleteLifecycleStage(
  project: UnifiedStudioProject,
  stageId: LifecycleStageId,
  actor: 'user' | 'system' | 'ai' = 'user',
  editorCtx?: EditorLifecycleContext
): {
  ok: boolean;
  lifecycle: LifecycleState;
  error?: string;
} {
  const evaluated = evaluateProjectLifecycle(project, editorCtx);
  const rec = evaluated.stages[stageId];
  if (!rec) {
    return { ok: false, lifecycle: evaluated, error: `Unknown lifecycle stage: ${stageId}` };
  }
  if (rec.status === 'blocked' || rec.missingRequirements.length > 0) {
    return {
      ok: false,
      lifecycle: {
        ...evaluated,
        currentStage: stageId,
      },
      error: `Cannot complete ${stageId}: ${rec.missingRequirements[0] || 'Evidence requirements unmet.'}`,
    };
  }

  const now = Date.now();
  const nextStages: Record<LifecycleStageId, LifecycleStageRecord> = {
    ...evaluated.stages,
    [stageId]: {
      ...rec,
      status: 'completed',
      completedAt: rec.completedAt || now,
      completedBy: actor,
      updatedAt: now,
    },
  };

  // Advance pointer to the next incomplete stage in order
  const idx = LIFECYCLE_STAGES.findIndex((s) => s.id === stageId);
  let nextCurrent = stageId;
  for (let i = idx + 1; i < LIFECYCLE_STAGES.length; i++) {
    const candidate = LIFECYCLE_STAGES[i].id;
    if (nextStages[candidate].status !== 'completed') {
      nextCurrent = candidate;
      break;
    }
  }

  return {
    ok: true,
    lifecycle: {
      currentStage: nextCurrent,
      stages: nextStages,
      lastEvaluatedAt: now,
    },
  };
}
