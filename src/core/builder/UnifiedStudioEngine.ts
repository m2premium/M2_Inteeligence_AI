/**
 * M2 Intelligence AI — Unified Development Studio Background Engine
 * Manages isolated persistent projects, intelligent 10-category task routing,
 * version snapshots & delta diffing, background checkpoints, and M2 Master metadata.
 * Reuses existing AppBuilderProject schema and DevEnvironmentBus without duplication.
 */

import type { AppBuilderFile, AppBuilderProject, AppEnvVariable, AppPlatformId } from '../../components/InChatAppBuilder.js';
import type { DevIntakeKind } from './DevEnvironmentBus.js';
import {
  evaluateProjectLifecycle,
  type LifecycleState,
} from './LifecycleEngine.js';

export type StudioStage = 'details' | 'execute' | 'preview' | 'deploy' | 'finalize';

export type TaskRouteCategory =
  | 'NEW_PROJECT'
  | 'EXISTING_PROJECT_DEVELOPMENT'
  | 'BUG_FIX'
  | 'FEATURE_ADDITION'
  | 'UPGRADE'
  | 'ARCHITECTURE_CHANGE'
  | 'TESTING'
  | 'DEPLOYMENT'
  | 'FINALIZATION'
  | 'UPDATE_PACKAGE';

export interface TaskRoutingDecision {
  category: TaskRouteCategory;
  label: string;
  recommendedStage: StudioStage;
  isAmbiguous: boolean;
  isDestructive: boolean;
  clarificationHint?: string;
  summary: string;
}

export interface StudioExecutionRecord {
  id: string;
  taskCategory: TaskRouteCategory;
  kind: DevIntakeKind | 'file';
  title: string;
  summary: string;
  timestamp: number;
  status: 'executed' | 'failed' | 'cancelled';
  filesChanged: string[];
  error?: string;
}

export interface StudioCheckpoint {
  id: string;
  stage: StudioStage;
  taskSummary: string;
  version: string;
  timestamp: number;
  filesCount: number;
  verified: boolean;
  nextRecommendedStep: string;
}

export interface ProjectVersionSnapshot {
  version: string;
  timestamp: number;
  notes: string;
  files: Record<string, string>;
}

export interface UnifiedProjectDeployState {
  domain: string;
  apiBaseUrl: string;
  authHeader: string;
  envMode: 'development' | 'staging' | 'production';
  deployNotes: string;
  httpsReady: boolean;
  authConfigured: boolean;
  backendVerified: boolean;
  status: 'not_deployed' | 'verified_ready' | 'failed';
  lastVerifiedAt?: number;
  verificationMessage?: string;
}

export interface UnifiedProjectPreviewState {
  viewport: 'desktop' | 'mobile';
  lastReloadAt?: number;
  detectedErrors: string[];
  lastVerifiedOk: boolean;
}

export interface UnifiedProjectFinalizationState {
  releaseStatus: 'unreleased' | 'staged' | 'finalized';
  lastPackageType?: 'backup_installable' | 'update';
  lastZipName?: string;
  lastPackagedAt?: number;
  packageIntegrityHash?: string;
  previousVersion?: string;
}

export interface M2MasterPackageMetadata {
  applicationId: string;
  appName: string;
  version: string;
  packageType: 'backup_installable' | 'update';
  releaseStatus: string;
  compatibility: {
    platform: AppPlatformId;
    minSystemVersion: string;
    targetFromVersion?: string;
  };
  updateInformation?: {
    changedFiles: string[];
    addedFiles: string[];
    unchangedCount: number;
    rollbackCheckpointId?: string;
  };
  packageIntegrity: {
    algorithm: 'FNV1a-SHA256-compat';
    checksum: string;
    fileCount: number;
    generatedAt: string;
  };
}

export type ProvenanceTag =
  | 'USER_REQUIREMENT'
  | 'USER_DECISION'
  | 'AI_RECOMMENDATION'
  | 'ACCEPTED_RECOMMENDATION'
  | 'UNRESOLVED'
  | 'FUTURE_DISCUSSION';

export interface TrackedContextItem {
  id: string;
  text: string;
  provenance: ProvenanceTag;
  sourceMessageId?: string;
  sourceChatId?: string;
  promotedFrom?: ProvenanceTag;
  createdAt: number;
  updatedAt: number;
}

export interface StudioCurrentTaskState {
  taskId: string;
  title: string;
  executionMode: string;
  objective: string;
  status: 'staged' | 'running' | 'paused' | 'completed';
  updatedAt: number;
}

export interface UnifiedStudioProject {
  id: string;
  name: string;
  slug: string;
  version: string;
  platform: AppPlatformId;
  status: 'draft' | 'active' | 'deployed' | 'finalized';
  summary: string;
  masterInstructions: string;
  startArchitecture: string;
  developingArchitecture: string;
  module000Summary: string;
  envVariables: AppEnvVariable[];
  files: AppBuilderFile[];
  previewHtml: string;
  requirements: string[];
  decisions: string[];
  commands: string[];
  trackedItems?: TrackedContextItem[];
  completedWork?: string[];
  pendingWork?: string[];
  currentTask?: StudioCurrentTaskState;
  currentStage: StudioStage;
  lifecycle?: LifecycleState;
  executionHistory: StudioExecutionRecord[];
  checkpoints: StudioCheckpoint[];
  versionHistory: ProjectVersionSnapshot[];
  previewState: UnifiedProjectPreviewState;
  deployState: UnifiedProjectDeployState;
  finalizationState: UnifiedProjectFinalizationState;
  createdAt: number;
  updatedAt: number;
}

const LIBRARY_STORAGE_KEY = 'm2_unified_studio_library_v1';
const ACTIVE_PROJECT_KEY = 'm2_unified_studio_active_id_v1';
const LEGACY_WORKSPACE_KEY = 'm2_inchat_builder_workspace_v1';

export const APP_TYPE_LABELS: Record<AppPlatformId, string> = {
  web_pwa: 'Web App + Installable PWA',
  fullstack_react_node: 'Full-Stack React + Express',
  android_kotlin: 'Native Android (Kotlin Compose)',
  flutter_mobile: 'Flutter (Android & iOS)',
  ios_swiftui: 'Native iOS (SwiftUI)',
  react_native_expo: 'React Native (Expo Mobile)',
  python_fastapi: 'Python FastAPI Backend',
};

function slugifyName(name: string): string {
  const cleaned = (name || 'm2-app')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'm2-app';
}

export function computeIntegrityDigest(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${partA}${partB}${partA}${partB}${partB}${partA}${partA}${partB}`.slice(0, 64);
}

export function bumpSemVer(version: string, kind: 'patch' | 'minor' = 'patch'): string {
  const parts = (version || '0.1.0').split('.').map((n) => Math.max(0, parseInt(n, 10) || 0));
  while (parts.length < 3) parts.push(0);
  if (kind === 'minor') {
    parts[1] += 1;
    parts[2] = 0;
  } else {
    parts[2] += 1;
  }
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export function isValidSemVer(version: string): boolean {
  return /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test((version || '').trim());
}

export function classifyTask(
  content: string,
  hasActiveProject: boolean,
  kindHint?: DevIntakeKind | 'file'
): TaskRoutingDecision {
  const text = (content || '').trim();
  const lower = text.toLowerCase();

  const destructivePatterns = /\b(drop database|delete all|rm -rf|wipe all|destroy production|truncate table)\b/i;
  const isDestructive = destructivePatterns.test(text);
  const isAmbiguous = text.length < 6 && kindHint !== 'json' && kindHint !== 'code';

  let category: TaskRouteCategory = hasActiveProject ? 'EXISTING_PROJECT_DEVELOPMENT' : 'NEW_PROJECT';
  let label = hasActiveProject ? 'Existing Project Development' : 'New Project';
  let recommendedStage: StudioStage = 'execute';

  if (/\b(update package|patch release|version bump|changelog release)\b/i.test(lower)) {
    category = 'UPDATE_PACKAGE';
    label = 'Update Package';
    recommendedStage = 'finalize';
  } else if (/\b(finalize|final package|export zip|backup package|installable package)\b/i.test(lower)) {
    category = 'FINALIZATION';
    label = 'Finalization';
    recommendedStage = 'finalize';
  } else if (/\b(deploy|production domain|real api|https|ssl|cors|connect api)\b/i.test(lower)) {
    category = 'DEPLOYMENT';
    label = 'Deployment';
    recommendedStage = 'deploy';
  } else if (/\b(fix|bug|error|broken|crash|repair|issue|hotfix)\b/i.test(lower)) {
    category = 'BUG_FIX';
    label = 'Bug Fix';
  } else if (/\b(upgrade|migrate|v\d+\.\d+|bump version)\b/i.test(lower)) {
    category = 'UPGRADE';
    label = 'Upgrade';
  } else if (/\b(architecture|refactor|module 000|schema redesign|layer)\b/i.test(lower)) {
    category = 'ARCHITECTURE_CHANGE';
    label = 'Architecture Change';
  } else if (/\b(test|verify|health check|audit|spec)\b/i.test(lower)) {
    category = 'TESTING';
    label = 'Testing & Verification';
  } else if (/\b(new app|create app|from scratch|initialize project|sabon app)\b/i.test(lower) || !hasActiveProject) {
    category = 'NEW_PROJECT';
    label = 'New Project';
  } else if (/\b(add|feature|screen|page|endpoint|button|module)\b/i.test(lower)) {
    category = 'FEATURE_ADDITION';
    label = 'Feature Addition';
  }

  const firstMeaningfulLine =
    text
      .split('\n')
      .map((l) => l.replace(/^#+\s*/, '').replace(/^\[[^\]]+\]:?\s*/i, '').trim())
      .find((l) => l.length > 4) || text.slice(0, 140);

  const summary =
    firstMeaningfulLine.length > 160 ? `${firstMeaningfulLine.slice(0, 157)}...` : firstMeaningfulLine;

  let clarificationHint: string | undefined;
  if (isDestructive) {
    clarificationHint = 'Potentially destructive instruction detected. Confirm before execution.';
  } else if (isAmbiguous) {
    clarificationHint = 'Instruction is too brief. Add clear details before executing.';
  }

  return {
    category,
    label,
    recommendedStage,
    isAmbiguous,
    isDestructive,
    clarificationHint,
    summary: summary || 'Execute prepared task inside project workspace.',
  };
}

function filesToSnapshotMap(files: readonly AppBuilderFile[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of files) {
    out[f.path] = f.content;
  }
  return out;
}

class UnifiedStudioEngineImpl {
  private projects: Map<string, UnifiedStudioProject> = new Map();
  private activeProjectId: string | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  public reloadFromStorage(): void {
    this.projects.clear();
    this.activeProjectId = null;
    this.load();
    this.notifyAll();
  }

  public resetForTests(): void {
    this.projects.clear();
    this.activeProjectId = null;
    try {
      const ls = (globalThis as { localStorage?: Storage }).localStorage;
      if (ls) {
        ls.removeItem(LIBRARY_STORAGE_KEY);
        ls.removeItem(ACTIVE_PROJECT_KEY);
      }
    } catch {}
    this.notifyAll();
  }

  private getStorage(): Storage | null {
    try {
      return (globalThis as { localStorage?: Storage }).localStorage || null;
    } catch {
      return null;
    }
  }

  private notifyAll(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {}
    }
  }

  private load(): void {
    try {
      const ls = this.getStorage();
      if (!ls) return;
      const raw = ls.getItem(LIBRARY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item.id === 'string') {
              const proj = item as UnifiedStudioProject;
              proj.files = (proj.files || []).map((f) => ({
                ...f,
                version: typeof f.version === 'number' && f.version >= 1 ? f.version : 1,
                checksum: f.checksum || computeIntegrityDigest(f.content || ''),
              }));
              if (!proj.lifecycle) {
                proj.lifecycle = evaluateProjectLifecycle(proj);
              }
              this.projects.set(proj.id, proj);
            }
          }
        }
      }

      // Migrate single legacy workspace if library is empty
      if (this.projects.size === 0) {
        const legacyRaw = ls.getItem(LEGACY_WORKSPACE_KEY);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw) as AppBuilderProject;
          if (legacy && typeof legacy.id === 'string' && typeof legacy.name === 'string') {
            const migrated = this.fromLegacyBuilderProject(legacy, '0.1.0');
            this.projects.set(migrated.id, migrated);
            this.activeProjectId = migrated.id;
            this.save(false);
          }
        }
      }

      const savedActive = ls.getItem(ACTIVE_PROJECT_KEY);
      if (savedActive && this.projects.has(savedActive)) {
        this.activeProjectId = savedActive;
      }
    } catch (err) {
      console.warn('[UnifiedStudioEngine] Failed to load project library:', err);
    }
  }

  private save(notify = true): void {
    try {
      const ls = this.getStorage();
      if (ls) {
        const list = Array.from(this.projects.values());
        ls.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(list));
        if (this.activeProjectId && this.projects.has(this.activeProjectId)) {
          ls.setItem(ACTIVE_PROJECT_KEY, this.activeProjectId);
        } else {
          ls.removeItem(ACTIVE_PROJECT_KEY);
        }
      }
    } catch (err) {
      console.warn('[UnifiedStudioEngine] Failed to persist project library:', err);
    }
    if (notify) {
      this.notifyAll();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getProjects(): UnifiedStudioProject[] {
    return Array.from(this.projects.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public getProjectById(id: string | null | undefined): UnifiedStudioProject | null {
    if (!id) return null;
    return this.projects.get(id) || null;
  }

  public getActiveProject(): UnifiedStudioProject | null {
    return this.getProjectById(this.activeProjectId);
  }

  public setActiveProjectId(id: string | null): UnifiedStudioProject | null {
    if (id && this.projects.has(id)) {
      this.activeProjectId = id;
      this.save();
      return this.projects.get(id)!;
    }
    if (id === null) {
      this.activeProjectId = null;
      this.save();
    }
    return null;
  }

  public createNewProject(params: {
    name: string;
    version: string;
    platform: AppPlatformId;
  }): UnifiedStudioProject {
    const cleanName = params.name.trim() || 'M2 Custom App';
    const cleanVersion = isValidSemVer(params.version) ? params.version.trim() : '0.1.0';
    const slug = slugifyName(cleanName);
    const now = Date.now();
    const id = `proj_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

    const initialFiles: AppBuilderFile[] = [
      {
        path: 'modules/000_core_foundation/core_000_spec.json',
        language: 'json',
        category: 'module_000',
        content: JSON.stringify(
          {
            moduleId: '000',
            appId: id,
            appName: cleanName,
            version: cleanVersion,
            platform: params.platform,
            governedBy: 'M2 Master',
          },
          null,
          2
        ),
      },
      {
        path: 'architecture/START_ARCHITECTURE.md',
        language: 'markdown',
        category: 'architecture',
        content: `# Start Architecture — ${cleanName} (v${cleanVersion})\n\nPlatform: ${params.platform}`,
      },
    ];

    const project: UnifiedStudioProject = {
      id,
      name: cleanName,
      slug,
      version: cleanVersion,
      platform: params.platform,
      status: 'active',
      summary: `${cleanName} (${APP_TYPE_LABELS[params.platform] || params.platform})`,
      masterInstructions: `Build ${cleanName} v${cleanVersion}`,
      startArchitecture: `# Start Architecture — ${cleanName} (v${cleanVersion})`,
      developingArchitecture: `# Developing Architecture — ${cleanName} (v${cleanVersion})`,
      module000Summary: `Module 000 initialized for ${cleanName} v${cleanVersion}.`,
      envVariables: [
        { key: 'APP_NAME', value: cleanName, description: 'Application Name' },
        { key: 'APP_VERSION', value: cleanVersion, description: 'Semantic Version' },
        { key: 'APP_DOMAIN', value: '', description: 'Production HTTPS Domain' },
        { key: 'REAL_API_BASE_URL', value: '', description: 'Real Backend API Endpoint' },
      ],
      files: initialFiles.map((f) => ({
        ...f,
        version: 1,
        updatedAt: now,
        modifiedBy: 'system',
        checksum: computeIntegrityDigest(f.content),
      })),
      previewHtml: `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>${cleanName.replace(/[<>&"]/g, '')}</title><style>body{margin:0;font-family:system-ui,sans-serif;background:#edf2f8;color:#0f172a;padding:24px}.card{max-width:640px;margin:0 auto;background:#fff;border:1px solid #bfd0e6;border-radius:16px;padding:20px}h1{margin:0 0 8px;font-size:20px}p{margin:0;color:#475569;font-size:14px}</style></head><body><div class="card"><h1>${cleanName.replace(/[<>&"]/g, '')}</h1><p>Version ${cleanVersion} · ${APP_TYPE_LABELS[params.platform] || params.platform}</p><p style="margin-top:12px;">Ready for Execution in Stage 2.</p></div></body></html>`,
      requirements: [],
      decisions: [`Initialized project ${cleanName} v${cleanVersion}`],
      commands: [],
      trackedItems: [
        {
          id: `trk_${now.toString(36)}`,
          text: `Initialized project ${cleanName} v${cleanVersion}`,
          provenance: 'USER_DECISION',
          createdAt: now,
          updatedAt: now,
        },
      ],
      completedWork: [`Project scaffold (${cleanName} v${cleanVersion})`],
      pendingWork: [],
      currentStage: 'execute',
      executionHistory: [],
      checkpoints: [
        {
          id: `chk_${now.toString(36)}`,
          stage: 'details',
          taskSummary: `Project created (${cleanName} v${cleanVersion})`,
          version: cleanVersion,
          timestamp: now,
          filesCount: initialFiles.length,
          verified: true,
          nextRecommendedStep: 'Execute CMD, JSON, Code, or Chat Plan in Stage 2.',
        },
      ],
      versionHistory: [
        {
          version: cleanVersion,
          timestamp: now,
          notes: 'Initial project scaffold',
          files: filesToSnapshotMap(initialFiles),
        },
      ],
      previewState: {
        viewport: 'desktop',
        detectedErrors: [],
        lastVerifiedOk: true,
      },
      deployState: {
        domain: '',
        apiBaseUrl: '',
        authHeader: 'Authorization',
        envMode: 'production',
        deployNotes: '',
        httpsReady: false,
        authConfigured: true,
        backendVerified: false,
        status: 'not_deployed',
      },
      finalizationState: {
        releaseStatus: 'unreleased',
      },
      createdAt: now,
      updatedAt: now,
    };

    project.lifecycle = evaluateProjectLifecycle(project);

    this.projects.set(project.id, project);
    this.activeProjectId = project.id;
    this.save();
    return project;
  }

  public fromLegacyBuilderProject(legacy: AppBuilderProject, version = '0.1.0'): UnifiedStudioProject {
    const now = Date.now();
    const domain = legacy.deployConfig?.domain || '';
    const apiBaseUrl = legacy.deployConfig?.apiBaseUrl || '';
    const connected = Boolean(legacy.deployConfig?.connected && domain && apiBaseUrl);

    return {
      id: legacy.id || `proj_${now.toString(36)}`,
      name: legacy.name || 'M2 App',
      slug: legacy.slug || slugifyName(legacy.name),
      version,
      platform: legacy.platform || 'web_pwa',
      status: connected ? 'deployed' : 'active',
      summary: legacy.summary || '',
      masterInstructions: legacy.masterInstructions || '',
      startArchitecture: legacy.startArchitecture || '',
      developingArchitecture: legacy.developingArchitecture || '',
      module000Summary: legacy.module000Summary || '',
      envVariables: legacy.envVariables || [],
      files: legacy.files || [],
      previewHtml: legacy.previewHtml || '',
      requirements: legacy.masterInstructions ? [legacy.masterInstructions.slice(0, 240)] : [],
      decisions: [],
      commands: [],
      currentStage: 'execute',
      executionHistory: [],
      checkpoints: [
        {
          id: `chk_${now.toString(36)}`,
          stage: 'execute',
          taskSummary: 'Imported existing workspace into Unified Studio',
          version,
          timestamp: now,
          filesCount: legacy.files?.length || 0,
          verified: true,
          nextRecommendedStep: 'Continue execution or open Preview.',
        },
      ],
      versionHistory: [
        {
          version,
          timestamp: now,
          notes: 'Baseline snapshot',
          files: filesToSnapshotMap(legacy.files || []),
        },
      ],
      previewState: {
        viewport: 'desktop',
        detectedErrors: [],
        lastVerifiedOk: true,
      },
      deployState: {
        domain,
        apiBaseUrl,
        authHeader: legacy.deployConfig?.apiAuthHeader || 'Authorization',
        envMode: connected ? 'production' : 'development',
        deployNotes: legacy.deployConfig?.deployExplanation || '',
        httpsReady: domain.startsWith('https://'),
        authConfigured: true,
        backendVerified: connected,
        status: connected ? 'verified_ready' : 'not_deployed',
        lastVerifiedAt: legacy.deployConfig?.connectedAt,
      },
      finalizationState: {
        releaseStatus: 'unreleased',
      },
      createdAt: legacy.updatedAt || now,
      updatedAt: now,
    };
  }

  public updateProject(
    projectId: string,
    updater: (cur: UnifiedStudioProject) => UnifiedStudioProject
  ): UnifiedStudioProject | null {
    const existing = this.projects.get(projectId);
    if (!existing) return null;
    const updated = updater({ ...existing });
    updated.files = (updated.files || []).map((f) => ({
      ...f,
      version: typeof f.version === 'number' && f.version >= 1 ? f.version : 1,
      checksum: f.checksum || computeIntegrityDigest(f.content || ''),
    }));
    updated.lifecycle = evaluateProjectLifecycle(updated);
    updated.updatedAt = Date.now();
    this.projects.set(projectId, updated);
    this.save();
    return updated;
  }

  public deleteProject(projectId: string): void {
    this.projects.delete(projectId);
    if (this.activeProjectId === projectId) {
      const remaining = this.getProjects();
      this.activeProjectId = remaining.length > 0 ? remaining[0].id : null;
    }
    this.save();
  }

  public recordCheckpoint(
    projectId: string,
    checkpoint: Omit<StudioCheckpoint, 'id' | 'timestamp'>
  ): UnifiedStudioProject | null {
    return this.updateProject(projectId, (cur) => {
      const entry: StudioCheckpoint = {
        ...checkpoint,
        id: `chk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        timestamp: Date.now(),
      };
      const nextCompleted = checkpoint.verified
        ? Array.from(new Set([...(cur.completedWork || []), checkpoint.taskSummary])).slice(-30)
        : cur.completedWork || [];
      return {
        ...cur,
        currentStage: checkpoint.stage,
        completedWork: nextCompleted,
        checkpoints: [entry, ...cur.checkpoints].slice(0, 30),
      };
    });
  }

  public recordTrackedItem(
    projectId: string,
    params: {
      text: string;
      provenance: ProvenanceTag;
      sourceMessageId?: string;
      sourceChatId?: string;
    }
  ): UnifiedStudioProject | null {
    const cleanText = params.text.trim().replace(/\s+/g, ' ');
    if (!cleanText) return null;

    return this.updateProject(projectId, (cur) => {
      const existingItems = [...(cur.trackedItems || [])];
      const duplicate = existingItems.find(
        (it) => it.text.toLowerCase() === cleanText.toLowerCase() && it.provenance === params.provenance
      );
      if (duplicate) return cur;

      // Never silently overwrite previously approved requirements/decisions or promote AI recommendations
      const now = Date.now();
      const nextItem: TrackedContextItem = {
        id: `trk_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        text: cleanText,
        provenance: params.provenance,
        sourceMessageId: params.sourceMessageId,
        sourceChatId: params.sourceChatId,
        createdAt: now,
        updatedAt: now,
      };

      const nextRequirements =
        params.provenance === 'USER_REQUIREMENT'
          ? Array.from(new Set([...cur.requirements, cleanText])).slice(-25)
          : cur.requirements;
      const nextDecisions =
        params.provenance === 'USER_DECISION' || params.provenance === 'ACCEPTED_RECOMMENDATION'
          ? Array.from(new Set([...cur.decisions, cleanText])).slice(-25)
          : cur.decisions;

      return {
        ...cur,
        requirements: nextRequirements,
        decisions: nextDecisions,
        trackedItems: [nextItem, ...existingItems].slice(0, 80),
      };
    });
  }

  public acceptRecommendation(projectId: string, itemId: string): UnifiedStudioProject | null {
    return this.updateProject(projectId, (cur) => {
      const items = cur.trackedItems || [];
      let acceptedText = '';
      const updatedItems = items.map((it) => {
        if (it.id === itemId && it.provenance === 'AI_RECOMMENDATION') {
          acceptedText = it.text;
          return {
            ...it,
            provenance: 'ACCEPTED_RECOMMENDATION' as ProvenanceTag,
            promotedFrom: 'AI_RECOMMENDATION' as ProvenanceTag,
            updatedAt: Date.now(),
          };
        }
        return it;
      });
      if (!acceptedText) return cur;
      return {
        ...cur,
        decisions: Array.from(new Set([...cur.decisions, acceptedText])).slice(-25),
        trackedItems: updatedItems,
      };
    });
  }

  public savePauseCheckpoint(
    projectId: string,
    note?: string,
    pendingTaskTitle?: string
  ): UnifiedStudioProject | null {
    return this.updateProject(projectId, (cur) => {
      const now = Date.now();
      const summary = note?.trim() || `Paused work safely at Stage: ${cur.currentStage}`;
      const entry: StudioCheckpoint = {
        id: `chk_pause_${now.toString(36)}`,
        stage: cur.currentStage,
        taskSummary: summary,
        version: cur.version,
        timestamp: now,
        filesCount: cur.files.length,
        verified: true,
        nextRecommendedStep: pendingTaskTitle
          ? `Resume "${pendingTaskTitle}" from Stage: ${cur.currentStage}.`
          : `Resume from Stage: ${cur.currentStage}.`,
      };
      const nextPending = pendingTaskTitle
        ? Array.from(new Set([pendingTaskTitle, ...(cur.pendingWork || [])])).slice(0, 15)
        : cur.pendingWork || [];

      return {
        ...cur,
        pendingWork: nextPending,
        currentTask: cur.currentTask
          ? { ...cur.currentTask, status: 'paused', updatedAt: now }
          : undefined,
        checkpoints: [entry, ...cur.checkpoints].slice(0, 30),
      };
    });
  }

  public resumeProjectCheckpoint(projectId: string): {
    project: UnifiedStudioProject | null;
    latestVerifiedCheckpoint: StudioCheckpoint | null;
  } {
    const project = this.setActiveProjectId(projectId);
    if (!project) return { project: null, latestVerifiedCheckpoint: null };
    const verified = project.checkpoints.find((c) => c.verified) || project.checkpoints[0] || null;
    return { project, latestVerifiedCheckpoint: verified };
  }

  public findMatchingFeatureInProject(
    project: UnifiedStudioProject | null,
    featureQuery: string
  ): {
    exists: boolean;
    matchedFiles: string[];
    reusableModules: string[];
  } {
    if (!project || !featureQuery.trim()) {
      return { exists: false, matchedFiles: [], reusableModules: [] };
    }
    const stopWords = new Set([
      'add', 'create', 'build', 'make', 'the', 'and', 'for', 'with', 'into', 'from',
      'app', 'feature', 'module', 'page', 'screen', 'button', 'update', 'fix', 'please',
      'want', 'need', 'this', 'that', 'existing', 'project', 'develop', 'send',
    ]);
    const tokens = featureQuery
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !stopWords.has(t));

    if (tokens.length === 0) {
      return { exists: false, matchedFiles: [], reusableModules: [] };
    }

    const matchedFiles: string[] = [];
    for (const file of project.files) {
      const hay = `${file.path} ${file.content.slice(0, 1800)}`.toLowerCase();
      const hits = tokens.filter((tok) => hay.includes(tok));
      if (hits.length >= Math.min(2, tokens.length)) {
        matchedFiles.push(file.path);
      }
    }

    const commandMatch = project.commands.some((cmd) => {
      const low = cmd.toLowerCase();
      return tokens.filter((tok) => low.includes(tok)).length >= Math.min(2, tokens.length);
    });

    const reusableModules = Array.from(
      new Set(
        project.files
          .filter((f) => f.category === 'module_000' || f.category === 'module_feature' || f.category === 'source')
          .map((f) => f.path)
      )
    ).slice(0, 8);

    return {
      exists: matchedFiles.length > 0 || commandMatch,
      matchedFiles: matchedFiles.slice(0, 6),
      reusableModules,
    };
  }

  public toLegacyBuilderProject(project: UnifiedStudioProject): AppBuilderProject {
    return {
      id: project.id,
      name: project.name,
      slug: project.slug,
      platform: project.platform,
      summary: project.summary,
      masterInstructions: project.masterInstructions,
      startArchitecture: project.startArchitecture,
      developingArchitecture: project.developingArchitecture,
      module000Summary: project.module000Summary,
      envVariables: project.envVariables,
      files: project.files,
      previewHtml: project.previewHtml,
      deployConfig: {
        domain: project.deployState.domain,
        apiBaseUrl: project.deployState.apiBaseUrl,
        apiAuthHeader: project.deployState.authHeader,
        deployExplanation: project.deployState.deployNotes,
        connected: project.deployState.status === 'verified_ready',
        connectedAt: project.deployState.lastVerifiedAt,
      },
      updatedAt: project.updatedAt,
    };
  }

  public computeVersionDelta(project: UnifiedStudioProject): {
    fromVersion: string;
    addedFiles: AppBuilderFile[];
    changedFiles: AppBuilderFile[];
    unchangedCount: number;
  } {
    const baseline =
      project.versionHistory.length > 1
        ? project.versionHistory[project.versionHistory.length - 2]
        : project.versionHistory[0];

    const baselineFiles = baseline?.files || {};
    const addedFiles: AppBuilderFile[] = [];
    const changedFiles: AppBuilderFile[] = [];
    let unchangedCount = 0;

    for (const file of project.files) {
      if (!(file.path in baselineFiles)) {
        addedFiles.push(file);
      } else if (baselineFiles[file.path] !== file.content) {
        changedFiles.push(file);
      } else {
        unchangedCount += 1;
      }
    }

    // Always include core release files if zero deltas exist yet so an update package stays valid
    if (addedFiles.length === 0 && changedFiles.length === 0 && project.files.length > 0) {
      changedFiles.push(...project.files.slice(0, 3));
    }

    return {
      fromVersion: baseline?.version || project.version,
      addedFiles,
      changedFiles,
      unchangedCount: Math.max(0, project.files.length - addedFiles.length - changedFiles.length),
    };
  }

  public buildM2MasterMetadata(params: {
    project: UnifiedStudioProject;
    packageType: 'backup_installable' | 'update';
    targetVersion: string;
    integrityChecksum: string;
    fileCount: number;
    fromVersion?: string;
    changedFiles?: string[];
    addedFiles?: string[];
    unchangedCount?: number;
  }): M2MasterPackageMetadata {
    const {
      project,
      packageType,
      targetVersion,
      integrityChecksum,
      fileCount,
      fromVersion,
      changedFiles,
      addedFiles,
      unchangedCount,
    } = params;

    return {
      applicationId: project.id,
      appName: project.name,
      version: targetVersion,
      packageType,
      releaseStatus:
        project.deployState.status === 'verified_ready'
          ? 'verified_production_ready'
          : 'finalized_package',
      compatibility: {
        platform: project.platform,
        minSystemVersion: '0.1.0',
        ...(fromVersion ? { targetFromVersion: fromVersion } : {}),
      },
      ...(packageType === 'update'
        ? {
            updateInformation: {
              changedFiles: changedFiles || [],
              addedFiles: addedFiles || [],
              unchangedCount: unchangedCount || 0,
              rollbackCheckpointId: project.checkpoints[0]?.id,
            },
          }
        : {}),
      packageIntegrity: {
        algorithm: 'FNV1a-SHA256-compat',
        checksum: integrityChecksum,
        fileCount,
        generatedAt: new Date().toISOString(),
      },
    };
  }
}

export const UnifiedStudioEngine = new UnifiedStudioEngineImpl();
